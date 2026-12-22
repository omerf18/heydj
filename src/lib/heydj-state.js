import { CUSTOM_BPM, CUSTOM_COVER, CUSTOM_DURATION, POLL_QUESTION, toTrack } from "./catalog";

export const SEED_ANCHOR = Date.UTC(2026, 11, 11, 18, 0, 0);

function minutesBefore(minutes) {
  return SEED_ANCHOR - minutes * 60 * 1000;
}

function vinylCover(from, to) {
  return `radial-gradient(circle at 50% 50%, #05020A 0 15%, transparent 16%), linear-gradient(145deg, ${from} 0%, ${to} 46%, #05020A 100%)`;
}

const NOW_PLAYING_SEED = {
  id: "cant-stop-the-feeling",
  title: "Can't Stop the Feeling!",
  artist: "Justin Timberlake",
  coverGradient: vinylCover("#FF5A1F", "#FF0A8C"),
  bpm: 113,
  duration: 236,
};

const OLD_DEFAULT_SONG_IDS = new Set([
  "uptown-funk",
  "september",
  "dont-stop-believin",
  "shut-up-and-dance",
  "sweet-caroline",
]);

const OLD_DEFAULT_SONG_TITLES = new Set([
  "uptown funk",
  "september",
  "don't stop believin'",
  "shut up and dance",
  "sweet caroline",
]);

/** Default queue. iTunes metadata is saved here so the floor matches guest requests. */
export const DEFAULT_SONGS = [
  {
    id: "1515609772",
    title: "חגיגה",
    artist: "Sarit Hadad",
    album: "חגיגה",
    coverUrl:
      "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/b7/7d/c9/b77dc92f-4767-bab2-33c0-71eda44b4187/7290010321001.png/600x600bb.jpg",
    previewUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/90/bd/d0/90bdd092-d11b-2ddf-a725-a840e31deeb3/mzaf_8041183428157680850.plus.aac.p.m4a",
    duration: 253,
    bpm: 128,
    coverGradient: CUSTOM_COVER,
    fallbackTitle: "חגיגה",
    fallbackArtist: "שרית חדד",
  },
  {
    id: "1440769310",
    title: "I Gotta Feeling",
    artist: "Black Eyed Peas",
    album: "THE E.N.D. (THE ENERGY NEVER DIES)",
    coverUrl:
      "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/42/fc/47/42fc4794-3c69-8c00-e528-1c7e92b5ac93/09UMGIM13833.rgb.jpg/600x600bb.jpg",
    previewUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/88/5e/6a/885e6adb-f307-d849-a3e0-47280088b5a4/mzaf_12588254824919596992.plus.aac.p.m4a",
    duration: 289,
    bpm: 128,
    coverGradient: CUSTOM_COVER,
    fallbackTitle: "I Gotta Feeling",
    fallbackArtist: "Black Eyed Peas",
  },
  {
    id: "1333046983",
    title: "בא לשכונה בחור חדש",
    artist: "Axum",
    album: "הכוכב הבא לאירוויזיון 2018 - פרק 20",
    coverUrl:
      "https://is1-ssl.mzstatic.com/image/thumb/Music118/v4/43/fc/0e/43fc0ea1-5f03-8df5-d7a8-5b2c9022b802/cover.jpg/600x600bb.jpg",
    previewUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/8b/4a/29/8b4a295c-05f7-05a3-d6fd-01c2a9304722/mzaf_8454825007552339095.plus.aac.p.m4a",
    duration: 176,
    bpm: 118,
    coverGradient: CUSTOM_COVER,
    fallbackTitle: "בא לשכונה בחור חדש",
    fallbackArtist: "אקסום",
  },
  {
    id: "1447046253",
    title: "הופה",
    artist: "Omer Adam",
    album: "נמס ממך",
    coverUrl:
      "https://is1-ssl.mzstatic.com/image/thumb/Music118/v4/17/b1/52/17b15267-1038-df8a-6e75-27af58d5879a/Untitled.jpg/600x600bb.jpg",
    previewUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/54/93/5d/54935d33-8b4d-6016-37ad-ca3968cc6a76/mzaf_18304288442037387825.plus.aac.p.m4a",
    duration: 183,
    bpm: 124,
    coverGradient: CUSTOM_COVER,
    fallbackTitle: "הופה",
    fallbackArtist: "עומר אדם",
  },
  {
    id: "1368105802",
    title: "I Like It",
    artist: "Cardi B, Bad Bunny & J Balvin",
    album: "Invasion of Privacy",
    coverUrl:
      "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/ca/58/e5/ca58e5e3-acb7-8ca3-6af9-ad63af3b71f1/075679873675.jpg/600x600bb.jpg",
    previewUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/67/82/7c/67827c63-4aa2-7931-9bff-467592cd08dd/mzaf_11836739583341938706.plus.aac.p.m4a",
    duration: 253,
    bpm: 136,
    coverGradient: CUSTOM_COVER,
    fallbackTitle: "I Like It",
    fallbackArtist: "Cardi B, Bad Bunny & J Balvin",
  },
];

