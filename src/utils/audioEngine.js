// Web Audio API Engine for High-Precision Playback, Master Clock, and Trimming
// Features ID3 tag cleaning, Web Audio decoding, and seamless HTML5 Audio fallback.

let sharedAudioContext = null;

export function getAudioContext() {
  if (!sharedAudioContext) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    sharedAudioContext = new AudioCtx();
  }
  if (sharedAudioContext.state === "suspended") {
    sharedAudioContext.resume().catch(() => {});
  }
  return sharedAudioContext;
}

/**
 * Strips ID3v2 header from MP3 ArrayBuffer so decodeAudioData doesn't fail.
 */
function cleanMp3Buffer(arrayBuffer) {
  try {
    const bytes = new Uint8Array(arrayBuffer);
    if (bytes.length > 10 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
      // ID3v2 detected
      const size =
        ((bytes[6] & 0x7f) << 21) |
        ((bytes[7] & 0x7f) << 14) |
        ((bytes[8] & 0x7f) << 7) |
        (bytes[9] & 0x7f);
      const tagEnd = 10 + size;

      // Scan for MPEG sync word (0xFF followed by 0xE0 or higher)
      for (let i = tagEnd; i < Math.min(bytes.length - 1, tagEnd + 8192); i++) {
        if (bytes[i] === 0xff && (bytes[i + 1] & 0xe0) === 0xe0) {
          return arrayBuffer.slice(i);
        }
      }
      if (tagEnd < bytes.length) {
        return arrayBuffer.slice(tagEnd);
      }
    }
  } catch (e) {
    console.warn("Could not clean MP3 buffer:", e);
  }
  return arrayBuffer;
}

/**
 * Decodes an ArrayBuffer or File into an AudioBuffer, with automatic ID3 stripping
 * and native HTMLAudioElement fallback if browser decoding rejects the file.
 */
export async function decodeAudioData(data) {
  const ctx = getAudioContext();
  let arrayBuffer;
  let file = null;

  if (data instanceof File || data instanceof Blob) {
    file = data;
    arrayBuffer = await data.arrayBuffer();
  } else {
    arrayBuffer = data;
  }

  // 1. Try standard decoding
  try {
    const buffer = await decodeBufferWithContext(ctx, arrayBuffer.slice(0));
    return buffer;
  } catch (err1) {
    console.warn("Standard decode failed, attempting ID3 cleanup:", err1);
  }

  // 2. Try ID3 tag stripping
  try {
    const cleaned = cleanMp3Buffer(arrayBuffer.slice(0));
    const buffer = await decodeBufferWithContext(ctx, cleaned);
    return buffer;
  } catch (err2) {
    console.warn("ID3 cleanup decode failed:", err2);
  }

  // 3. Native HTMLAudioElement fallback (can play virtually any audio via OS codecs)
  if (file) {
    console.info("Using Native HTML5 Audio fallback for playback & timeline sync");
    const fallbackTrack = await createFallbackAudioTrack(file);
    return fallbackTrack;
  }

  throw new Error("Could not decode audio data. Please ensure it is a valid MP3 or WAV file.");
}

function decodeBufferWithContext(ctx, bufferCopy) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const ok = (buf) => {
      if (!settled) {
        settled = true;
        resolve(buf);
      }
    };
    const fail = (err) => {
      if (!settled) {
        settled = true;
        reject(err || new Error("decodeAudioData failed"));
      }
    };

    try {
      const p = ctx.decodeAudioData(bufferCopy, ok, fail);
      if (p && typeof p.then === "function") {
        p.then(ok).catch(fail);
      }
    } catch (e) {
      fail(e);
    }
  });
}

/**
 * Inspects the magic bytes of a file to detect its true format,
 * which fixes Instagram Reel audio downloaders that name MP4/AAC files as .mp3.
 */
