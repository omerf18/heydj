"use client";

import { useEffect, useState } from "react";
import { CUSTOM_BPM, CUSTOM_COVER, CUSTOM_DURATION } from "./catalog";
import { upgradeArtworkUrl } from "./cover-art";
import { DEFAULT_SONGS } from "./heydj-state";

const SEARCH_URL = "https://itunes.apple.com/search";
const CATALOG_CACHE_KEY = "heydj_default_catalog_v3";

export const DEFAULT_SONG_LOOKUPS = [
  { query: "שרית חדד חגיגה", fallbackTitle: "חגיגה", fallbackArtist: "שרית חדד", bpm: 128, country: "IL" },
  { query: "Black Eyed Peas I Gotta Feeling", fallbackTitle: "I Gotta Feeling", fallbackArtist: "Black Eyed Peas", bpm: 128 },
  { query: "אקסום בא לשכונה בחור חדש", fallbackTitle: "בא לשכונה בחור חדש", fallbackArtist: "אקסום", bpm: 118, country: "IL" },
  { query: "עומר אדם הופה", fallbackTitle: "הופה", fallbackArtist: "עומר אדם", bpm: 124, country: "IL" },
  { query: "Cardi B Bad Bunny J Balvin I Like It", fallbackTitle: "I Like It", fallbackArtist: "Cardi B, Bad Bunny & J Balvin", bpm: 136 },
];

export const DEFAULT_PARTY_QUERIES = [
  { query: "עומר אדם ומשה פרץ היא רק רוצה לרקוד", fallbackTitle: "היא רק רוצה לרקוד", fallbackArtist: "עומר אדם ומשה פרץ", bpm: 124, country: "IL" },
  { query: "שרית חדד חגיגה", fallbackTitle: "חגיגה", fallbackArtist: "שרית חדד", bpm: 128, country: "IL" },
  { query: "נועה קירל פנתרה", fallbackTitle: "פנתרה", fallbackArtist: "נועה קירל", bpm: 120, country: "IL" },
  { query: "ליאור נרקיס ועומר אדם מהפכה של שמחה", fallbackTitle: "מהפכה של שמחה", fallbackArtist: "ליאור נרקיס ועומר אדם", bpm: 130, country: "IL" },
  { query: "דודו אהרון שם טבעת עליה", fallbackTitle: "שם טבעת עליה", fallbackArtist: "דודו אהרון", bpm: 126, country: "IL" },
  { query: "רינת בר חיכיתי לך", fallbackTitle: "חיכיתי לך", fallbackArtist: "רינת בר", bpm: 125, country: "IL" },
  { query: "שוטי הנבואה הילדים קופצים", fallbackTitle: "הילדים קופצים", fallbackArtist: "שוטי הנבואה", bpm: 112, country: "IL" },
  { query: "Balkan Beat Box Hermetico", fallbackTitle: "Hermetico", fallbackArtist: "Balkan Beat Box", bpm: 128, country: "IL" },
  { query: "אנה זק לך לישון", fallbackTitle: "לך לישון", fallbackArtist: "אנה זק", bpm: 118, country: "IL" },
  { query: "סטטיק ובן אל תבורי סלסולים", fallbackTitle: "סלסולים", fallbackArtist: "סטטיק ובן אל תבורי", bpm: 122, country: "IL" },
  { query: "עדן בן זקן מלכת השושנים", fallbackTitle: "מלכת השושנים", fallbackArtist: "עדן בן זקן", bpm: 120, country: "IL" },
  { query: "Infected Mushroom Becoming Insane", fallbackTitle: "Becoming Insane", fallbackArtist: "Infected Mushroom", bpm: 145, country: "IL" },
  { query: "ABBA Dancing Queen", fallbackTitle: "Dancing Queen", fallbackArtist: "ABBA", bpm: 100 },
  { query: "Mark Ronson Uptown Funk Bruno Mars", fallbackTitle: "Uptown Funk", fallbackArtist: "Mark Ronson feat. Bruno Mars", bpm: 115 },
  { query: "Whitney Houston I Wanna Dance With Somebody", fallbackTitle: "I Wanna Dance With Somebody", fallbackArtist: "Whitney Houston", bpm: 118 },
  { query: "Earth Wind Fire September", fallbackTitle: "September", fallbackArtist: "Earth, Wind & Fire", bpm: 126 },
  { query: "Black Eyed Peas I Gotta Feeling", fallbackTitle: "I Gotta Feeling", fallbackArtist: "Black Eyed Peas", bpm: 128 },
  { query: "Beyonce Crazy in Love", fallbackTitle: "Crazy in Love", fallbackArtist: "Beyoncé", bpm: 99 },
  { query: "Rihanna We Found Love", fallbackTitle: "We Found Love", fallbackArtist: "Rihanna", bpm: 128 },
  { query: "Pitbull Give Me Everything Ne-Yo", fallbackTitle: "Give Me Everything", fallbackArtist: "Pitbull feat. Ne-Yo", bpm: 129 },
];

