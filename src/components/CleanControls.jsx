import React from "react";
import {
  Zap,
  Sparkles,
  Sliders,
  Music,
  Plus,
  Compass,
  Magnet,
  Film,
  Scissors,
  Layers,
} from "lucide-react";

export default function CleanControls({
  transitionEffect,
  onChangeTransitionEffect,
  fitMode,
  onChangeFitMode,
  globalDuration,
  onChangeGlobalDuration,
  activeItem,
  activeItemIndex,
  onUpdateActiveItem,
  onAutoSnapBeats,
  onSnapActiveItemToBeat,
  beatSyncMode,
  onChangeBeatSyncMode,
  audioBuffer,
  onOpenAudioUpload,
  onOpenImageUpload,
  itemsCount,
  isMagneticSnap,
  onToggleMagneticSnap,
}) {
  const transitions = [
    { id: "hard-cut", label: "Hard Cut", tag: "Kinetic" },
    { id: "white-flash", label: "White Flash", tag: "Strobe" },
    { id: "zoom-pulse", label: "Zoom Punch", tag: "Impact" },
    { id: "dissolve", label: "Dissolve", tag: "Smooth" },
    { id: "whip", label: "Whip Pan", tag: "Action" },
  ];

  const beatPatterns = [
    { id: "fast", label: "1/8 Fast", desc: "Rapid kinetic cuts (~0.20s)" },
    { id: "groove", label: "1/4 Groove", desc: "Every downbeat (~0.45s)" },
    { id: "kicks", label: "Heavy Kicks", desc: "Bass drop transients" },
  ];

  const clipTimingPresets = [
    { val: 0.12, label: "0.12s Strobe" },
    { val: 0.20, label: "0.20s Beat" },
    { val: 0.35, label: "0.35s Standard" },
    { val: 0.80, label: "0.80s Hero" },
  ];

  const framingModes = [
    { id: "ambient-blur", label: "Ambient Blur" },
    { id: "triple-stack", label: "3-Stack" },
    { id: "cover", label: "Full Cover" },
    { id: "contain", label: "Matte" },
  ];

  const currentClipDuration = activeItem ? (activeItem.duration || globalDuration) : globalDuration;

  return (
    <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-3xl p-5 sm:p-6 shadow-sm space-y-5 select-none font-sans transition-colors">
      
      {/* 1. TRANSITIONS (Top Priority Visual Feature) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5 text-[var(--accent-coral)]" />
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Transition Style
            </label>
          </div>
          <span className="text-[10px] font-mono text-[var(--accent-coral)] font-bold uppercase">
            {transitionEffect}
          </span>
        </div>

        {/* Transition Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 p-1 bg-[var(--bg-biscuit)] rounded-2xl border border-[var(--border-subtle)]">
          {transitions.map((tr) => {
            const isSelected = transitionEffect === tr.id;
            return (
              <button
                key={tr.id}
                onClick={() => onChangeTransitionEffect(tr.id)}
                className={`py-2 px-2 rounded-xl text-xs transition-all cursor-pointer text-center truncate ${
                  isSelected
                    ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs font-bold"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
                title={tr.tag}
              >
                {tr.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. SELECTED CLIP INDIVIDUAL TIMING */}
      {activeItem && (
        <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Scissors className="w-3.5 h-3.5 text-[var(--accent-coral)]" />
              <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Clip #{activeItemIndex + 1} Timing
              </label>
            </div>
            <span className="text-xs font-mono font-bold text-white bg-[var(--accent-coral)] px-2 py-0.5 rounded-full shadow-xs">
              {currentClipDuration.toFixed(2)}s
            </span>
          </div>

          {/* Quick Individual Timing Pills */}
          <div className="flex flex-wrap gap-1.5">
            {clipTimingPresets.map((preset) => {
              const isSelected = Math.abs(currentClipDuration - preset.val) < 0.02;
              return (
                <button
                  key={preset.val}
                  onClick={() => onUpdateActiveItem({ duration: preset.val })}
                  className={`text-xs px-2.5 py-1 rounded-full font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? "pill-tag-coral shadow-xs"
                      : "pill-tag-biscuit hover:opacity-80"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}

            {/* Snap Selected Clip to Nearest Beat Button */}
            <button
              onClick={onSnapActiveItemToBeat}
              className="text-xs px-2.5 py-1 rounded-full bg-[var(--bg-biscuit)] hover:bg-[var(--bg-biscuit-hover)] text-[var(--text-primary)] border border-[var(--border-subtle)] font-medium flex items-center gap-1 cursor-pointer transition-colors"
              title="Snap this clip's duration to the nearest beat transient"
            >
              <Magnet className="w-3 h-3 text-[var(--accent-coral)]" />
              <span>Snap Beat</span>
            </button>
          </div>

          {/* Individual Clip Duration Slider */}
          <input
            type="range"
            min="0.08"
            max="1.50"
            step="0.02"
            value={currentClipDuration}
            onChange={(e) =>
              onUpdateActiveItem({ duration: parseFloat(e.target.value) })
            }
            className="w-full h-1.5 bg-[var(--bg-biscuit)] rounded-full appearance-none cursor-pointer"
          />
        </div>
      )}

      {/* 3. BEAT SYNCHRONIZER (Choose Beat Division & Auto-Clip) */}
      <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[var(--accent-coral)]" />
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Beat Synchronizer
            </label>
          </div>
          <span className="text-[10px] font-mono text-[var(--text-secondary)]">
            {audioBuffer ? "Audio Sync Ready" : "128 BPM Grid"}
          </span>
        </div>

        {/* Rhythm Pattern Selector */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-[var(--bg-biscuit)] rounded-2xl border border-[var(--border-subtle)]">
          {beatPatterns.map((pat) => {
            const isSelected = beatSyncMode === pat.id;
            return (
              <button
                key={pat.id}
                onClick={() => onChangeBeatSyncMode(pat.id)}
                className={`py-1.5 px-2 rounded-xl text-xs transition-all cursor-pointer text-center truncate ${
                  isSelected
                    ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs font-bold"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
                title={pat.desc}
              >
                {pat.label}
              </button>
            );
          })}
        </div>

        {/* Auto Snap All Clips Button */}
        <button
          onClick={onAutoSnapBeats}
          className="w-full py-2.5 rounded-2xl bg-[var(--accent-coral)] hover:opacity-90 text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
        >
          <Zap className="w-4 h-4 fill-current" />
          <span>Auto-Snap All Clips to Beats</span>
        </button>
      </div>

      {/* 4. FRAMING & REFRAMING (Compact Secondary Controls) */}
      <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Framing & Scale
            </label>
          </div>
          <span className="text-[10px] font-mono text-[var(--text-secondary)] capitalize">
            {fitMode}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1 p-1 bg-[var(--bg-biscuit)] rounded-2xl border border-[var(--border-subtle)]">
          {framingModes.map((mode) => {
            const isSelected = fitMode === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => onChangeFitMode(mode.id)}
                className={`py-1.5 px-1 rounded-xl text-[11px] transition-all cursor-pointer text-center truncate ${
                  isSelected
                    ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs font-bold"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>

        {/* Pan Y & Zoom if active item */}
        {activeItem && (
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                <span>Pan Y</span>
                <span className="font-mono">{activeItem.panY ?? 0}%</span>
              </div>
              <input
                type="range"
                min="-60"
                max="60"
                step="1"
                value={activeItem.panY ?? 0}
                onChange={(e) =>
                  onUpdateActiveItem({ panY: parseInt(e.target.value) })
                }
                className="w-full h-1 bg-[var(--bg-biscuit)] rounded-full appearance-none cursor-pointer"
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                <span>Zoom</span>
                <span className="font-mono">{(activeItem.zoom ?? 1.0).toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.7"
                max="2.2"
                step="0.05"
                value={activeItem.zoom ?? 1.0}
                onChange={(e) =>
                  onUpdateActiveItem({ zoom: parseFloat(e.target.value) })
                }
                className="w-full h-1 bg-[var(--bg-biscuit)] rounded-full appearance-none cursor-pointer"
              />
            </div>
          </div>
        )}
      </div>

      {/* Quick Add Buttons */}
      <div className="pt-1 flex gap-2">
        <button
          onClick={onOpenImageUpload}
          className="flex-1 pill-btn-secondary !py-2 text-xs flex items-center justify-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Photos</span>
        </button>

        <button
          onClick={onOpenAudioUpload}
          className="flex-1 pill-btn-biscuit !py-2 text-xs flex items-center justify-center gap-1.5"
        >
          <Music className="w-3.5 h-3.5" />
          <span>Upload Audio</span>
        </button>
      </div>

    </div>
  );
}