async function detectActualMimeType(file) {
  try {
    const slice = await file.slice(0, 64).arrayBuffer();
    const bytes = new Uint8Array(slice);

    let ascii = "";
    for (let i = 0; i < Math.min(48, bytes.length); i++) {
      ascii += String.fromCharCode(bytes[i]);
    }

    // Check if the download was actually an HTML error page from Instagram/downloader
    if (
      ascii.includes("<!DOCTYPE") ||
      ascii.includes("<html") ||
      ascii.includes("<HTML") ||
      ascii.includes("403 Forbidden") ||
      ascii.includes("AccessDenied")
    ) {
      throw new Error(
        `"${file.name}" is an HTML webpage/error page from the downloader website, not an audio file. Please re-download the audio or screen-record the reel.`
      );
    }

    // 1. Check for ISO Base Media (MP4 / M4A / AAC container) - 'ftyp' at offset 4
    if (bytes.length >= 8 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
      console.info("Magic bytes: Detected MP4/M4A audio container disguised as MP3!");
      return "audio/mp4";
    }

    // 2. Check for WebM / MKV
    if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
      return "video/webm";
    }

    // 3. Check for Ogg / Opus
    if (bytes.length >= 4 && bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53) {
      return "audio/ogg";
    }

    // 4. Check for WAV (RIFF)
    if (bytes.length >= 4 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
      return "audio/wav";
    }

    // 5. Check for genuine MP3 (ID3 header or MPEG sync)
    if (
      (bytes.length >= 3 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
      (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)
    ) {
      return "audio/mpeg";
    }
  } catch (e) {
    if (e.message && e.message.includes("HTML webpage")) throw e;
    console.warn("Could not inspect magic bytes:", e);
  }

  return file.type || "audio/mpeg";
}

/**
 * Creates a native media element track as a fallback.
 * Automatically handles Instagram Reel audio files disguised with .mp3 extensions.
 */
async function createFallbackAudioTrack(file) {
  const filename = (file.name || "").toLowerCase();

  // Check for DRM protected tracks
  if (filename.endsWith(".m4p")) {
    throw new Error(
      "This file is DRM-protected (.m4p from Apple Music). Please use an unprotected MP3, WAV, or screen-recorded video."
    );
  }

  if (file.size === 0) {
    throw new Error(`"${file.name}" is empty (0 bytes). Please re-download the audio track.`);
  }

  // Detect TRUE format from binary magic bytes (fixes ReelAudio-XXXX.mp3)
  const actualMime = await detectActualMimeType(file);
  console.info(`File "${file.name}" (size: ${file.size} bytes) detected as true MIME: ${actualMime}`);

  // Create candidates to test in order of likelihood
  const candidates = [];

  if (actualMime === "audio/mp4" || actualMime.includes("mp4")) {
    // For audio-only MP4s (like Instagram Reel audio), <audio> with audio/mp4 is best!
    candidates.push({ mime: "audio/mp4", useVideoTag: false });
    candidates.push({ mime: "audio/x-m4a", useVideoTag: false });
    candidates.push({ mime: "audio/aac", useVideoTag: false });
    candidates.push({ mime: "video/mp4", useVideoTag: true });
  } else if (actualMime === "video/webm" || actualMime.includes("webm")) {
    candidates.push({ mime: "audio/webm", useVideoTag: false });
    candidates.push({ mime: "video/webm", useVideoTag: true });
  } else if (actualMime === "audio/ogg") {
    candidates.push({ mime: "audio/ogg", useVideoTag: false });
  } else {
    // Standard audio candidates
    candidates.push({ mime: "audio/mpeg", useVideoTag: false });
    candidates.push({ mime: "audio/mp4", useVideoTag: false });
    candidates.push({ mime: "video/mp4", useVideoTag: true });
  }
  candidates.push({ mime: "", useVideoTag: false }); // Native browser auto-detect

  let lastError = null;

  for (const candidate of candidates) {
    try {
      const track = await tryLoadCandidate(file, candidate);
      if (track) {
        console.info(`Successfully loaded audio track using:`, candidate);
        return track;
      }
    } catch (err) {
      lastError = err;
    }
  }

  throw (
    lastError ||
    new Error(`Could not read "${file.name}". Please convert to standard MP3 or WAV, or drop an MP4 screen-recording.`)
  );
}

