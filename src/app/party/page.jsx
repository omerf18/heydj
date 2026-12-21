"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, AudioLines, Check, Heart, Search, X } from "lucide-react";
import { ArtistAlbum, CoverArt } from "@/lib/cover-art";
import { ICON_STROKE, ui } from "@/lib/design";
import { readGuestName } from "@/lib/guest";
import { HeyDJEffect } from "@/components/HeyDJEffect";
import { useHeyDJ } from "@/lib/heydj-store";
import { useSongSearch } from "@/lib/itunes-search";

const TOAST_TEXT = "Added to the queue!";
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

function gridClass(count) {
  if (count <= 2) return "grid-cols-1 grid-rows-2 sm:grid-cols-2 sm:grid-rows-1";
  if (count === 3) return "grid-cols-1 grid-rows-3 sm:grid-cols-2 sm:grid-rows-2";
  return "grid-cols-1 grid-rows-4 sm:grid-cols-2 sm:grid-rows-2";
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
  const [toastVisible, setToastVisible] = useState(false);
  const [pollHidden, setPollHidden] = useState(false);
  const [voteBurst, setVoteBurst] = useState(null);
  const [requestFlash, setRequestFlash] = useState(false);
  const searchRef = useRef(null);
  const requestButtonRef = useRef(null);
  const toastTimer = useRef(null);
  const burstTimer = useRef(null);

  const trimmedQuery = query.trim();
  const { songs: remoteSongs, message: searchMessage, searching } = useSongSearch(query);
  const results = trimmedQuery ? remoteSongs : [];
  const selectedInQueue = selected ? queue.some((item) => sameSong(item, selected)) : false;
  const canSubmit = hydrated && Boolean(selected) && !selectedInQueue;
  const totalVotes = poll.options.reduce((sum, option) => sum + option.votes, 0);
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
  }, [pollKey, poll.isActive]);

  useEffect(() => {
    if (!drawerOpen && !showPoll && !showHeyDJEffect) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = window.requestAnimationFrame(() => {
      if (drawerOpen) searchRef.current?.focus();
    });
    const onKey = (event) => {
      if (event.key === "Escape" && drawerOpen) setDrawerOpen(false);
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
    if (burstTimer.current) window.clearTimeout(burstTimer.current);
    };
  }, []);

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
    setToastVisible(true);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastVisible(false), 2800);
  }

  function finishRequest(result) {
    if (!result?.ok) return;
    setRequestFlash(true);
    if (burstTimer.current) window.clearTimeout(burstTimer.current);
    burstTimer.current = window.setTimeout(() => {
      setRequestFlash(false);
      closeDrawer();
      showToast();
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
    setVoteBurst(index);
    if (burstTimer.current) window.clearTimeout(burstTimer.current);
    burstTimer.current = window.setTimeout(() => {
      setPollHidden(true);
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
          <div className="flex items-center justify-between gap-3">
            <h1 className={`${ui.display} ${ui.heroGlow} w-fit rounded-2xl text-3xl leading-none font-extrabold tracking-tight sm:text-4xl`}>
              <span className="text-neon-turquoise">Hey</span>
              <span className="text-neon-pink">DJ!</span>
            </h1>
            <Link
              href="/dj"
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-divider px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-secondary ${focusRing}`}
            >
              DJ Booth
              <ArrowUpRight size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
            </Link>
          </div>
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

        {poll.isActive && pollHidden && !hasVotedInPoll ? (
          <button
            type="button"
            className={`rounded-2xl border border-divider bg-surface p-4 text-left ${focusRing}`}
            onClick={() => setPollHidden(false)}
          >
            <p className="font-bold text-primary">Voting is still open.</p>
            <p className="mt-1 text-sm font-semibold text-secondary">Open the poll and tap the song you want next.</p>
          </button>
        ) : null}

        {!poll.isActive && poll.winnerTrack ? (
          <section className="rounded-2xl border border-divider bg-elevated p-4" aria-label="Winning Track — Up Next">
            <p className="text-xs font-bold tracking-wide text-neon-turquoise">Winning Track — Up Next</p>
            <div className="mt-3 flex items-center gap-3">
              <CoverArt
                gradient={poll.winnerTrack.coverGradient}
                coverUrl={poll.winnerTrack.coverUrl}
                title={poll.winnerTrack.title}
                className="h-12 w-12"
              />
              <div className="min-w-0">
                <p className="leading-tight font-bold text-primary">{poll.winnerTrack.title}</p>
                <ArtistAlbum artist={poll.winnerTrack.artist} album={poll.winnerTrack.album} />
              </div>
            </div>
          </section>
        ) : null}

        <section aria-labelledby="queue-title">
          <h2 id="queue-title" className="mb-3 text-base font-bold text-primary">
            Up Next Queue
          </h2>
          {queue.length === 0 ? (
            <p className={`${ui.surface} rounded-2xl px-4 py-6 text-sm font-semibold text-secondary`}>
              The dance floor is open. Request the first song.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {queue.map((item, index) => {
                const upvoted = hasUpvoted(item.id);
                return (
                  <li
                    key={item.id}
                    data-song-card=""
                    data-ripple="default"
                    className={`flex scroll-mb-28 items-start gap-3 rounded-2xl border border-divider p-3 ${
                      index % 2 === 0 ? "bg-surface" : "bg-elevated"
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
                      <div className="mt-2">
                        {item.status === "approved" ? (
                          <span className={ui.badgeApproved}>
                            <Check size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
                            DJ Approved
                          </span>
                        ) : (
                          <span className={ui.badgePending}>Pending</span>
                        )}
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
          className="fixed inset-0 z-50 flex flex-col bg-background"
          role="dialog"
          aria-modal="true"
          aria-labelledby="party-poll-title"
        >
          <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-2 sm:px-6">
            <div>
              <p className={`${ui.display} w-fit text-2xl leading-none font-extrabold`}>
                <span className="text-neon-turquoise">Hey</span>
                <span className="text-neon-pink">DJ!</span>
              </p>
              <h2 id="party-poll-title" className="mt-3 text-xl leading-tight font-bold text-primary sm:text-2xl">
                {poll.question}
              </h2>
              <p className="mt-1 text-sm font-semibold text-secondary">Tap the song you want next.</p>
            </div>
            <button
              type="button"
              className={`rounded-full p-1 text-secondary ${focusRing}`}
              aria-label="Close poll"
              onClick={() => setPollHidden(true)}
            >
              <X size={18} strokeWidth={ICON_STROKE} aria-hidden="true" />
            </button>
          </div>
          <div className={`grid min-h-0 flex-1 gap-3 px-3 pb-3 sm:px-4 sm:pb-4 ${gridClass(poll.options.length)}`}>
            {poll.options.map((option, index) => {
              const percent = totalVotes === 0 ? 0 : Math.round((option.votes / totalVotes) * 100);
              const wide = poll.options.length === 3 && index === 2;
              return (
                <button
                  key={option.track.id}
                  type="button"
                  data-poll-box=""
                  data-ripple="purple"
                  className={`flex h-full min-h-0 flex-col overflow-hidden rounded-3xl border bg-surface p-3 text-left disabled:opacity-100 sm:p-4 ${
                    voteBurst === index ? "poll-vote-burst border-neon-purple" : "border-divider"
                  } ${wide ? "sm:col-span-2" : ""} ${focusRing}`}
                  disabled={!hydrated || hasVotedInPoll}
                  onClick={() => voteFor(index)}
                >
                  <CoverArt
                    gradient={option.track.coverGradient}
                    coverUrl={option.track.coverUrl}
                    title={option.track.title}
                    className="min-h-24 w-full flex-1 rounded-2xl"
                  />
                  <p className="mt-3 text-xl leading-tight font-bold text-primary sm:text-2xl">{option.track.title}</p>
                  <ArtistAlbum artist={option.track.artist} album={option.track.album} />
                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-elevated" aria-hidden="true">
                    <div
                      className="h-full rounded-full bg-neon-purple transition-[width] duration-500 ease-out"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <p className="mt-1 text-sm font-bold text-secondary">
                    {percent}% · {option.votes} {option.votes === 1 ? "vote" : "votes"}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {toastVisible ? (
        <p
          role="status"
          className="fixed bottom-24 left-1/2 z-40 w-[min(100%-2rem,24rem)] -translate-x-1/2 rounded-2xl border border-neon-green bg-surface px-4 py-3 text-center text-sm font-bold text-primary"
        >
          {TOAST_TEXT}
        </p>
      ) : null}

      <HeyDJEffect active={showHeyDJEffect} />
    </main>
  );
}
