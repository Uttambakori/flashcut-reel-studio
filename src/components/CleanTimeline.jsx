import React, { useRef, useEffect, useState } from "react";
import { Plus, Star, X, Zap, Music, Check, Volume2, VolumeX } from "lucide-react";
import { extractWaveformData } from "../utils/beatDetector";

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
}) {
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [waveformData, setWaveformData] = useState(null);
  const scrubberRef = useRef(null);

  // Extract waveform when audioBuffer is present
  useEffect(() => {
    if (!audioBuffer) {
      setWaveformData(null);
      return;
    }
    const peaks = extractWaveformData(audioBuffer, 320);
    setWaveformData(peaks);
  }, [audioBuffer]);

  // Drag handlers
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

  // Toggle Hero
  const toggleHero = (e, index) => {
    e.stopPropagation();
    const updated = [...items];
    const it = updated[index];
    const nextIsHero = !it.isHero;
    updated[index] = {
      ...it,
      isHero: nextIsHero,
      duration: nextIsHero ? Math.max(0.5, (it.duration || globalDuration) * 2.5) : null,
    };
    setItems(updated);
  };

  // Scrubber click
  const handleScrubberClick = (e) => {
    const rect = scrubberRef.current?.getBoundingClientRect();
    if (!rect || totalDuration <= 0) return;
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const newTime = ratio * totalDuration;
    setCurrentTime(newTime);
    if (audioPlayer) audioPlayer.seek(newTime);
  };

  const progressPercent = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;

  return (
    <div className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 pt-2 pb-6 select-none font-sans">
      
      {/* 1. HORIZONTAL FILMSTRIP ROW */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-3 pt-1 scrollbar-thin">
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
              className={`h-24 min-w-[96px] rounded-2xl overflow-hidden relative cursor-pointer flex flex-col justify-between p-2 border transition-all flex-shrink-0 group ${
                isSelected
                  ? "border-[var(--accent-coral)] shadow-md ring-2 ring-[var(--accent-coral)]/30 scale-[1.02]"
                  : isTarget
                  ? "border-[var(--accent-coral)] scale-105"
                  : "border-[var(--border-subtle)] hover:border-[var(--border-strong)] bg-[var(--bg-card)]"
              }`}
            >
              {/* Photo Thumbnail */}
              <img
                src={item.url}
                alt={item.name}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />

              {/* Dark Gradient Overlay for Legibility */}
              <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/60 pointer-events-none" />

              {/* Top Row: Index Badge & Hero Star */}
              <div className="relative z-10 flex items-center justify-between">
                <span className="text-[10px] font-mono text-white/90 bg-black/60 px-1.5 py-0.5 rounded-full">
                  #{idx + 1}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => toggleHero(e, idx)}
                    className={`p-1 rounded-full transition-colors cursor-pointer ${
                      item.isHero
                        ? "text-amber-400 bg-black/60"
                        : "text-white/40 hover:text-amber-300"
                    }`}
                    title={item.isHero ? "Hero frame hold" : "Make hero frame"}
                  >
                    <Star className="w-3 h-3 fill-current" />
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setItems((prev) => prev.filter((_, i) => i !== idx));
                    }}
                    className="p-0.5 rounded-full text-white/40 hover:text-rose-400 hover:bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    title="Remove"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Bottom Row: Duration Badge */}
              <div className="relative z-10 flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold text-white bg-black/70 px-2 py-0.5 rounded-full shadow-xs">
                  {dur}s
                </span>
                {item.framing && (
                  <span className="text-[9px] font-mono text-white/70 bg-black/50 px-1.5 py-0.5 rounded-full truncate max-w-[50px]">
                    {item.framing}
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {/* Add Photo Card */}
        <button
          onClick={onOpenImageUpload}
          className="h-24 min-w-[96px] rounded-2xl border-2 border-dashed border-[var(--border-subtle)] hover:border-[var(--accent-coral)] bg-[var(--bg-biscuit)] hover:bg-[var(--bg-biscuit-hover)] flex flex-col items-center justify-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer flex-shrink-0"
        >
          <Plus className="w-5 h-5 text-[var(--accent-coral)]" />
          <span className="text-[11px] font-semibold">Add Photo</span>
        </button>
      </div>

      {/* 2. PROGRESS SCRUBBER BAR */}
      <div className="mt-2 space-y-1">
        <div
          ref={scrubberRef}
          onClick={handleScrubberClick}
          className="relative h-3 bg-[var(--bg-biscuit)] hover:bg-[var(--bg-biscuit-hover)] rounded-full cursor-pointer overflow-hidden border border-[var(--border-subtle)] transition-colors"
        >
          {/* Progress Fill */}
          <div
            className="absolute top-0 bottom-0 left-0 bg-[var(--accent-coral)] rounded-full transition-all duration-75"
            style={{ width: `${progressPercent}%` }}
          />

          {/* Waveform Visualization Overlay (if audio) */}
          {waveformData && (
            <div className="absolute inset-0 flex items-center justify-between px-2 opacity-40 pointer-events-none">
              {Array.from(waveformData.slice(0, 80)).map((val, i) => (
                <span
                  key={i}
                  className="w-[2px] bg-black/70 dark:bg-white/70 rounded-full"
                  style={{ height: `${Math.max(2, val * 10)}px` }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Scrubber Legend */}
        <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-secondary)] px-1">
          <span>{items.length} clips • Tap clip to select</span>
          <span>{totalDuration.toFixed(2)}s total</span>
        </div>
      </div>

    </div>
  );
}