const DEFAULT_SONG_STAGGER_MINUTES = [4, 9, 14, 18, 26];

function findCatalogTrack(catalog, { songId, title, artist }) {
  const list = Array.isArray(catalog) ? catalog : [];
  if (songId) {
    const byId = list.find((track) => track.id === songId);
    if (byId) return byId;
  }
  if (!title) return null;
  return list.find((track) => sameText(track.title, title) && sameText(track.artist, artist || "")) || null;
}

function sameText(left, right) {
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}

function isOldDefaultSong(item) {
  if (!item) return false;
  if (OLD_DEFAULT_SONG_IDS.has(String(item.id || ""))) return true;
  return OLD_DEFAULT_SONG_TITLES.has(String(item.title || "").trim().toLowerCase());
}

function defaultSongTrack(song) {
  if (song?.id && song?.title && song?.coverUrl) return song;
  return {
    id: song?.id || `default-${song?.fallbackTitle || "song"}`,
    title: song?.title || song?.fallbackTitle || "",
    artist: song?.artist || song?.fallbackArtist || "",
    album: song?.album || "",
    coverUrl: song?.coverUrl || "",
    previewUrl: song?.previewUrl || "",
    duration: song?.duration,
    bpm: song?.bpm,
    coverGradient: song?.coverGradient || CUSTOM_COVER,
  };
}

function buildDefaultQueue(songs = DEFAULT_SONGS) {
  const list = Array.isArray(songs) && songs.length ? songs : DEFAULT_SONGS;
  return sortQueue(
    list.map((song, index) => {
      const requestedAt = minutesBefore(DEFAULT_SONG_STAGGER_MINUTES[index] || 4 + index * 5);
      return buildRequest(defaultSongTrack(song), {
        upvotes: 1,
        status: "pending",
        dedicationNote: "",
        requestedBy: "",
        createdAt: requestedAt,
        requestedAt,
      });
    })
  );
}

export function queueHasOldDefaultSongs(queue) {
  return (Array.isArray(queue) ? queue : []).some((item) => isOldDefaultSong(item));
}

export function defaultSongsNeedArtwork(queue) {
  const list = Array.isArray(queue) ? queue : [];
  return DEFAULT_SONGS.some((song) => {
    const match = list.find((item) => String(item.id) === String(song.id) || sameText(item.title || "", song.title));
    return match ? !match.coverUrl : false;
  });
}

export function replaceOldDefaultSongs(state, songs = DEFAULT_SONGS) {
  const defaults = buildDefaultQueue(songs);
  const keptQueue = (state.queue || []).filter((item) => !isOldDefaultSong(item));
  const nextQueue = [...keptQueue];

  for (const song of defaults) {
    const exists = nextQueue.some(
      (item) => String(item.id) === String(song.id) || (sameText(item.title || "", song.title) && sameText(item.artist || "", song.artist))
    );
    if (!exists) nextQueue.push(song);
    else {
      const index = nextQueue.findIndex(
        (item) => String(item.id) === String(song.id) || (sameText(item.title || "", song.title) && sameText(item.artist || "", song.artist))
      );
      if (index !== -1 && !nextQueue[index].coverUrl && song.coverUrl) {
        nextQueue[index] = { ...nextQueue[index], ...song, upvotes: nextQueue[index].upvotes, status: nextQueue[index].status };
      }
    }
  }

  const keptLedger = (state.requestLedger || []).filter((item) => !isOldDefaultSong(item));
  const nextLedger = [...keptLedger];
  for (const song of defaults) {
    if (!nextLedger.some((item) => String(item.id) === String(song.id))) {
      const entry = ledgerEntryFromRequest(song);
      if (entry) nextLedger.push(entry);
    }
  }

  return {
    ...state,
    queue: sortQueue(nextQueue),
    requestLedger: nextLedger,
  };
}

