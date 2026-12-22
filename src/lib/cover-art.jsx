"use client";

import { useState } from "react";
import { CUSTOM_COVER } from "./catalog";

export function upgradeArtworkUrl(url) {
  if (typeof url !== "string" || !url) return "";
  return url.replace(/\/\d+x\d+(bb)?\./, "/600x600$1.");
}

export function CoverArt({ gradient, coverUrl, title, className }) {
  const [failed, setFailed] = useState(false);
  const src = upgradeArtworkUrl(coverUrl);
  const showImage = Boolean(src) && !failed;

  return (
    <div
      className={`shrink-0 overflow-hidden rounded-lg border border-divider bg-elevated ${className}`}
      style={showImage ? undefined : { backgroundImage: gradient || CUSTOM_COVER }}
      role="img"
      aria-label={`${title} cover`}
    >
      {showImage ? (
        <img src={src} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : null}
    </div>
  );
}

export function PollCover({ gradient, coverUrl, title }) {
  const [failed, setFailed] = useState(false);
  const src = upgradeArtworkUrl(coverUrl);
  const showImage = Boolean(src) && !failed;

  return (
    <div
      className="relative mx-auto aspect-square h-auto max-h-full w-full overflow-hidden rounded-2xl bg-elevated"
      role="img"
      aria-label={`${title} cover`}
    >
      {showImage ? (
        <img
          src={src}
          alt=""
          className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl brightness-[0.38]"
        />
      ) : (
        <div className="absolute inset-0" style={{ backgroundImage: gradient || CUSTOM_COVER }} />
      )}
      <div className="absolute inset-0 bg-background/35" />
      {showImage ? (
        <img
          src={src}
          alt=""
          className="relative z-10 h-full w-full object-contain"
          onError={() => setFailed(true)}
        />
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
