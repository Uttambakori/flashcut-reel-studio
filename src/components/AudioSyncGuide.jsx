import React, { useRef, useEffect, useState, useCallback, useMemo } from "react";

import {
  Music,
  Volume2,
  VolumeX,
  Upload,
  Play,
  Pause,
  Trash2,
  Zap,
  Scissors,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Plus,
  ArrowRight,
  Sparkles,
  RotateCcw,
  Sliders,
} from "lucide-react";

import { extractWaveformData, detectBeats, snapImagesToBeats } from "../utils/beatDetector";
import { decodeAudioData } from "../utils/audioEngine";

export default function AudioSyncGuide({
  audioPlayer,
  audioBuffer,
  setAudioBuffer,
  audioName,
  setAudioName,
  trimStart,
  setTrimStart,
  trimEnd,
  setTrimEnd,
  items,
  setItems,
  currentTime,
  setCurrentTime,
  isPlaying,
  setIsPlaying,
  onSwitchToStyle,
}) {
  // Mode: 'auto' (hardware detector) | 'manual' (tapped / custom markers) | 'grid' (BPM grid)
  const [syncMode, setSyncMode] = useState("auto");
  const [beatFilter, setBeatFilter] = useState("all");
  const [detectedBeats, setDetectedBeats] = useState([]);
  const [manualMarkers, setManualMarkers] = useState([]); // user tapped & clicked markers
  const [isTapPulsing, setIsTapPulsing] = useState(false);
  const [waveformData, setWaveformData] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [snapSuccess, setSnapSuccess] = useState(false);

  const canvasRef = useRef(null);
  const waveformContainerRef = useRef(null);
  const fileInputRef = useRef(null);

  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  const [dragMode, setDragMode] = useState(null);
  const dragStartXRef = useRef(0);
  const dragStartTrimRef = useRef({ start: 0, end: 0 });

  const totalDuration = audioBuffer
    ? (audioBuffer.duration && !isNaN(audioBuffer.duration) ? audioBuffer.duration : 30)
    : 1;

  const trimmedTotal = audioBuffer
    ? Math.max(0.1, (trimEnd || totalDuration) - trimStart)
    : 0;

  // 1. Calculate auto-detected beats
  useEffect(() => {
    if (!audioBuffer) {
      setWaveformData(null);
      setDetectedBeats([]);
      return;
    }

    const peaks = extractWaveformData(audioBuffer, 380);
    setWaveformData(peaks);

    const beats = detectBeats(audioBuffer, {
      startTime: trimStart,
      endTime: trimEnd || totalDuration,
      sensitivity: beatFilter,
    });
    setDetectedBeats(beats);
  }, [audioBuffer, trimStart, trimEnd, beatFilter]);

  // Combined Active Markers for visualization & snapping
  const activeMarkers = useMemo(() => {
    if (syncMode === "manual") {
      return manualMarkers
        .filter((m) => m >= trimStart && m <= (trimEnd || totalDuration))
        .map((m) => m - trimStart)
        .sort((a, b) => a - b);
    }
    // Auto-detected beats
    return detectedBeats.map((b) => (typeof b === "number" ? b : b.time)).sort((a, b) => a - b);
  }, [syncMode, manualMarkers, detectedBeats, trimStart, trimEnd, totalDuration]);

  // 2. LIVE TAP-TO-BEAT FUNCTION
  const handleTapBeat = useCallback(() => {
    if (!audioBuffer) return;
    const playheadAbsolute = trimStart + (currentTime % Math.max(0.1, trimmedTotal));
    const rounded = Number(playheadAbsolute.toFixed(3));

    // Avoid duplicate tap within 0.05s
    setManualMarkers((prev) => {
      const exists = prev.some((t) => Math.abs(t - rounded) < 0.05);
      if (exists) return prev;
      return [...prev, rounded].sort((a, b) => a - b);
    });

    setSyncMode("manual"); // switch to manual mode when tapping
    setIsTapPulsing(true);
    setTimeout(() => setIsTapPulsing(false), 180);
  }, [audioBuffer, trimStart, currentTime, trimmedTotal]);

  // Keyboard shortcut listener: Press 'B' to tap beat while song plays!
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't trigger if user is typing in an input
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

      if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        handleTapBeat();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleTapBeat]);

  // Draw Waveform onto Canvas with Beat Markers & Scrubber Needle
  const drawWaveform = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !waveformData || !audioBuffer) return;

    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // Canvas background
    ctx.fillStyle = "#18181b";
    ctx.fillRect(0, 0, width, height);

    // Subtle grid lines
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 35) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    const numBars = waveformData.length;
    const barWidth = width / numBars;
    const trimStartPct = trimStart / totalDuration;
    const trimEndPct = (trimEnd || totalDuration) / totalDuration;

    // Amplitude bars
    for (let i = 0; i < numBars; i++) {
      const pct = i / numBars;
      const isInTrim = pct >= trimStartPct && pct <= trimEndPct;
      const amp = waveformData[i];
      const barHeight = Math.max(2.5, amp * (height * 0.84));
      const y = (height - barHeight) / 2;

      if (isInTrim) {
        ctx.fillStyle = "#ffffff";
      } else {
        ctx.fillStyle = "#3f3f46";
      }
      ctx.fillRect(i * barWidth, y, Math.max(1.2, barWidth - 0.8), barHeight);
    }

    // Draw Beat Markers (Coral for auto, Emerald for manual/tapped)
    activeMarkers.forEach((markerSec) => {
      const absoluteSec = trimStart + markerSec;
      const x = (absoluteSec / totalDuration) * width;

      if (syncMode === "manual") {
        ctx.strokeStyle = "#10b981"; // Emerald for manually tapped beats
        ctx.lineWidth = 1.8;
      } else {
        ctx.strokeStyle = "#ee603e"; // Terracotta Coral for auto beats
        ctx.lineWidth = 1.4;
      }

      ctx.beginPath();
      ctx.moveTo(x, 2);
      ctx.lineTo(x, height - 2);
      ctx.stroke();

      // Top dot for manual markers
      if (syncMode === "manual") {
        ctx.fillStyle = "#10b981";
        ctx.beginPath();
        ctx.arc(x, 4, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Untrimmed Area Shading
    const startX = trimStartPct * width;
    const endX = trimEndPct * width;

    ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
    ctx.fillRect(0, 0, startX, height);
    ctx.fillRect(endX, 0, width - endX, height);

    // Caliper Trim Frame (Solid White)
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(startX, 1, Math.max(2, endX - startX), height - 2);

    // Caliper Grips
    const handleW = 6;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(startX - handleW / 2, 0, handleW, height);
    ctx.fillRect(endX - handleW / 2, 0, handleW, height);

    // Playhead Needle
    const playheadSec = trimStart + (currentTime % Math.max(0.1, trimmedTotal));
    const playheadX = (playheadSec / totalDuration) * width;

    ctx.strokeStyle = "#ee603e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(playheadX, 0);
    ctx.lineTo(playheadX, height);
    ctx.stroke();

    // Geometric Diamond Head
    ctx.fillStyle = "#ee603e";
    ctx.beginPath();
    ctx.moveTo(playheadX, 0);
    ctx.lineTo(playheadX + 4, 6);
    ctx.lineTo(playheadX, 12);
    ctx.lineTo(playheadX - 4, 6);
    ctx.closePath();
    ctx.fill();
  }, [waveformData, audioBuffer, trimStart, trimEnd, activeMarkers, syncMode, currentTime, totalDuration, trimmedTotal]);

  useEffect(() => {
    drawWaveform();
  }, [drawWaveform]);

  const processAudioFile = async (file) => {
    if (!file) return;
    setIsLoadingAudio(true);
    setUploadError(null);

    try {
      const result = await decodeAudioData(file);

      if (result.isHtmlAudio) {
        setAudioBuffer(result);
        setAudioName(file.name);
        setTrimStart(0);
        const dur = result.duration && !isNaN(result.duration) ? result.duration : 15;
        const initialTrimEnd = Math.min(dur, 15.0);
        setTrimEnd(initialTrimEnd);
        audioPlayer.setHtmlAudio(result.element, dur, 0, initialTrimEnd);
      } else {
        setAudioBuffer(result);
        setAudioName(file.name);
        setTrimStart(0);
        const initialTrimEnd = Math.min(result.duration, 15.0);
        setTrimEnd(initialTrimEnd);
        audioPlayer.setBuffer(result, 0, initialTrimEnd);
      }
    } catch (err) {
      console.error("Failed to load audio:", err);
      setUploadError(err.message || "Failed to load audio file.");
    } finally {
      setIsLoadingAudio(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (file) await processAudioFile(file);
    e.target.value = "";
  };

  const handleLoadDownloadedTrack = async () => {
    setIsLoadingAudio(true);
    setUploadError(null);
    try {
      const response = await fetch("/audio/instagram-reel-audio-192kbps.mp3");
      const blob = await response.blob();
      const file = new File([blob], "instagram-reel-audio-192kbps.mp3", { type: "audio/mpeg" });
      await processAudioFile(file);
    } catch (err) {
      console.error("Failed to load track:", err);
      setUploadError("Could not auto-load track. Please upload your audio file.");
      setIsLoadingAudio(false);
    }
  };

  // Waveform Click Handler: Seek playhead OR Click near marker to delete it
  const handleWaveformMouseDown = (e) => {
    if (!audioBuffer) return;
    const rect = waveformContainerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = Math.max(0, Math.min(1, x / rect.width));
    const clickSec = pct * totalDuration;

    const startPct = trimStart / totalDuration;
    const endPct = trimEnd / totalDuration;
    const playheadPct = (trimStart + currentTime) / totalDuration;
    const hitSlop = 0.025;

    // Check if clicked near an existing manual marker -> delete it!
    if (syncMode === "manual" && manualMarkers.length > 0) {
      const markerHit = manualMarkers.find((m) => Math.abs(m / totalDuration - pct) < 0.015);
      if (markerHit !== undefined) {
        setManualMarkers((prev) => prev.filter((m) => m !== markerHit));
        return;
      }
    }

    if (Math.abs(pct - playheadPct) <= hitSlop) {
      setDragMode("playhead");
    } else if (Math.abs(pct - startPct) <= hitSlop) {
      setDragMode("start");
    } else if (Math.abs(pct - endPct) <= hitSlop) {
      setDragMode("end");
    } else if (pct >= startPct && pct <= endPct) {
      const offsetInWindow = clickSec - trimStart;
      audioPlayer.seek(offsetInWindow);
      setCurrentTime(offsetInWindow);
      setDragMode("playhead");
    } else {
      const windowLen = trimmedTotal;
      if (pct < startPct) {
        const newStart = Math.max(0, clickSec);
        const newEnd = Math.min(totalDuration, newStart + windowLen);
        setTrimStart(newStart);
        setTrimEnd(newEnd);
        audioPlayer.setTrim(newStart, newEnd);
      } else {
        const newEnd = Math.min(totalDuration, clickSec);
        const newStart = Math.max(0, newEnd - windowLen);
        setTrimStart(newStart);
        setTrimEnd(newEnd);
        audioPlayer.setTrim(newStart, newEnd);
      }
      setDragMode("window");
    }

    dragStartXRef.current = e.clientX;
    dragStartTrimRef.current = { start: trimStart, end: trimEnd };
  };

  const handleMouseMove = useCallback(
    (e) => {
      if (!dragMode || !audioBuffer || !waveformContainerRef.current) return;
      const rect = waveformContainerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const pct = Math.max(0, Math.min(1, x / rect.width));
      const clickSec = pct * totalDuration;

      const deltaX = e.clientX - dragStartXRef.current;
      const deltaSec = (deltaX / rect.width) * totalDuration;
      const initial = dragStartTrimRef.current;

      if (dragMode === "playhead") {
        const offsetInWindow = Math.max(0, Math.min(trimmedTotal, clickSec - trimStart));
        audioPlayer.seek(offsetInWindow);
        setCurrentTime(offsetInWindow);
      } else if (dragMode === "start") {
        const newStart = Math.max(0, Math.min(initial.end - 0.5, initial.start + deltaSec));
        setTrimStart(newStart);
        audioPlayer.setTrim(newStart, trimEnd);
      } else if (dragMode === "end") {
        const newEnd = Math.min(totalDuration, Math.max(initial.start + 0.5, initial.end + deltaSec));
        setTrimEnd(newEnd);
        audioPlayer.setTrim(trimStart, newEnd);
      } else if (dragMode === "window") {
        const windowLen = initial.end - initial.start;
        let newStart = initial.start + deltaSec;
        let newEnd = initial.end + deltaSec;

        if (newStart < 0) {
          newStart = 0;
          newEnd = windowLen;
        }
        if (newEnd > totalDuration) {
          newEnd = totalDuration;
          newStart = Math.max(0, totalDuration - windowLen);
        }

        setTrimStart(newStart);
        setTrimEnd(newEnd);
        audioPlayer.setTrim(newStart, newEnd);
      }
    },
    [dragMode, audioBuffer, totalDuration, trimStart, trimEnd, trimmedTotal, audioPlayer, setCurrentTime]
  );

  const handleMouseUp = useCallback(() => {
    if (dragMode) setDragMode(null);
  }, [dragMode]);

  useEffect(() => {
    if (dragMode) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      return () => {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };
    }
  }, [dragMode, handleMouseMove, handleMouseUp]);

  // Snap Images to the Active Markers
  const handleSnapToBeats = () => {
    if (!audioBuffer || !items.length) return;
    const targetSec = trimmedTotal > 0 ? trimmedTotal : 15.0;

    const updated = snapImagesToBeats(items, activeMarkers, targetSec, {
      heroMultiplier: 3.0,
    });

    setItems(updated);
    setCurrentTime(0);
    setSnapSuccess(true);
    setTimeout(() => setSnapSuccess(false), 3500);
  };

  const handleTrimPreset = (durationSec) => {
    if (!audioBuffer) return;
    const newEnd = Math.min(totalDuration, trimStart + durationSec);
    setTrimEnd(newEnd);
    audioPlayer.setTrim(trimStart, newEnd);
  };

  const handleRemoveAudio = () => {
    audioPlayer.stop();
    setAudioBuffer(null);
    setAudioName(null);
    setTrimStart(0);
    setTrimEnd(0);
    setDetectedBeats([]);
    setManualMarkers([]);
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    audioPlayer.setVolume(next ? 0 : volume);
  };

  const formatPreciseTimecode = (sec) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 1000);
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}.${ms.toString().padStart(3, "0")}s`;
  };

  return (
    <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-3xl p-5 sm:p-6 shadow-sm space-y-5 transition-colors">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-normal text-[var(--text-primary)] font-display tracking-tight">
              Soundtrack & Beat Engine
            </h2>
            {audioBuffer && (
              <span className="pill-tag-coral text-xs">
                {activeMarkers.length} Beat Points
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Trim music, tap live beats with Space/B, and synchronize cuts to rhythm
          </p>
        </div>

        {audioBuffer && (
          <button
            onClick={() => fileInputRef.current?.click()}
            className="pill-btn-secondary text-xs"
          >
            Replace Song
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,video/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.mp4,.mov,.webm"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Empty State */}
      {!audioBuffer && (
        <div className="space-y-3">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) processAudioFile(file);
            }}
            onClick={() => !isLoadingAudio && fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-3xl p-8 text-center cursor-pointer transition-colors ${
              isLoadingAudio
                ? "border-[var(--accent-coral)] bg-red-500/5 cursor-wait"
                : "border-[var(--border-subtle)] hover:border-[var(--border-strong)] bg-[var(--bg-biscuit)]"
            }`}
          >
            {isLoadingAudio ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="w-6 h-6 text-[var(--accent-coral)] animate-spin" />
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Decomposing audio with hardware Biquad filters...
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="w-10 h-10 rounded-2xl bg-[var(--bg-card)] flex items-center justify-center text-[var(--accent-coral)] border border-[var(--border-subtle)] shadow-sm">
                  <Upload className="w-5 h-5" />
                </div>
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  Import Reel Music (MP3, WAV, M4A, AAC, MP4)
                </span>
                <span className="text-xs text-[var(--text-secondary)]">
                  Drop audio file or Instagram screen recording here
                </span>
              </div>
            )}
          </div>

          <div className="text-center">
            <button
              onClick={handleLoadDownloadedTrack}
              disabled={isLoadingAudio}
              className="pill-btn-biscuit text-xs"
            >
              <Zap className="w-3.5 h-3.5 mr-1.5 text-[var(--accent-coral)] fill-[var(--accent-coral)]" />
              <span>Load Downloaded Track (instagram-reel-audio-192kbps.mp3)</span>
            </button>
          </div>

          {uploadError && (
            <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-xs text-[var(--accent-coral)] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}
        </div>
      )}

      {/* Active Track Scope */}
      {audioBuffer && (
        <div className="space-y-4">
          {/* Track Bar Pill */}
          <div className="flex items-center justify-between bg-[var(--bg-biscuit)] px-4 py-2.5 rounded-2xl border border-[var(--border-subtle)] text-xs">
            <div className="flex items-center gap-2.5 truncate max-w-sm">
              <div className="w-2.5 h-2.5 rounded-full bg-[var(--accent-coral)] animate-pulse" />
              <span className="font-semibold text-[var(--text-primary)] truncate">{audioName}</span>
              <span className="text-[var(--text-tertiary)]">•</span>
              <span className="text-[var(--text-secondary)] font-mono">{totalDuration.toFixed(2)}s Total</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="pill-btn-primary text-xs flex items-center gap-1.5 !py-1 !px-3"
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
                <span>{isPlaying ? "Pause" : "Play"}</span>
              </button>

              <button
                onClick={toggleMute}
                className="p-1.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5 text-[var(--accent-coral)]" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>

              <button
                onClick={handleRemoveAudio}
                className="p-1.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-tertiary)] hover:text-[var(--accent-coral)] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Waveform Scope */}
          <div className="bg-[var(--bg-biscuit)] border border-[var(--border-subtle)] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                <Scissors className="w-3.5 h-3.5 text-[var(--accent-coral)]" />
                <span>Audio Trimmer & Beat Grid</span>
              </div>

              <div className="flex items-center gap-2">
                <div className="px-3 py-1 bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--accent-coral)] font-mono font-bold rounded-full text-[11px]">
                  Pointer: {formatPreciseTimecode(trimStart + currentTime)}
                </div>
                <div className="px-3 py-1 bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-mono font-bold rounded-full text-[11px]">
                  Reel Window: {trimmedTotal.toFixed(2)}s
                </div>
              </div>
            </div>

            {/* Scope Canvas */}
            <div
              ref={waveformContainerRef}
              onMouseDown={handleWaveformMouseDown}
              className={`relative rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[#18181b] select-none ${
                dragMode === "playhead"
                  ? "cursor-ew-resize"
                  : dragMode === "start" || dragMode === "end"
                  ? "cursor-col-resize"
                  : "cursor-pointer"
              }`}
            >
              <canvas
                ref={canvasRef}
                width={640}
                height={80}
                className="w-full h-[80px] block"
              />

              <div className="absolute top-1.5 left-2 text-[9px] font-mono text-white/70 bg-black/60 px-2 py-0.5 rounded-full backdrop-blur-sm pointer-events-none">
                ↔ Drag needle to scrub • Drag handles to trim
              </div>

              <div className="absolute top-1.5 right-2 flex items-center gap-2 text-[9px] font-mono bg-black/60 px-2 py-0.5 rounded-full backdrop-blur-sm pointer-events-none">
                {syncMode === "manual" ? (
                  <span className="text-emerald-400">● {manualMarkers.length} Tapped Beats</span>
                ) : (
                  <span className="text-[var(--accent-coral)]">● {detectedBeats.length} Auto Beats</span>
                )}
              </div>
            </div>

            {/* Quick Trim Preset Chips */}
            <div className="flex items-center justify-between flex-wrap gap-2 pt-1 text-xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-[var(--text-secondary)]">Length:</span>
                {[
                  { label: "5s", sec: 5 },
                  { label: "10s", sec: 10 },
                  { label: "15s", sec: 15 },
                  { label: "30s", sec: 30 },
                ].map((p) => (
                  <button
                    key={p.sec}
                    onClick={() => handleTrimPreset(p.sec)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer border ${
                      Math.abs(trimmedTotal - p.sec) < 0.2
                        ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] border-transparent font-semibold shadow-sm"
                        : "bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
                <button
                  onClick={() => {
                    setTrimStart(0);
                    setTrimEnd(totalDuration);
                    audioPlayer.setTrim(0, totalDuration);
                  }}
                  className="px-3 py-1 rounded-full text-xs bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  Full Song
                </button>
              </div>

              {/* Clear Manual Markers */}
              {syncMode === "manual" && manualMarkers.length > 0 && (
                <button
                  onClick={() => setManualMarkers([])}
                  className="text-xs text-[var(--accent-coral)] hover:underline cursor-pointer"
                >
                  Clear Tapped Beats
                </button>
              )}
            </div>
          </div>

          {/* RHYTHM CONTROLS & LIVE TAP-TO-BEAT ENGINE */}
          <div className="bg-[var(--bg-biscuit)] border border-[var(--border-subtle)] rounded-2xl p-4 space-y-3.5">
            {/* Mode Switcher: Auto Detect vs Manual Tap */}
            <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <span>Rhythm Source:</span>
              </div>

              <div className="flex items-center bg-[var(--bg-card)] p-0.5 rounded-full border border-[var(--border-subtle)]">
                <button
                  onClick={() => setSyncMode("auto")}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                    syncMode === "auto"
                      ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] shadow-sm font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  ⚡ Auto-Detect Rhythm
                </button>
                <button
                  onClick={() => setSyncMode("manual")}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                    syncMode === "manual"
                      ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] shadow-sm font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  🥁 Tap Live Beats ({manualMarkers.length})
                </button>
              </div>
            </div>

            {/* LIVE TAP-TO-BEAT INTERFACE (When manual mode is active) */}
            {syncMode === "manual" && (
              <div className="p-3.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <span>🥁 Tap Beats in Real-Time</span>
                    <span className="pill-tag-coral !py-0.5 !px-2 text-[10px]">
                      {manualMarkers.length} Added
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    Press <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-biscuit)] border border-[var(--border-subtle)] font-mono text-[10px]">B</kbd> or click the button below on every beat drop while music plays
                  </div>
                </div>

                <button
                  onClick={handleTapBeat}
                  className={`pill-btn-primary !py-2.5 !px-6 text-xs flex items-center gap-2 transform active:scale-95 transition-all shadow-md ${
                    isTapPulsing ? "ring-4 ring-emerald-400 bg-emerald-600 scale-105" : ""
                  }`}
                >
                  <span className="text-base">🥁</span>
                  <span>TAP BEAT NOW</span>
                </button>
              </div>
            )}

            {/* AUTO SENSITIVITY FILTER (When auto mode is active) */}
            {syncMode === "auto" && (
              <div className="flex items-center justify-between flex-wrap gap-2 text-xs pt-1">
                <span className="text-[11px] text-[var(--text-secondary)]">Detect Frequency:</span>
                <div className="flex items-center gap-1">
                  {[
                    { id: "all", label: "All Drops (140+)" },
                    { id: "hyper", label: "0.05s Hi-Hats" },
                    { id: "kicks", label: "808 Kicks" },
                    { id: "snares", label: "Snares" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setBeatFilter(f.id)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                        beatFilter === f.id
                          ? "bg-[var(--accent-coral)] text-white shadow-sm"
                          : "bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* PRIMARY ACTION BUTTON */}
            <button
              onClick={handleSnapToBeats}
              className="w-full pill-btn-primary !py-3 !text-sm flex items-center justify-center gap-2 shadow-sm"
            >
              <span>
                {syncMode === "manual"
                  ? `Sync ${items.length} Images to My ${manualMarkers.length} Tapped Beats`
                  : `Sync All ${items.length} Images to Music (${activeMarkers.length} Transients)`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {snapSuccess && (
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-2.5 rounded-2xl">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>
                  All {items.length} images are synced with 0.0001s precision to your {trimmedTotal.toFixed(2)}s audio track.
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Navigation to next step */}
      {audioBuffer && onSwitchToStyle && (
        <div className="pt-2 flex items-center justify-between border-t border-[var(--border-subtle)] text-xs">
          <span className="text-[var(--text-secondary)]">
            Beats locked • Ready to configure visual format & speed cadence
          </span>
          <button
            onClick={onSwitchToStyle}
            className="pill-btn-primary text-xs flex items-center gap-1.5"
          >
            <span>Next: Format & Pacing</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