export function sortQueue(queue) {
  return [...queue].sort((left, right) => {
    const rightRequestedAt = Number(right.requestedAt) || Number(right.createdAt) || 0;
    const leftRequestedAt = Number(left.requestedAt) || Number(left.createdAt) || 0;
    return rightRequestedAt - leftRequestedAt;
  });
}

const IDLE_EFFECT = { active: false, sessionIds: [], trackId: null };

function sessionList(...sources) {
  const ids = [];
  for (const source of sources) {
    if (!Array.isArray(source)) continue;
    for (const id of source) {
      if (typeof id === "string" && id && !ids.includes(id)) ids.push(id);
    }
  }
  return ids;
}

function effectForSessions(sessionIds, trackId) {
  const ids = [...new Set(sessionList(sessionIds))];
  if (!ids.length || trackId == null || trackId === "") return { ...IDLE_EFFECT };
  return { active: true, sessionIds: ids, trackId };
}

function effectAfterTrackChange(state, nextTrackId) {
  const effect = state.heydjEffect;
  if (!effect?.active || effect.trackId !== nextTrackId) return { ...IDLE_EFFECT };
  return {
    active: true,
    sessionIds: sessionList(effect.sessionIds),
    trackId: effect.trackId,
  };
}

function buildRequest(track, extras) {
  const normalized = toTrack(track);
  const upvoterIds = sessionList(extras.upvoterIds, extras.upvotedBySession);
  return {
    ...normalized,
    upvotes: extras.upvotes,
    upvotedBySession: upvoterIds,
    upvoterIds,
    status: extras.status,
    dedicationNote: extras.dedicationNote || "",
    requestedBy: extras.requestedBy || "",
    createdAt: extras.createdAt,
    requestedAt: extras.requestedAt || extras.createdAt,
  };
}

export function createInitialState() {
  const queue = buildDefaultQueue();

  return {
    nowPlaying: {
      track: toTrack(NOW_PLAYING_SEED),
      isPlaying: false,
      progress: 42,
      anchorAt: SEED_ANCHOR,
    },
    queue,
    poll: {
      isActive: false,
      question: POLL_QUESTION,
      options: [],
      winnerTrack: null,
      votedBySession: [],
      voterIds: [],
    },
    eventEnded: false,
    heydjEffect: { ...IDLE_EFFECT },
    leaderboard: {},
    requestLedger: queue.map((item) => ledgerEntryFromRequest(item)),
  };
}

const PLAYED_REQUEST_POINTS = 3;

function awardPlayedPoints(leaderboard, name) {
  const board = sanitizeLeaderboard(leaderboard);
  const key = String(name || "").trim();
  if (!key) return board;
  board[key] = (board[key] || 0) + PLAYED_REQUEST_POINTS;
  return board;
}

function ledgerEntryFromRequest(item, played = false) {
  const track = toTrack(item);
  if (!track) return null;
  return {
    ...track,
    requestedBy: typeof item.requestedBy === "string" ? item.requestedBy : "",
    upvotes: Math.max(0, Number(item.upvotes) || 0),
    played: Boolean(played),
  };
}

function syncLedgerVotes(ledger, requestId, upvotes) {
  const id = String(requestId || "");
  return (Array.isArray(ledger) ? ledger : []).map((entry) =>
    entry.id === id ? { ...entry, upvotes: Math.max(0, upvotes) } : entry
  );
}

function markLedgerPlayed(ledger, requestId) {
  const id = String(requestId || "");
  if (!id) return Array.isArray(ledger) ? ledger : [];
  return (Array.isArray(ledger) ? ledger : []).map((entry) =>
    entry.id === id ? { ...entry, played: true } : entry
  );
}

