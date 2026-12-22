"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { onValue, ref, runTransaction } from "firebase/database";
import { pauseTrack, playTrack, readPreviewClock, setPreviewEndedHandler } from "./audio-player";
import { db } from "./firebase";
import { loadDefaultITunesCatalog, lookupDefaultSongs } from "./itunes-search";
import {
  approveRequest as approveRequestState,
  castPollVote as castPollVoteState,
  closePollAndPickWinner as closePollState,
  createInitialState,
  defaultSongsNeedArtwork,
  dismissRequest as dismissRequestState,
  getLiveProgress,
  pauseAtEnd,
  playSongNow as playSongNowState,
  queueHasOldDefaultSongs,
  replaceOldDefaultSongs,
  requestSong as requestSongState,
  sanitizeState,
  skipNext as skipNextState,
  startPoll as startPollState,
  togglePlayPause as togglePlayPauseState,
  toggleUpvote as toggleUpvoteState,
} from "./heydj-state";

const SESSION_KEY = "heydj_session";
const EVENT_PATH = "events/live";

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

function asList(value) {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];
  return Object.keys(value)
    .sort((left, right) => Number(left) - Number(right))
    .map((key) => value[key]);
}

function fromFirebase(raw) {
  if (!raw || typeof raw !== "object") return createInitialState();
  const queue = asList(raw.queue).map((item) => ({
    ...item,
    upvoterIds: asList(item?.upvoterIds),
    upvotedBySession: asList(item?.upvotedBySession),
  }));
  const options = asList(raw.poll?.options);
  const effect = raw.heydjEffect || raw.activeEffect || {};
  return sanitizeState({
    ...raw,
    queue,
    poll: {
      ...(raw.poll || {}),
      options,
      voterIds: asList(raw.poll?.voterIds),
      votedBySession: asList(raw.poll?.votedBySession),
    },
    heydjEffect: {
      ...effect,
      sessionIds: asList(effect.sessionIds),
    },
    requestLedger: asList(raw.requestLedger),
  });
}

