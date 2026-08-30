import React, { useRef, useEffect, useState, useCallback, useMemo } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Scissors,
  Sparkles,
  Star,
  Zap,
  Music,
  Check,
} from "lucide-react";
import { extractWaveformData, detectBeats, snapImagesToBeats } from "../utils/beatDetector";

export default function StudioTimeline({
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
  const [syncMode, setSyncMode] = useState("auto"); // 'auto' | 'manual'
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

    const peaks = extractWaveformData(audioBuffer, 520);
    setWaveformData(peaks);

    const beats = detectBeats(audioBuffer, {
      startTime: trimStart,
      endTime: trimEnd || totalDuration,
      sensitivity: beatFilter,
    });
    setDetectedBeats(beats);
  }, [audioBuffer, trimStart, trimEnd, beatFilter, totalDuration]);

  // Combined Active Beat Markers
  const activeMarkers = useMemo(() => {
    if (syncMode === "manual") {
      return manualMarkers
        .filter((m) => m >= trimStart && m <= (trimEnd || totalDuration))
        .map((m) => m - trimStart)
        .sort((a, b) => a - b);
    }
    return detectedBeats
      .map((b) => (typeof b === "number" ? b : b.time))
      .sort((a, b) => a - b);
  }, [syncMode, manualMarkers, detectedBeats, trimStart, trimEnd, totalDuration]);

  // Live Tap-to-Beat Action [B] key
  const handleTapBeat = useCallback(() => {
    if (!audioBuffer) return;
    const now = Date.now();
    if (now - lastTapTimeRef.current < 150) return;
    lastTapTimeRef.current = now;

    setIsTapPulsing(true);
    setTimeout(() => setIsTapPulsing(false), 200);

    const exactBeatTime = trimStart + currentTime;
    setManualMarkers((prev) => [...prev, exactBeatTime].sort((a, b) => a - b));
    if (syncMode !== "manual") setSyncMode("manual");
  }, [audioBuffer, trimStart, currentTime, syncMode]);

  // Keyboard shortcut [B] for Tap Beat
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        e.code === "KeyB" &&
        e.target.tagName !== "INPUT" &&
        e.target.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        handleTapBeat();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleTapBeat]);

  // Draw Audio Waveform on Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !waveformData) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const barWidth = width / waveformData.length;
    const centerY = height / 2;

    // Draw Waveform Bars
    waveformData.forEach((peak, i) => {
      const barHeight = Math.max(2, peak * (height - 12));
      const x = i * barWidth;
      const progress = i / waveformData.length;
      const isPastPlayhead = progress <= currentTime / trimmedTotal;

      ctx.fillStyle = isPastPlayhead ? "#22d3ee" : "#52525b";
      ctx.fillRect(x, centerY - barHeight / 2, Math.max(1, barWidth - 1), barHeight);
    });

    // Draw Diamond Markers for Active Beats
    activeMarkers.forEach((markerTime) => {
      const markerRatio = markerTime / trimmedTotal;
      if (markerRatio >= 0 && markerRatio <= 1) {
        const markerX = markerRatio * width;

        // Vertical Guide Line
        ctx.strokeStyle = "rgba(244, 63, 94, 0.4)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(markerX, 0);
        ctx.lineTo(markerX, height);
        ctx.stroke();

        // Top Diamond Pin
        ctx.fillStyle = "#f43f5e";
        ctx.beginPath();
        ctx.moveTo(markerX, 0);
        ctx.lineTo(markerX + 4, 6);
        ctx.lineTo(markerX, 12);
        ctx.lineTo(markerX - 4, 6);
        ctx.closePath();
        ctx.fill();
      }
    });
  }, [waveformData, activeMarkers, currentTime, trimmedTotal]);

  // Snap Images to Active Markers
  const handleSnapToBeats = () => {
    if (!items.length) return;
    const targetSec = trimmedTotal > 0 ? trimmedTotal : 15.0;

    const updated = snapImagesToBeats(items, activeMarkers, targetSec, {
      heroMultiplier: 3.0,
    });

    setItems(updated);
    setCurrentTime(0);
    if (audioPlayer) audioPlayer.seek(0);
    setSnapSuccess(true);
    setTimeout(() => setSnapSuccess(false), 3000);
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

  // Reorder Drag Handlers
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

  // Seek timeline on click
  const handleTimelineClick = (e) => {
    const rect = timelineContainerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const newTime = ratio * trimmedTotal;
    setCurrentTime(newTime);
    if (audioPlayer) audioPlayer.seek(newTime);
  };

  const progressPercent = Math.min(100, Math.max(0, (currentTime / (trimmedTotal || 1)) * 100));

  return (
    <div className="h-52 bg-[#121214] border-t border-white/[0.08] flex flex-col select-none font-sans z-20 flex-shrink-0">
      
      {/* 1. TIMELINE TOOLBAR */}
      <div className="h-10 border-b border-white/[0.06] px-4 flex items-center justify-between bg-[#141416] text-xs">
        
        {/* Left: Track Labels & Auto-Snap */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-zinc-400 font-mono text-[11px]">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span className="font-bold text-zinc-200">MULTI-TRACK</span>
          </div>

          <div className="h-4 w-[1px] bg-white/10" />

          {/* Snap Cuts to Beats Button */}
          <button
            onClick={handleSnapToBeats}
            disabled={!audioBuffer || !items.length}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
              snapSuccess
                ? "bg-emerald-500 text-black shadow-md shadow-emerald-500/20"
                : "bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
            } disabled:opacity-30 disabled:cursor-not-allowed`}
          >
            {snapSuccess ? (
              <>
                <Check className="w-3 h-3" />
                <span>Snapped to Beats!</span>
              </>
            ) : (
              <>
                <Zap className="w-3 h-3" />
                <span>Auto-Snap Cuts</span>
              </>
            )}
          </button>

          {/* Tap-to-Beat [B] */}
          {audioBuffer && (
            <button
              onClick={handleTapBeat}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-mono transition-all cursor-pointer ${
                isTapPulsing
                  ? "bg-rose-500 border-rose-400 text-white scale-105 shadow-md shadow-rose-500/30"
                  : "bg-white/5 hover:bg-white/10 border-white/10 text-zinc-300"
              }`}
              title="Tap beat marker at current playhead (Shortcut: B)"
            >
              <span>Tap Beat [B]</span>
            </button>
          )}
        </div>

        {/* Right: Markers Count & Mute */}
        <div className="flex items-center gap-3">
          {activeMarkers.length > 0 && (
            <span className="text-[10px] font-mono text-zinc-400 bg-white/5 px-2 py-0.5 rounded border border-white/10">
              {activeMarkers.length} Beat Points
            </span>
          )}

          {audioBuffer && (
            <button
              onClick={() => {
                const next = !isMuted;
                setIsMuted(next);
                if (audioPlayer) audioPlayer.setVolume(next ? 0 : volume);
              }}
              className="p-1 rounded text-zinc-400 hover:text-white transition-colors cursor-pointer"
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>

      </div>

      {/* 2. TIMELINE TRACKS CONTAINER */}
      <div
        ref={timelineContainerRef}
        onClick={handleTimelineClick}
        className="flex-1 flex flex-col relative overflow-hidden cursor-pointer bg-[#0e0e10]"
      >
        
        {/* TRACK 1: MEDIA CLIPS FILMSTRIP */}
        <div className="h-20 border-b border-white/[0.06] flex items-center p-2 gap-1.5 overflow-x-auto relative">
          {items.length === 0 ? (
            <div className="w-full text-center text-xs text-zinc-600 font-mono">
              Track 1: Empty (Load presets or drop images)
            </div>
          ) : (
            items.map((item, idx) => {
              const dur = (item.duration || globalDuration).toFixed(2);
              const isDragTarget = dragOverIndex === idx;

              return (
                <div
                  key={item.id || idx}
                  draggable
                  onDragStart={(e) => handleClipDragStart(idx, e)}
                  onDragOver={(e) => handleClipDragOver(idx, e)}
                  onDrop={(e) => handleClipDrop(idx, e)}
                  className={`h-full min-w-[76px] rounded-lg overflow-hidden border relative flex flex-col justify-between p-1 bg-black/60 transition-all ${
                    isDragTarget
                      ? "border-cyan-400 scale-105 shadow-md"
                      : "border-white/10 hover:border-white/30"
                  }`}
                  style={{
                    flex: item.isHero ? 2.5 : 1,
                  }}
                >
                  {/* Thumbnail Background */}
                  <img
                    src={item.url}
                    alt={item.name}
                    className="absolute inset-0 w-full h-full object-cover opacity-60 pointer-events-none"
                  />

                  {/* Top Bar inside clip */}
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="text-[9px] font-mono text-white/90 bg-black/70 px-1 rounded">
                      #{idx + 1}
                    </span>
                    <button
                      onClick={(e) => toggleHero(e, idx)}
                      className={`p-0.5 rounded transition-colors ${
                        item.isHero
                          ? "text-amber-400 bg-black/70"
                          : "text-white/40 hover:text-amber-300"
                      }`}
                      title={item.isHero ? "Hero frame hold" : "Make hero frame"}
                    >
                      <Star className="w-2.5 h-2.5 fill-current" />
                    </button>
                  </div>

                  {/* Bottom Duration Badge */}
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="text-[9px] font-mono text-cyan-300 font-bold bg-black/80 px-1 rounded">
                      {dur}s
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* TRACK 2: AUDIO WAVEFORM & BEAT TRANSIENTS */}
        <div className="h-16 relative flex items-center bg-[#0a0a0c]">
          {audioBuffer ? (
            <canvas
              ref={canvasRef}
              width={1200}
              height={64}
              className="w-full h-full object-fill pointer-events-none"
            />
          ) : (
            <div className="w-full text-center text-xs text-zinc-600 font-mono flex items-center justify-center gap-2">
              <Music className="w-3.5 h-3.5 text-zinc-600" />
              <span>Track 2: Audio Waveform (Upload song to see beat transients)</span>
            </div>
          )}
        </div>

        {/* 3. DYNAMIC RED PLAYHEAD NEEDLE */}
        <div
          className="absolute top-0 bottom-0 w-[2px] bg-red-500 shadow-md shadow-red-500/50 pointer-events-none z-30 transition-transform duration-75"
          style={{
            left: `${progressPercent}%`,
          }}
        >
          {/* Playhead Top Pin */}
          <div className="w-3 h-3 bg-red-500 rounded-b-sm -translate-x-[5px] shadow-sm flex items-center justify-center">
            <div className="w-1 h-1 bg-white rounded-full" />
          </div>
        </div>

      </div>

    </div>
  );
}
