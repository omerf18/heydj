"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AudioLines, Check, Heart, Minimize2, Search, X } from "lucide-react";
import { ArtistAlbum, CoverArt } from "@/lib/cover-art";
import { ICON_STROKE, ui } from "@/lib/design";
import { readGuestName } from "@/lib/guest";
import { HeyDJEffect } from "@/components/HeyDJEffect";
import { RequestCelebration } from "@/components/RequestCelebration";
import { leadingVoteCount, PollOptionCard } from "@/components/PollOptionCard";
import { useHeyDJ } from "@/lib/heydj-store";
import { useSongSearch } from "@/lib/itunes-search";

const REQUEST_TOAST_MESSAGES = [
  "Queued up!",
  "Good vibes sent!",
  "You got taste!",
  "Banger alert!",
  "Great pick!",
];
const CELEBRATION_MS = 4000;
const CELEBRATION_FADE_MS = 450;
const CONFETTI_MS = 4500;
const HIGHLIGHT_MS = 4000;
const HIGHLIGHT_FADE_MS = 400;
const TOAST_INDEX_KEY = "heydj_request_toast_index";
const BURST_MS = 600;
const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-turquoise";

function Equalizer() {
  return (
    <div className="flex h-8 items-end gap-1" aria-hidden="true">
      <span className="eq-bar h-full w-1 rounded-full bg-neon-turquoise" />
      <span className="eq-bar h-full w-1 rounded-full bg-neon-turquoise" />
      <span className="eq-bar h-full w-1 rounded-full bg-neon-turquoise" />
      <span className="eq-bar h-full w-1 rounded-full bg-neon-turquoise" />
    </div>
  );
}

function sameSong(item, { id, title, artist }) {
  if (id && item.id === id) return true;
  const nextTitle = (title || "").trim().toLowerCase();
  const nextArtist = (artist || "").trim().toLowerCase();
  if (!nextTitle || !nextArtist) return false;
  return item.title.trim().toLowerCase() === nextTitle && item.artist.trim().toLowerCase() === nextArtist;
}

function gridClass() {
  return "grid-cols-2";
}

function nextRequestToastMessage() {
  let index = 0;
  try {
    index = Number(sessionStorage.getItem(TOAST_INDEX_KEY) || 0);
  } catch {
    index = 0;
  }
  const safeIndex = Number.isFinite(index) ? index : 0;
  const message = REQUEST_TOAST_MESSAGES[safeIndex % REQUEST_TOAST_MESSAGES.length];
  try {
    sessionStorage.setItem(
      TOAST_INDEX_KEY,
      String((safeIndex + 1) % REQUEST_TOAST_MESSAGES.length)
    );
  } catch {
    /* Private mode can still show this request's toast. */
  }
  return message;
}

function HeartLike({ item, liked, disabled, onToggle }) {
  const [popKey, setPopKey] = useState(0);
  const [plusOne, setPlusOne] = useState(false);
  const plusTimer = useRef(null);

  useEffect(() => {
    return () => {
      if (plusTimer.current) window.clearTimeout(plusTimer.current);
    };
  }, []);

  function handleClick() {
    const liking = !liked;
    onToggle();
    if (!liking) return;
    setPopKey((current) => current + 1);
    setPlusOne(true);
    if (plusTimer.current) window.clearTimeout(plusTimer.current);
    plusTimer.current = window.setTimeout(() => setPlusOne(false), BURST_MS);
  }

  return (
    <button
      type="button"
      data-ripple="pink"
      data-heart-like=""
      className={`relative mt-0.5 inline-flex shrink-0 scroll-mb-28 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-extrabold ${
        liked
          ? "border-neon-pink bg-surface text-neon-pink shadow-[0_0_12px_rgba(255,10,140,0.35)]"
          : "border-divider bg-transparent text-secondary"
      } ${focusRing}`}
      aria-pressed={liked}
      aria-label={`${liked ? "Unlike" : "Like"} ${item.title}`}
      disabled={disabled}
      onClick={handleClick}
    >
      <Heart
        key={popKey}
        size={16}
        strokeWidth={ICON_STROKE}
        fill={liked ? "#FF0A8C" : "none"}
        color={liked ? "#FF0A8C" : "#A99BCB"}
        className={liked && popKey > 0 ? "heart-pop" : ""}
        aria-hidden="true"
      />
      <span className={liked ? "text-neon-pink" : "text-secondary"}>{item.upvotes}</span>
      {plusOne ? (
        <span className="like-plus pointer-events-none absolute -top-1 left-1/2 rounded-full border border-neon-pink bg-surface px-1.5 py-0.5 text-[10px] font-extrabold text-neon-pink">
          +1
        </span>
      ) : null}
    </button>
  );
}

