import React from "react";
import { Clock, Zap } from "lucide-react";

export default function SpeedControls({ globalDuration, setGlobalDuration }) {
  const PRESETS = [
    { label: "0.08s", name: "Hyper Strobe", val: 0.08 },
    { label: "0.15s", name: "Beat Drop", val: 0.15 },
    { label: "0.25s", name: "Fast Pace", val: 0.25 },
    { label: "0.50s", name: "Punchy", val: 0.50 },
    { label: "0.80s", name: "Showcase", val: 0.80 },
    { label: "1.00s", name: "1-Sec Cut", val: 1.00 },
  ];

  const cutsPerSecond = (1 / Math.max(0.01, globalDuration)).toFixed(1);

  return (
    <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-3xl p-5 sm:p-6 shadow-sm space-y-5 transition-colors">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-normal text-[var(--text-primary)] font-display tracking-tight">
            Cut Speed & Cadence
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Default cut duration for non-hero frames
          </p>
        </div>

        {/* Live metric badge */}
        <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--bg-biscuit)] border border-[var(--border-subtle)] text-xs font-mono">
          <span className="text-[var(--accent-coral)] font-bold">{globalDuration.toFixed(2)}s</span>
          <span className="text-[var(--text-secondary)]">({cutsPerSecond} cuts/sec)</span>
        </div>
      </div>

      {/* Preset Pill Buttons */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
        {PRESETS.map((p) => {
          const isSelected = Math.abs(globalDuration - p.val) < 0.02;
          return (
            <button
              key={p.val}
              onClick={() => setGlobalDuration(p.val)}
              className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                isSelected
                  ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] border-transparent font-semibold shadow-sm"
                  : "bg-[var(--bg-biscuit)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              }`}
            >
              <div className="text-xs font-bold font-mono">{p.label}</div>
              <div className="text-[10px] opacity-75 truncate mt-0.5">{p.name}</div>
            </button>
          );
        })}
      </div>

      {/* Fine-Tune Range Slider */}
      <div className="space-y-2 pt-1">
        <div className="flex justify-between text-xs font-mono text-[var(--text-secondary)]">
          <span>0.05s (Hyper Fast)</span>
          <span className="text-[var(--text-primary)] font-bold">{globalDuration.toFixed(2)}s</span>
          <span>1.50s (Slow Hold)</span>
        </div>
        <input
          type="range"
          min="0.05"
          max="1.50"
          step="0.01"
          value={globalDuration}
          onChange={(e) => setGlobalDuration(parseFloat(e.target.value))}
          className="w-full h-2 bg-[var(--border-subtle)] rounded-full appearance-none cursor-pointer focus:outline-none"
        />
      </div>
    </div>
  );
}
