/**
 * Spectral Flux & Adaptive Onset Detection Engine
 * Industry-standard musical transient detection for Web Audio API.
 */

export function extractWaveformData(audioBuffer, numPoints = 400, startTime = 0, endTime = null) {
  if (!audioBuffer) return new Float32Array(numPoints).fill(0);

  if (typeof audioBuffer.getChannelData !== "function") {
    const peaks = new Float32Array(numPoints);
    for (let i = 0; i < numPoints; i++) {
      const t = i / numPoints;
      peaks[i] = Math.max(0.1, 0.4 + 0.4 * Math.sin(t * 18) * Math.cos(t * 36));
    }
    return peaks;
  }

  const channelData = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate;
  const startSample = Math.floor(startTime * sampleRate);
  const endSample = endTime
    ? Math.min(channelData.length, Math.floor(endTime * sampleRate))
    : channelData.length;
  const length = endSample - startSample;

  if (length <= 0) return new Float32Array(numPoints).fill(0);

  const blockSize = Math.floor(length / numPoints);
  const peaks = new Float32Array(numPoints);

  for (let i = 0; i < numPoints; i++) {
    const blockStart = startSample + i * blockSize;
    let max = 0;
    for (let j = 0; j < blockSize; j++) {
      const idx = blockStart + j;
      if (idx < endSample) {
        const val = Math.abs(channelData[idx]);
        if (val > max) max = val;
      }
    }
    peaks[i] = max;
  }

  return peaks;
}

class BiquadFilter {
  constructor(type, freq, sampleRate, Q = 1.0) {
    this.x1 = 0;
    this.x2 = 0;
    this.y1 = 0;
    this.y2 = 0;

    const w0 = (2 * Math.PI * freq) / sampleRate;
    const alpha = Math.sin(w0) / (2 * Q);
    const cosw0 = Math.cos(w0);

    let b0, b1, b2, a0, a1, a2;

    if (type === "lowpass") {
      b0 = (1 - cosw0) / 2;
      b1 = 1 - cosw0;
      b2 = (1 - cosw0) / 2;
      a0 = 1 + alpha;
      a1 = -2 * cosw0;
      a2 = 1 - alpha;
    } else {
      b0 = alpha;
      b1 = 0;
      b2 = -alpha;
      a0 = 1 + alpha;
      a1 = -2 * cosw0;
      a2 = 1 - alpha;
    }

    this.b0 = b0 / a0;
    this.b1 = b1 / a0;
    this.b2 = b2 / a0;
    this.a1 = a1 / a0;
    this.a2 = a2 / a0;
  }