function sanitizeLeaderboard(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const board = {};
  for (const [name, points] of Object.entries(value)) {
    const key = name.trim();
    const score = Math.max(0, Number(points) || 0);
    if (key && score > 0) board[key] = score;
  }
  return board;
}

export function getLiveProgress(nowPlaying, now = Date.now()) {
  if (!nowPlaying?.track) return 0;
  const duration = nowPlaying.track.duration;
  const base = Math.max(0, Number(nowPlaying.progress) || 0);
  if (!nowPlaying.isPlaying) return Math.min(base, duration);
  const elapsed = Math.max(0, (now - nowPlaying.anchorAt) / 1000);
  return Math.min(base + elapsed, duration);
}

function findQueueMatch(queue, { songId, title, artist }) {
  if (songId) {
    const byId = queue.find((item) => item.id === songId);
    if (byId) return byId;
  }
  if (!title) return null;
  return (
    queue.find((item) => sameText(item.title, title) && sameText(item.artist, artist || "")) ||
    null
  );
}

function externalTrack(input, title, artist) {
  const hasMedia = Boolean(input.coverUrl || input.previewUrl || input.album);
  const hasSongId = Boolean(input.songId);
  if (!title || !artist || (!hasMedia && !hasSongId)) return null;
  return {
    id: input.songId || `custom-${crypto.randomUUID()}`,
    title,
    artist,
    album: input.album,
    coverUrl: input.coverUrl,
    coverGradient: input.coverGradient || CUSTOM_COVER,
    previewUrl: input.previewUrl,
    bpm: input.bpm,
    duration: input.duration,
  };
}

export function requestSong(state, sessionId, input, catalog) {
  const title = (input.title || "").trim();
  const artist = (input.artist || "").trim();
  const dedicationNote = typeof input.dedicationNote === "string" ? input.dedicationNote.trim() : "";
  const requestedBy = typeof input.requestedBy === "string" ? input.requestedBy.trim() : "";
  const catalogTrack = findCatalogTrack(catalog, { songId: input.songId, title, artist });
  const incoming = catalogTrack || externalTrack(input, title, artist);

  const existing = findQueueMatch(state.queue, {
    songId: incoming?.id || input.songId,
    title: incoming?.title || title,
    artist: incoming?.artist || artist,
  });

  if (existing) {
    return { state, result: { ok: false, reason: "duplicate", request: existing } };
  }

  if (!incoming && (!title || !artist)) {
    return { state, result: { ok: false, reason: "empty" } };
  }

  const track = incoming || {
    id: `custom-${crypto.randomUUID()}`,
    title,
    artist,
    coverGradient: CUSTOM_COVER,
    bpm: CUSTOM_BPM,
    duration: CUSTOM_DURATION,
  };

  const voters = typeof sessionId === "string" && sessionId ? [sessionId] : [];
  const requestedAt = Date.now();
  const request = buildRequest(track, {
    upvotes: voters.length,
    upvotedBySession: voters,
    upvoterIds: voters,
    status: "pending",
    dedicationNote,
    requestedBy,
    createdAt: requestedAt,
    requestedAt,
  });

  return {
    state: {
      ...state,
      queue: sortQueue([request, ...state.queue]),
      requestLedger: [...(state.requestLedger || []), ledgerEntryFromRequest(request)].filter(Boolean),
    },
    result: { ok: true, request },
  };
}

export function toggleUpvote(state, sessionId, requestId) {
  const index = state.queue.findIndex((item) => item.id === requestId);
  if (index === -1 || !sessionId) return state;

  const current = state.queue[index];
  const upvoterIds = sessionList(current.upvoterIds, current.upvotedBySession);
  const already = upvoterIds.includes(sessionId);
  const nextVoters = already ? upvoterIds.filter((id) => id !== sessionId) : [...upvoterIds, sessionId];
  const upvotes = Math.max(0, current.upvotes + (already ? -1 : 1));
  const queue = state.queue.map((item, itemIndex) =>
    itemIndex === index
      ? { ...item, upvotes, upvotedBySession: nextVoters, upvoterIds: nextVoters }
      : item
  );

  return {
    ...state,
    queue: sortQueue(queue),
    requestLedger: syncLedgerVotes(state.requestLedger, requestId, upvotes),
  };
}

