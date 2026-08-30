import React, { useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  ChevronDown,
  FolderOpen,
  HelpCircle,
  Zap,
  Check,
  Smartphone,
  Monitor,
  Square,
  Sparkles,
} from "lucide-react";

export default function StudioHeader({
  projectTitle,
  onRenameTitle,
  onOpenProjectManager,
  onOpenTour,
  onOpenExport,
  isPlaying,
  onTogglePlay,
  onRewind,
  currentTime,
  totalDuration,
  aspectRatioKey,
  onChangeAspectRatio,
  activeBeatCount,
}) {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(projectTitle);

  const handleTitleSubmit = (e) => {
    e.preventDefault();
    if (tempTitle.trim()) {
      onRenameTitle(tempTitle.trim());
    }
    setIsEditingTitle(false);
  };

  // Format timecode MM:SS.MS
  const formatTimecode = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(ms).padStart(2, "0")}`;
  };

  return (
    <header className="h-14 bg-[#121214] border-b border-white/[0.08] px-4 flex items-center justify-between select-none font-sans z-30 flex-shrink-0">
      
      {/* 1. LEFT: STUDIO BRANDING & FIGMA-STYLE FILE DROPDOWN */}
      <div className="flex items-center gap-3">
        {/* Studio Mark */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-black font-black text-sm shadow-md shadow-cyan-500/20">
            ⚡
          </div>
          <div className="hidden sm:block">
            <span className="font-extrabold text-sm tracking-tight text-white block leading-none">
              FLASHCUT
            </span>
            <span className="text-[10px] font-mono text-cyan-400 tracking-wider">
              STUDIO 2.0
            </span>
          </div>
        </div>

        <div className="h-5 w-[1px] bg-white/10 hidden sm:block" />

        {/* Project Selector Dropdown */}
        <div className="flex items-center gap-1.5">
          {isEditingTitle ? (
            <form onSubmit={handleTitleSubmit} className="flex items-center">
              <input
                type="text"
                autoFocus
                value={tempTitle}
                onChange={(e) => setTempTitle(e.target.value)}
                onBlur={() => {
                  onRenameTitle(tempTitle);
                  setIsEditingTitle(false);
                }}
                className="bg-black/60 border border-cyan-400 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-hidden font-medium max-w-[160px]"
              />
            </form>
          ) : (
            <button
              onClick={() => setIsEditingTitle(true)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg hover:bg-white/[0.06] text-xs font-semibold text-zinc-200 transition-colors cursor-pointer group"
              title="Click to rename"
            >
              <span className="truncate max-w-[140px] sm:max-w-[200px]">
                {projectTitle}
              </span>
              <span className="text-[10px] text-zinc-500 group-hover:text-zinc-300 font-mono">
                ✏️
              </span>
            </button>
          )}

          <button
            onClick={onOpenProjectManager}
            className="p-1 rounded-lg hover:bg-white/[0.06] text-zinc-400 hover:text-white transition-colors cursor-pointer"
            title="Saved Files & Projects"
          >
            <FolderOpen className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Auto-saved badge */}
        <div className="hidden lg:flex items-center gap-1 text-[11px] font-mono text-zinc-500">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Local Cache</span>
        </div>
      </div>

      {/* 2. CENTER: MASTER PLAYBACK TRANSPORT & TIMECODE */}
      <div className="flex items-center gap-3">
        {/* Rewind */}
        <button
          onClick={onRewind}
          className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          title="Rewind to start (J)"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        {/* Play / Pause with [Space] shortcut indicator */}
        <button
          onClick={() => onTogglePlay(!isPlaying)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-all shadow-md active:scale-95 cursor-pointer ${
            isPlaying
              ? "bg-amber-400 hover:bg-amber-300 text-black shadow-amber-400/20"
              : "bg-white hover:bg-zinc-200 text-black shadow-white/10"
          }`}
          title="Toggle Play (Space)"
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
          <span className="text-[10px] font-mono opacity-50 hidden md:inline">
            SPC
          </span>
        </button>

        {/* High-Precision SMPTE Timecode */}
        <div className="hidden sm:flex items-center gap-1.5 bg-black/50 border border-white/10 px-2.5 py-1 rounded-lg font-mono text-xs text-zinc-300">
          <span className="text-cyan-400 font-bold">
            {formatTimecode(currentTime)}
          </span>
          <span className="text-zinc-600">/</span>
          <span className="text-zinc-400">{formatTimecode(totalDuration)}</span>
        </div>

        {/* Beat Snapping Live Badge */}
        {activeBeatCount > 0 && (
          <div className="hidden xl:flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/30 text-[10px] font-mono text-cyan-300">
            <span>⚡ {activeBeatCount} Beats Snapped</span>
          </div>
        )}
      </div>

      {/* 3. RIGHT: TOUR, RATIO & 4K EXPORT BUTTON */}
      <div className="flex items-center gap-2">
        {/* Quick Tour Button */}
        <button
          onClick={onOpenTour}
          className="hidden md:flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/[0.06] text-zinc-400 hover:text-white text-xs font-medium transition-colors cursor-pointer"
          title="Start interactive studio tour"
        >
          <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
          <span>Tour</span>
        </button>

        {/* Aspect Ratio Switcher */}
        <div className="hidden sm:flex items-center bg-black/40 border border-white/10 p-0.5 rounded-lg">
          <button
            onClick={() => onChangeAspectRatio("9:16")}
            className={`p-1.5 rounded-md transition-colors ${
              aspectRatioKey === "9:16"
                ? "bg-white/20 text-cyan-300 font-bold"
                : "text-zinc-400 hover:text-white"
            }`}
            title="9:16 Reel / TikTok"
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onChangeAspectRatio("1:1")}
            className={`p-1.5 rounded-md transition-colors ${
              aspectRatioKey === "1:1"
                ? "bg-white/20 text-cyan-300 font-bold"
                : "text-zinc-400 hover:text-white"
            }`}
            title="1:1 Square Feed"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onChangeAspectRatio("16:9")}
            className={`p-1.5 rounded-md transition-colors ${
              aspectRatioKey === "16:9"
                ? "bg-white/20 text-cyan-300 font-bold"
                : "text-zinc-400 hover:text-white"
            }`}
            title="16:9 Widescreen"
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Primary Export Button */}
        <button
          onClick={onOpenExport}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-black text-xs font-extrabold shadow-md shadow-cyan-500/20 transition-all cursor-pointer active:scale-95"
        >
          <Zap className="w-3.5 h-3.5 fill-black" />
          <span>Export 4K</span>
        </button>
      </div>

    </header>
  );
}
