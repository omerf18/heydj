"use client";

import { useState } from "react";
import { CUSTOM_COVER } from "./catalog";

export function CoverArt({ gradient, coverUrl, title, className }) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(coverUrl) && !failed;

  return (
    <div
      className={`shrink-0 overflow-hidden rounded-lg border border-divider bg-elevated ${className}`}
      style={showImage ? undefined : { backgroundImage: gradient || CUSTOM_COVER }}
      role="img"
      aria-label={`${title} cover`}
    >
      {showImage ? (
        <img src={coverUrl} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : null}
    </div>
  );
}

export function ArtistAlbum({ artist, album, className = "text-sm leading-tight font-semibold text-secondary" }) {
  return (
    <p className={className}>
      {artist}
      {album ? <span className="text-[13px] font-semibold text-secondary"> · {album}</span> : null}
    </p>
  );
}