export function approveRequest(state, requestId) {
  const exists = state.queue.some((item) => item.id === requestId);
  if (!exists) return state;
  return {
    ...state,
    queue: state.queue.map((item) =>
      item.id === requestId ? { ...item, status: "approved" } : item
    ),
  };
}

export function dismissRequest(state, requestId) {
  if (!state.queue.some((item) => item.id === requestId)) return state;
  return {
    ...state,
    queue: state.queue.filter((item) => item.id !== requestId),
  };
}

export function resolveTrack(state, trackOrId, catalog) {
  if (!trackOrId) return null;
  if (typeof trackOrId === "string") {
    return (
      state.queue.find((item) => item.id === trackOrId) ||
      findCatalogTrack(catalog, { songId: trackOrId }) ||
      (state.nowPlaying.track?.id === trackOrId ? state.nowPlaying.track : null) ||
      state.poll.options.find((option) => option.track?.id === trackOrId)?.track ||
      (state.poll.winnerTrack?.id === trackOrId ? state.poll.winnerTrack : null)
    );
  }
  return trackOrId;
}

export function playSongNow(state, trackOrId, catalog) {
  const resolved = resolveTrack(state, trackOrId, catalog);
  const track = toTrack(resolved);
  if (!track) return state;
  const queueItem = findQueueMatch(state.queue, {
    songId: track.id,
    title: track.title,
    artist: track.artist,
  });
  const upvoterIds = sessionList(queueItem?.upvoterIds, queueItem?.upvotedBySession);
  const sameTrack = state.nowPlaying.track?.id === track.id;
  const kept =
    sameTrack && state.heydjEffect?.active && state.heydjEffect.trackId === track.id
      ? sessionList(state.heydjEffect.sessionIds)
      : [];
  const heydjEffect = sameTrack
    ? effectForSessions([...kept, ...upvoterIds], track.id)
    : upvoterIds.length
      ? effectForSessions(upvoterIds, track.id)
      : { ...IDLE_EFFECT };

  return {
    ...state,
    nowPlaying: {
      track,
      isPlaying: true,
      progress: 0,
      anchorAt: Date.now(),
    },
    heydjEffect,
    requestLedger: queueItem ? markLedgerPlayed(state.requestLedger, queueItem.id) : state.requestLedger,
  };
}

export function togglePlayPause(state, liveProgress) {
  if (!state.nowPlaying.track) return state;
  const progress = Math.min(
    Math.max(0, liveProgress),
    state.nowPlaying.track.duration
  );
  return {
    ...state,
    nowPlaying: {
      ...state.nowPlaying,
      isPlaying: !state.nowPlaying.isPlaying,
      progress,
      anchorAt: Date.now(),
    },
  };
}

export function skipNext(state) {
  const winner = state.poll.winnerTrack;
  const winnerId = winner ? toTrack(winner)?.id : null;
  const playingWinner = Boolean(winnerId) && state.nowPlaying.track?.id === winnerId;
  const next = playingWinner ? state.queue[0] : winner || state.queue[0];
  const track = toTrack(next);
  if (!track) {
    if (!playingWinner) return state;
    return { ...state, poll: { ...state.poll, winnerTrack: null } };
  }

  return {
    ...state,
    queue: state.queue.filter((item) => item.id !== track.id),
    poll: winner ? { ...state.poll, winnerTrack: null } : state.poll,
    nowPlaying: {
      track,
      isPlaying: true,
      progress: 0,
      anchorAt: Date.now(),
    },
    heydjEffect: effectAfterTrackChange(state, track.id),
  };
}

export function startPoll(state, tracks) {
  const list = Array.isArray(tracks) ? tracks.filter(Boolean) : [];
  if (list.length < 2 || list.length > 4) {
    return { state, result: { ok: false, reason: "need-options" } };
  }

  const normalized = list.map((track) => toTrack(track));
  if (normalized.some((track) => !track?.id)) {
    return { state, result: { ok: false, reason: "invalid-track" } };
  }

  const ids = new Set(normalized.map((track) => track.id));
  if (ids.size !== normalized.length) {
    return { state, result: { ok: false, reason: "duplicate-option" } };
  }

  return {
    state: {
      ...state,
      poll: {
        isActive: true,
        question: POLL_QUESTION,
        options: normalized.map((track) => ({ track, votes: 0 })),
        winnerTrack: null,
        votedBySession: [],
        voterIds: [],
      },
    },
    result: { ok: true },
  };
}

