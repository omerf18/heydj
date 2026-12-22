"use client";

import { Crown } from "lucide-react";
import { ArtistAlbum, PollCover } from "@/lib/cover-art";
import { ICON_STROKE } from "@/lib/design";

export function leadingVoteCount(options) {
  return options.reduce((max, option) => Math.max(max, option.votes || 0), 0);
}

export function PollOptionCard({
  option,
  percent,
  leading,
  lockedIn,
  bursting,
  interactive,
  disabled,
  onVote,
  focusRing,
}) {
  const votes = option.votes || 0;
  const className = `relative flex h-auto min-h-0 flex-col overflow-hidden rounded-3xl border bg-surface p-2 text-left sm:p-3 ${
    lockedIn || bursting
      ? "poll-vote-burst border-neon-purple"
      : leading
        ? "border-neon-turquoise shadow-glow-turquoise"
        : "border-divider"
  } ${lockedIn ? "poll-lock-in" : ""} ${interactive ? focusRing : ""}`;

  const body = (
    <>
      {leading ? (
        <span className="absolute top-3 right-3 z-20 inline-flex items-center gap-1 rounded-full bg-neon-turquoise px-2 py-0.5 text-[10px] font-extrabold text-ink">
          <Crown size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
          Leading
        </span>
      ) : null}
      {lockedIn ? (
        <span className="absolute top-3 left-3 z-20 inline-flex rounded-full bg-neon-purple px-2 py-0.5 text-[10px] font-extrabold text-ink">
          Your vote
        </span>
      ) : null}
      <PollCover
        gradient={option.track.coverGradient}
        coverUrl={option.track.coverUrl}
        title={option.track.title}
      />
      <p className="mt-2 truncate text-sm leading-tight font-bold text-primary sm:text-base">{option.track.title}</p>
      <ArtistAlbum
        artist={option.track.artist}
        album={option.track.album}
        className="truncate text-[11px] leading-tight font-semibold text-secondary sm:text-xs"
      />
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-elevated" aria-hidden="true">
        <div
          className="h-full rounded-full bg-neon-purple transition-[width] duration-500 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="mt-1 text-[11px] font-bold text-secondary sm:text-xs">
        {percent}% · {votes} {votes === 1 ? "vote" : "votes"}
      </p>
    </>
  );

  if (!interactive) {
    return <div className={className}>{body}</div>;
  }

  return (
    <button
      type="button"
      data-poll-box=""
      data-ripple="purple"
      className={className}
      disabled={disabled}
      onClick={onVote}
    >
      {body}
    </button>
  );
}
