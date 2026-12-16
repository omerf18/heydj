"use client";

import { useEffect, useState } from "react";

// const COLORS = ["#", "#00F5FF", "#", "#C02BFF"];
const COLORS = ["#39FF14", "#00F5FF", "#FF0A8C", "#C02BFF"];
const COLOR_HOLD_MS = 1000;

function VinylMark() {
  return (
    <svg width="112" height="112" viewBox="0 0 112 112" aria-hidden="true">
      <circle cx="56" cy="56" r="52" fill="none" stroke="#05020A" strokeWidth="8" />
      <circle cx="56" cy="56" r="34" fill="none" stroke="#05020A" strokeWidth="4" />
      <circle cx="56" cy="56" r="8" fill="#05020A" />
    </svg>
  );
}

export function HeyDJEffect({ active }) {
  const [colorIndex, setColorIndex] = useState(0);

  useEffect(() => {
    if (!active) return undefined;
    setColorIndex(0);
    const timer = window.setInterval(() => {
      setColorIndex((current) => (current + 1) % COLORS.length);
    }, COLOR_HOLD_MS);
    return () => window.clearInterval(timer);
  }, [active]);

  if (!active) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center transition-colors duration-700"
      style={{ backgroundColor: COLORS[colorIndex] }}
      role="img"
      aria-label="HeyDJ!"
    >
      <div className="flex flex-col items-center gap-4">
        <VinylMark />
        <p className="font-display text-6xl leading-none font-extrabold text-ink">HeyDJ!</p>
      </div>
    </div>
  );
}
