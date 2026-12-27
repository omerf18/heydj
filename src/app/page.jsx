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
  const canStart = name.trim().length >= 3;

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
    if (stageName.length < 3) {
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
        className="flex h-full w-full flex-col items-center justify-center text-center"
      >
        <div className="mx-auto flex w-[80%] max-w-sm items-center justify-center rounded-full border border-divider bg-surface px-4 py-3 shadow-[0_0_32px_rgba(0,245,255,0.22)]">
          <h1 className={`${ui.display} text-center text-[clamp(3.35rem,18.9vw,4.6rem)] leading-none font-extrabold tracking-tight sm:text-[5.65rem]`}>
            <span className="text-neon-turquoise">Hey</span>
            <span className="text-neon-pink">DJ!</span>
          </h1>
        </div>
        <p className="mt-3 text-sm font-bold tracking-[0.28em] text-secondary uppercase">
          YOU ARE THE DJ
        </p>
        <label
          htmlFor="stage-name"
          className={`${ui.display} mt-8 whitespace-nowrap text-[22px] leading-tight font-extrabold text-primary sm:mt-10 sm:text-[26px]`}
        >
          Choose your stage name
        </label>
        <div className="mt-5 flex w-full flex-col items-center gap-4">
          <input
            id="stage-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
            placeholder="Your name on the dance floor"
            className="mx-auto h-12 w-[80%] max-w-sm rounded-3xl border border-[#3A2466] bg-elevated px-10 text-center text-sm font-semibold text-primary outline-none placeholder:text-secondary focus:border-neon-turquoise"
          />
          {error ? (
            <p className="mx-auto w-[80%] max-w-sm text-center text-sm font-bold text-error">{error}</p>
          ) : null}
          <button
            type="submit"
            data-ripple="pink"
            disabled={!canStart}
            className={`home-start mx-auto inline-flex h-12 w-[80%] max-w-sm items-center justify-center rounded-3xl text-sm font-extrabold tracking-wide uppercase transition-all duration-200 ${
              canStart
                ? "cursor-pointer bg-neon-pink text-ink shadow-[0_0_18px_rgba(255,10,140,0.38)] hover:scale-[1.02] active:scale-[0.97]"
                : "cursor-not-allowed bg-neon-pink text-ink opacity-45 shadow-none"
            }`}
          >
            START
          </button>
        </div>
      </form>
    </main>
  );
}
