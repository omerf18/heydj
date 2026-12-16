import {
  approveRequest,
  castPollVote,
  closePollAndPickWinner,
  createInitialState,
  dismissRequest,
  pauseAtEnd,
  playSongNow,
  requestSong,
  sanitizeState,
  skipNext,
  startPoll,
  togglePlayPause,
  toggleUpvote,
} from "@/lib/heydj-state";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function getStore() {
  if (!globalThis.__heydjEvent) {
    globalThis.__heydjEvent = {
      revision: 0,
      state: createInitialState(),
    };
  }
  return globalThis.__heydjEvent;
}

function snapshot(state) {
  const shared = sanitizeState(state);
  return {
    nowPlaying: shared.nowPlaying,
    queue: shared.queue,
    poll: shared.poll,
    eventEnded: shared.eventEnded,
    heydjEffect: shared.heydjEffect,
    activeEffect: shared.heydjEffect,
    leaderboard: shared.leaderboard,
    requestLedger: shared.requestLedger,
  };
}

function json(body, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function asOutcome(state, result = { ok: true }) {
  return { state, result };
}

function applyAction(state, action, sessionId, payload) {
  const input = payload && typeof payload === "object" ? payload : {};
  switch (action) {
    case "requestSong":
      return requestSong(state, sessionId, input, []);
    case "toggleUpvote":
      return asOutcome(toggleUpvote(state, sessionId, input.requestId));
    case "approveRequest":
      return asOutcome(approveRequest(state, input.requestId));
    case "dismissRequest":
      return asOutcome(dismissRequest(state, input.requestId));
    case "playSongNow":
      return asOutcome(playSongNow(state, input.track || input.trackId, []));
    case "togglePlayPause":
      return asOutcome(togglePlayPause(state, Number(input.liveProgress) || 0));
    case "skipNext":
      return asOutcome(skipNext(state));
    case "startPoll":
      return startPoll(state, input.tracks);
    case "castPollVote":
      return castPollVote(state, sessionId, Number(input.optionIndex));
    case "closePollAndPickWinner":
      return closePollAndPickWinner(state);
    case "pauseAtEnd":
      return asOutcome(pauseAtEnd(state, Number(input.atProgress)));
    case "endEvent":
      if (state.eventEnded) return asOutcome(state);
      return asOutcome({ ...state, eventEnded: true });
    case "resetEvent":
      if (!state.eventEnded) return asOutcome(state);
      return asOutcome({ ...state, eventEnded: false });
    default:
      return null;
  }
}

export function GET() {
  const store = getStore();
  return json({ revision: store.revision, state: snapshot(store.state) });
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, reason: "invalid-json" }, 400);
  }

  const action = typeof body?.action === "string" ? body.action : "";
  const sessionId = typeof body?.sessionId === "string" ? body.sessionId : "";
  const store = getStore();
  const outcome = applyAction(store.state, action, sessionId, body?.payload);
  if (!outcome) return json({ ok: false, reason: "unknown-action" }, 400);

  if (outcome.state !== store.state) {
    store.revision += 1;
    store.state = sanitizeState(outcome.state);
  }

  return json({
    revision: store.revision,
    state: snapshot(store.state),
    result: outcome.result || { ok: true },
  });
}
