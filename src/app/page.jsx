"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ui } from "@/lib/design";
import { saveGuestName } from "@/lib/guest";

const HOME_BG = "#0d051a";

export default function HomePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const previousHtml = html.style.background;
    const previousBody = body.style.background;
    const previousHtmlOverflow = html.style.overflow;
    const previousBodyOverflow = body.style.overflow;
    html.style.background = HOME_BG;
    body.style.background = HOME_BG;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.background = previousHtml;
      body.style.background = previousBody;
      html.style.overflow = previousHtmlOverflow;
      body.style.overflow = previousBodyOverflow;
    };
  }, []);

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
    <main className="home-screen flex h-[100dvh] min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-[#0d051a] font-sans text-primary">
      <form
        onSubmit={start}
        className="flex h-full w-full max-w-sm flex-col items-center justify-center px-6 text-center"
      >
        <div className="flex w-full items-center justify-center rounded-full border border-divider bg-surface px-8 py-4 shadow-[0_0_32px_rgba(0,245,255,0.22)]">
          <h1 className={`${ui.display} text-6xl leading-none font-extrabold tracking-tight sm:text-7xl`}>
            <span className="text-neon-turquoise">Hey</span>
            <span className="text-neon-pink">DJ!</span>
          </h1>
        </div>
        <p className="mt-4 text-sm font-bold tracking-[0.28em] text-secondary uppercase sm:text-base">
          YOU ARE THE DJ
        </p>
        <label
          htmlFor="stage-name"
          className={`${ui.display} mt-10 whitespace-nowrap text-[26px] leading-tight font-extrabold text-primary sm:mt-12 sm:text-4xl`}
        >
          Choose your stage name
        </label>
        <div className="mt-6 flex w-full flex-col gap-4">
          <input
            id="stage-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
            placeholder="Your name on the dance floor"
            className="h-16 w-full rounded-3xl border border-[#3A2466] bg-elevated px-5 py-4 text-center text-base font-semibold text-primary outline-none placeholder:text-secondary focus:border-neon-turquoise"
          />
          {error ? <p className="w-full text-center text-sm font-bold text-error">{error}</p> : null}
          <button
            type="submit"
            data-ripple="pink"
            className="inline-flex h-16 w-full items-center justify-center rounded-3xl bg-neon-pink text-base font-extrabold tracking-wide text-ink uppercase hover:scale-[1.02] active:scale-[0.97]"
          >
            START
          </button>
        </div>
      </form>
    </main>
  );
}