export function castPollVote(state, sessionId, optionIndex) {
  if (!state.poll.isActive) {
    return { state, result: { ok: false, reason: "inactive" } };
  }
  const voterIds = sessionList(state.poll.voterIds, state.poll.votedBySession);
  if (!sessionId || voterIds.includes(sessionId)) {
    return { state, result: { ok: false, reason: "already-voted" } };
  }
  if (optionIndex < 0 || optionIndex >= state.poll.options.length) {
    return { state, result: { ok: false, reason: "invalid-option" } };
  }

  const options = state.poll.options.map((option, index) =>
    index === optionIndex ? { ...option, votes: option.votes + 1 } : option
  );

  return {
    state: {
      ...state,
      poll: {
        ...state.poll,
        options,
        votedBySession: [...voterIds, sessionId],
        voterIds: [...voterIds, sessionId],
      },
    },
    result: { ok: true },
  };
}

export function closePollAndPickWinner(state) {
  if (!state.poll.isActive || !state.poll.options.length) {
    return { state, result: { ok: false, reason: "empty" } };
  }

  let winner = state.poll.options[0];
  for (const option of state.poll.options) {
    if (option.votes > winner.votes) winner = option;
  }

  const winnerTrack = toTrack(winner.track);
  if (!winnerTrack) {
    return { state, result: { ok: false, reason: "invalid-track" } };
  }

  const voterIds = sessionList(state.poll.voterIds, state.poll.votedBySession);
  const queued = findQueueMatch(state.queue, {
    songId: winnerTrack.id,
    title: winnerTrack.title,
    artist: winnerTrack.artist,
  });
  const queue = queued ? state.queue.filter((item) => item.id !== queued.id) : state.queue;
  const leaderboard = queued?.requestedBy
    ? awardPlayedPoints(state.leaderboard, queued.requestedBy)
    : sanitizeLeaderboard(state.leaderboard);

  return {
    state: {
      ...state,
      nowPlaying: {
        track: winnerTrack,
        isPlaying: true,
        progress: 0,
        anchorAt: Date.now(),
      },
      queue,
      poll: {
        ...state.poll,
        isActive: false,
        winnerTrack,
        votedBySession: voterIds,
        voterIds,
      },
      heydjEffect: effectForSessions(voterIds, winnerTrack.id),
      leaderboard,
      requestLedger: queued ? markLedgerPlayed(state.requestLedger, queued.id) : state.requestLedger,
    },
    result: { ok: true, winnerTrack },
  };
}

export function pauseAtEnd(state, atProgress) {
  if (!state.nowPlaying.track || !state.nowPlaying.isPlaying) return state;
  const fallback = state.nowPlaying.track.duration;
  const progress = Number.isFinite(atProgress) ? Math.max(0, atProgress) : fallback;
  return {
    ...state,
    nowPlaying: {
      ...state.nowPlaying,
      isPlaying: false,
      progress,
      anchorAt: Date.now(),
    },
  };
}

function asTrack(value) {
  if (!value || (typeof value.id !== "string" && typeof value.id !== "number") || typeof value.title !== "string") {
    return null;
  }
  return toTrack({
    id: value.id,
    title: value.title,
    artist: value.artist,
    album: value.album,
    coverUrl: value.coverUrl,
    coverGradient: value.coverGradient,
    previewUrl: value.previewUrl,
    bpm: value.bpm,
    duration: value.duration,
  });
}