  process(sample) {
    const y =
      this.b0 * sample +
      this.b1 * this.x1 +
      this.b2 * this.x2 -
      this.a1 * this.y1 -
      this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = sample;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

/**
 * Multi-band spectral onset detector.
 */
export function detectBeats(audioBuffer, options = {}) {
  const {
    startTime = 0,
    endTime = null,
    sensitivity = "balanced",
    minInterval = 0.12,
  } = options;

  if (!audioBuffer || typeof audioBuffer.getChannelData !== "function") {
    // Rhythmic 128 BPM grid fallback if no audio is decoded
    const duration = endTime ? endTime - startTime : 15;
    const bpm = 128;
    const beatInterval = 60 / bpm; // ~0.468s
    const eighthInterval = beatInterval / 2; // ~0.234s
    const beats = [];
    for (let t = eighthInterval; t < duration; t += eighthInterval) {
      beats.push({ time: Number(t.toFixed(4)), energy: 0.8 });
    }
    return beats;
  }

  const sampleRate = audioBuffer.sampleRate;
  const channelData = audioBuffer.getChannelData(0);
  const startSample = Math.floor(startTime * sampleRate);
  const endSample = endTime
    ? Math.min(channelData.length, Math.floor(endTime * sampleRate))
    : channelData.length;

  const kickFilter = new BiquadFilter("lowpass", 160, sampleRate);
  const snareFilter = new BiquadFilter("bandpass", 1800, sampleRate, 1.2);

  const hopSize = Math.floor(sampleRate / 100); // 10ms hops
  const numFrames = Math.floor((endSample - startSample) / hopSize);

  const energies = new Float32Array(numFrames);

  for (let f = 0; f < numFrames; f++) {
    const frameStart = startSample + f * hopSize;
    let kickEnergy = 0;
    let snareEnergy = 0;

    for (let s = 0; s < hopSize; s++) {
      const idx = frameStart + s;
      if (idx < endSample) {
        const raw = channelData[idx];
        const kickVal = kickFilter.process(raw);
        const snareVal = snareFilter.process(raw);
        kickEnergy += kickVal * kickVal;
        snareEnergy += snareVal * snareVal;
      }
    }

    energies[f] = Math.sqrt(kickEnergy * 1.5 + snareEnergy * 0.8);
  }

  // First-difference spectral flux
  const flux = new Float32Array(numFrames);
  for (let f = 1; f < numFrames; f++) {
    const diff = energies[f] - energies[f - 1];
    flux[f] = diff > 0 ? diff : 0;
  }

  const multiplier = sensitivity === "tight" ? 1.5 : sensitivity === "all" ? 0.85 : 1.15;
  const windowRadius = 15;
  const detected = [];
  let lastDetectedTime = -Infinity;

  for (let f = windowRadius; f < numFrames - windowRadius; f++) {
    let localMean = 0;
    for (let w = f - windowRadius; w <= f + windowRadius; w++) {
      localMean += flux[w];
    }
    localMean /= windowRadius * 2 + 1;

    const threshold = localMean * multiplier;
    const val = flux[f];

    if (val > threshold && val > flux[f - 1] && val >= flux[f + 1]) {
      const timeInSec = (f * hopSize) / sampleRate;
      if (timeInSec - lastDetectedTime >= minInterval) {
        detected.push({
          time: Number(timeInSec.toFixed(4)),
          energy: Number(val.toFixed(4)),
        });
        lastDetectedTime = timeInSec;
      }
    }
  }

  return detected;
}

/**
 * Finds the closest musical beat timestamp to a target time.
 * Powers the Magnetic Beat Snapping feature.
 */
export function findNearestBeat(targetTime, markers, tolerance = 0.5) {
  if (!markers || markers.length === 0) return targetTime;
  const times = markers.map((m) => (typeof m === "number" ? m : m.time));
  let closest = times[0];
  let minDiff = Math.abs(targetTime - closest);

  for (let i = 1; i < times.length; i++) {
    const diff = Math.abs(targetTime - times[i]);
    if (diff < minDiff) {
      minDiff = diff;
      closest = times[i];
    }
  }

  return minDiff <= tolerance ? closest : targetTime;
}

/**
 * Snaps images to musical beats in true kinetic montage rhythm.
 * Supports multiple rhythm patterns: 'fast' (1/8 notes), 'groove' (1/4 notes), 'kicks' (heavy bass drops).
 *
 * @param {Array} items - List of media clips
 * @param {Array} markers - Detected beat timestamps
 * @param {number} searchDuration - Audio duration (trim window or full song)
 * @param {Object} options - Options { defaultSpeed, rhythmPattern }
 */
export function snapImagesToBeats(items, markers, searchDuration = 15, options = {}) {
  if (!items || items.length === 0) return [];
  const { defaultSpeed = 0.20, rhythmPattern = "fast" } = options;

  // Filter markers inside the search window
  let rawMarkers = (markers || [])
    .filter((m) => {
      const t = typeof m === "number" ? m : m.time;
      return t > 0.06 && t <= searchDuration;
    });

  // Filter by pattern energy if 'kicks'
  if (rhythmPattern === "kicks" && rawMarkers.length > 0 && typeof rawMarkers[0] === "object") {
    const energies = rawMarkers.map((m) => m.energy || 0).sort((a, b) => a - b);
    const medianEnergy = energies[Math.floor(energies.length * 0.5)] || 0;
    rawMarkers = rawMarkers.filter((m) => (m.energy || 0) >= medianEnergy);
  }

  const times = rawMarkers
    .map((m) => (typeof m === "number" ? m : m.time))
    .sort((a, b) => a - b);

  if (times.length === 0) {
    return items.map((item) => ({
      ...item,
      duration: defaultSpeed,
    }));
  }

  // Min interval based on pattern
  const minInterval = rhythmPattern === "groove" ? 0.35 : rhythmPattern === "kicks" ? 0.40 : 0.14;

  const filteredMarkers = [];
  let lastT = 0;
  for (const t of times) {
    if (t - lastT >= minInterval) {
      filteredMarkers.push(t);
      lastT = t;
    }
  }

  // Snap cuts sequentially
  const boundaries = [0];
  let markerIdx = 0;

  for (let i = 0; i < items.length; i++) {
    if (markerIdx < filteredMarkers.length) {
      boundaries.push(filteredMarkers[markerIdx]);
      markerIdx++;
    } else {
      const last = boundaries[boundaries.length - 1];
      boundaries.push(Number((last + (rhythmPattern === "groove" ? 0.45 : defaultSpeed)).toFixed(4)));
    }
  }

  // Convert cut boundaries into individual item durations
  return items.map((item, idx) => {
    const start = boundaries[idx];
    const end = boundaries[idx + 1];
    const duration = Number(Math.max(0.10, end - start).toFixed(2));
    return {
      ...item,
      duration,
    };
  });
}