function tryLoadCandidate(file, { mime, useVideoTag }) {
  return new Promise((resolve, reject) => {
    // Use file.slice to strictly override the MIME type on the Blob
    const blob = mime ? file.slice(0, file.size, mime) : file;
    const url = URL.createObjectURL(blob);
    const media = document.createElement(useVideoTag ? "video" : "audio");

    media.preload = "auto";
    if (useVideoTag) {
      media.playsInline = true;
      media.muted = false;
    }
    media.src = url;

    let settled = false;

    const onSuccess = () => {
      cleanup();
      if (!settled) {
        settled = true;
        resolve({
          isHtmlAudio: true,
          element: media,
          url,
          duration: media.duration && !isNaN(media.duration) ? media.duration : 30,
          name: file.name,
        });
      }
    };

    const onError = (e) => {
      cleanup();
      if (!settled) {
        settled = true;
        const msg = media.error ? media.error.message || `Code ${media.error.code}` : "Load error";
        reject(new Error(msg));
      }
    };

    const cleanup = () => {
      media.removeEventListener("loadedmetadata", onSuccess);
      media.removeEventListener("canplaythrough", onSuccess);
      media.removeEventListener("canplay", onSuccess);
      media.removeEventListener("error", onError);
    };

    media.addEventListener("loadedmetadata", onSuccess);
    media.addEventListener("canplaythrough", onSuccess);
    media.addEventListener("canplay", onSuccess);
    media.addEventListener("error", onError);

    // Call load() to force Chrome to begin buffering
    try {
      media.load();
    } catch (e) {}

    // Timeout safety fallback
    setTimeout(() => {
      if (!settled) {
        if (media.duration && !isNaN(media.duration)) {
          onSuccess();
        } else {
          onError(new Error("Timeout loading audio format"));
        }
      }
    }, 2500);
  });
}

/**

 * Synchronized Audio Player that supports both Web Audio AudioBuffer
 * and native HTMLAudioElement, with trimming, looping, and master clock.
 */
export class AudioPlayer {
  constructor() {
    this.ctx = getAudioContext();
    this.buffer = null;
    this.audioElement = null;
    this.isHtmlAudio = false;

    this.sourceNode = null;
    this.gainNode = this.ctx.createGain();
    this.gainNode.connect(this.ctx.destination);

    this.isPlaying = false;
    this.trimStart = 0;
    this.trimEnd = 0;
    this.playbackStartTime = 0;
    this.currentOffset = 0; // offset relative to trimStart
    this.isLooping = true;
    this.volume = 0.8;
    this.gainNode.gain.value = this.volume;

    this.onTimeUpdate = () => {};
    this.onEnded = () => {};
    this._rafId = null;
  }

  setBuffer(audioBuffer, trimStart = 0, trimEnd = null) {
    this.stop();
    this.isHtmlAudio = false;
    this.audioElement = null;
    this.buffer = audioBuffer;
    this.trimStart = Math.max(0, trimStart);
    this.trimEnd =
      trimEnd !== null ? Math.min(audioBuffer.duration, trimEnd) : audioBuffer.duration;
    this.currentOffset = 0;
  }

  setHtmlAudio(element, duration, trimStart = 0, trimEnd = null) {
    this.stop();
    this.isHtmlAudio = true;
    this.buffer = null;
    this.audioElement = element;
    this.audioElement.volume = this.volume;
    this.trimStart = Math.max(0, trimStart);
    this.trimEnd = trimEnd !== null ? Math.min(duration, trimEnd) : duration;
    this.currentOffset = 0;
  }

  loadBuffer(bufferOrTrack, trimStart = 0, trimEnd = null) {
    if (!bufferOrTrack) return;
    if (bufferOrTrack.isHtmlAudio || bufferOrTrack.audioElement) {
      this.setHtmlAudio(bufferOrTrack.audioElement, bufferOrTrack.duration, trimStart, trimEnd);
    } else {
      this.setBuffer(bufferOrTrack, trimStart, trimEnd);
    }
  }

