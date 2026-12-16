/**
 * Lightweight Web Audio preview.
 * A short house-style loop whose pulse follows the track BPM.
 * Nothing plays until a local user action calls playPreview.
 */

let audioContext = null;
let master = null;
let noiseBuffer = null;
let timer = null;
let nextTime = 0;
let step = 0;
let activeBpm = 120;
let isRunning = false;
const activeNodes = new Set();

const BASS_NOTES = [110, 110, 130.81, 98];

function getContext() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioContext) audioContext = new Ctx();
  return audioContext;
}

function getMaster(context) {
  if (!master) {
    master = context.createGain();
    master.gain.value = 0.0001;
    master.connect(context.destination);
  }
  return master;
}

function getNoise(context) {
  if (noiseBuffer) return noiseBuffer;
  const length = context.sampleRate;
  noiseBuffer = context.createBuffer(1, length, context.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let index = 0; index < length; index += 1) {
    data[index] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

function remember(node) {
  activeNodes.add(node);
  node.onended = () => activeNodes.delete(node);
}

function kick(context, destination, time) {
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(168, time);
  osc.frequency.exponentialRampToValueAtTime(48, time + 0.09);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(0.55, time + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.2);
  osc.connect(gain);
  gain.connect(destination);
  osc.start(time);
  osc.stop(time + 0.22);
  remember(osc);
}

function hat(context, destination, time, accent) {
  const noise = context.createBufferSource();
  noise.buffer = getNoise(context);
  const filter = context.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 7000;
  const gain = context.createGain();
  gain.gain.setValueAtTime(accent ? 0.1 : 0.045, time);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  noise.start(time);
  noise.stop(time + 0.05);
  remember(noise);
}

function clap(context, destination, time) {
  [0, 0.012].forEach((offset) => {
    const noise = context.createBufferSource();
    noise.buffer = getNoise(context);
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1800;
    filter.Q.value = 0.7;
    const gain = context.createGain();
    const start = time + offset;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.22, start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    noise.start(start);
    noise.stop(start + 0.1);
    remember(noise);
  });
}

function bass(context, destination, time, frequency) {
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(frequency, time);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(0.16, time + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
  osc.connect(gain);
  gain.connect(destination);
  osc.start(time);
  osc.stop(time + 0.2);
  remember(osc);
}

function stab(context, destination, time) {
  [220, 277.18, 329.63].forEach((frequency) => {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(frequency, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.045, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.28);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(time);
    osc.stop(time + 0.3);
    remember(osc);
  });
}

function schedule() {
  const context = audioContext;
  if (!context || !isRunning || !master) return;
  if (nextTime < context.currentTime - 0.2) {
    nextTime = context.currentTime + 0.05;
  }

  const eighth = 60 / activeBpm / 2;
  while (nextTime < context.currentTime + 0.12) {
    const slot = step % 8;
    const bar = Math.floor(step / 8);
    const onBeat = slot % 2 === 0;

    if (slot === 0 || slot === 2 || slot === 6) {
      kick(context, master, nextTime);
    }
    if (slot === 0 || slot === 6) {
      bass(context, master, nextTime, BASS_NOTES[bar % BASS_NOTES.length]);
    }
    if (slot === 0) stab(context, master, nextTime);
    if (slot === 4) clap(context, master, nextTime);
    hat(context, master, nextTime, onBeat);

    nextTime += eighth;
    step += 1;
  }
}

function silence(context) {
  if (!master) return;
  const now = context.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
  activeNodes.forEach((node) => {
    try {
      node.stop();
    } catch {
      /* already stopped */
    }
  });
  activeNodes.clear();
}

function startLoop(bpm) {
  const context = getContext();
  if (!context) return;
  const destination = getMaster(context);
  const safeBpm = Number.isFinite(bpm) && bpm > 0 ? bpm : 120;

  if (timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }

  activeBpm = safeBpm;
  isRunning = true;
  nextTime = context.currentTime + 0.06;
  step = 0;

  const now = context.currentTime;
  destination.gain.cancelScheduledValues(now);
  destination.gain.setValueAtTime(0.0001, now);
  destination.gain.exponentialRampToValueAtTime(0.85, now + 0.04);
  timer = window.setInterval(schedule, 25);
  schedule();
}

export function playPreview(bpm) {
  const context = getContext();
  if (!context) return;
  const resume = context.state === "suspended" ? context.resume() : Promise.resolve();
  resume
    .then(() => {
      if (context.state === "running") startLoop(bpm);
    })
    .catch(() => {
      /* Autoplay can block until the next gesture. */
    });
}

export function pausePreview() {
  isRunning = false;
  if (timer !== null && typeof window !== "undefined") {
    window.clearInterval(timer);
    timer = null;
  }
  if (audioContext) silence(audioContext);
}

export function isPreviewPlaying() {
  return isRunning;
}

let previewEl = null;
let previewActive = false;
let activePreviewUrl = "";
let endedHandler = null;

function getPreviewElement() {
  if (typeof window === "undefined") return null;
  if (!previewEl) {
    previewEl = new Audio();
    previewEl.preload = "auto";
    previewEl.onended = () => {
      if (!previewActive) return;
      const time = Number.isFinite(previewEl.duration) ? previewEl.duration : previewEl.currentTime || 0;
      previewActive = false;
      endedHandler?.(time);
    };
  }
  return previewEl;
}

function stopClip() {
  previewActive = false;
  activePreviewUrl = "";
  if (!previewEl) return;
  previewEl.pause();
  previewEl.removeAttribute("src");
  previewEl.load();
}

export function setPreviewEndedHandler(handler) {
  endedHandler = typeof handler === "function" ? handler : null;
}

export function readPreviewClock() {
  if (!previewActive || !previewEl) return null;
  return {
    currentTime: previewEl.currentTime || 0,
    duration: Number.isFinite(previewEl.duration) ? previewEl.duration : 0,
    ended: previewEl.ended,
  };
}

function seekClip(audio, seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0.2) return;
  try {
    const max = Number.isFinite(audio.duration) ? Math.max(0, audio.duration - 0.05) : seconds;
    audio.currentTime = Math.min(seconds, max);
  } catch {
    /* Metadata can arrive a moment after play(). */
  }
}

/**
 * Play an iTunes preview when previewUrl is set. Otherwise run the synth loop.
 * play() is called in the same turn as the click so the browser allows audio.
 */
export function playTrack({ previewUrl: url, bpm, startAt = 0 } = {}) {
  const safeStart = Number.isFinite(startAt) ? Math.max(0, startAt) : 0;
  if (!url) {
    stopClip();
    playPreview(bpm);
    return;
  }

  const audio = getPreviewElement();
  if (!audio) return;
  pausePreview();

  const sameClip = activePreviewUrl === url && audio.getAttribute("src");
  const clipLength = Number.isFinite(audio.duration) ? audio.duration : 0;
  const atEnd = Boolean(audio.ended) || (clipLength > 0 && safeStart >= clipLength - 0.25);
  previewActive = true;
  activePreviewUrl = url;

  if (!sameClip) {
    audio.src = url;
  } else if (safeStart < 0.2 || atEnd) {
    audio.currentTime = 0;
  }

  const align = () => {
    if (!previewActive || activePreviewUrl !== url) return;
    if (safeStart < 0.2 || atEnd) return;
    if (Math.abs((audio.currentTime || 0) - safeStart) > 0.6) seekClip(audio, safeStart);
  };

  if (audio.readyState >= 1) align();
  else audio.addEventListener("loadedmetadata", align, { once: true });

  const pending = audio.play();
  if (pending && typeof pending.catch === "function") {
    pending.catch(() => {
      if (!previewActive || activePreviewUrl !== url) return;
      stopClip();
      playPreview(bpm);
    });
  }
}

export function pauseTrack() {
  previewActive = false;
  if (previewEl) previewEl.pause();
  pausePreview();
}
