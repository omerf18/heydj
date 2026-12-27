"use client";

import { useEffect, useRef } from "react";

const CONFETTI_COLORS = ["#FF0A8C", "#00F5FF", "#C02BFF", "#39FF14", "#FF4FD8", "#F7F3FF"];
const CONFETTI_MS = 4500;
const CONFETTI_FADE_START_MS = 3200;
const CONFETTI_FADE_MS = 1300;

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function makePiece(width, height, fromLeft) {
  const streamer = Math.random() < 0.4;
  return {
    x: fromLeft ? rand(0, width * 0.14) : rand(width * 0.86, width),
    y: height + rand(0, 18),
    vx: (fromLeft ? 1 : -1) * rand(5.2, 12.4) + rand(-1.8, 1.8),
    vy: -rand(10.4, 16.2),
    w: streamer ? rand(2.4, 4.2) : rand(7, 12),
    h: streamer ? rand(16, 30) : rand(8, 14),
    rot: rand(0, Math.PI * 2),
    rotSpeed: rand(-0.24, 0.24),
    tilt: rand(0, Math.PI * 2),
    tiltSpeed: rand(0.14, 0.32),
    sway: rand(0, Math.PI * 2),
    swaySpeed: rand(0.07, 0.16),
    flutter: rand(0.7, 1.8),
    drag: rand(0.984, 0.993),
    gravity: rand(0.11, 0.18),
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
  };
}

export function RequestCelebration({ active, leaving, message }) {
  const canvasRef = useRef(null);
  const frameRef = useRef(0);

  useEffect(() => {
    if (!active) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = 80 + Math.floor(Math.random() * 41);
    const pieces = Array.from({ length: count }, (_, index) =>
      makePiece(window.innerWidth, window.innerHeight, index % 2 === 0)
    );
    const started = performance.now();

    const tick = (now) => {
      const elapsed = now - started;
      const fade =
        elapsed < CONFETTI_FADE_START_MS
          ? 1
          : Math.max(0, 1 - (elapsed - CONFETTI_FADE_START_MS) / CONFETTI_FADE_MS);
      const width = window.innerWidth;
      const height = window.innerHeight;
      ctx.clearRect(0, 0, width, height);

      for (const piece of pieces) {
        piece.vx *= piece.drag;
        piece.vy = piece.vy * piece.drag + piece.gravity;
        piece.sway += piece.swaySpeed;
        piece.tilt += piece.tiltSpeed;
        piece.rot += piece.rotSpeed;
        piece.x += piece.vx + Math.sin(piece.sway) * piece.flutter;
        piece.y += piece.vy;

        ctx.save();
        ctx.translate(piece.x, piece.y);
        ctx.rotate(piece.rot);
        ctx.scale(Math.max(0.12, Math.abs(Math.cos(piece.tilt))), 1);
        ctx.globalAlpha = fade;
        ctx.fillStyle = piece.color;
        ctx.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
        ctx.restore();
      }

      if (elapsed < CONFETTI_MS) {
        frameRef.current = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    frameRef.current = window.requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    return () => {
      window.cancelAnimationFrame(frameRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <>
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-40 h-screen w-screen"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
        role="status"
      >
        <p
          className={`request-celebration w-[min(100%-2.5rem,20rem)] rounded-3xl border border-neon-turquoise bg-surface px-6 py-5 text-center text-xl font-extrabold text-primary ${
            leaving ? "request-celebration-leave" : ""
          }`}
        >
          {message}
        </p>
      </div>
    </>
  );
}