  setTrim(trimStart, trimEnd) {
    this.trimStart = Math.max(0, trimStart);
    const maxDur = this.buffer ? this.buffer.duration : this.audioElement ? this.audioElement.duration : trimEnd;
    this.trimEnd = Math.min(maxDur, trimEnd);
    if (this.currentOffset > this.trimEnd - this.trimStart) {
      this.currentOffset = 0;
    }
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.gainNode.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    if (this.audioElement) {
      this.audioElement.volume = this.volume;
    }
  }

  play(startOffset = null) {
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    if (startOffset !== null) {
      this.currentOffset = startOffset;
    }

    const windowDuration = Math.max(0.1, this.trimEnd - this.trimStart);
    if (this.currentOffset >= windowDuration) {
      this.currentOffset = 0;
    }

    // HTML5 Audio Mode
    if (this.isHtmlAudio && this.audioElement) {
      this.audioElement.currentTime = this.trimStart + this.currentOffset;
      this.audioElement.play().catch(() => {});
      this.isPlaying = true;
      this._startClock();
      return;
    }

    // AudioBuffer Mode
    if (this.buffer) {
      this.stopSource();

      const absoluteStart = this.trimStart + this.currentOffset;
      const remainingDuration = this.trimEnd - absoluteStart;

      this.sourceNode = this.ctx.createBufferSource();
      this.sourceNode.buffer = this.buffer;
      this.sourceNode.connect(this.gainNode);

      this.playbackStartTime = this.ctx.currentTime;
      this.sourceNode.start(0, absoluteStart, remainingDuration);
      this.isPlaying = true;

      this.sourceNode.onended = () => {
        if (this.isPlaying) {
          if (this.isLooping) {
            this.play(0);
          } else {
            this.isPlaying = false;
            this.currentOffset = 0;
            this.onEnded();
          }
        }
      };

      this._startClock();
    }
  }

  pause() {
    if (!this.isPlaying) return;
    this.currentOffset = this.getCurrentTime();

    if (this.isHtmlAudio && this.audioElement) {
      this.audioElement.pause();
    } else {
      this.stopSource();
    }

    this.isPlaying = false;
    this._stopClock();
  }

  stop() {
    if (this.isHtmlAudio && this.audioElement) {
      this.audioElement.pause();
      this.audioElement.currentTime = this.trimStart;
    } else {
      this.stopSource();
    }
    this.isPlaying = false;
    this.currentOffset = 0;
    this._stopClock();
  }

  stopSource() {
    if (this.sourceNode) {
      try {
        this.sourceNode.onended = null;
        this.sourceNode.stop();
        this.sourceNode.disconnect();
      } catch (e) {}
      this.sourceNode = null;
    }
  }

  seek(offsetInWindow) {
    const windowDuration = Math.max(0.1, this.trimEnd - this.trimStart);
    const clamped = Math.max(0, Math.min(windowDuration, offsetInWindow));
    this.currentOffset = clamped;

    if (this.isHtmlAudio && this.audioElement) {
      this.audioElement.currentTime = this.trimStart + clamped;
    } else if (this.isPlaying) {
      this.play(clamped);
    }

    // Immediately notify listeners of the new scrubbed time
    this.onTimeUpdate(clamped);
  }


  getCurrentTime() {
    const windowDuration = Math.max(0.1, this.trimEnd - this.trimStart);

    if (this.isHtmlAudio && this.audioElement) {
      const rel = this.audioElement.currentTime - this.trimStart;
      if (this.isPlaying && this.audioElement.currentTime >= this.trimEnd) {
        if (this.isLooping) {
          this.audioElement.currentTime = this.trimStart;
          return 0;
        } else {
          this.pause();
          return windowDuration;
        }
      }
      return Math.max(0, Math.min(windowDuration, rel));
    }

    if (!this.isPlaying) return this.currentOffset;
    const elapsed = this.ctx.currentTime - this.playbackStartTime;
    const time = this.currentOffset + elapsed;
    return this.isLooping ? time % windowDuration : Math.min(windowDuration, time);
  }

  _startClock() {
    this._stopClock();
    const tick = () => {
      if (this.isPlaying) {
        this.onTimeUpdate(this.getCurrentTime());
        this._rafId = requestAnimationFrame(tick);
      }
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _stopClock() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }
}
