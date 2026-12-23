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
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-background px-5 py-8 font-sans text-primary">
      <form
        onSubmit={start}
        className="flex w-full max-w-sm flex-col items-center rounded-3xl border border-divider bg-surface px-5 py-8 text-center shadow-[0_0_32px_rgba(0,245,255,0.14)] sm:max-w-md sm:px-8 sm:py-10"
      >
        <h1
          className={`${ui.display} ${ui.heroGlow} rounded-2xl text-6xl leading-none font-extrabold tracking-tight sm:text-7xl`}
        >
          <span className="text-neon-turquoise">Hey</span>
          <span className="text-neon-pink">DJ!</span>
        </h1>
        <p className={`${ui.display} mt-4 text-base font-extrabold tracking-wide text-secondary sm:text-lg`}>
          YOU ARE THE DJ
        </p>
        <label
          htmlFor="stage-name"
          className={`${ui.display} mt-8 text-3xl leading-tight font-extrabold text-primary sm:text-4xl`}
        >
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
          className="mt-5 h-14 w-full rounded-2xl border border-divider bg-elevated px-4 text-center text-base font-semibold text-primary outline-none placeholder:text-secondary focus:border-neon-turquoise"
        />
        {error ? <p className="mt-3 w-full text-center text-sm font-bold text-error">{error}</p> : null}
        <button type="submit" data-ripple="pink" className={`${ui.cta} mt-4 h-14 w-full text-base`}>
          START
        </button>
      </form>
    </main>
  );
}
