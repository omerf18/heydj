"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Play } from "lucide-react";
import { ICON_STROKE, ui } from "@/lib/design";
import { saveGuestName } from "@/lib/guest";

export default function HomePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  function start(event) {
    event.preventDefault();
    const stageName = name.trim();
    if (!stageName) {
      setError("Enter your stage name, then press Start.");
      return;
    }
    saveGuestName(stageName);
    router.push("/party");
  }

  return (
    <main className={`${ui.page} flex items-center justify-center px-4 py-10`}>
      <form onSubmit={start} className="flex w-full max-w-md flex-col items-center gap-5 text-center">
        <h1 className={`${ui.display} ${ui.heroGlow} rounded-2xl text-5xl leading-none font-extrabold tracking-tight`}>
          <span className="text-neon-turquoise">Hey</span>
          <span className="text-neon-pink">DJ!</span>
        </h1>
        <h2 className={`${ui.display} text-2xl font-extrabold tracking-wide text-primary`}>YOU ARE THE DJ</h2>
        <div
          className="flex aspect-video w-full items-center justify-center rounded-2xl border border-divider bg-elevated"
          role="img"
          aria-label="Invitation video placeholder"
        >
          <div className="flex flex-col items-center gap-2 text-secondary">
            <Play size={28} strokeWidth={ICON_STROKE} aria-hidden="true" />
            <p className="text-sm font-semibold">Invitation video</p>
          </div>
        </div>
        <label className="block w-full text-left text-sm font-semibold text-secondary">
          Stage name
          <input
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
            placeholder="Your name on the dance floor"
            className="mt-1 w-full rounded-xl border border-divider bg-surface px-3 py-3 font-semibold text-primary outline-none placeholder:text-secondary focus:border-neon-turquoise"
          />
        </label>
        {error ? <p className="w-full text-left text-sm font-bold text-error">{error}</p> : null}
        <button type="submit" data-ripple="pink" className={`${ui.cta} w-full`}>
          START
        </button>
      </form>
    </main>
  );
}
