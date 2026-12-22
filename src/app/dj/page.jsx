"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Pause, Play, Search, SkipForward, X } from "lucide-react";
import { toTrack } from "@/lib/catalog";
import { ArtistAlbum, CoverArt } from "@/lib/cover-art";
import { ICON_STROKE, ui } from "@/lib/design";
import { useHeyDJ } from "@/lib/heydj-store";
import { useSongSearch } from "@/lib/itunes-search";
import { leadingVoteCount, PollOptionCard } from "@/components/PollOptionCard";

const EMPTY_DRAFT = [null, null, null, null];
const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-turquoise";

function formatTime(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const minutes = Math.floor(safe / 60);
  const remain = safe % 60;
  return `${minutes}:${String(remain).padStart(2, "0")}`;
}

function toPollTrack(track) {
  return toTrack(track);
}

function sameSong(item, { id, title, artist }) {
  if (id && item.id === id) return true;
  const nextTitle = (title || "").trim().toLowerCase();
  const nextArtist = (artist || "").trim().toLowerCase();
  if (!nextTitle || !nextArtist) return false;
  return item.title.trim().toLowerCase() === nextTitle && item.artist.trim().toLowerCase() === nextArtist;
}

export default function DjPage() {
  const {
    catalog,
    queue,
    nowPlaying,
    poll,
    hydrated,
    playSongNow,
    togglePlayPause,
    toggleUpvote,
    skipNext,
    approveRequest,
    dismissRequest,
    startPoll,
    closePollAndPickWinner,
    eventEnded,
    endEvent,
    resetEvent,
  } = useHeyDJ();

  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [deckPulse, setDeckPulse] = useState(false);
  const deckPulseTimer = useRef(null);

  useEffect(() => {
    return () => {
      if (deckPulseTimer.current) window.clearTimeout(deckPulseTimer.current);
    };
  }, []);

  function pulseDeck() {
    setDeckPulse(true);
    if (deckPulseTimer.current) window.clearTimeout(deckPulseTimer.current);
    deckPulseTimer.current = window.setTimeout(() => setDeckPulse(false), 600);
  }

  function playNow(trackOrId) {
    playSongNow(trackOrId);
    pulseDeck();
  }

  const filledCount = draft.filter(Boolean).length;
  const draftIds = new Set(draft.filter(Boolean).map((track) => track.id));
  const trimmedQuery = catalogQuery.trim();
  const { songs: remoteSongs, message: searchMessage, searching } = useSongSearch(catalogQuery);
  const pickerResults = trimmedQuery ? remoteSongs : catalog;
  const catalogLoading = !trimmedQuery && catalog.length === 0;

  const totalVotes = poll.options.reduce((sum, option) => sum + option.votes, 0);
  const leadVotes = leadingVoteCount(poll.options);
  const winner = !poll.isActive ? poll.winnerTrack : null;
  const rankedQueue = winner ? queue.filter((item) => item.id !== winner.id) : queue;
  const duration =
    nowPlaying.playbackDuration > 0 ? nowPlaying.playbackDuration : nowPlaying.track?.duration || 0;
  const progress = Math.min(nowPlaying.progress || 0, duration || nowPlaying.progress || 0);
  const progressPercent = duration > 0 ? Math.min(100, (progress / duration) * 100) : 0;
  const canSkip = Boolean(winner || queue.length > 0);

  function addToPoll(track) {
    if (!track || poll.isActive || draftIds.has(track.id)) return;
    const index = draft.findIndex((slot) => !slot);
    if (index === -1) return;
    const next = [...draft];
    next[index] = toPollTrack(track);
    setDraft(next);
  }

  function clearSlot(index) {
    setDraft((current) => current.map((slot, slotIndex) => (slotIndex === index ? null : slot)));
  }

  function handleDismiss(item) {
    dismissRequest(item.id);
    setDraft((current) => current.map((slot) => (slot?.id === item.id ? null : slot)));
  }

  function endPollAndPlayWinner() {
    closePollAndPickWinner();
    pulseDeck();
  }

  function handleStartPoll() {
    const picks = draft.filter(Boolean);
    if (picks.length < 2 || picks.length > 4) return;
    const result = startPoll(picks);
    if (result?.ok) {
      setDraft(EMPTY_DRAFT);
      setCatalogQuery("");
    }
  }

  return (
    <main className={`${ui.page} px-4 py-6 md:px-8`}>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className={`${ui.display} ${ui.heroGlow} w-fit rounded-2xl text-4xl leading-none font-extrabold tracking-tight`}>
              <span className="text-neon-turquoise">Hey</span>
              <span className="text-neon-pink">DJ!</span>
            </h1>
            <span className="rounded-full border border-neon-turquoise px-3 py-1 text-xs font-bold text-neon-turquoise">
              DJ Booth
            </span>
          </div>
          <div className="flex items-center gap-2">
            {eventEnded ? (
              <button
                type="button"
                className={`rounded-full border border-divider px-3 py-1.5 text-xs font-bold text-secondary ${focusRing}`}
                disabled={!hydrated}
                onClick={resetEvent}
              >
                Reset Event
              </button>
            ) : (
              <button
                type="button"
                className={`rounded-full border border-error px-3 py-1.5 text-xs font-bold text-error ${focusRing}`}
                disabled={!hydrated}
                onClick={() => setConfirmEnd(true)}
              >
                End Event
              </button>
            )}
            <Link
              href="/party"
              className={`inline-flex items-center gap-1 rounded-full border border-divider px-3 py-1.5 text-xs font-semibold text-secondary ${focusRing}`}
            >
              Party
            </Link>
            <Link
              href="/party"
              className={`inline-flex items-center gap-1 rounded-full border border-divider px-3 py-1.5 text-xs font-semibold text-secondary ${focusRing}`}
            >
              <ArrowLeft size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
              Guest View
            </Link>
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-2">
          <section
            className={`${ui.heroGlow} rounded-2xl border border-neon-turquoise bg-surface p-4 md:p-5 ${
              deckPulse ? "deck-pulse" : ""
            }`}
            aria-labelledby="live-deck-title"
          >
            <div className="mb-4 flex items-center gap-2 text-neon-turquoise">
              <h2 id="live-deck-title" className="text-xs font-bold tracking-wide">
                Live Deck
              </h2>
            </div>
            {nowPlaying.track ? (
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <CoverArt
                    gradient={nowPlaying.track.coverGradient}
                    coverUrl={nowPlaying.track.coverUrl}
                    title={nowPlaying.track.title}
                    className="h-20 w-20"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-neon-turquoise">Now Playing</p>
                    <p className="mt-1 text-xl leading-tight font-bold text-primary">{nowPlaying.track.title}</p>
                    <ArtistAlbum artist={nowPlaying.track.artist} album={nowPlaying.track.album} />
                  </div>
                  {nowPlaying.isPlaying ? (
                    <div className="flex h-8 items-end gap-1" aria-hidden="true">
                      <span className="eq-bar h-full w-1 rounded-full bg-neon-turquoise" />
                      <span className="eq-bar h-full w-1 rounded-full bg-neon-turquoise" />
                      <span className="eq-bar h-full w-1 rounded-full bg-neon-turquoise" />
                      <span className="eq-bar h-full w-1 rounded-full bg-neon-turquoise" />
                    </div>
                  ) : null}
                </div>

                <div>
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-elevated"
                    role="progressbar"
                    aria-label="Track progress"
                    aria-valuemin={0}
                    aria-valuemax={duration}
                    aria-valuenow={Math.floor(progress)}
                  >
                    <div className="h-full rounded-full bg-neon-turquoise" style={{ width: `${progressPercent}%` }} />
                  </div>
                  <div className="mt-2 flex justify-between text-xs font-bold text-secondary">
                    <span>{formatTime(progress)}</span>
                    <span>{formatTime(duration)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-full bg-neon-turquoise text-ink disabled:opacity-40 ${focusRing}`}
                    aria-label={nowPlaying.isPlaying ? "Pause" : "Play"}
                    disabled={!hydrated}
                    data-ripple="turquoise"
                    onClick={togglePlayPause}
                  >
                    {nowPlaying.isPlaying ? (
                      <Pause size={20} strokeWidth={ICON_STROKE} aria-hidden="true" />
                    ) : (
                      <Play size={20} strokeWidth={ICON_STROKE} aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    className={`inline-flex items-center gap-2 rounded-full border border-divider bg-elevated px-4 py-3 text-sm font-bold text-primary disabled:opacity-40 ${focusRing}`}
                    disabled={!hydrated || !canSkip}
                    onClick={skipNext}
                  >
                    <SkipForward size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
                    Next Track
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm font-semibold text-secondary">
                Nothing is loaded. Choose Play Now on a request, or press Next Track when the queue has a song.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-divider bg-surface p-4 md:p-5" aria-labelledby="poll-console-title">
            <h2 id="poll-console-title" className="text-xs font-bold tracking-wide text-secondary">
              Live Crowd Poll
            </h2>

            {poll.isActive ? (
              <div className="mt-4 flex flex-col gap-3">
                <p className="inline-flex w-fit items-center gap-2 rounded-full border border-neon-pink bg-elevated px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-neon-pink">
                  <span className="poll-live-dot h-2 w-2 rounded-full bg-neon-pink" aria-hidden="true" />
                  LIVE FROM THE DJ BOOTH
                </p>
                <p className="text-base font-bold text-primary">{poll.question}</p>
                <div className="grid grid-cols-2 items-start gap-3">
                  {poll.options.map((option) => {
                    const percent = totalVotes === 0 ? 0 : Math.round((option.votes / totalVotes) * 100);
                    return (
                      <PollOptionCard
                        key={option.track.id}
                        option={option}
                        percent={percent}
                        leading={leadVotes > 0 && option.votes === leadVotes}
                        lockedIn={false}
                        bursting={false}
                        interactive={false}
                      />
                    );
                  })}
                </div>
                <button
                  type="button"
                  className={`${ui.cta} w-full ${focusRing}`}
                  disabled={!hydrated}
                  data-ripple="pink"
                  onClick={endPollAndPlayWinner}
                >
                  End Poll & Pick Winner
                </button>
              </div>
            ) : (
              <div className="mt-4 flex flex-col gap-4">
                <p className="text-sm font-semibold text-secondary">
                  {filledCount >= 4
                    ? "Four songs are ready. Start the poll when the floor should vote."
                    : filledCount >= 2
                      ? `${filledCount} songs are ready. Start the poll now, or add up to ${4 - filledCount} more.`
                      : filledCount === 1
                        ? "Add at least 1 more song. You can start with 2, 3, or 4."
                        : "Add at least 2 songs from the queue or the catalog."}
                </p>
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {draft.map((slot, index) => (
                    <li key={slot?.id || `empty-${index}`} className="rounded-xl border border-divider bg-elevated p-3">
                      {slot ? (
                        <div className="flex items-center gap-2">
                          <CoverArt
                            gradient={slot.coverGradient}
                            coverUrl={slot.coverUrl}
                            title={slot.title}
                            className="h-10 w-10"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-primary">{slot.title}</p>
                            <ArtistAlbum
                              artist={slot.artist}
                              album={slot.album}
                              className="truncate text-[13px] font-semibold text-secondary"
                            />
                          </div>
                          <button
                            type="button"
                            className={`rounded-full p-1 text-secondary ${focusRing}`}
                            aria-label={`Remove ${slot.title} from the poll`}
                            onClick={() => clearSlot(index)}
                          >
                            <X size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <p className="text-sm font-semibold text-secondary">Slot {index + 1}. Add a song.</p>
                      )}
                    </li>
                  ))}
                </ul>

                <label className="block">
                  <span className="mb-2 flex items-center gap-2 text-sm font-bold text-primary">
                    <Search size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
                    Search songs
                  </span>
                  <input
                    value={catalogQuery}
                    onChange={(event) => setCatalogQuery(event.target.value)}
                    placeholder="Search songs or artists"
                    className="w-full rounded-xl border border-divider bg-elevated px-3 py-3 text-sm font-semibold text-primary outline-none placeholder:text-secondary focus:border-neon-turquoise"
                  />
                </label>
                {trimmedQuery ? null : (
                  <p className="text-[13px] font-semibold text-secondary">
                    Party picks are listed below. Type a title or artist to search iTunes.
                  </p>
                )}
                <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto" aria-busy={searching || catalogLoading}>
                  {searching ? (
                    <li className="text-sm font-semibold text-secondary">
                      Searching iTunes. Your matches will show here in a moment.
                    </li>
                  ) : catalogLoading ? (
                    <li className="text-sm font-semibold text-secondary">
                      Party picks are loading from iTunes. Type a title or artist to search.
                    </li>
                  ) : pickerResults.length === 0 ? (
                    <li className="text-sm font-semibold text-secondary">
                      {searchMessage || "No songs match. Try another title or artist."}
                    </li>
                  ) : (
                    pickerResults.map((track) => {
                      const queued = queue.find((item) => sameSong(item, track));
                      const inDraft = draftIds.has(track.id);
                      return (
                        <li
                          key={track.id}
                          className={`flex items-center gap-3 rounded-xl border bg-elevated px-3 py-2 ${
                            queued ? "border-neon-purple" : "border-divider"
                          }`}
                        >
                          <CoverArt
                            gradient={track.coverGradient}
                            coverUrl={track.coverUrl}
                            title={track.title}
                            className="h-11 w-11"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block leading-tight font-bold text-primary">{track.title}</span>
                            <ArtistAlbum
                              artist={track.artist}
                              album={track.album}
                              className="text-[13px] leading-tight font-semibold text-secondary"
                            />
                            {queued ? (
                              <button
                                type="button"
                                className={`mt-1 block text-left text-sm font-bold text-primary ${focusRing}`}
                                onClick={() => toggleUpvote(queued.id)}
                              >
                                Already in queue — tap to upvote
                              </button>
                            ) : null}
                          </span>
                          <span className="flex shrink-0 flex-col gap-1">
                            <button
                              type="button"
                              className={`rounded-full border border-neon-turquoise px-2.5 py-1 text-xs font-bold text-neon-turquoise ${focusRing}`}
                              disabled={!hydrated}
                              aria-label={`Play Now ${track.title}`}
                              data-ripple="turquoise"
                              onClick={() => playNow(track)}
                            >
                              Play Now
                            </button>
                            <button
                              type="button"
                              className={`rounded-full border border-divider px-2.5 py-1 text-xs font-bold text-secondary disabled:opacity-40 ${focusRing}`}
                              disabled={!hydrated || inDraft || filledCount === 4}
                              aria-label={`${inDraft ? "In Poll" : "Add to Poll"} ${track.title}`}
                              onClick={() => addToPoll(track)}
                            >
                              {inDraft ? "In Poll" : "Add to Poll"}
                            </button>
                          </span>
                        </li>
                      );
                    })
                  )}
                </ul>

                <button
                  type="button"
                  className={`w-full ${filledCount >= 2 ? ui.cta : "inline-flex items-center justify-center rounded-full border border-divider bg-elevated px-5 py-3 font-extrabold text-secondary"} ${focusRing}`}
                  disabled={!hydrated || filledCount < 2}
                  onClick={handleStartPoll}
                >
                  Start Poll
                </button>
                <p className="text-xs font-semibold text-secondary">
                  {catalog.length === 0
                    ? "Party picks are loading from iTunes."
                    : `${catalog.length} party picks ready. Type to search iTunes.`}
                </p>
              </div>
            )}
          </section>
        </div>

        <section aria-labelledby="requests-title">
          <h2 id="requests-title" className="mb-3 text-base font-bold text-primary">
            Crowd Requests
          </h2>
          {poll.isActive ? (
            <p className="mb-3 text-sm font-semibold text-secondary">
              A poll is live. End it before you build the next set of four.
            </p>
          ) : null}

          {winner || rankedQueue.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {winner ? (
                <li className="rounded-2xl border border-neon-turquoise bg-elevated p-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <CoverArt
                        gradient={winner.coverGradient}
                        coverUrl={winner.coverUrl}
                        title={winner.title}
                        className="h-14 w-14"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-neon-turquoise">Poll Winner</p>
                        <p className="font-bold text-primary">{winner.title}</p>
                        <ArtistAlbum artist={winner.artist} album={winner.album} />
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`inline-flex items-center justify-center rounded-full border border-neon-turquoise px-4 py-2 text-sm font-bold text-neon-turquoise ${focusRing}`}
                      disabled={!hydrated}
                      data-ripple="turquoise"
                      onClick={() => playNow(winner)}
                    >
                      Play Now
                    </button>
                  </div>
                </li>
              ) : null}

              {rankedQueue.map((item) => {
                const inDraft = draftIds.has(item.id);
                const pollFull = filledCount === 4;
                let pollLabel = "Add to Poll";
                if (poll.isActive) pollLabel = "Poll Live";
                else if (inDraft) pollLabel = "In Poll";
                else if (pollFull) pollLabel = "Poll Full";

                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 rounded-2xl border border-divider bg-surface p-3 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <CoverArt
                        gradient={item.coverGradient}
                        coverUrl={item.coverUrl}
                        title={item.title}
                        className="h-14 w-14"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-primary">{item.title}</p>
                        <ArtistAlbum artist={item.artist} album={item.album} />
                        {item.dedicationNote ? (
                          <p className="mt-1 text-sm text-secondary">{item.dedicationNote}</p>
                        ) : null}
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {item.status === "approved" ? (
                            <span className={ui.badgeApproved}>
                              <Check size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
                              DJ Approved
                            </span>
                          ) : (
                            <span className={ui.badgePending}>Pending</span>
                          )}
                          <span className={ui.upvote}>{item.upvotes}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={`rounded-full border border-neon-turquoise px-3 py-2 text-xs font-bold text-neon-turquoise ${focusRing}`}
                        disabled={!hydrated}
                        data-ripple="turquoise"
                        onClick={() => playNow(item.id)}
                      >
                        Play Now
                      </button>
                      {item.status === "approved" ? null : (
                        <button
                          type="button"
                          className={`${ui.badgeApproved} ${focusRing}`}
                          disabled={!hydrated}
                          onClick={() => approveRequest(item.id)}
                        >
                          Approve
                        </button>
                      )}
                      <button
                        type="button"
                        className={`rounded-full border border-divider px-3 py-2 text-xs font-bold text-secondary disabled:opacity-40 ${focusRing}`}
                        disabled={!hydrated || poll.isActive || inDraft || pollFull}
                        onClick={() => addToPoll(item)}
                      >
                        {pollLabel}
                      </button>
                      <button
                        type="button"
                        className={`${ui.reject} px-3 py-2 text-xs ${focusRing}`}
                        disabled={!hydrated}
                        onClick={() => handleDismiss(item)}
                      >
                        Dismiss
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-2xl border border-divider bg-surface px-4 py-6 text-sm font-semibold text-secondary">
              No requests yet. Ask guests to send a song from the guest view.
            </p>
          )}
        </section>
      </div>

      {confirmEnd ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="end-event-title"
          onKeyDown={(event) => {
            if (event.key === "Escape") setConfirmEnd(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-divider bg-surface p-5">
            <h2 id="end-event-title" className="text-lg font-bold text-primary">
              End the event?
            </h2>
            <p className="mt-2 text-sm font-semibold text-secondary">
              Guests will leave the dance floor and open the results page.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                className={`${ui.reject} w-full px-5 py-3 ${focusRing}`}
                onClick={() => {
                  endEvent();
                  setConfirmEnd(false);
                }}
              >
                End Event
              </button>
              <button
                type="button"
                className={`w-full rounded-full border border-divider px-5 py-3 font-extrabold text-secondary ${focusRing}`}
                onClick={() => setConfirmEnd(false)}
              >
                Keep the party going
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
