"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ui } from "@/lib/design";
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
    <main className={`${ui.page} flex min-h-dvh items-center justify-center px-4 py-8 sm:px-6 sm:py-12`}>
      <form
        onSubmit={start}
        className="flex w-full max-w-sm flex-col items-center gap-6 text-center sm:max-w-md sm:gap-7"
      >
        <h1 className={`${ui.display} ${ui.heroGlow} rounded-2xl text-5xl leading-none font-extrabold tracking-tight sm:text-6xl`}>
          <span className="text-neon-turquoise">Hey</span>
          <span className="text-neon-pink">DJ!</span>
        </h1>
        <p className={`${ui.display} text-lg font-extrabold tracking-wide text-secondary sm:text-xl`}>YOU ARE THE DJ</p>
        <div className="flex w-full flex-col items-center gap-4">
          <label htmlFor="stage-name" className={`${ui.display} text-3xl leading-tight font-extrabold text-primary sm:text-4xl`}>
            Choose your stage name
          </label>
          <input
            id="stage-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
            placeholder="Your name on the dance floor"
            className="w-full rounded-xl border border-divider bg-surface px-4 py-3.5 text-center text-base font-semibold text-primary outline-none placeholder:text-secondary focus:border-neon-turquoise"
          />
          {error ? <p className="w-full text-center text-sm font-bold text-error">{error}</p> : null}
          <button type="submit" data-ripple="pink" className={`${ui.cta} w-full`}>
            START
          </button>
        </div>
      </form>
    </main>
  );
}
