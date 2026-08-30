// Beat Shelf: Built-in Trending Procedural Rhythms for Instant Beat-Matching
// Generated directly using the Web Audio API without needing external MP3 files.

/**
 * Creates an AudioBuffer containing a procedural drum loop.
 * @param {AudioContext} audioCtx
 * @param {string} style - 'phonk', 'techno', 'synthwave', 'trap'
 * @param {number} loopBars - number of 4/4 bars (default 4 bars)
 * @returns {Promise<{ buffer: AudioBuffer, bpm: number, beats: number[], name: string }>}
 */
export async function generateShelfBeat(audioCtx, style = "phonk", loopBars = 4) {
  const sampleRate = audioCtx.sampleRate || 44100;

  const CONFIGS = {
    phonk: {
      name: "🔥 Phonk 808 Drift",
      bpm: 130,
      genre: "phonk",
    },
    techno: {
      name: "⚡ Techno Strobe",
      bpm: 138,
      genre: "techno",
    },
    synthwave: {
      name: "🌌 Cyber Synthwave",
      bpm: 122,
      genre: "synthwave",
    },
    trap: {
      name: "🥁 Trap Micro-Roll",
      bpm: 140,
      genre: "trap",
    },
  };

  const config = CONFIGS[style] || CONFIGS.phonk;
  const bpm = config.bpm;
  const beatSec = 60 / bpm;
  const totalBeats = loopBars * 4;
  const totalDuration = totalBeats * beatSec;
  const totalSamples = Math.ceil(totalDuration * sampleRate);

  const buffer = audioCtx.createBuffer(2, totalSamples, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  const beats = []; // Exact beat timestamps

  // Synthesize instruments into channels
  for (let beat = 0; beat < totalBeats; beat++) {
    const beatTime = beat * beatSec;
    beats.push(Number(beatTime.toFixed(3)));

    const startSample = Math.floor(beatTime * sampleRate);

    // 1. Kick Drum (Every downbeat)
    const isKick = (style === "techno") || (beat % 2 === 0) || (style === "phonk" && (beat % 4 === 0 || beat % 4 === 3));
    if (isKick) {
      synthesizeKick(left, right, startSample, sampleRate, style);
    }

    // 2. Snare / Clap (Beats 2 and 4)
    if (beat % 2 === 1) {
      synthesizeSnare(left, right, startSample, sampleRate, style);
    }

    // 3. Hi-Hats (16th or 8th notes)
    const subDivisions = style === "trap" ? 4 : 2; // 16th or 8th notes
    const subSec = beatSec / subDivisions;
    for (let sub = 0; sub < subDivisions; sub++) {
      const subTime = beatTime + sub * subSec;
      const subSample = Math.floor(subTime * sampleRate);
      if (subSample < totalSamples) {
        synthesizeHiHat(left, right, subSample, sampleRate, sub === 0 ? 0.7 : 0.4);
      }
    }

    // 4. Bass synth tone
    synthesizeBass(left, right, startSample, sampleRate, beat, bpm, style);
  }

  return {
    buffer,
    bpm,
    beats,
    name: config.name,
    duration: totalDuration,
  };
}

function synthesizeKick(left, right, startSample, sampleRate, style) {
  const kickLength = Math.floor(sampleRate * 0.25);
  for (let i = 0; i < kickLength; i++) {
    const target = startSample + i;
    if (target >= left.length) break;
    const progress = i / kickLength;
    // Pitch drops from 160Hz to 45Hz
    const freq = 160 * Math.exp(-progress * 8) + 45;
    const env = Math.pow(1 - progress, 2);
    const sample = Math.sin(2 * Math.PI * freq * (i / sampleRate)) * env * 0.85;
    left[target] += sample;
    right[target] += sample;
  }
}

function synthesizeSnare(left, right, startSample, sampleRate, style) {
  const snareLength = Math.floor(sampleRate * 0.18);
  for (let i = 0; i < snareLength; i++) {
    const target = startSample + i;
    if (target >= left.length) break;
    const progress = i / snareLength;
    const noise = (Math.random() * 2 - 1) * 0.45;
    const tone = Math.sin(2 * Math.PI * 220 * (i / sampleRate)) * 0.35;
    const env = Math.pow(1 - progress, 2.5);
    const sample = (noise + tone) * env;
    left[target] += sample * 0.75;
    right[target] += sample * 0.75;
  }
}

function synthesizeHiHat(left, right, startSample, sampleRate, volume = 0.5) {
  const hatLength = Math.floor(sampleRate * 0.04);
  for (let i = 0; i < hatLength; i++) {
    const target = startSample + i;
    if (target >= left.length) break;
    const progress = i / hatLength;
    const noise = (Math.random() * 2 - 1);
    const env = Math.pow(1 - progress, 4);
    const sample = noise * env * volume * 0.4;
    left[target] += sample * 0.8;
    right[target] += sample * 1.0;
  }
}

function synthesizeBass(left, right, startSample, sampleRate, beat, bpm, style) {
  const bassLength = Math.floor(sampleRate * (60 / bpm) * 0.9);
  const rootNotes = [55, 65.4, 73.4, 82.4]; // A1, C2, D2, E2
  const noteFreq = rootNotes[Math.floor(beat / 4) % rootNotes.length];

  for (let i = 0; i < bassLength; i++) {
    const target = startSample + i;
    if (target >= left.length) break;
    const progress = i / bassLength;
    const env = Math.pow(1 - progress, 1.2);
    // Sawtooth-like saturation for Phonk / Cyberpunk grit
    const t = (i / sampleRate) * noteFreq;
    let sample = (2 * (t - Math.floor(t + 0.5))) * 0.3;
    sample += Math.sin(2 * Math.PI * noteFreq * (i / sampleRate)) * 0.4;
    sample *= env * 0.5;
    left[target] += sample;
    right[target] += sample;
  }
}
