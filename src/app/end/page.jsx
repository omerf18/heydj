"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Crown } from "lucide-react";
import { ArtistAlbum, CoverArt } from "@/lib/cover-art";
import { ICON_STROKE, ui } from "@/lib/design";
import { buildEventResults } from "@/lib/heydj-state";
import { useHeyDJ } from "@/lib/heydj-store";

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-turquoise";

export default function EndPage() {
  const router = useRouter();
  const { hydrated, eventEnded, requestLedger } = useHeyDJ();
  const { mostLiked, king } = buildEventResults({ requestLedger });

  useEffect(() => {
    if (!hydrated || eventEnded) return;
    router.replace("/party");
  }, [eventEnded, hydrated, router]);

  if (!hydrated || !eventEnded) {
    return <main className={ui.page} />;
  }

  const playedLabel = king
    ? `${king.played} ${king.played === 1 ? "song" : "songs"} the DJ played`
    : "";

  return (
    <main className={`${ui.page} px-4 py-8`}>
      <div className="mx-auto flex w-full max-w-md flex-col gap-5">
        <header>
          <h1 className={`${ui.display} ${ui.heroGlow} w-fit rounded-2xl text-4xl leading-none font-extrabold`}>
            <span className="text-neon-turquoise">Hey</span>
            <span className="text-neon-pink">DJ!</span>
          </h1>
          <p className="mt-3 text-sm font-semibold text-secondary">
            The dance floor is closed. Here is how the night turned out.
          </p>
        </header>

        <section className="rounded-2xl border border-divider bg-surface p-4" aria-labelledby="most-liked-title">
          <h2 id="most-liked-title" className="text-xs font-bold tracking-wide text-secondary">
            Most Liked Song
          </h2>
          {mostLiked ? (
            <div className="mt-3 flex items-center gap-3">
              <CoverArt
                gradient={mostLiked.coverGradient}
                coverUrl={mostLiked.coverUrl}
                title={mostLiked.title}
                className="h-16 w-16"
              />
              <div className="min-w-0">
                <p className="font-bold text-primary">{mostLiked.title}</p>
                <ArtistAlbum artist={mostLiked.artist} album={mostLiked.album} />
                <p className="mt-1 text-sm font-extrabold text-neon-purple">
                  {mostLiked.upvotes} {mostLiked.upvotes === 1 ? "like" : "likes"}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm font-semibold text-secondary">
              No likes yet. Upvotes from the queue will crown a song here.
            </p>
          )}
        </section>

        <section
          className={`${ui.heroGlow} rounded-2xl border border-neon-turquoise bg-elevated p-4`}
          aria-labelledby="king-title"
        >
          <h2 id="king-title" className="sr-only">
            King of the dance floor
          </h2>
          {king ? (
            <div className="flex flex-col gap-3">
              <p className="inline-flex w-fit items-center gap-1 rounded-full bg-neon-purple px-3 py-1 text-xs font-extrabold text-ink">
                <Crown size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
                KING OF THE DANCEFLOOR
              </p>
              <p className={`${ui.display} text-3xl leading-none font-extrabold text-primary`}>{king.name}</p>
              <p className="text-lg font-extrabold text-neon-turquoise">{king.score} points</p>
              <p className="text-sm font-semibold text-secondary">
                {king.likePoints} {king.likePoints === 1 ? "point" : "points"} from {king.likes}{" "}
                {king.likes === 1 ? "like" : "likes"}. {king.playPoints}{" "}
                {king.playPoints === 1 ? "point" : "points"} from {playedLabel}.
              </p>
            </div>
          ) : (
            <p className="text-sm font-semibold text-secondary">
              No guest requests yet. Ask the floor to send a song next time.
            </p>
          )}
        </section>

        <footer className="flex flex-col gap-4">
          <p className="rounded-2xl border border-divider bg-surface px-4 py-4 text-sm font-semibold text-primary">
            Interested in HeyDJ! for your next event? Contact us at{" "}
            <a className={`text-neon-turquoise ${focusRing}`} href="mailto:hello@heydj.app">
              hello@heydj.app
            </a>
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              className={`inline-flex items-center gap-2 rounded-full border border-divider px-3 py-2 text-sm font-bold text-primary ${focusRing}`}
              href="https://www.instagram.com/heydj"
              target="_blank"
              rel="noreferrer"
              aria-label="HeyDJ! on Instagram"
            >
              Instagram
              <span className="text-secondary">HeyDJ!</span>
            </a>
            <a
              className={`inline-flex items-center gap-2 rounded-full border border-divider px-3 py-2 text-sm font-bold text-primary ${focusRing}`}
              href="https://www.facebook.com/heydj"
              target="_blank"
              rel="noreferrer"
              aria-label="HeyDJ! on Facebook"
            >
              Facebook
              <span className="text-secondary">HeyDJ!</span>
            </a>
          </div>
          <p className={`${ui.display} text-center text-5xl leading-none font-extrabold text-neon-pink`}>#Niryanay</p>
        </footer>
      </div>
    </main>
  );
}
