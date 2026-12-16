"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { pauseTrack, playTrack, readPreviewClock, setPreviewEndedHandler } from "./audio-player";
import { loadDefaultITunesCatalog } from "./itunes-search";
import {
  approveRequest as approveRequestState,
  castPollVote as castPollVoteState,
  closePollAndPickWinner as closePollState,
  createInitialState,
  dismissRequest as dismissRequestState,
  getLiveProgress,
  pauseAtEnd,
  playSongNow as playSongNowState,
  requestSong as requestSongState,
  sanitizeState,
  skipNext as skipNextState,
  startPoll as startPollState,
  togglePlayPause as togglePlayPauseState,
  toggleUpvote as toggleUpvoteState,
} from "./heydj-state";

const SESSION_KEY = "heydj_session";
const POLL_MS = 1000;

const HeyDJContext = createContext(null);

function readSessionId() {
  try {
    const existing = localStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const created = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, created);
    return created;
  } catch {
    return crypto.randomUUID();
  }
}

export function HeyDJProvider({ children }) {
  const [state, setState] = useState(createInitialState);
  const [hydrated, setHydrated] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [liveProgress, setLiveProgress] = useState(0);
  const [playbackDuration, setPlaybackDuration] = useState(0);
  const [catalog, setCatalog] = useState([]);

  const stateRef = useRef(state);
  const catalogRef = useRef([]);
  const hydratedRef = useRef(false);
  const sessionIdRef = useRef("");
  const revisionRef = useRef(null);
  const inflightRef = useRef(0);
  const endingRef = useRef(false);

  const syncLocalAudio = useCallback((nowPlaying) => {
    if (nowPlaying.isPlaying && nowPlaying.track) {
      playTrack({
        previewUrl: nowPlaying.track.previewUrl,
        bpm: nowPlaying.track.bpm,
        startAt: nowPlaying.progress || 0,
      });
      return;
    }
    pauseTrack();
  }, []);

  const applyServer = useCallback(
    (body, { audio = false, force = false } = {}) => {
      if (!body?.state || typeof body.revision !== "number") return;
      if (!force && body.revision === revisionRef.current) return;
      revisionRef.current = body.revision;
      const next = sanitizeState(body.state);
      const previous = stateRef.current;
      stateRef.current = next;
      setState(next);
      const samePlayback =
        previous.nowPlaying.track?.id === next.nowPlaying.track?.id &&
        previous.nowPlaying.isPlaying === next.nowPlaying.isPlaying;
      if (audio) {
        if (!samePlayback) syncLocalAudio(next.nowPlaying);
        return;
      }
      const trackChanged = previous.nowPlaying.track?.id !== next.nowPlaying.track?.id;
      if (!next.nowPlaying.isPlaying || trackChanged) pauseTrack();
    },
    [syncLocalAudio]
  );

  const pushAction = useCallback(
    async (action, payload, { audio = false } = {}) => {
      inflightRef.current += 1;
      try {
        const response = await fetch("/api/event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            sessionId: sessionIdRef.current,
            payload: payload || {},
          }),
        });
        const body = await response.json();
        if (response.ok) applyServer(body, { audio, force: true });
        return body?.result || { ok: response.ok };
      } catch {
        return { ok: false, reason: "offline" };
      } finally {
        inflightRef.current = Math.max(0, inflightRef.current - 1);
      }
    },
    [applyServer]
  );

  useEffect(() => {
    let active = true;
    loadDefaultITunesCatalog().then((tracks) => {
      if (!active) return;
      catalogRef.current = tracks;
      setCatalog(tracks);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const nextSessionId = readSessionId();
    sessionIdRef.current = nextSessionId;
    setSessionId(nextSessionId);

    let cancelled = false;

    async function pull() {
      if (inflightRef.current > 0) return;
      try {
        const response = await fetch("/api/event", { cache: "no-store" });
        if (!response.ok || cancelled) return;
        const body = await response.json();
        if (cancelled || inflightRef.current > 0) return;
        applyServer(body);
      } catch {
        /* The next poll retries. Local actions still update this screen. */
      } finally {
        if (!cancelled && !hydratedRef.current) {
          hydratedRef.current = true;
          setHydrated(true);
        }
      }
    }

    pull();
    const id = window.setInterval(pull, POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
      pauseTrack();
    };
  }, [applyServer]);

  useEffect(() => {
    if (state.nowPlaying.isPlaying) endingRef.current = false;
  }, [state.nowPlaying.isPlaying, state.nowPlaying.anchorAt, state.nowPlaying.track]);

  useEffect(() => {
    setPreviewEndedHandler((time) => {
      if (!stateRef.current.nowPlaying.isPlaying || endingRef.current) return;
      endingRef.current = true;
      const next = pauseAtEnd(stateRef.current, time);
      stateRef.current = next;
      setState(next);
      pauseTrack();
      pushAction("pauseAtEnd", { atProgress: time });
    });
    return () => setPreviewEndedHandler(null);
  }, [pushAction]);

  useEffect(() => {
    if (!hydrated) return undefined;

    const update = () => {
      const current = stateRef.current.nowPlaying;
      const clock = current.track?.previewUrl ? readPreviewClock() : null;
      if (clock) {
        setLiveProgress(clock.currentTime);
        setPlaybackDuration(clock.duration > 0 ? clock.duration : 30);
        if (clock.ended && current.isPlaying && !endingRef.current) {
          endingRef.current = true;
          const next = pauseAtEnd(stateRef.current, clock.currentTime);
          stateRef.current = next;
          setState(next);
          pauseTrack();
          pushAction("pauseAtEnd", { atProgress: clock.currentTime });
        }
        return;
      }
      if (!current.track?.previewUrl) setPlaybackDuration(0);
      const progress = getLiveProgress(current);
      setLiveProgress(progress);
      if (
        current.isPlaying &&
        current.track &&
        !current.track.previewUrl &&
        progress >= current.track.duration &&
        !endingRef.current
      ) {
        endingRef.current = true;
        const next = pauseAtEnd(stateRef.current);
        stateRef.current = next;
        setState(next);
        pauseTrack();
        pushAction("pauseAtEnd", { atProgress: progress });
      }
    };

    update();
    if (!state.nowPlaying.isPlaying) return undefined;
    const id = window.setInterval(update, 200);
    return () => window.clearInterval(id);
  }, [
    hydrated,
    state.nowPlaying.isPlaying,
    state.nowPlaying.track,
    state.nowPlaying.anchorAt,
    state.nowPlaying.progress,
    pushAction,
  ]);

  const actions = useMemo(
    () => ({
      requestSong(input) {
        if (!hydratedRef.current) return { ok: false, reason: "hydrating" };
        const outcome = requestSongState(stateRef.current, sessionIdRef.current, input || {}, catalogRef.current);
        if (outcome.state !== stateRef.current) {
          stateRef.current = outcome.state;
          setState(outcome.state);
          pushAction("requestSong", input || {});
        }
        return outcome.result;
      },
      toggleUpvote(requestId) {
        if (!hydratedRef.current) return;
        const next = toggleUpvoteState(stateRef.current, sessionIdRef.current, requestId);
        if (next === stateRef.current) return;
        stateRef.current = next;
        setState(next);
        pushAction("toggleUpvote", { requestId });
      },
      approveRequest(requestId) {
        if (!hydratedRef.current) return;
        const next = approveRequestState(stateRef.current, requestId);
        if (next === stateRef.current) return;
        stateRef.current = next;
        setState(next);
        pushAction("approveRequest", { requestId });
      },
      dismissRequest(requestId) {
        if (!hydratedRef.current) return;
        const next = dismissRequestState(stateRef.current, requestId);
        if (next === stateRef.current) return;
        stateRef.current = next;
        setState(next);
        pushAction("dismissRequest", { requestId });
      },
      playSongNow(trackOrId) {
        if (!hydratedRef.current) return;
        const next = playSongNowState(stateRef.current, trackOrId, catalogRef.current);
        if (next === stateRef.current) return;
        stateRef.current = next;
        setState(next);
        syncLocalAudio(next.nowPlaying);
        const payload = typeof trackOrId === "string" ? { trackId: trackOrId } : { track: trackOrId };
        pushAction("playSongNow", payload, { audio: true });
      },
      togglePlayPause() {
        if (!hydratedRef.current) return;
        const clock = stateRef.current.nowPlaying.track?.previewUrl ? readPreviewClock() : null;
        const live = clock ? clock.currentTime : getLiveProgress(stateRef.current.nowPlaying);
        const next = togglePlayPauseState(stateRef.current, live);
        if (next === stateRef.current) return;
        stateRef.current = next;
        setState(next);
        syncLocalAudio(next.nowPlaying);
        pushAction("togglePlayPause", { liveProgress: live }, { audio: true });
      },
      skipNext() {
        if (!hydratedRef.current) return;
        const next = skipNextState(stateRef.current);
        if (next === stateRef.current) return;
        stateRef.current = next;
        setState(next);
        syncLocalAudio(next.nowPlaying);
        pushAction("skipNext", {}, { audio: true });
      },
      startPoll(tracks) {
        if (!hydratedRef.current) return { ok: false, reason: "hydrating" };
        const outcome = startPollState(stateRef.current, tracks);
        if (outcome.state !== stateRef.current) {
          stateRef.current = outcome.state;
          setState(outcome.state);
          pushAction("startPoll", { tracks });
        }
        return outcome.result;
      },
      castPollVote(optionIndex) {
        if (!hydratedRef.current) return { ok: false, reason: "hydrating" };
        const outcome = castPollVoteState(stateRef.current, sessionIdRef.current, optionIndex);
        if (outcome.state !== stateRef.current) {
          stateRef.current = outcome.state;
          setState(outcome.state);
          pushAction("castPollVote", { optionIndex });
        }
        return outcome.result;
      },
      closePollAndPickWinner() {
        if (!hydratedRef.current) return { ok: false, reason: "hydrating" };
        const outcome = closePollState(stateRef.current);
        if (outcome.state !== stateRef.current) {
          stateRef.current = outcome.state;
          setState(outcome.state);
          syncLocalAudio(outcome.state.nowPlaying);
          pushAction("closePollAndPickWinner", {}, { audio: true });
        }
        return outcome.result;
      },
      endEvent() {
        if (!hydratedRef.current || stateRef.current.eventEnded) return;
        const next = { ...stateRef.current, eventEnded: true };
        stateRef.current = next;
        setState(next);
        pushAction("endEvent");
      },
      resetEvent() {
        if (!hydratedRef.current || !stateRef.current.eventEnded) return;
        const next = { ...stateRef.current, eventEnded: false };
        stateRef.current = next;
        setState(next);
        pushAction("resetEvent");
      },
    }),
    [pushAction, syncLocalAudio]
  );

  const value = useMemo(
    () => ({
      catalog,
      hydrated,
      sessionId,
      nowPlaying: {
        ...state.nowPlaying,
        progress: hydrated ? liveProgress : state.nowPlaying.progress,
        playbackDuration,
      },
      queue: state.queue,
      poll: state.poll,
      eventEnded: Boolean(state.eventEnded),
      leaderboard: state.leaderboard,
      requestLedger: state.requestLedger,
      heydjEffect: state.heydjEffect,
      activeEffect: state.heydjEffect,
      showHeyDJEffect: Boolean(
        state.heydjEffect?.active && sessionId && state.heydjEffect.sessionIds.includes(sessionId)
      ),
      hasUpvoted(requestId) {
        const item = state.queue.find((entry) => entry.id === requestId);
        const upvoterIds = item?.upvoterIds || item?.upvotedBySession || [];
        return item ? upvoterIds.includes(sessionId) : false;
      },
      hasVotedInPoll: (state.poll.voterIds || state.poll.votedBySession || []).includes(sessionId),
      ...actions,
    }),
    [actions, catalog, hydrated, liveProgress, playbackDuration, sessionId, state]
  );

  return <HeyDJContext.Provider value={value}>{children}</HeyDJContext.Provider>;
}

export function useHeyDJ() {
  const context = useContext(HeyDJContext);
  if (!context) {
    throw new Error("useHeyDJ must be used within HeyDJProvider");
  }
  return context;
}
