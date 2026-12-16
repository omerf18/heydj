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

export const HEYDJ_STORAGE_KEY = "heydj_state";
export const HEYDJ_CHANNEL = "heydj_sync";
const SESSION_KEY = "heydj_session";

const HeyDJContext = createContext(null);

function readSessionId() {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const created = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, created);
    return created;
  } catch {
    return crypto.randomUUID();
  }
}

function readStoredState() {
  try {
    const raw = localStorage.getItem(HEYDJ_STORAGE_KEY);
    if (!raw) return null;
    return sanitizeState(JSON.parse(raw));
  } catch {
    return null;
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
  const clientIdRef = useRef("");
  const channelRef = useRef(null);
  const endingRef = useRef(false);

  const persist = useCallback((next) => {
    try {
      localStorage.setItem(
        HEYDJ_STORAGE_KEY,
        JSON.stringify({
          nowPlaying: next.nowPlaying,
          queue: next.queue,
          poll: next.poll,
          eventEnded: next.eventEnded,
          heydjEffect: next.heydjEffect,
          leaderboard: next.leaderboard,
          requestLedger: next.requestLedger,
        })
      );
    } catch {
      /* Private mode or a full disk should not break the booth. */
    }
    channelRef.current?.postMessage({
      sourceId: clientIdRef.current,
      payload: next,
    });
  }, []);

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

  const commit = useCallback(
    (next, { audio = false } = {}) => {
      stateRef.current = next;
      setState(next);
      if (hydratedRef.current) persist(next);
      if (audio) syncLocalAudio(next.nowPlaying);
    },
    [persist, syncLocalAudio]
  );

  const applyRemote = useCallback((raw) => {
    const next = sanitizeState(raw);
    const previous = stateRef.current;
    stateRef.current = next;
    setState(next);
    const trackChanged = previous.nowPlaying.track?.id !== next.nowPlaying.track?.id;
    if (!next.nowPlaying.isPlaying || trackChanged) pauseTrack();
  }, []);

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
    const clientId = crypto.randomUUID();
    clientIdRef.current = clientId;
    const nextSessionId = readSessionId();
    sessionIdRef.current = nextSessionId;
    setSessionId(nextSessionId);

    const stored = readStoredState();
    if (stored) {
      stateRef.current = stored;
      setState(stored);
    }

    hydratedRef.current = true;
    setHydrated(true);

    let channel = null;
    try {
      channel = new BroadcastChannel(HEYDJ_CHANNEL);
      channelRef.current = channel;
      channel.onmessage = (event) => {
        if (!event.data || event.data.sourceId === clientId) return;
        applyRemote(event.data.payload);
      };
    } catch {
      channel = null;
    }

    const onStorage = (event) => {
      if (event.key !== HEYDJ_STORAGE_KEY || !event.newValue) return;
      try {
        applyRemote(JSON.parse(event.newValue));
      } catch {
        /* Ignore a partial write from another tab. */
      }
    };

    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      channel?.close();
      if (channelRef.current === channel) channelRef.current = null;
      pauseTrack();
    };
  }, [applyRemote]);

  useEffect(() => {
    if (state.nowPlaying.isPlaying) endingRef.current = false;
  }, [state.nowPlaying.isPlaying, state.nowPlaying.anchorAt, state.nowPlaying.track]);

  useEffect(() => {
    setPreviewEndedHandler((time) => {
      if (!stateRef.current.nowPlaying.isPlaying || endingRef.current) return;
      endingRef.current = true;
      commit(pauseAtEnd(stateRef.current, time), { audio: true });
    });
    return () => setPreviewEndedHandler(null);
  }, [commit]);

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
          commit(pauseAtEnd(stateRef.current, clock.currentTime), { audio: true });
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
        commit(pauseAtEnd(stateRef.current), { audio: true });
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
    commit,
  ]);

  const actions = useMemo(
    () => ({
      requestSong(input) {
        if (!hydratedRef.current) return { ok: false, reason: "hydrating" };
        const outcome = requestSongState(
          stateRef.current,
          sessionIdRef.current,
          input || {},
          catalogRef.current
        );
        if (outcome.state !== stateRef.current) commit(outcome.state);
        return outcome.result;
      },
      toggleUpvote(requestId) {
        if (!hydratedRef.current) return;
        const next = toggleUpvoteState(stateRef.current, sessionIdRef.current, requestId);
        if (next !== stateRef.current) commit(next);
      },
      approveRequest(requestId) {
        if (!hydratedRef.current) return;
        const next = approveRequestState(stateRef.current, requestId);
        if (next !== stateRef.current) commit(next);
      },
      dismissRequest(requestId) {
        if (!hydratedRef.current) return;
        const next = dismissRequestState(stateRef.current, requestId);
        if (next !== stateRef.current) commit(next);
      },
      playSongNow(trackOrId) {
        if (!hydratedRef.current) return;
        const next = playSongNowState(stateRef.current, trackOrId, catalogRef.current);
        if (next !== stateRef.current) commit(next, { audio: true });
      },
      togglePlayPause() {
        if (!hydratedRef.current) return;
        const clock = stateRef.current.nowPlaying.track?.previewUrl ? readPreviewClock() : null;
        const live = clock ? clock.currentTime : getLiveProgress(stateRef.current.nowPlaying);
        const next = togglePlayPauseState(stateRef.current, live);
        if (next !== stateRef.current) commit(next, { audio: true });
      },
      skipNext() {
        if (!hydratedRef.current) return;
        const next = skipNextState(stateRef.current);
        if (next !== stateRef.current) commit(next, { audio: true });
      },
      startPoll(tracks) {
        if (!hydratedRef.current) return { ok: false, reason: "hydrating" };
        const outcome = startPollState(stateRef.current, tracks);
        if (outcome.state !== stateRef.current) commit(outcome.state);
        return outcome.result;
      },
      castPollVote(optionIndex) {
        if (!hydratedRef.current) return { ok: false, reason: "hydrating" };
        const outcome = castPollVoteState(stateRef.current, sessionIdRef.current, optionIndex);
        if (outcome.state !== stateRef.current) commit(outcome.state);
        return outcome.result;
      },
      closePollAndPickWinner() {
        if (!hydratedRef.current) return { ok: false, reason: "hydrating" };
        const outcome = closePollState(stateRef.current);
        if (outcome.state !== stateRef.current) commit(outcome.state, { audio: true });
        return outcome.result;
      },
      endEvent() {
        if (!hydratedRef.current || stateRef.current.eventEnded) return;
        commit({ ...stateRef.current, eventEnded: true });
      },
      resetEvent() {
        if (!hydratedRef.current || !stateRef.current.eventEnded) return;
        commit({ ...stateRef.current, eventEnded: false });
      },
    }),
    [commit]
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
      showHeyDJEffect: Boolean(
        state.heydjEffect?.active &&
          sessionId &&
          state.heydjEffect.sessionIds.includes(sessionId)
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
