function cover(from, to) {
  return `radial-gradient(circle at 50% 50%, #05020A 0 15%, transparent 16%), linear-gradient(145deg, ${from} 0%, ${to} 46%, #05020A 100%)`;
}

/** Fallback vinyl for a guest-typed song that is not in the loaded party list. */
export const CUSTOM_COVER = cover("#2A1A47", "#170C2B");
export const CUSTOM_BPM = 120;
export const CUSTOM_DURATION = 210;

export const POLL_QUESTION = "What should play next on the dance floor?";

export function toTrack(item) {
  if (!item || item.id == null || !item.title) return null;
  return {
    id: String(item.id),
    title: item.title,
    artist: typeof item.artist === "string" ? item.artist : "",
    album: typeof item.album === "string" ? item.album : "",
    coverUrl: typeof item.coverUrl === "string" ? item.coverUrl : "",
    coverGradient: typeof item.coverGradient === "string" ? item.coverGradient : CUSTOM_COVER,
    previewUrl: typeof item.previewUrl === "string" ? item.previewUrl : "",
    bpm: Number(item.bpm) > 0 ? Number(item.bpm) : CUSTOM_BPM,
    duration: Number(item.duration) > 0 ? Number(item.duration) : CUSTOM_DURATION,
  };
}