function toFirebase(state) {
  const shared = sanitizeState(state);
  return JSON.parse(
    JSON.stringify({
      nowPlaying: shared.nowPlaying,
      queue: shared.queue,
      poll: shared.poll,
      eventEnded: shared.eventEnded,
      heydjEffect: shared.heydjEffect,
      activeEffect: shared.heydjEffect,
      leaderboard: shared.leaderboard,
      requestLedger: shared.requestLedger,
    })
  );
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
  const endingRef = useRef(false);
  const swappingDefaultsRef = useRef(false);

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

  const applyRemote = useCallback((raw, { audio = false } = {}) => {
    const next = fromFirebase(raw);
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
  }, [syncLocalAudio]);

  const commitRemote = useCallback(
    async (mutator, { audio = false } = {}) => {
      if (!db) {
        console.error("HeyDJ Firebase write skipped because db is not active");
        return { ok: false, reason: "offline" };
      }
      const eventRef = ref(db, EVENT_PATH);
      let outcomeResult = { ok: true };
      try {
        const transaction = await runTransaction(eventRef, (current) => {
          const currentState = current ? fromFirebase(current) : createInitialState();
          const outcome = mutator(currentState);
          if (!outcome) return current;
          outcomeResult = outcome.result || { ok: true };
          if (!outcome.state || outcome.state === currentState) {
            return current || toFirebase(currentState);
          }
          return toFirebase(outcome.state);
        });
        if (transaction.snapshot.exists()) {
          applyRemote(transaction.snapshot.val(), { audio });
        }
        return outcomeResult;
      } catch (error) {
        console.error("HeyDJ Firebase write failed", error);
        return { ok: false, reason: "offline" };
      }
    },
    [applyRemote]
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

    if (!db) {
      console.error("HeyDJ Firebase sync skipped because db is not active");
      if (!hydratedRef.current) {
        hydratedRef.current = true;
        setHydrated(true);
      }
      return () => {
        pauseTrack();
      };
    }

    const eventRef = ref(db, EVENT_PATH);
    const unsubscribe = onValue(
      eventRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          runTransaction(eventRef, (current) => current || toFirebase(createInitialState())).catch((error) => {
            console.error("HeyDJ Firebase write failed", error);
          });
          return;
        }
        const remote = fromFirebase(snapshot.val());
        applyRemote(snapshot.val());
        if (!hydratedRef.current) {
          hydratedRef.current = true;
          setHydrated(true);
        }
        if (
          !swappingDefaultsRef.current &&
          (queueHasOldDefaultSongs(remote.queue) || defaultSongsNeedArtwork(remote.queue))
        ) {
          swappingDefaultsRef.current = true;
          lookupDefaultSongs()
            .then((songs) =>
              commitRemote((current) => ({
                state: replaceOldDefaultSongs(current, songs),
                result: { ok: true },
              }))
            )
            .catch((error) => {
              console.error("HeyDJ Firebase write failed", error);
              return commitRemote((current) => ({
                state: replaceOldDefaultSongs(current),
                result: { ok: true },
              }));
            })
            .finally(() => {
              swappingDefaultsRef.current = false;
            });
        }
      },
      (error) => {
        console.error("HeyDJ Firebase sync failed", error);
        if (!hydratedRef.current) {
          hydratedRef.current = true;
          setHydrated(true);
        }
      }
    );

    return () => {
      unsubscribe();
      pauseTrack();
    };
  }, [applyRemote, commitRemote]);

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
      commitRemote((current) => ({ state: pauseAtEnd(current, time), result: { ok: true } }));
    });
    return () => setPreviewEndedHandler(null);
  }, [commitRemote]);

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
          commitRemote((live) => ({
            state: pauseAtEnd(live, clock.currentTime),
            result: { ok: true },
          }));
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
        commitRemote((live) => ({ state: pauseAtEnd(live, progress), result: { ok: true } }));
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
    commitRemote,
  ]);

  const actions = useMemo(
    () => ({
      requestSong(input) {
        if (!hydratedRef.current) return { ok: false, reason: "hydrating" };
        const outcome = requestSongState(stateRef.current, sessionIdRef.current, input || {}, catalogRef.current);
        if (outcome.state !== stateRef.current) {
          stateRef.current = outcome.state;
          setState(outcome.state);
          commitRemote((current) => requestSongState(current, sessionIdRef.current, input || {}, []));
        }
        return outcome.result;
      },
      toggleUpvote(requestId) {
        if (!hydratedRef.current) return;
        const next = toggleUpvoteState(stateRef.current, sessionIdRef.current, requestId);
        if (next === stateRef.current) return;
        stateRef.current = next;
        setState(next);
        commitRemote((current) => ({
          state: toggleUpvoteState(current, sessionIdRef.current, requestId),
          result: { ok: true },
        }));
      },
      approveRequest(requestId) {
        if (!hydratedRef.current) return;
        const next = approveRequestState(stateRef.current, requestId);
        if (next === stateRef.current) return;
        stateRef.current = next;
        setState(next);
        commitRemote((current) => ({
          state: approveRequestState(current, requestId),
          result: { ok: true },
        }));
      },
      dismissRequest(requestId) {
        if (!hydratedRef.current) return;
        const next = dismissRequestState(stateRef.current, requestId);
        if (next === stateRef.current) return;
        stateRef.current = next;
        setState(next);
        commitRemote((current) => ({
          state: dismissRequestState(current, requestId),
          result: { ok: true },
        }));
      },
      playSongNow(trackOrId) {
        if (!hydratedRef.current) return;
        const next = playSongNowState(stateRef.current, trackOrId, catalogRef.current);
        if (next === stateRef.current) return;
        stateRef.current = next;
        setState(next);
        syncLocalAudio(next.nowPlaying);
        commitRemote((current) => ({
          state: playSongNowState(current, trackOrId, []),
          result: { ok: true },
        }), { audio: true });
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
        commitRemote((current) => ({
          state: togglePlayPauseState(current, live),
          result: { ok: true },
        }), { audio: true });
      },
      skipNext() {
        if (!hydratedRef.current) return;
        const next = skipNextState(stateRef.current);
        if (next === stateRef.current) return;
        stateRef.current = next;
        setState(next);
        syncLocalAudio(next.nowPlaying);
        commitRemote((current) => ({ state: skipNextState(current), result: { ok: true } }), { audio: true });
      },
      startPoll(tracks) {
        if (!hydratedRef.current) return { ok: false, reason: "hydrating" };
        const outcome = startPollState(stateRef.current, tracks);
        if (outcome.state !== stateRef.current) {
          stateRef.current = outcome.state;
          setState(outcome.state);
          commitRemote((current) => startPollState(current, tracks));
        }
        return outcome.result;
      },
      castPollVote(optionIndex) {
        if (!hydratedRef.current) return { ok: false, reason: "hydrating" };
        const outcome = castPollVoteState(stateRef.current, sessionIdRef.current, optionIndex);
        if (outcome.state !== stateRef.current) {
          stateRef.current = outcome.state;
          setState(outcome.state);
          commitRemote((current) => castPollVoteState(current, sessionIdRef.current, optionIndex));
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
          commitRemote((current) => closePollState(current), { audio: true });
        }
        return outcome.result;
      },
      endEvent() {
        if (!hydratedRef.current || stateRef.current.eventEnded) return;
        const next = { ...stateRef.current, eventEnded: true };
        stateRef.current = next;
        setState(next);
        commitRemote((current) => {
          if (current.eventEnded) return { state: current, result: { ok: true } };
          return { state: { ...current, eventEnded: true }, result: { ok: true } };
        });
      },
      resetEvent() {
        if (!hydratedRef.current || !stateRef.current.eventEnded) return;
        const next = { ...stateRef.current, eventEnded: false };
        stateRef.current = next;
        setState(next);
        commitRemote((current) => {
          if (!current.eventEnded) return { state: current, result: { ok: true } };
          return { state: { ...current, eventEnded: false }, result: { ok: true } };
        });
      },
    }),
    [commitRemote, syncLocalAudio]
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