/** Fisher-Yates shuffle. Returns a new array. */
export function shuffleArray(list) {
  const next = [...list];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    const current = next[index];
    next[index] = next[swapIndex];
    next[swapIndex] = current;
  }
  return next;
}

function mapSong(item) {
  if (!item || item.trackId == null || !item.trackName) return null;
  return {
    id: String(item.trackId),
    title: item.trackName,
    artist: item.artistName || "",
    album: item.collectionName || "",
    coverUrl: item.artworkUrl100 ? upgradeArtworkUrl(item.artworkUrl100) : "",
    previewUrl: item.previewUrl || "",
    duration: Math.round((item.trackTimeMillis || 30000) / 1000),
    coverGradient: CUSTOM_COVER,
    bpm: CUSTOM_BPM,
  };
}

function emptyResult(message) {
  return { songs: [], message };
}

function fallbackPartyTrack(entry, index) {
  return {
    id: `party-fallback-${index}`,
    title: entry.fallbackTitle,
    artist: entry.fallbackArtist,
    album: "",
    coverUrl: "",
    previewUrl: "",
    duration: CUSTOM_DURATION,
    bpm: entry.bpm,
    coverGradient: CUSTOM_COVER,
  };
}

function normalizeCachedTrack(item, entry) {
  if (!item || item.id == null || !item.title) return null;
  return {
    id: String(item.id),
    title: item.title,
    artist: typeof item.artist === "string" ? item.artist : entry.fallbackArtist,
    album: typeof item.album === "string" ? item.album : "",
    coverUrl: typeof item.coverUrl === "string" ? upgradeArtworkUrl(item.coverUrl) : "",
    previewUrl: typeof item.previewUrl === "string" ? item.previewUrl : "",
    duration: Number(item.duration) > 0 ? Number(item.duration) : CUSTOM_DURATION,
    bpm: Number(item.bpm) > 0 ? Number(item.bpm) : entry.bpm,
    coverGradient: typeof item.coverGradient === "string" ? item.coverGradient : CUSTOM_COVER,
  };
}

function readCachedCatalog() {
  try {
    const raw = localStorage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length !== DEFAULT_PARTY_QUERIES.length) return null;
    const tracks = parsed.map((item, index) => normalizeCachedTrack(item, DEFAULT_PARTY_QUERIES[index]));
    if (tracks.some((track) => !track)) return null;
    return tracks;
  } catch {
    return null;
  }
}

function fallbackDefaultSong(entry, index) {
  const baked = DEFAULT_SONGS[index];
  if (baked?.coverUrl) return { ...baked };
  return {
    id: `default-fallback-${index}`,
    title: entry.fallbackTitle,
    artist: entry.fallbackArtist,
    album: "",
    coverUrl: "",
    previewUrl: "",
    duration: CUSTOM_DURATION,
    bpm: entry.bpm,
    coverGradient: CUSTOM_COVER,
    fallbackTitle: entry.fallbackTitle,
    fallbackArtist: entry.fallbackArtist,
  };
}

