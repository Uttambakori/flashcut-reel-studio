import React from "react";
import { Play, Pause, Sun, Moon, Music, Sparkles, Upload, Download, RotateCcw, HelpCircle } from "lucide-react";

export default function CleanHeader({
  theme,
  setTheme,
  isPlaying,
  onTogglePlay,
  onRewind,
  currentTime,
  totalDuration,
  onOpenAudioUpload,
  onOpenImageUpload,
  onLoadPresets,
  onOpenExport,
  onOpenTour,
  audioName,
  itemsCount,
}) {
  return (
    <header className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4 select-none font-sans">
      
      {/* 1. BRANDING & THEME TOGGLE */}
      <div className="flex items-center gap-4">
        <div className="flex items-baseline gap-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            FlashCut
          </h1>
          <span className="pill-tag-coral text-[10px] py-0.5 px-2 font-bold tracking-wider uppercase">
            Studio
          </span>
        </div>

        {/* Segmented Light/Dark Switcher (Matching Design System Reference) */}
        <div className="hidden sm:flex items-center bg-[var(--bg-biscuit)] p-0.5 rounded-full border border-[var(--border-subtle)]">
          <button
            onClick={() => setTheme("light")}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              theme === "light"
                ? "bg-white text-black shadow-xs"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Sun className="w-3 h-3 text-amber-500" />
            <span>Light</span>
          </button>
          <button
            onClick={() => setTheme("dark")}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              theme === "dark"
                ? "bg-[#18181b] text-white shadow-xs"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Moon className="w-3 h-3 text-cyan-400" />
            <span>Dark</span>
          </button>
        </div>
      </div>

      {/* 2. CENTER MASTER TRANSPORT (Pill Style) */}
      <div className="flex items-center gap-2">
        <button
          onClick={onRewind}
          className="p-2 rounded-full bg-[var(--bg-card)] hover:bg-[var(--bg-biscuit)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          title="Rewind to start"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        {/* Play / Pause Pill */}
        <button
          onClick={() => onTogglePlay(!isPlaying)}
          disabled={itemsCount === 0}
          className="pill-btn-primary flex items-center gap-2 shadow-xs disabled:opacity-30 disabled:cursor-not-allowed"
          title="Space to Play / Pause"
        >
          {isPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5 fill-current" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              <span>Play</span>
            </>
          )}
          <span className="text-[10px] font-mono opacity-60 hidden sm:inline">
            SPC
          </span>
        </button>

        {/* Timecode Badge */}
        <div className="hidden md:flex items-center px-3 py-1.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] font-mono text-xs text-[var(--text-secondary)]">
          <span className="text-[var(--text-primary)] font-bold">
            {currentTime.toFixed(2)}s
          </span>
          <span className="mx-1 opacity-40">/</span>
          <span>{totalDuration.toFixed(2)}s</span>
        </div>
      </div>

      {/* 3. RIGHT ACTIONS */}
      <div className="flex items-center gap-2">
        {/* Audio Track Pill */}
        <button
          onClick={onOpenAudioUpload}
          className="hidden sm:inline-flex pill-btn-secondary !py-1.5 !px-3.5 text-xs items-center gap-1.5"
          title={audioName ? `Audio: ${audioName}` : "Choose audio file"}
        >
          <Music className="w-3.5 h-3.5 text-[var(--accent-coral)]" />
          <span className="truncate max-w-[90px]">
            {audioName ? audioName : "Music"}
          </span>
        </button>

        {/* Presets Pill */}
        <button
          onClick={onLoadPresets}
          className="hidden sm:inline-flex pill-btn-biscuit !py-1.5 !px-3 text-xs items-center gap-1.5"
          title="Reset to 1-10 template frames"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Reset 1-10</span>
        </button>

        {/* Quick Tour Pill */}
        <button
          onClick={onOpenTour}
          className="hidden md:inline-flex pill-btn-secondary !py-1.5 !px-3 text-xs items-center gap-1"
          title="Open interactive walkthrough"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[var(--accent-coral)]" />
          <span>Tour</span>
        </button>

        {/* Primary Export Video Pill */}
        <button
          onClick={onOpenExport}
          className="pill-btn-primary !py-1.5 !px-4 text-xs flex items-center gap-1.5 bg-[var(--accent-coral)] text-white hover:opacity-90 border-transparent shadow-xs"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>
      </div>

    </header>
  );
}
