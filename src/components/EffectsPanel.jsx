import React from "react";
import { Crop, Sparkles, Layers } from "lucide-react";
import { ASPECT_RATIOS } from "../utils/canvasRenderer";

export default function EffectsPanel({
  aspectRatioKey,
  setAspectRatioKey,
  fitMode,
  setFitMode,
  transitionEffect,
  setTransitionEffect,
}) {
  const TRANSITIONS = [
    { id: "hard-cut", label: "Hard Cut", desc: "Clean & instant" },
    { id: "white-flash", label: "White Flash", desc: "Strobe burst" },
    { id: "black-flash", label: "Black Strobe", desc: "Dark shutter" },
    { id: "zoom-pulse", label: "Zoom Pulse", desc: "Kinetic beat" },
    { id: "dissolve", label: "Dissolve", desc: "Smooth blend" },
  ];

  return (
    <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-3xl p-5 sm:p-6 shadow-sm space-y-5 transition-colors">
      {/* Title */}
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h2 className="text-xl sm:text-2xl font-normal text-[var(--text-primary)] font-display tracking-tight">
          Framing & Transition Optics
        </h2>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Select video canvas format, scale mode, and cutting transition dynamics
        </p>
      </div>

      {/* Aspect Ratio Selector */}
      <div className="space-y-2.5">
        <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-1.5">
          <Crop className="w-3.5 h-3.5 text-[var(--accent-coral)]" />
          <span>Canvas Aspect Ratio</span>
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {Object.entries(ASPECT_RATIOS).map(([key, config]) => {
            const isSelected = aspectRatioKey === key;
            return (
              <button
                key={key}
                onClick={() => setAspectRatioKey(key)}
                className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] border-transparent font-semibold shadow-sm"
                    : "bg-[var(--bg-biscuit)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="text-xs font-bold font-mono">{key}</div>
                <div className="text-[11px] opacity-75 truncate mt-0.5">{config.label.split(" ")[1] || config.label}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Image Fitting Mode (Cover vs Contain) */}
      <div className="space-y-2.5">
        <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-[var(--accent-coral)]" />
          <span>Image Scaling</span>
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={() => setFitMode("cover")}
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
              fitMode === "cover"
                ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] border-transparent font-semibold shadow-sm"
                : "bg-[var(--bg-biscuit)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            }`}
          >
            <div className="text-xs font-bold">Fill Screen (Cover)</div>
            <div className="text-[11px] opacity-75 mt-0.5">Fills entire 9:16 frame with zero black bars</div>
          </button>

          <button
            onClick={() => setFitMode("contain")}
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
              fitMode === "contain"
                ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] border-transparent font-semibold shadow-sm"
                : "bg-[var(--bg-biscuit)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            }`}
          >
            <div className="text-xs font-bold">Fit + Blurred Backdrop</div>
            <div className="text-[11px] opacity-75 mt-0.5">Shows 100% of art with subtle ambient glow</div>
          </button>
        </div>
      </div>

      {/* Transition FX */}
      <div className="space-y-2.5">
        <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent-coral)]" />
          <span>Cut Transition Effect</span>
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {TRANSITIONS.map((t) => {
            const isSelected = transitionEffect === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTransitionEffect(t.id)}
                className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] border-transparent font-semibold shadow-sm"
                    : "bg-[var(--bg-biscuit)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="text-xs font-bold">{t.label}</div>
                <div className="text-[10px] opacity-70 mt-0.5 truncate">{t.desc}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
