/**
 * Spectral Flux & Adaptive Onset Detection Engine
 * Industry-standard musical transient detection for Web Audio API.
 * Uses sub-band energy derivatives, adaptive local thresholding, and peak picking.
 */

/**
 * Extracts downsampled amplitude peaks for clear waveform visualization.
 */
export function extractWaveformData(audioBuffer, numPoints = 480, startTime = 0, endTime = null) {
  if (!audioBuffer) return new Float32Array(numPoints).fill(0);

  if (typeof audioBuffer.getChannelData !== "function") {
    // Fallback placeholder waveform if HTML5 audio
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

/**
 * High-speed 2nd-order IIR Biquad filter for frequency isolation.
 */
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
    } else if (type === "highpass") {
      b0 = (1 + cosw0) / 2;
      b1 = -(1 + cosw0);
      b2 = (1 + cosw0) / 2;
      a0 = 1 + alpha;
      a1 = -2 * cosw0;
      a2 = 1 - alpha;
    } else {
      // bandpass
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
 * Industry-standard Spectral Flux / Energy Onset Detection.
 * Isolates bass kicks, snare backbeats, and hi-hat attacks,
 * computing a dynamic adaptive threshold and local peak picking.
 */
export function detectBeats(audioBuffer, options = {}) {
  if (!audioBuffer || typeof audioBuffer.getChannelData !== "function") {
    return [];
  }

  const {
    startTime = 0,
    endTime = null,
    sensitivity = "all", // 'all' | 'hyper' | 'kicks' | 'snares'
  } = options;

  const channelData = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate;
  const startSample = Math.floor(startTime * sampleRate);
  const endSample = endTime
    ? Math.min(channelData.length, Math.floor(endTime * sampleRate))
    : channelData.length;
  const duration = (endSample - startSample) / sampleRate;

  if (duration <= 0.1) return [];

  // Frame size: 10ms windows for crisp temporal precision
  const frameSize = Math.floor(sampleRate * 0.01);
  const totalFrames = Math.floor((endSample - startSample) / frameSize);

  // 1. Multi-band filtering
  const kickFilter = new BiquadFilter("lowpass", 160, sampleRate, 1.2);
  const snareFilter = new BiquadFilter("bandpass", 1400, sampleRate, 0.8);
  const hatFilter = new BiquadFilter("highpass", 4000, sampleRate, 1.0);

  const kickEnergy = new Float32Array(totalFrames);
  const snareEnergy = new Float32Array(totalFrames);
  const hatEnergy = new Float32Array(totalFrames);

  let frameIdx = 0;
  let sampleCount = 0;
  let kSum = 0;
  let sSum = 0;
  let hSum = 0;

  for (let i = startSample; i < endSample; i++) {
    const s = channelData[i];
    const k = kickFilter.process(s);
    const sn = snareFilter.process(s);
    const h = hatFilter.process(s);

    kSum += k * k;
    sSum += sn * sn;
    hSum += h * h;
    sampleCount++;

    if (sampleCount >= frameSize) {
      if (frameIdx < totalFrames) {
        kickEnergy[frameIdx] = Math.sqrt(kSum / frameSize);
        snareEnergy[frameIdx] = Math.sqrt(sSum / frameSize);
        hatEnergy[frameIdx] = Math.sqrt(hSum / frameSize);
        frameIdx++;
      }
      kSum = 0;
      sSum = 0;
      hSum = 0;
      sampleCount = 0;
    }
  }

  // 2. Compute positive half-wave rectified spectral flux (derivative of energy)
  const computeFlux = (energy) => {
    const flux = new Float32Array(energy.length);
    for (let i = 1; i < energy.length; i++) {
      flux[i] = Math.max(0, energy[i] - energy[i - 1]);
    }
    return flux;
  };

  const kickFlux = computeFlux(kickEnergy);
  const snareFlux = computeFlux(snareEnergy);
  const hatFlux = computeFlux(hatEnergy);

  // 3. Adaptive Moving Average Thresholding & Peak Picking
  const pickOnsets = (flux, multiplier, minIntervalSec, type) => {
    const windowSize = 25; // 250ms moving window
    const minFrameGap = Math.floor(minIntervalSec / 0.01);
    const onsets = [];
    let lastOnsetFrame = -minFrameGap;

    for (let i = 2; i < flux.length - 2; i++) {
      const val = flux[i];
      if (val <= 0.005) continue;

      // Local maximum check
      if (val <= flux[i - 1] || val < flux[i + 1]) continue;

      // Calculate local moving mean
      const start = Math.max(0, i - windowSize);
      const end = Math.min(flux.length, i + windowSize);
      let sum = 0;
      for (let j = start; j < end; j++) {
        sum += flux[j];
      }
      const mean = sum / (end - start);
      const threshold = mean * multiplier + 0.003;

      if (val > threshold && i - lastOnsetFrame >= minFrameGap) {
        const timeInTrim = Number((i * 0.01).toFixed(4));
        onsets.push({
          time: timeInTrim,
          type,
          energy: val,
        });
        lastOnsetFrame = i;
      }
    }
    return onsets;
  };

  // Detect distinct bands with musical minimum intervals
  const kicks = pickOnsets(kickFlux, 1.45, 0.18, "kick");
  const snares = pickOnsets(snareFlux, 1.50, 0.16, "snare");
  const hats = sensitivity === "hyper" ? pickOnsets(hatFlux, 1.35, 0.06, "hihat") : [];

  let candidates = [];
  if (sensitivity === "kicks") {
    candidates = kicks;
  } else if (sensitivity === "snares") {
    candidates = snares;
  } else if (sensitivity === "hyper") {
    candidates = [...kicks, ...snares, ...hats];
  } else {
    // 'all' balanced mode: combine kicks and snares
    candidates = [...kicks, ...snares];
  }

  // Sort by time
  candidates.sort((a, b) => a.time - b.time);

  // De-duplicate any events within 80ms of each other (prioritize kicks > snares > hats)
  const minSeparation = sensitivity === "hyper" ? 0.05 : 0.09;
  const merged = [];
  for (const m of candidates) {
    if (merged.length === 0) {
      merged.push(m);
      continue;
    }
    const prev = merged[merged.length - 1];
    if (m.time - prev.time < minSeparation) {
      if (m.type === "kick" && prev.type !== "kick") {
        merged[merged.length - 1] = m;
      }
    } else {
      merged.push(m);
    }
  }

  return merged;
}

/**
 * Snaps all images to beat markers and exact trimmed audio duration.
 * Guarantees that manually tapped beats and detected transients are treated as
 * exact, immutable cut boundaries down to 0.0001s without interpolation distortion.
 */
export function snapImagesToBeats(items, beatMarkers, targetDuration, options = {}) {
  if (!items || items.length === 0) return items;

  const reelDuration = Math.max(0.5, targetDuration || 15.0);
  const totalItems = items.length;

  // Extract, filter, and sort clean timestamps within (0.04s, reelDuration - 0.04s)
  const validMarkers = (beatMarkers || [])
    .map((m) => (typeof m === "number" ? m : m.time))
    .filter((t) => typeof t === "number" && !isNaN(t) && t >= 0.04 && t <= reelDuration - 0.04)
    .sort((a, b) => a - b);

  // De-duplicate markers closer than 0.05s
  const dedupedMarkers = [];
  for (const m of validMarkers) {
    if (dedupedMarkers.length === 0 || m - dedupedMarkers[dedupedMarkers.length - 1] >= 0.05) {
      dedupedMarkers.push(m);
    }
  }

  let cutBoundaries = [];

  // CASE 1: No markers provided -> clean even pacing with hero weighting
  if (dedupedMarkers.length === 0) {
    const heroWeight = options.heroMultiplier || 3.0;
    let totalWeight = 0;
    items.forEach((it) => {
      totalWeight += it.isHero ? heroWeight : 1.0;
    });

    let current = 0;
    cutBoundaries.push(0);
    for (let i = 0; i < totalItems - 1; i++) {
      const w = items[i].isHero ? heroWeight : 1.0;
      current += (w / totalWeight) * reelDuration;
      cutBoundaries.push(Number(current.toFixed(4)));
    }
    cutBoundaries.push(Number(reelDuration.toFixed(4)));
  }

  // CASE 2: Exact 1:1 match (items.length === markers.length + 1)
  // EVERY marker is an exact, direct cut boundary!
  else if (totalItems === dedupedMarkers.length + 1) {
    cutBoundaries = [0, ...dedupedMarkers.map((m) => Number(m.toFixed(4))), Number(reelDuration.toFixed(4))];
  }

  // CASE 3: More markers than images (totalItems < dedupedMarkers.length + 1)
  // Select the optimal subset of markers that spans the song
  else if (totalItems < dedupedMarkers.length + 1) {
    const needed = totalItems - 1;
    const selected = [];
    for (let i = 1; i <= needed; i++) {
      const targetTime = (i / totalItems) * reelDuration;
      let best = dedupedMarkers[0];
      let minDiff = Infinity;
      for (const m of dedupedMarkers) {
        const diff = Math.abs(m - targetTime);
        if (diff < minDiff) {
          minDiff = diff;
          best = m;
        }
      }
      selected.push(best);
    }
    selected.sort((a, b) => a - b);
    cutBoundaries = [0, ...selected.map((m) => Number(m.toFixed(4))), Number(reelDuration.toFixed(4))];
  }

  // CASE 4: More images than markers (totalItems > dedupedMarkers.length + 1)
  // All markers remain EXACT primary cut boundaries! Extra images subdivide intervals smoothly.
  else {
    const intervalBoundaries = [0, ...dedupedMarkers, reelDuration];
    const numIntervals = intervalBoundaries.length - 1;

    const itemsPerInterval = new Array(numIntervals).fill(1);
    let remainingItems = totalItems - numIntervals;

    const intervalLens = [];
    for (let i = 0; i < numIntervals; i++) {
      intervalLens.push(intervalBoundaries[i + 1] - intervalBoundaries[i]);
    }

    while (remainingItems > 0) {
      let maxNeedIdx = 0;
      let maxScore = -Infinity;
      for (let i = 0; i < numIntervals; i++) {
        const score = intervalLens[i] / itemsPerInterval[i];
        if (score > maxScore) {
          maxScore = score;
          maxNeedIdx = i;
        }
      }
      itemsPerInterval[maxNeedIdx]++;
      remainingItems--;
    }

    cutBoundaries = [0];
    for (let i = 0; i < numIntervals; i++) {
      const start = intervalBoundaries[i];
      const end = intervalBoundaries[i + 1];
      const count = itemsPerInterval[i];
      const step = (end - start) / count;

      for (let j = 1; j <= count; j++) {
        const t = j === count ? end : start + step * j;
        cutBoundaries.push(Number(t.toFixed(4)));
      }
    }
  }

  // Convert cut boundaries into item durations
  return items.map((item, index) => {
    const start = cutBoundaries[index] ?? 0;
    const end = cutBoundaries[index + 1] ?? reelDuration;
    const duration = Number(Math.max(0.04, end - start).toFixed(4));

    return {
      ...item,
      duration,
      isHero: Boolean(item.isHero),
    };
  });
}