export default function PartyPage() {
  const router = useRouter();
  const {
    queue,
    nowPlaying,
    poll,
    eventEnded,
    hydrated,
    hasUpvoted,
    hasVotedInPoll,
    showHeyDJEffect,
    requestSong,
    toggleUpvote,
    castPollVote,
  } = useHeyDJ();

  const [guestName, setGuestName] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [dedicationNote, setDedicationNote] = useState("");
  const [celebrationVisible, setCelebrationVisible] = useState(false);
  const [celebrationLeaving, setCelebrationLeaving] = useState(false);
  const [toastMessage, setToastMessage] = useState(REQUEST_TOAST_MESSAGES[0]);
  const [highlightedSongId, setHighlightedSongId] = useState("");
  const [highlightLeaving, setHighlightLeaving] = useState(false);
  const [pollHidden, setPollHidden] = useState(false);
  const [voteBurst, setVoteBurst] = useState(null);
  const [votedIndex, setVotedIndex] = useState(null);
  const [requestFlash, setRequestFlash] = useState(false);
  const searchRef = useRef(null);
  const requestButtonRef = useRef(null);
  const toastTimer = useRef(null);
  const celebrationFadeTimer = useRef(null);
  const burstTimer = useRef(null);
  const highlightTimer = useRef(null);
  const highlightFadeTimer = useRef(null);

  const trimmedQuery = query.trim();
  const { songs: remoteSongs, message: searchMessage, searching } = useSongSearch(query);
  const results = trimmedQuery ? remoteSongs : [];
  const selectedInQueue = selected ? queue.some((item) => sameSong(item, selected)) : false;
  const canSubmit = hydrated && Boolean(selected) && !selectedInQueue;
  const totalVotes = poll.options.reduce((sum, option) => sum + option.votes, 0);
  const leadVotes = leadingVoteCount(poll.options);
  const showPoll = poll.isActive && !pollHidden;
  const pollKey = poll.options.map((option) => option.track.id).join("|");

  useEffect(() => {
    if (!hydrated) return;
    if (eventEnded) {
      router.replace("/end");
      return;
    }
    const name = readGuestName();
    if (!name) {
      router.replace("/");
      return;
    }
    setGuestName(name);
  }, [eventEnded, hydrated, router]);

  useEffect(() => {
    setPollHidden(false);
    setVotedIndex(null);
    setVoteBurst(null);
  }, [pollKey, poll.isActive]);

  useEffect(() => {
    if (!drawerOpen && !showPoll && !showHeyDJEffect) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = window.requestAnimationFrame(() => {
      if (drawerOpen) searchRef.current?.focus();
    });
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      if (drawerOpen) setDrawerOpen(false);
      else if (showPoll) setPollHidden(true);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen, showPoll, showHeyDJEffect]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      if (celebrationFadeTimer.current) window.clearTimeout(celebrationFadeTimer.current);
      if (burstTimer.current) window.clearTimeout(burstTimer.current);
      if (highlightTimer.current) window.clearTimeout(highlightTimer.current);
      if (highlightFadeTimer.current) window.clearTimeout(highlightFadeTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!highlightedSongId || drawerOpen) return undefined;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(`guest-song-${highlightedSongId}`)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [highlightedSongId, queue, drawerOpen]);

  const drawerWasOpen = useRef(false);
  useEffect(() => {
    if (drawerWasOpen.current && !drawerOpen) requestButtonRef.current?.focus();
    drawerWasOpen.current = drawerOpen;
  }, [drawerOpen]);

  function resetComposer() {
    setQuery("");
    setSelected(null);
    setDedicationNote("");
  }

  function closeDrawer() {
    setDrawerOpen(false);
    resetComposer();
  }

  function showToast() {
    setToastMessage(nextRequestToastMessage());
    setCelebrationVisible(true);
    setCelebrationLeaving(false);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    if (celebrationFadeTimer.current) window.clearTimeout(celebrationFadeTimer.current);
    celebrationFadeTimer.current = window.setTimeout(() => {
      setCelebrationLeaving(true);
    }, CELEBRATION_MS - CELEBRATION_FADE_MS);
    toastTimer.current = window.setTimeout(() => {
      setCelebrationVisible(false);
      setCelebrationLeaving(false);
    }, CONFETTI_MS);
  }

  function highlightRequestedSong(songId) {
    if (!songId) return;
    setHighlightedSongId(String(songId));
    setHighlightLeaving(false);
    if (highlightTimer.current) window.clearTimeout(highlightTimer.current);
    if (highlightFadeTimer.current) window.clearTimeout(highlightFadeTimer.current);
    highlightTimer.current = window.setTimeout(() => {
      setHighlightLeaving(true);
      highlightFadeTimer.current = window.setTimeout(() => {
        setHighlightedSongId("");
        setHighlightLeaving(false);
      }, HIGHLIGHT_FADE_MS);
    }, HIGHLIGHT_MS);
  }

  function finishRequest(result) {
    if (!result?.ok) return;
    const songId = result.request?.id;
    navigator.vibrate?.(30);
    showToast();
    highlightRequestedSong(songId);
    setRequestFlash(true);
    if (burstTimer.current) window.clearTimeout(burstTimer.current);
    burstTimer.current = window.setTimeout(() => {
      setRequestFlash(false);
      closeDrawer();
    }, BURST_MS);
  }

  function submitRequest(event) {
    event.preventDefault();
    if (!canSubmit || !selected) return;
    finishRequest(
      requestSong({
        songId: selected.id,
        title: selected.title,
        artist: selected.artist,
        album: selected.album,
        coverUrl: selected.coverUrl,
        coverGradient: selected.coverGradient,
        previewUrl: selected.previewUrl,
        duration: selected.duration,
        bpm: selected.bpm,
        requestedBy: guestName,
        dedicationNote,
      })
    );
  }

  function voteFor(index) {
    const result = castPollVote(index);
    if (!result?.ok) return;
    setVotedIndex(index);
    setVoteBurst(index);
    if (burstTimer.current) window.clearTimeout(burstTimer.current);
    burstTimer.current = window.setTimeout(() => {
      setVoteBurst(null);
    }, BURST_MS);
  }

  if (!guestName) {
    return <main className={ui.page} />;
  }

  return (
    <main className={`${ui.page} pb-32`}>
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-5">
        <header>
          <h1 className={`${ui.display} ${ui.heroGlow} w-fit rounded-2xl text-3xl leading-none font-extrabold tracking-tight sm:text-4xl`}>
            <span className="text-neon-turquoise">Hey</span>
            <span className="text-neon-pink">DJ!</span>
          </h1>
          <p className="mt-2 text-sm font-semibold text-secondary">Noa & Omer&apos;s Wedding</p>
          <p className="text-sm font-bold text-primary">{guestName}</p>
        </header>

        <section
          className={`${ui.heroGlow} rounded-2xl border border-neon-turquoise bg-surface p-4`}
          aria-labelledby="now-playing-title"
        >
          <div className="mb-3 flex items-center gap-2 text-neon-turquoise">
            <AudioLines size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
            <h2 id="now-playing-title" className="text-xs font-bold tracking-wide">
              Now Playing
            </h2>
          </div>
          {nowPlaying.track ? (
            <div className="flex items-center gap-3">
              <CoverArt
                gradient={nowPlaying.track.coverGradient}
                coverUrl={nowPlaying.track.coverUrl}
                title={nowPlaying.track.title}
                className="h-16 w-16"
              />
              <div className="min-w-0 flex-1">
                <p className="text-lg leading-tight font-bold text-primary">{nowPlaying.track.title}</p>
                <ArtistAlbum artist={nowPlaying.track.artist} album={nowPlaying.track.album} />
              </div>
              {nowPlaying.isPlaying ? <Equalizer /> : null}
            </div>
          ) : (
            <p className="text-sm font-semibold text-secondary">The booth is quiet. Ask the DJ to load a track.</p>
          )}
        </section>

        {poll.isActive && pollHidden ? (
          <button
            type="button"
            className={`rounded-2xl border border-divider bg-surface p-4 text-left ${focusRing}`}
            onClick={() => setPollHidden(false)}
          >
            <p className="font-bold text-primary">The DJ poll is still live.</p>
            <p className="mt-1 text-sm font-semibold text-secondary">
              {hasVotedInPoll ? "Open the poll to watch the live vote." : "Open the poll and tap the song you want next."}
            </p>
          </button>
        ) : null}

        <section aria-labelledby="queue-title">
          <h2 id="queue-title" className="mb-3 text-base font-bold text-primary">
            Guest Requests
          </h2>
          {queue.length === 0 ? (
            <p className={`${ui.surface} rounded-2xl px-4 py-6 text-sm font-semibold text-secondary`}>
              The dance floor is open. Request the first song.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {queue.map((item, index) => {
                const upvoted = hasUpvoted(item.id);
                const highlighted = String(item.id) === highlightedSongId;
                return (
                  <li
                    key={item.id}
                    id={`guest-song-${item.id}`}
                    data-song-card=""
                    data-ripple="default"
                    className={`flex scroll-mt-6 scroll-mb-28 items-start gap-3 rounded-2xl border p-3 ${
                      highlighted
                        ? `song-request-highlight ${highlightLeaving ? "song-request-highlight-leave" : ""}`
                        : `border-divider ${index % 2 === 0 ? "bg-surface" : "bg-elevated"}`
                    }`}
                  >
                    <CoverArt
                      gradient={item.coverGradient}
                      coverUrl={item.coverUrl}
                      title={item.title}
                      className="h-14 w-14"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="leading-tight font-bold text-primary">{item.title}</p>
                      <ArtistAlbum artist={item.artist} album={item.album} />
                      {item.requestedBy ? (
                        <p className="mt-1 text-sm font-semibold text-secondary">Requested by {item.requestedBy}</p>
                      ) : null}
                      {item.dedicationNote ? <p className="mt-1 text-sm text-secondary">{item.dedicationNote}</p> : null}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {item.status === "approved" ? (
                          <span className={ui.badgeApproved}>
                            <Check size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
                            DJ Approved
                          </span>
                        ) : (
                          <span className={ui.badgePending}>Pending</span>
                        )}
                        {highlighted ? (
                          <span
                            className={`your-request-badge inline-flex items-center rounded-full bg-neon-pink px-2.5 py-1 text-xs font-extrabold whitespace-nowrap text-ink ${
                              highlightLeaving ? "your-request-badge-leave" : ""
                            }`}
                          >
                            Your Request
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <HeartLike
                      item={item}
                      liked={upvoted}
                      disabled={!hydrated}
                      onToggle={() => toggleUpvote(item.id)}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {drawerOpen || showPoll ? null : (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-divider bg-background/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto w-full max-w-md">
            <button
              ref={requestButtonRef}
              type="button"
              className={`${ui.cta} w-full ${focusRing}`}
              data-ripple="pink"
              disabled={!hydrated}
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              Request a Song
            </button>
          </div>
        </div>
      )}

      {drawerOpen ? (
        <div className="fixed inset-0 z-30 flex items-center justify-center">
          <button
            type="button"
            className="absolute inset-0 bg-background/70"
            aria-label="Close request window"
            onClick={closeDrawer}
          />
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="request-title"
            onSubmit={submitRequest}
            className="relative flex h-[80vh] w-[80vw] min-h-0 min-w-0 flex-col overflow-hidden rounded-3xl border border-divider bg-elevated"
          >
            <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3">
              <h2 id="request-title" className="text-lg font-bold text-primary">
                Got a song request? Let&apos;s go
              </h2>
              <button
                type="button"
                className={`rounded-full p-1 text-secondary ${focusRing}`}
                aria-label="Close"
                onClick={closeDrawer}
              >
                <X size={18} strokeWidth={ICON_STROKE} aria-hidden="true" />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden px-4 pb-4">
              <p className="shrink-0 text-sm font-bold text-primary">Requested by {guestName}</p>
              <label className="block shrink-0">
                <span className="mb-2 flex items-center gap-2 text-sm font-bold text-primary">
                  <Search size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
                  Search songs
                </span>
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search songs or artists"
                  className="w-full rounded-xl border border-divider bg-surface px-3 py-3 text-sm font-semibold text-primary outline-none placeholder:text-secondary focus:border-neon-turquoise"
                />
              </label>
              {trimmedQuery ? (
              <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto" aria-busy={searching}>
                {searching ? (
                  <li className="rounded-xl border border-divider bg-surface px-3 py-3 text-sm font-semibold text-secondary">
                    Searching iTunes. Your matches will show here in a moment.
                  </li>
                ) : results.length === 0 ? (
                  <li className="rounded-xl border border-divider bg-surface px-3 py-3 text-sm font-semibold text-secondary">
                    {searchMessage || "No songs match. Try another title or artist."}
                  </li>
                ) : (
                  results.map((track) => {
                    const queued = queue.find((item) => sameSong(item, track));
                    const isSelected = selected?.id === track.id;
                    if (queued) {
                      return (
                        <li key={track.id}>
                          <button
                            type="button"
                            className="flex w-full items-center gap-3 rounded-xl border border-neon-purple bg-surface px-3 py-3 text-left"
                            onClick={() => toggleUpvote(queued.id)}
                          >
                            <CoverArt
                              gradient={track.coverGradient}
                              coverUrl={track.coverUrl}
                              title={track.title}
                              className="h-11 w-11"
                            />
                            <span className="min-w-0">
                              <span className="block leading-tight font-bold text-primary">{track.title}</span>
                              <ArtistAlbum
                                artist={track.artist}
                                album={track.album}
                                className="text-[13px] leading-tight font-semibold text-secondary"
                              />
                              <span className="mt-1 block text-sm font-bold text-primary">
                                Already in queue — tap to upvote
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    }
                    return (
                      <li key={track.id}>
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left ${
                            isSelected ? "border-neon-turquoise bg-surface" : "border-divider bg-surface"
                          }`}
                          onClick={() => setSelected(isSelected ? null : track)}
                        >
                          <CoverArt
                            gradient={track.coverGradient}
                            coverUrl={track.coverUrl}
                            title={track.title}
                            className="h-11 w-11"
                          />
                          <span className="min-w-0">
                            <span className="block leading-tight font-bold text-primary">{track.title}</span>
                            <ArtistAlbum
                              artist={track.artist}
                              album={track.album}
                              className="text-[13px] leading-tight font-semibold text-secondary"
                            />
                          </span>
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
              ) : (
                <p className="min-h-0 flex-1 text-sm font-semibold text-secondary">
                </p>
              )}

              <div className="shrink-0 space-y-3">
                {selected && !selectedInQueue ? (
                  <p className="text-sm font-semibold text-secondary">
                    Selected: {selected.title} by {selected.artist}
                  </p>
                ) : null}
                <label className="block text-sm font-semibold text-secondary">
                  Dedication note
                  <input
                    value={dedicationNote}
                    onChange={(event) => setDedicationNote(event.target.value)}
                    placeholder=""
                    className="mt-1 w-full rounded-xl border border-divider bg-surface px-3 py-3 font-semibold text-primary outline-none placeholder:text-secondary focus:border-neon-turquoise"
                  />
                </label>
              </div>
            </div>

            <div className="border-t border-divider px-4 py-3">
              <button
                type="submit"
                data-ripple={requestFlash ? "green" : "pink"}
                className={`${requestFlash ? "inline-flex w-full items-center justify-center rounded-full border border-neon-green bg-surface px-5 py-3 font-extrabold text-neon-green" : `${ui.cta} w-full`} disabled:opacity-40`}
                disabled={!canSubmit && !requestFlash}
              >
                {requestFlash ? (
                  <span className="request-check-pulse inline-flex items-center gap-2">
                    <Check size={18} strokeWidth={ICON_STROKE} aria-hidden="true" />
                    Added
                  </span>
                ) : (
                  "Send Request"
                )}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {showPoll ? (
        <div
          className="poll-takeover fixed inset-0 z-50 flex h-dvh w-screen flex-col bg-background px-2 py-2 sm:px-4 sm:py-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="party-poll-title"
        >
          <div className="poll-takeover-frame mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-neon-purple bg-surface">
            <div className="flex items-start justify-between gap-3 px-3 pt-3 pb-2 sm:px-4">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-2 rounded-full border border-neon-pink bg-elevated px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-neon-pink sm:text-xs">
                  <span className="poll-live-dot h-2 w-2 rounded-full bg-neon-pink" aria-hidden="true" />
                  LIVE FROM THE DJ BOOTH
                </p>
                <h2 id="party-poll-title" className="mt-2 text-base leading-tight font-extrabold text-primary sm:text-xl">
                  DJ POLL — PICK THE NEXT TRACK
                </h2>
                <p className="mt-1 text-xs font-semibold text-secondary sm:text-sm">{poll.question}</p>
                <p className="mt-0.5 text-xs font-semibold text-secondary">
                  {hasVotedInPoll ? "Your vote is locked in. Watch the floor decide." : "Tap the song you want next."}
                </p>
              </div>
              <button
                type="button"
                className={`rounded-full p-1 text-secondary ${focusRing}`}
                aria-label="Minimize poll"
                onClick={() => setPollHidden(true)}
              >
                <Minimize2 size={18} strokeWidth={ICON_STROKE} aria-hidden="true" />
              </button>
            </div>
            <div className={`grid min-h-0 flex-1 content-start items-start gap-2 overflow-hidden px-2 pb-2 sm:gap-3 sm:px-3 sm:pb-3 ${gridClass(poll.options.length)}`}>
              {poll.options.map((option, index) => {
                const percent = totalVotes === 0 ? 0 : Math.round((option.votes / totalVotes) * 100);
                const leading = leadVotes > 0 && option.votes === leadVotes;
                return (
                  <PollOptionCard
                    key={option.track.id}
                    option={option}
                    percent={percent}
                    leading={leading}
                    lockedIn={votedIndex === index}
                    bursting={voteBurst === index}
                    interactive
                    disabled={!hydrated || hasVotedInPoll}
                    onVote={() => voteFor(index)}
                    focusRing={focusRing}
                  />
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      <RequestCelebration
        active={celebrationVisible}
        leaving={celebrationLeaving}
        message={toastMessage}
      />

      <HeyDJEffect active={showHeyDJEffect} />
    </main>
  );
}