async function fetchDefaultSong(entry, index) {
  const country = entry.country ? `&country=${encodeURIComponent(entry.country)}` : "";
  const url = `${SEARCH_URL}?term=${encodeURIComponent(entry.query)}&media=music&entity=song&limit=5${country}`;
  try {
    const response = await fetch(url);
    if (!response.ok) return fallbackDefaultSong(entry, index);
    const data = await response.json();
    const results = Array.isArray(data?.results) ? data.results : [];
    const match =
      results.find((item) => item?.trackName === entry.fallbackTitle) ||
      results.find((item) => String(item?.trackName || "").includes(entry.fallbackTitle)) ||
      results[0];
    const song = mapSong(match);
    if (!song) return fallbackDefaultSong(entry, index);
    return {
      ...song,
      bpm: entry.bpm,
      fallbackTitle: entry.fallbackTitle,
      fallbackArtist: entry.fallbackArtist,
    };
  } catch {
    return fallbackDefaultSong(entry, index);
  }
}

/** Resolve the five default queue songs from iTunes, with baked metadata as fallback. */
export async function lookupDefaultSongs() {
  return Promise.all(DEFAULT_SONG_LOOKUPS.map((entry, index) => fetchDefaultSong(entry, index)));
}

async function fetchPartyHit(entry, index) {
  const country = entry.country ? `&country=${encodeURIComponent(entry.country)}` : "";
  const url = `${SEARCH_URL}?term=${encodeURIComponent(entry.query)}&media=music&entity=song&limit=1${country}`;
  try {
    const response = await fetch(url);
    if (!response.ok) return fallbackPartyTrack(entry, index);
    const data = await response.json();
    const song = Array.isArray(data?.results) ? mapSong(data.results[0]) : null;
    if (!song) return fallbackPartyTrack(entry, index);
    return { ...song, bpm: entry.bpm };
  } catch {
    return fallbackPartyTrack(entry, index);
  }
}

/**
 * Twenty party hits from iTunes. Cached metadata loads immediately, then the
 * list is shuffled so Hebrew and English songs mix on every load.
 */
export async function loadDefaultITunesCatalog() {
  const cached = typeof localStorage !== "undefined" ? readCachedCatalog() : null;
  if (cached) return shuffleArray(cached);

  const tracks = await Promise.all(DEFAULT_PARTY_QUERIES.map((entry, index) => fetchPartyHit(entry, index)));
  try {
    localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(tracks));
  } catch {
    /* Private mode should still show this session's list. */
  }
  return shuffleArray(tracks);
}

/**
 * Search iTunes from the browser so each guest uses their own rate limit.
 * Returns an empty list plus a next-step message when the search cannot complete.
 */
export async function searchITunesSongs(query) {
  const term = String(query || "").trim();
  if (!term) return emptyResult("");

  const url = `${SEARCH_URL}?term=${encodeURIComponent(term)}&media=music&entity=song&limit=15`;

  try {
    const response = await fetch(url);
    if (response.status === 403 || response.status === 429) {
      return emptyResult(
        "iTunes is limiting searches from this network. Wait a moment, then try the search again."
      );
    }
    if (!response.ok) {
      return emptyResult(
        "iTunes search is unavailable right now. Try again in a moment, or add the song yourself."
      );
    }

    const data = await response.json();
    const songs = Array.isArray(data?.results) ? data.results.map(mapSong).filter(Boolean) : [];
    if (songs.length === 0) {
      return emptyResult("No songs match that search. Try another title or artist, or add the song yourself.");
    }
    return { songs, message: "" };
  } catch {
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    return emptyResult(
      offline
        ? "You are offline. Reconnect, then search again. You can still add a song by title and artist."
        : "iTunes search did not respond. Check your connection and try again, or add the song yourself."
    );
  }
}

/** Debounce a search box by 400ms. An empty query skips the network. */
export function useSongSearch(query) {
  const term = String(query || "").trim();
  const [songs, setSongs] = useState([]);
  const [message, setMessage] = useState("");
  const [settledTerm, setSettledTerm] = useState("");

  useEffect(() => {
    if (!term) {
      setSettledTerm("");
      return undefined;
    }

    let active = true;
    const timer = window.setTimeout(() => {
      searchITunesSongs(term).then((result) => {
        if (!active) return;
        setSongs(result.songs);
        setMessage(result.message);
        setSettledTerm(term);
      });
    }, 400);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [term]);

  const settled = term === settledTerm;
  return {
    songs: settled ? songs : [],
    message: settled ? message : "",
    searching: term.length > 0 && !settled,
  };
}
