import React from "react";
import {
  Layers,
  Zap,
  Crop,
  Sparkles,
  Sliders,
  Check,
  Music,
  Gauge,
  Plus,
} from "lucide-react";

export default function CleanControls({
  fitMode,
  onChangeFitMode,
  globalDuration,
  onChangeGlobalDuration,
  onApplyFramingToAll,
  activeItem,
  onUpdateActiveItem,
  onAutoSnapBeats,
  audioBuffer,
  onOpenAudioUpload,
  onOpenImageUpload,
  itemsCount,
}) {
  const framingModes = [
    { id: "ambient-blur", label: "Ambient Blur" },
    { id: "triple-stack", label: "3-Stack Split" },
    { id: "cover", label: "Full Cover" },
    { id: "contain", label: "Matte" },
  ];

  const speedPresets = [
    { val: 0.15, label: "0.15s Fast" },
    { val: 0.20, label: "0.20s Beat" },
    { val: 0.30, label: "0.30s Chill" },
    { val: 0.50, label: "0.50s Story" },
  ];

  return (
    <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-3xl p-5 sm:p-6 shadow-sm space-y-6 select-none font-sans transition-colors">
      
      {/* 1. FRAMING MODE (Segmented Controls matching Image Reference) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Framing Mode
          </label>
          <span className="text-[11px] font-mono text-[var(--accent-coral)] font-semibold capitalize">
            {fitMode}
          </span>
        </div>

        {/* Segmented Pill Grid */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-[var(--bg-biscuit)] rounded-2xl border border-[var(--border-subtle)]">
          {framingModes.map((mode) => {
            const isSelected = fitMode === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => onChangeFitMode(mode.id)}
                className={`py-2 px-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer text-center truncate ${
                  isSelected
                    ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>

        <button
          onClick={onApplyFramingToAll}
          className="w-full py-1.5 rounded-full text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-biscuit)] transition-colors cursor-pointer border border-dashed border-[var(--border-subtle)]"
        >
          Apply "{fitMode}" to all {itemsCount} clips
        </button>
      </div>

      {/* 2. RHYTHM & SPEED (Tags & Badges matching Image Reference) */}
      <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Cut Speed
          </label>
          <span className="text-xs font-mono font-bold text-[var(--text-primary)] bg-[var(--bg-biscuit)] px-2 py-0.5 rounded-full">
            {globalDuration.toFixed(2)}s
          </span>
        </div>

        {/* Speed Tags */}
        <div className="flex flex-wrap gap-1.5">
          {speedPresets.map((sp) => {
            const isSelected = Math.abs(globalDuration - sp.val) < 0.01;
            return (
              <button
                key={sp.val}
                onClick={() => onChangeGlobalDuration(sp.val)}
                className={`text-xs px-3 py-1 rounded-full font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? "pill-tag-coral shadow-xs"
                    : "pill-tag-biscuit hover:opacity-80"
                }`}
              >
                {sp.label}
              </button>
            );
          })}
        </div>

        {/* Speed Slider */}
        <input
          type="range"
          min="0.10"
          max="0.60"
          step="0.02"
          value={globalDuration}
          onChange={(e) => onChangeGlobalDuration(parseFloat(e.target.value))}
          className="w-full h-1.5 bg-[var(--bg-biscuit)] rounded-full appearance-none cursor-pointer"
        />
      </div>

      {/* 3. BEAT SNAP ENGINE */}
      <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Beat Synchronizer
          </label>
          <span className="text-[10px] font-mono text-[var(--text-secondary)]">
            {audioBuffer ? "Audio Ready" : "Grid Mode"}
          </span>
        </div>

        <button
          onClick={onAutoSnapBeats}
          className="w-full py-2.5 rounded-2xl bg-[var(--accent-coral)] hover:opacity-90 text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
        >
          <Zap className="w-4 h-4 fill-current" />
          <span>Snap Cuts to Beats</span>
        </button>

        <p className="text-[11px] text-[var(--text-secondary)] text-center">
          {audioBuffer
            ? "Locks cuts to musical kick and snare transients."
            : "Snaps cuts to tight 128 BPM rhythmic pulse."}
        </p>
      </div>

      {/* 4. ACTIVE CLIP TRANSFORM (Pan & Zoom) */}
      {activeItem && (
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] block">
            Clip Reframing
          </label>

          {/* Pan Y */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-[var(--text-secondary)]">
              <span>Vertical Pan</span>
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
              className="w-full h-1.5 bg-[var(--bg-biscuit)] rounded-full appearance-none cursor-pointer"
            />
          </div>

          {/* Zoom */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-[var(--text-secondary)]">
              <span>Zoom Scale</span>
              <span className="font-mono">{(activeItem.zoom ?? 1.0).toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min="0.6"
              max="2.5"
              step="0.05"
              value={activeItem.zoom ?? 1.0}
              onChange={(e) =>
                onUpdateActiveItem({ zoom: parseFloat(e.target.value) })
              }
              className="w-full h-1.5 bg-[var(--bg-biscuit)] rounded-full appearance-none cursor-pointer"
            />
          </div>
        </div>
      )}

      {/* Quick Upload Buttons */}
      <div className="pt-2 flex gap-2">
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
