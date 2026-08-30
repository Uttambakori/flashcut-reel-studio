import React, { useRef, useEffect, useState, useCallback, useMemo } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Repeat,
  Scissors,
  CheckCircle2,
  Star,
  Trash2,
  Upload,
  Sparkles,
} from "lucide-react";
import { extractWaveformData, detectBeats, snapImagesToBeats } from "../utils/beatDetector";

export default function UnifiedTimeline({
  audioPlayer,
  audioBuffer,
  setAudioBuffer,
  audioName,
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
  globalDuration,
  onOpenAudioUpload,
}) {
  const [syncMode, setSyncMode] = useState("auto"); // 'auto' (spectral flux) or 'manual' (tapped beats)
  const [beatFilter, setBeatFilter] = useState("all");
  const [detectedBeats, setDetectedBeats] = useState([]);
  const [manualMarkers, setManualMarkers] = useState([]);
  const [isTapPulsing, setIsTapPulsing] = useState(false);
  const [waveformData, setWaveformData] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [snapSuccess, setSnapSuccess] = useState(false);

  // Drag and Drop state for clips
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  const canvasRef = useRef(null);
  const timelineContainerRef = useRef(null);
  const lastTapTimeRef = useRef(0);

  const [dragMode, setDragMode] = useState(null); // 'playhead', 'start', 'end', 'window'
  const dragStartXRef = useRef(0);
  const dragStartTrimRef = useRef({ start: 0, end: 0 });

  const totalDuration = audioBuffer
    ? (audioBuffer.duration && !isNaN(audioBuffer.duration) ? audioBuffer.duration : 30)
    : 15;

  const trimmedTotal = audioBuffer
    ? Math.max(0.1, (trimEnd || totalDuration) - trimStart)
    : 15;

  // Extract waveform and onsets when audio buffer changes
  useEffect(() => {
    if (!audioBuffer) {
      setWaveformData(null);
      setDetectedBeats([]);
      return;
    }

    const peaks = extractWaveformData(audioBuffer, 480);
    setWaveformData(peaks);

    const beats = detectBeats(audioBuffer, {
      startTime: trimStart,
      endTime: trimEnd || totalDuration,
      sensitivity: beatFilter,
    });
    setDetectedBeats(beats);
  }, [audioBuffer, trimStart, trimEnd, beatFilter]);

  // Combined Active Beat Markers
  const activeMarkers = useMemo(() => {
    if (syncMode === "manual") {
      return manualMarkers
        .filter((m) => m >= trimStart && m <= (trimEnd || totalDuration))
        .map((m) => m - trimStart)
        .sort((a, b) => a - b);
    }
    return detectedBeats.map((b) => (typeof b === "number" ? b : b.time)).sort((a, b) => a - b);
  }, [syncMode, manualMarkers, detectedBeats, trimStart, trimEnd, totalDuration]);

  // LIVE TAP-TO-BEAT ACTION (With key-repeat prevention & 150ms debouncing)
  const handleTapBeat = useCallback(() => {
    if (!audioBuffer) return;
    const now = Date.now();
    if (now - lastTapTimeRef.current < 150) return; // Prevent double-tap spamming
    lastTapTimeRef.current = now;

    const currentAbsolute = trimStart + (currentTime % Math.max(0.1, trimmedTotal));
    const rounded = Number(currentAbsolute.toFixed(3));

    setManualMarkers((prev) => {
      const exists = prev.some((t) => Math.abs(t - rounded) < 0.1);
      if (exists) return prev;
      return [...prev, rounded].sort((a, b) => a - b);
    });

    setSyncMode("manual");
    setIsTapPulsing(true);
    setTimeout(() => setIsTapPulsing(false), 160);
  }, [audioBuffer, trimStart, currentTime, trimmedTotal]);

  // Keyboard shortcut 'B': Strictly reject key-repeat events!
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.repeat) return; // IMPORTANT: Prevents flooding 100 markers when holding key!
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        handleTapBeat();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleTapBeat]);

  // Draw Audio Waveform & Discrete Diamond Beat Pins (NOT Solid Green Bars!)
  const drawWaveform = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !waveformData || !audioBuffer) return;

    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // Sleek obsidian carbon background
    ctx.fillStyle = "#111114";
    ctx.fillRect(0, 0, width, height);

    // Subtle technical grid
    ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    const numBars = waveformData.length;
    const barWidth = width / numBars;
    const trimStartPct = trimStart / totalDuration;
    const trimEndPct = (trimEnd || totalDuration) / totalDuration;

    // Amplitude bars (Clean stark white in trimmed area, dark gray outside)
    for (let i = 0; i < numBars; i++) {
      const pct = i / numBars;
      const isInTrim = pct >= trimStartPct && pct <= trimEndPct;
      const amp = waveformData[i];
      const barHeight = Math.max(2, amp * (height * 0.82));
      const y = (height - barHeight) / 2;

      ctx.fillStyle = isInTrim ? "#f4f4f5" : "#3f3f46";
      ctx.fillRect(i * barWidth, y, Math.max(1, barWidth - 0.7), barHeight);
    }

    // Draw Discrete Diamond Beat Pins
    activeMarkers.forEach((markerSec) => {
      const absoluteSec = trimStart + markerSec;
      const x = (absoluteSec / totalDuration) * width;
      const isManual = syncMode === "manual";
      const color = isManual ? "#10b981" : "#ee603e";

      // Subtle translucent vertical guide tick (Does NOT block waveform!)
      ctx.strokeStyle = isManual ? "rgba(16, 185, 129, 0.35)" : "rgba(238, 96, 62, 0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 8);
      ctx.lineTo(x, height - 2);
      ctx.stroke();

      // Top Diamond Pin Head
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, 1);
      ctx.lineTo(x + 3.5, 5);
      ctx.lineTo(x, 9);
      ctx.lineTo(x - 3.5, 5);
      ctx.closePath();
      ctx.fill();
    });

    // Dim untrimmed region
    const startX = trimStartPct * width;
    const endX = trimEndPct * width;

    ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
    ctx.fillRect(0, 0, startX, height);
    ctx.fillRect(endX, 0, width - endX, height);

    // Caliper frame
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
    ctx.lineTo(playheadX + 4, 5);
    ctx.lineTo(playheadX, 10);
    ctx.lineTo(playheadX - 4, 5);
    ctx.closePath();
    ctx.fill();
  }, [waveformData, audioBuffer, trimStart, trimEnd, activeMarkers, syncMode, currentTime, totalDuration, trimmedTotal]);

  useEffect(() => {
    drawWaveform();
  }, [drawWaveform]);

  // Scrubbing & Trimming on the Waveform
  const handleWaveformMouseDown = (e) => {
    if (!audioBuffer) return;
    const rect = timelineContainerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = Math.max(0, Math.min(1, x / rect.width));
    const clickSec = pct * totalDuration;

    const startPct = trimStart / totalDuration;
    const endPct = trimEnd / totalDuration;
    const playheadPct = (trimStart + currentTime) / totalDuration;
    const hitSlop = 0.025;

    // Click near existing manual marker to delete it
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
      if (!dragMode || !audioBuffer || !timelineContainerRef.current) return;
      const rect = timelineContainerRef.current.getBoundingClientRect();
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

  // Snap Images to the Active Markers with 100% mathematical precision
  const handleSnapToBeats = () => {
    if (!items.length) return;
    const targetSec = trimmedTotal > 0 ? trimmedTotal : 15.0;

    const updated = snapImagesToBeats(items, activeMarkers, targetSec, {
      heroMultiplier: 3.0,
    });

    setItems(updated);
    setCurrentTime(0);
    audioPlayer.seek(0);
    setSnapSuccess(true);
    setTimeout(() => setSnapSuccess(false), 3500);
  };

  const handleRestart = () => {
    setCurrentTime(0);
    audioPlayer.seek(0);
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    audioPlayer.setVolume(next ? 0 : volume);
  };

  const toggleHero = (e, index) => {
    e.stopPropagation();
    const updated = [...items];
    const it = updated[index];
    const nextIsHero = !it.isHero;
    updated[index] = {
      ...it,
      isHero: nextIsHero,
      duration: nextIsHero ? Math.max(0.6, (it.duration || globalDuration) * 3) : null,
    };
    setItems(updated);
  };

  // Reorder Drag Handlers for Clips
  const handleClipDragStart = (idx, e) => {
    setDraggedIndex(idx);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleClipDragOver = (idx, e) => {
    e.preventDefault();
    if (dragOverIndex !== idx) setDragOverIndex(idx);
  };

  const handleClipDrop = (dropIdx, e) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === dropIdx) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }
    const updated = [...items];
    const [moved] = updated.splice(draggedIndex, 1);
    updated.splice(dropIdx, 0, moved);
    setItems(updated);
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const formatPreciseTimecode = (sec) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 1000);
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}.${ms.toString().padStart(3, "0")}s`;
  };

  return (
    <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-3xl p-5 shadow-sm space-y-4 transition-colors">
      {/* 1. MASTER UNIFIED TRANSPORT BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        {/* Left: Playback Controls & Master Timecode */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            disabled={items.length === 0}
            className="pill-btn-primary !py-2 !px-4 text-xs flex items-center gap-1.5 shadow-sm disabled:opacity-30 disabled:cursor-not-allowed"
            title="Spacebar to Play/Pause"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isPlaying ? "Pause" : "Play"}</span>
          </button>

          <button
            onClick={handleRestart}
            className="p-2 rounded-full bg-[var(--bg-biscuit)] hover:bg-[var(--bg-biscuit-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
            title="Restart from beginning"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center px-3 py-1.5 rounded-full bg-[var(--bg-biscuit)] border border-[var(--border-subtle)] font-mono text-xs">
            <span className="text-[var(--text-primary)] font-bold">{formatPreciseTimecode(currentTime)}</span>
            <span className="text-[var(--text-tertiary)] mx-1.5">/</span>
            <span className="text-[var(--text-secondary)]">{formatPreciseTimecode(trimmedTotal)}</span>
          </div>

          <button
            onClick={toggleMute}
            className="p-2 rounded-full bg-[var(--bg-biscuit)] hover:bg-[var(--bg-biscuit-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
            title={isMuted ? "Unmute" : "Mute"}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5 text-[var(--accent-coral)]" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Center: Live Tap Beat & Auto Rhythm Actions */}
        <div className="flex items-center gap-2">
          {audioBuffer ? (
            <>
              {/* LIVE TAP BUTTON */}
              <button
                onClick={handleTapBeat}
                className={`pill-btn-primary !py-2 !px-4 text-xs flex items-center gap-2 transform active:scale-95 transition-all shadow-md cursor-pointer ${
                  isTapPulsing ? "ring-4 ring-emerald-400 bg-emerald-600 scale-105" : ""
                }`}
                title="Tap 'B' or click on beat drops while listening"
              >
                <span className="text-sm">🥁</span>
                <span>Tap Beat (B)</span>
                {manualMarkers.length > 0 && (
                  <span className="pill-tag-coral !py-0.5 !px-1.5 text-[10px] ml-0.5">
                    {manualMarkers.length}
                  </span>
                )}
              </button>

              {/* SNAP CUTS TO BEATS */}
              <button
                onClick={handleSnapToBeats}
                className="pill-btn-biscuit text-xs flex items-center gap-1.5 font-semibold"
                title="Slice images exactly on your beat markers"
              >
                <Scissors className="w-3.5 h-3.5 text-[var(--accent-coral)]" />
                <span>Snap Cuts to Beats</span>
              </button>

              {/* Rhythm Source Switcher */}
              <div className="flex items-center bg-[var(--bg-biscuit)] p-0.5 rounded-full border border-[var(--border-subtle)] text-[11px]">
                <button
                  onClick={() => setSyncMode("auto")}
                  className={`px-2.5 py-1 rounded-full font-medium transition-all cursor-pointer ${
                    syncMode === "auto"
                      ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] font-semibold"
                      : "text-[var(--text-secondary)]"
                  }`}
                  title="Auto Spectral Flux Rhythm"
                >
                  ⚡ Auto ({detectedBeats.length})
                </button>
                <button
                  onClick={() => setSyncMode("manual")}
                  className={`px-2.5 py-1 rounded-full font-medium transition-all cursor-pointer ${
                    syncMode === "manual"
                      ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] font-semibold"
                      : "text-[var(--text-secondary)]"
                  }`}
                  title="Your Hand-Tapped Beats"
                >
                  🥁 Tapped ({manualMarkers.length})
                </button>
              </div>

              {manualMarkers.length > 0 && syncMode === "manual" && (
                <button
                  onClick={() => setManualMarkers([])}
                  className="text-xs text-[var(--text-tertiary)] hover:text-[var(--accent-coral)] px-1"
                  title="Clear all manual beat pins"
                >
                  Clear
                </button>
              )}
            </>
          ) : (
            <button
              onClick={onOpenAudioUpload}
              className="pill-btn-secondary text-xs flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5 text-[var(--accent-coral)]" />
              <span>Import Music Track</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. TRACK 1: AUDIO WAVEFORM & BEAT PINS */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)] px-1">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-coral)]" />
            <span>Audio Rhythm Waveform {audioName ? `• ${audioName}` : ""}</span>
          </span>
          <span className="font-mono text-[11px]">
            {activeMarkers.length} Beat Points • Caliper Trim: {trimmedTotal.toFixed(2)}s
          </span>
        </div>

        <div
          ref={timelineContainerRef}
          onMouseDown={handleWaveformMouseDown}
          className={`relative rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[#111114] select-none h-20 ${
            dragMode === "playhead"
              ? "cursor-ew-resize"
              : dragMode === "start" || dragMode === "end"
              ? "cursor-col-resize"
              : "cursor-pointer"
          }`}
        >
          {audioBuffer ? (
            <canvas
              ref={canvasRef}
              width={960}
              height={80}
              className="w-full h-full block"
            />
          ) : (
            <div
              onClick={onOpenAudioUpload}
              className="w-full h-full flex items-center justify-center gap-2 text-xs text-[var(--text-tertiary)] hover:text-white cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Click to add audio soundtrack (MP3, WAV, M4A, AAC)</span>
            </div>
          )}

          {audioBuffer && (
            <div className="absolute top-1.5 left-2 text-[9px] font-mono text-white/70 bg-black/60 px-2 py-0.5 rounded-full backdrop-blur-sm pointer-events-none">
              ↔ Drag needle to scrub • Drag caliper grips to trim • Tap 'B' to add beat
            </div>
          )}
        </div>
      </div>

      {/* 3. TRACK 2: SYNCHRONIZED IMAGE CLIPS FILMSTRIP */}
      <div className="space-y-1.5 pt-1">
        <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)] px-1">
          <span>Video Image Cuts ({items.length} clips • Aligned 1:1 to Beats)</span>
          <span className="text-[11px] text-[var(--text-tertiary)]">Drag clips to reorder • Click ★ to hold</span>
        </div>

        {items.length > 0 ? (
          <div className="relative rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-biscuit)] p-1.5 flex items-center gap-1.5 overflow-x-auto min-h-[72px]">
            {items.map((item, idx) => {
              const dur = item.duration || globalDuration;
              const isHero = Boolean(item.isHero);
              const isDraggingThis = draggedIndex === idx;
              const isDragTarget = dragOverIndex === idx;
              const widthPct = Math.max(3.5, (dur / trimmedTotal) * 100);

              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={(e) => handleClipDragStart(idx, e)}
                  onDragOver={(e) => handleClipDragOver(idx, e)}
                  onDrop={(e) => handleClipDrop(idx, e)}
                  style={{ minWidth: `${Math.max(48, widthPct * 5)}px` }}
                  className={`group relative h-14 rounded-xl overflow-hidden border transition-all select-none cursor-grab active:cursor-grabbing flex-shrink-0 bg-black ${
                    isDraggingThis
                      ? "opacity-30 border-dashed border-[var(--accent-coral)]"
                      : isDragTarget
                      ? "ring-2 ring-[var(--accent-coral)] scale-105 z-10"
                      : isHero
                      ? "border-[var(--accent-coral)] ring-1 ring-[var(--accent-coral)]"
                      : "border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
                  }`}
                  title={`${item.name} (${dur.toFixed(2)}s)`}
                >
                  <img
                    src={item.url}
                    alt={item.name}
                    className="w-full h-full object-cover pointer-events-none"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />

                  <span className="absolute top-1 left-1 text-[9px] font-mono font-bold bg-black/70 text-white px-1.5 py-0.2 rounded-full pointer-events-none">
                    #{idx + 1}
                  </span>

                  <span
                    className={`absolute bottom-1 left-1 text-[8px] font-mono font-bold px-1 py-0.2 rounded-full pointer-events-none ${
                      isHero ? "bg-[var(--accent-coral)] text-white" : "bg-black/70 text-white/90"
                    }`}
                  >
                    {dur.toFixed(2)}s
                  </span>

                  <button
                    onClick={(e) => toggleHero(e, idx)}
                    className={`absolute top-1 right-1 p-1 rounded-full cursor-pointer transition-transform hover:scale-110 ${
                      isHero
                        ? "bg-[var(--accent-coral)] text-white"
                        : "bg-black/60 text-white/70 hover:text-white"
                    }`}
                    title={isHero ? "Hero Hold Active (Holds 3x Longer)" : "Star as Hero"}
                  >
                    <Star className={`w-2.5 h-2.5 ${isHero ? "fill-white" : ""}`} />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="h-16 rounded-2xl border border-dashed border-[var(--border-subtle)] flex items-center justify-center text-xs text-[var(--text-tertiary)]">
            No images loaded. Import photos to view synchronized clips.
          </div>
        )}
      </div>

      {snapSuccess && (
        <div className="flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-2.5 rounded-2xl animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>
            Sequence synchronized: All {items.length} images cut with 0.0001s precision at your {activeMarkers.length} beat points.
          </span>
        </div>
      )}
    </div>
  );
}
