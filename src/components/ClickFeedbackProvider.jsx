"use client";

import { useEffect, useRef, useState } from "react";

const RIPPLE_MS = 450;
const INTERACTIVE_SELECTOR = 'button, a, [role="button"], [data-song-card], [data-poll-box]';

const TONES = {
  pink: { color: "#FF0A8C", opacity: 0.55 },
  purple: { color: "#C02BFF", opacity: 0.55 },
  turquoise: { color: "#00F5FF", opacity: 0.55 },
  green: { color: "#39FF14", opacity: 0.55 },
  default: { color: "#00F5FF", opacity: 0.32 },
};

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function classText(element) {
  return typeof element.className === "string" ? element.className : element.getAttribute("class") || "";
}

function labelText(element) {
  return `${element.getAttribute("aria-label") || ""} ${element.textContent || ""}`.replace(/\s+/g, " ").trim().toLowerCase();
}

function rippleTone(element) {
  const tagged = element.closest("[data-ripple]");
  const named = tagged?.getAttribute("data-ripple");
  if (named && TONES[named]) return TONES[named];

  if (element.closest("[data-poll-box]")) return TONES.purple;

  const text = labelText(element);
  const classes = classText(element);

  if (
    element.hasAttribute("data-heart-like") ||
    classes.includes("bg-neon-pink") ||
    text.includes("request a song") ||
    text.includes("send request") ||
    text === "start" ||
    text.includes("like") ||
    text.includes("unlike")
  ) {
    return TONES.pink;
  }

  if (
    classes.includes("bg-neon-green") ||
    text.includes("approve") ||
    text.includes("keep the party going") ||
    text.includes("added")
  ) {
    return TONES.green;
  }

  if (
    classes.includes("neon-turquoise") ||
    classes.includes("bg-neon-turquoise") ||
    text.includes("play") ||
    text.includes("pause") ||
    text.includes("next track") ||
    element.tagName === "A"
  ) {
    return TONES.turquoise;
  }

  return TONES.default;
}

function isDisabled(element) {
  return Boolean(
    element.closest("button:disabled, [aria-disabled='true'], [disabled]")
  );
}

export function ClickFeedbackProvider({ children }) {
  const [ripples, setRipples] = useState([]);
  const nextId = useRef(0);
  const timers = useRef(new Map());

  useEffect(() => {
    function removeRipple(id) {
      const timer = timers.current.get(id);
      if (timer) {
        window.clearTimeout(timer);
        timers.current.delete(id);
      }
      setRipples((current) => current.filter((ripple) => ripple.id !== id));
    }

    function onPointerDown(event) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const origin = event.target;
      if (!(origin instanceof Element)) return;

      const interactive = origin.closest(INTERACTIVE_SELECTOR);
      if (!interactive || isDisabled(interactive)) return;

      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(12);
      }

      if (prefersReducedMotion()) return;

      const id = nextId.current + 1;
      nextId.current = id;
      const tone = rippleTone(interactive);
      setRipples((current) => [
        ...current.slice(-11),
        {
          id,
          x: event.clientX,
          y: event.clientY,
          color: tone.color,
          opacity: tone.opacity,
        },
      ]);
      timers.current.set(
        id,
        window.setTimeout(() => removeRipple(id), RIPPLE_MS + 40)
      );
    }

    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current.clear();
    };
  }, []);

  function handleAnimationEnd(id) {
    const timer = timers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
    setRipples((current) => current.filter((ripple) => ripple.id !== id));
  }

  return (
    <>
      {children}
      <div className="pointer-events-none fixed inset-0 z-[80] overflow-hidden" aria-hidden="true">
        {ripples.map((ripple) => (
          <span
            key={ripple.id}
            className="click-ripple"
            style={{
              left: ripple.x,
              top: ripple.y,
              borderColor: ripple.color,
              "--ripple-opacity": ripple.opacity,
            }}
            onAnimationEnd={() => handleAnimationEnd(ripple.id)}
          />
        ))}
      </div>
    </>
  );
}