export function sanitizeState(raw) {
  const fallback = createInitialState();
  if (!raw || typeof raw !== "object") return fallback;

  const queue = Array.isArray(raw.queue)
    ? sortQueue(
        raw.queue
          .map((item) => {
            const track = asTrack(item);
            if (!track) return null;
            const upvoterIds = sessionList(item.upvoterIds, item.upvotedBySession);
            return {
              ...track,
              upvotes: Math.max(0, Number(item.upvotes) || 0),
              upvotedBySession: upvoterIds,
              upvoterIds,
              status: item.status === "approved" ? "approved" : "pending",
              dedicationNote: typeof item.dedicationNote === "string" ? item.dedicationNote : "",
              requestedBy: typeof item.requestedBy === "string" ? item.requestedBy : "",
              createdAt: Number(item.createdAt) || 0,
              requestedAt: Number(item.requestedAt) || Number(item.createdAt) || 0,
            };
          })
          .filter(Boolean)
      )
    : fallback.queue;

  const options = Array.isArray(raw.poll?.options)
    ? raw.poll.options
        .map((option) => {
          const track = asTrack(option?.track);
          if (!track) return null;
          return { track, votes: Math.max(0, Number(option.votes) || 0) };
        })
        .filter(Boolean)
    : [];

  const track = asTrack(raw.nowPlaying?.track) || fallback.nowPlaying.track;
  const voterIds = sessionList(raw.poll?.voterIds, raw.poll?.votedBySession);
  const effectIds = sessionList(raw.heydjEffect?.sessionIds);
  const effectTrackId =
    typeof raw.heydjEffect?.trackId === "string" || typeof raw.heydjEffect?.trackId === "number"
      ? raw.heydjEffect.trackId
      : null;
  const effectStillCurrent =
    Boolean(raw.heydjEffect?.active) && effectIds.length > 0 && effectTrackId === track?.id;

  return {
    nowPlaying: {
      track,
      isPlaying: Boolean(raw.nowPlaying?.isPlaying),
      progress: Math.max(0, Number(raw.nowPlaying?.progress) || 0),
      anchorAt: Number(raw.nowPlaying?.anchorAt) || fallback.nowPlaying.anchorAt,
    },
    queue,
    poll: {
      isActive: Boolean(raw.poll?.isActive) && options.length >= 2 && options.length <= 4,
      question: POLL_QUESTION,
      options,
      winnerTrack: asTrack(raw.poll?.winnerTrack),
      votedBySession: voterIds,
      voterIds,
    },
    eventEnded: Boolean(raw.eventEnded),
    heydjEffect: effectStillCurrent
      ? { active: true, sessionIds: effectIds, trackId: effectTrackId }
      : { ...IDLE_EFFECT },
    leaderboard: sanitizeLeaderboard(raw.leaderboard),
    requestLedger: sanitizeRequestLedger(raw.requestLedger, queue),
  };
}

function sanitizeRequestLedger(rawLedger, queue) {
  const entries = [];
  const seen = new Set();
  const list = Array.isArray(rawLedger) ? rawLedger : [];
  for (const item of list) {
    const entry = ledgerEntryFromRequest(item, Boolean(item?.played));
    if (!entry || seen.has(entry.id)) continue;
    seen.add(entry.id);
    entries.push(entry);
  }
  for (const item of queue) {
    const existing = entries.find((entry) => entry.id === item.id);
    if (existing) {
      existing.upvotes = item.upvotes;
      existing.requestedBy = item.requestedBy || existing.requestedBy;
      existing.title = item.title;
      existing.artist = item.artist;
      existing.album = item.album;
      existing.coverUrl = item.coverUrl;
      existing.coverGradient = item.coverGradient;
    } else {
      const entry = ledgerEntryFromRequest(item);
      if (entry) entries.push(entry);
    }
  }
  return entries;
}

export function buildEventResults(state) {
  const songs = Array.isArray(state?.requestLedger) ? state.requestLedger : [];
  let mostLiked = null;
  for (const song of songs) {
    if (!mostLiked || song.upvotes > mostLiked.upvotes) mostLiked = song;
  }

  const byGuest = new Map();
  for (const song of songs) {
    const name = (song.requestedBy || "").trim();
    if (!name) continue;
    const current = byGuest.get(name) || { name, likes: 0, played: 0 };
    current.likes += Math.max(0, Number(song.upvotes) || 0);
    if (song.played) current.played += 1;
    byGuest.set(name, current);
  }

  const guests = [...byGuest.values()]
    .map((guest) => ({
      ...guest,
      likePoints: guest.likes,
      playPoints: guest.played * 3,
      score: guest.likes + guest.played * 3,
    }))
    .sort(
      (left, right) =>
        right.score - left.score || right.playPoints - left.playPoints || left.name.localeCompare(right.name)
    );

  return { mostLiked, king: guests[0] || null };
}
