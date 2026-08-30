import React, { useRef, useEffect, useState, useCallback } from "react";
import {
  Plus,
  Star,
  X,
  Zap,
  Music,
  Magnet,
  ZoomIn,
  ZoomOut,
  SlidersHorizontal,
} from "lucide-react";
import { extractWaveformData, findNearestBeat } from "../utils/beatDetector";

export default function CleanTimeline({
  items,
  setItems,
  currentTime,
  setCurrentTime,
  totalDuration,
  globalDuration,
  audioBuffer,
  audioPlayer,
  onOpenImageUpload,
  activeItemIndex,
  onSelectItem,
  trimStart,
  setTrimStart,
  trimEnd,
  setTrimEnd,
  detectedBeats = [],
  isMagneticSnap,
  setIsMagneticSnap,
}) {
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [waveformData, setWaveformData] = useState(null);
  const [draggingTrim, setDraggingTrim] = useState(null); // 'start' | 'end' | null
  const [timelineZoom, setTimelineZoom] = useState(1); // 1x, 2x, 4x

  const waveformCanvasRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const timelineTrackRef = useRef(null);

  const audioDuration = audioBuffer
    ? (audioBuffer.duration && !isNaN(audioBuffer.duration) ? audioBuffer.duration : 15)
    : 15;

  const currentTrimEnd = trimEnd || audioDuration;

  // Extract waveform when audioBuffer is present
  useEffect(() => {
    if (!audioBuffer) {
      setWaveformData(null);
      return;
    }
    const numPoints = Math.round(400 * timelineZoom);
    const peaks = extractWaveformData(audioBuffer, numPoints);
    setWaveformData(peaks);
  }, [audioBuffer, timelineZoom]);

  // Draw Audio Waveform, Beat Markers, and Trim Mask on Canvas
  useEffect(() => {
    const canvas = waveformCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const centerY = height / 2;

    if (!waveformData) {
      // Empty track placeholder with faint time grid
      ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
      ctx.fillRect(0, 0, width, height);
      return;
    }

    const startX = (trimStart / audioDuration) * width;
    const endX = (currentTrimEnd / audioDuration) * width;

    // Draw Dimmed Outside Trim Regions
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fillRect(0, 0, startX, height);
    ctx.fillRect(endX, 0, width - endX, height);

    // Draw Waveform Bars
    const barWidth = width / waveformData.length;
    waveformData.forEach((peak, i) => {
      const x = i * barWidth;
      const progressSec = (i / waveformData.length) * audioDuration;
      const isInsideTrim = progressSec >= trimStart && progressSec <= currentTrimEnd;
      const isPastPlayhead = isInsideTrim && progressSec <= trimStart + currentTime;

      const barHeight = Math.max(2, peak * (height - 10));

      if (isPastPlayhead) {
        ctx.fillStyle = "#ff6e40"; // Coral accent for played
      } else if (isInsideTrim) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      } else {
        ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
      }

      ctx.fillRect(x, centerY - barHeight / 2, Math.max(1, barWidth - 1), barHeight);
    });

    // Draw Beat Markers (Diamond pins & Vertical Beat Ticks)
    detectedBeats.forEach((beat) => {
      const t = typeof beat === "number" ? beat : beat.time;
      if (t >= 0 && t <= audioDuration) {
        const markerX = (t / audioDuration) * width;
        
        // Vertical faint guide line
        ctx.fillStyle = "rgba(255, 110, 64, 0.25)";
        ctx.fillRect(markerX - 0.5, 0, 1, height);

        // Top diamond pin
        ctx.fillStyle = "#ff6e40";
        ctx.beginPath();
        ctx.moveTo(markerX, 0);
        ctx.lineTo(markerX + 3.5, 5);
        ctx.lineTo(markerX, 10);
        ctx.lineTo(markerX - 3.5, 5);
        ctx.closePath();
        ctx.fill();
      }
    });
  }, [waveformData, detectedBeats, trimStart, currentTrimEnd, audioDuration, currentTime, timelineZoom]);

  // Trim Drag Handlers
  const handleMouseMove = useCallback(
    (e) => {
      if (!draggingTrim || !timelineTrackRef.current) return;
      const rect = timelineTrackRef.current.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const ratio = Math.max(0, Math.min(1, clickX / rect.width));
      let targetSec = ratio * audioDuration;

      // If magnetic snap is enabled, snap handle to nearest beat!
      if (isMagneticSnap && detectedBeats.length > 0) {
        targetSec = findNearestBeat(targetSec, detectedBeats, 0.25);
      }

      if (draggingTrim === "start") {
        const newStart = Math.max(0, Math.min(targetSec, currentTrimEnd - 0.5));
        setTrimStart(newStart);
        if (audioPlayer) audioPlayer.setTrim(newStart, currentTrimEnd);
      } else if (draggingTrim === "end") {
        const newEnd = Math.min(audioDuration, Math.max(targetSec, trimStart + 0.5));
        setTrimEnd(newEnd);
        if (audioPlayer) audioPlayer.setTrim(trimStart, newEnd);
      }
    },
    [draggingTrim, audioDuration, trimStart, currentTrimEnd, setTrimStart, setTrimEnd, audioPlayer, isMagneticSnap, detectedBeats]
  );

  const handleMouseUp = useCallback(() => {
    setDraggingTrim(null);
  }, []);

  useEffect(() => {
    if (draggingTrim) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      return () => {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };
    }
  }, [draggingTrim, handleMouseMove, handleMouseUp]);

  // Track click to seek
  const handleTrackClick = (e) => {
    if (draggingTrim) return;
    const rect = timelineTrackRef.current?.getBoundingClientRect();
    if (!rect || audioDuration <= 0) return;
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    let targetSec = ratio * audioDuration;

    // Magnetic click snap
    if (isMagneticSnap && detectedBeats.length > 0) {
      targetSec = findNearestBeat(targetSec, detectedBeats, 0.25);
    }

    const offsetInTrim = Math.max(0, Math.min(currentTrimEnd - trimStart, targetSec - trimStart));
    setCurrentTime(offsetInTrim);
    if (audioPlayer) audioPlayer.seek(offsetInTrim);
  };

  // Filmstrip Drag & Drop
  const handleDragStart = (idx, e) => {
    setDraggedIndex(idx);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (idx, e) => {
    e.preventDefault();
    if (dragOverIndex !== idx) setDragOverIndex(idx);
  };

  const handleDrop = (dropIdx, e) => {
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

  const toggleHero = (e, index) => {
    e.stopPropagation();
    const updated = [...items];
    const it = updated[index];
    const nextIsHero = !it.isHero;
    updated[index] = {
      ...it,
      isHero: nextIsHero,
      duration: nextIsHero ? Math.max(0.5, (it.duration || globalDuration) * 2.5) : globalDuration,
    };
    setItems(updated);
  };

  const trimWindow = Math.max(0.1, currentTrimEnd - trimStart);
  const playheadPercent = Math.min(
    100,
    Math.max(0, ((trimStart + currentTime) / audioDuration) * 100)
  );
  const trimStartPercent = (trimStart / audioDuration) * 100;
  const trimEndPercent = (currentTrimEnd / audioDuration) * 100;

  return (
    <div className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 pt-1 pb-4 select-none font-sans space-y-2.5">
      
      {/* 1. PHOTO FILMSTRIP ROW */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {items.map((item, idx) => {
          const isSelected = idx === activeItemIndex;
          const dur = (item.duration || globalDuration).toFixed(2);
          const isTarget = dragOverIndex === idx;

          return (
            <div
              key={item.id || idx}
              draggable
              onDragStart={(e) => handleDragStart(idx, e)}
              onDragOver={(e) => handleDragOver(idx, e)}
              onDrop={(e) => handleDrop(idx, e)}
              onClick={() => onSelectItem(idx)}
              className={`h-20 min-w-[80px] rounded-2xl overflow-hidden relative cursor-pointer flex flex-col justify-between p-1.5 border transition-all flex-shrink-0 group ${
                isSelected
                  ? "border-[var(--accent-coral)] shadow-sm ring-2 ring-[var(--accent-coral)]/30 scale-[1.02]"
                  : isTarget
                  ? "border-[var(--accent-coral)] scale-105"
                  : "border-[var(--border-subtle)] hover:border-[var(--border-strong)] bg-[var(--bg-card)]"
              }`}
            >
              <img
                src={item.url}
                alt={item.name}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/60 pointer-events-none" />

              {/* Top Tag & Hero Star */}
              <div className="relative z-10 flex items-center justify-between">
                <span className="text-[9px] font-mono text-white/90 bg-black/60 px-1.5 py-0.5 rounded-full">
                  #{idx + 1}
                </span>

                <div className="flex items-center gap-0.5">
                  <button
                    onClick={(e) => toggleHero(e, idx)}
                    className={`p-0.5 rounded-full transition-colors cursor-pointer ${
                      item.isHero
                        ? "text-amber-400 bg-black/60"
                        : "text-white/40 hover:text-amber-300"
                    }`}
                    title={item.isHero ? "Hero frame hold" : "Make hero frame"}
                  >
                    <Star className="w-2.5 h-2.5 fill-current" />
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setItems((prev) => prev.filter((_, i) => i !== idx));
                    }}
                    className="p-0.5 rounded-full text-white/40 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    title="Remove"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              </div>

              {/* Bottom Duration Badge */}
              <div className="relative z-10 flex items-center justify-between">
                <span className="text-[9px] font-mono font-bold text-white bg-black/70 px-1.5 py-0.2 rounded-full shadow-xs">
                  {dur}s
                </span>
                {item.framing && (
                  <span className="text-[8px] font-mono text-white/70 bg-black/50 px-1 rounded-full truncate max-w-[40px]">
                    {item.framing}
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {/* Add Photo Button */}
        <button
          onClick={onOpenImageUpload}
          className="h-20 min-w-[80px] rounded-2xl border border-dashed border-[var(--border-subtle)] hover:border-[var(--accent-coral)] bg-[var(--bg-biscuit)] hover:bg-[var(--bg-biscuit-hover)] flex flex-col items-center justify-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer flex-shrink-0"
        >
          <Plus className="w-4 h-4 text-[var(--accent-coral)]" />
          <span className="text-[10px] font-semibold">Add Photo</span>
        </button>
      </div>

      {/* 2. AUDIO WAVEFORM TRACK WITH ZOOM, MAGNETIC BEAT SNAP & TRIMS */}
      <div className="space-y-1 bg-[var(--bg-card)] border border-[var(--border-subtle)] p-2.5 rounded-2xl">
        <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-secondary)] px-1">
          {/* Left: Beat count & Magnetic Snap Toggle */}
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-coral)]" />
            <span className="font-bold text-[var(--text-primary)]">Audio Timeline</span>
            {detectedBeats.length > 0 && (
              <span className="text-[var(--accent-coral)] font-semibold">
                • {detectedBeats.length} Beats
              </span>
            )}

            {/* Magnetic Snap Pill Button */}
            <button
              onClick={() => setIsMagneticSnap(!isMagneticSnap)}
              className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold transition-all cursor-pointer ${
                isMagneticSnap
                  ? "bg-[var(--accent-coral)] text-white shadow-xs"
                  : "bg-[var(--bg-biscuit)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
              title="Toggle magnetic snapping to nearest beat on drag/seek"
            >
              <Magnet className="w-3 h-3" />
              <span>{isMagneticSnap ? "Magnet ON" : "Magnet OFF"}</span>
            </button>
          </div>

          {/* Right: Audio Waveform Zoom & Trim Info */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 bg-[var(--bg-biscuit)] px-1.5 py-0.5 rounded-full border border-[var(--border-subtle)]">
              <span className="text-[10px] text-[var(--text-secondary)]">Zoom:</span>
              {[1, 2, 4].map((z) => (
                <button
                  key={z}
                  onClick={() => setTimelineZoom(z)}
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                    timelineZoom === z
                      ? "bg-[var(--bg-card)] text-[var(--accent-coral)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {z}x
                </button>
              ))}
            </div>

            <span className="hidden sm:inline">
              Trim: {trimStart.toFixed(1)}s – {currentTrimEnd.toFixed(1)}s ({trimWindow.toFixed(1)}s)
            </span>
          </div>
        </div>

        {/* Scrollable Timeline Container (When Zoomed) */}
        <div
          ref={scrollContainerRef}
          className="w-full overflow-x-auto scrollbar-thin rounded-xl"
        >
          <div
            ref={timelineTrackRef}
            onClick={handleTrackClick}
            className="relative h-12 bg-[var(--bg-biscuit)] rounded-xl cursor-pointer overflow-hidden border border-[var(--border-subtle)]"
            style={{ width: `${100 * timelineZoom}%`, minWidth: "100%" }}
          >
            {/* Canvas Waveform */}
            <canvas
              ref={waveformCanvasRef}
              width={Math.round(800 * timelineZoom)}
              height={48}
              className="w-full h-full object-fill pointer-events-none"
            />

            {/* Left Trim Handle [ */}
            <div
              onMouseDown={(e) => {
                e.stopPropagation();
                setDraggingTrim("start");
              }}
              className="absolute top-0 bottom-0 w-3.5 bg-[var(--accent-coral)] hover:bg-[#ff855f] cursor-ew-resize flex items-center justify-center z-20 shadow-md group transition-transform active:scale-105"
              style={{ left: `${trimStartPercent}%` }}
              title="Drag to adjust Trim Start (Magnetically snaps to beats)"
            >
              <div className="w-[1px] h-4 bg-white/80" />
            </div>

            {/* Right Trim Handle ] */}
            <div
              onMouseDown={(e) => {
                e.stopPropagation();
                setDraggingTrim("end");
              }}
              className="absolute top-0 bottom-0 w-3.5 bg-[var(--accent-coral)] hover:bg-[#ff855f] cursor-ew-resize flex items-center justify-center z-20 shadow-md group transition-transform active:scale-105 -translate-x-full"
              style={{ left: `${trimEndPercent}%` }}
              title="Drag to adjust Trim End (Magnetically snaps to beats)"
            >
              <div className="w-[1px] h-4 bg-white/80" />
            </div>

            {/* Scrubber Playhead Needle */}
            <div
              className="absolute top-0 bottom-0 w-[2px] bg-white shadow-md pointer-events-none z-30 transition-transform duration-75"
              style={{ left: `${playheadPercent}%` }}
            >
              <div className="w-2.5 h-2.5 bg-[var(--accent-coral)] rounded-full -translate-x-[4px] -translate-y-1 shadow-xs border border-white" />
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
