/** Lucide icons stay flat at a 2px stroke. */
export const ICON_STROKE = 2;

/**
 * Shared class strings.
 * Solid neon fills always pair with text-ink so label text stays #05020A.
 */
export const ui = {
  page: "min-h-screen bg-background font-sans text-primary",
  display: "font-display",
  muted: "text-secondary",
  surface: "border border-divider bg-surface",
  elevated: "border border-divider bg-elevated",
  cta: "inline-flex items-center justify-center rounded-full bg-neon-pink px-5 py-3 font-extrabold text-ink",
  badgeApproved:
    "inline-flex items-center gap-1 rounded-full bg-neon-green px-2.5 py-1 text-xs font-extrabold whitespace-nowrap text-ink",
  badgePending:
    "inline-flex items-center rounded-full border border-divider bg-elevated px-2.5 py-1 text-xs font-bold text-secondary",
  upvote:
    "inline-flex items-center gap-1 rounded-full bg-neon-purple px-2.5 py-1 text-xs font-extrabold text-ink",
  reject:
    "inline-flex items-center justify-center rounded-full bg-error px-3 py-2 text-sm font-extrabold text-ink",
  heroGlow: "shadow-glow-turquoise",
  heroGlowPink: "shadow-glow-pink",
};
