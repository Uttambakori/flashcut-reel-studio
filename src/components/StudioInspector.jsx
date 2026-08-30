import React from "react";
import {
  Layers,
  Sliders,
  Sparkles,
  Zap,
  RotateCw,
  Crop,
  Check,
  Music,
  Gauge,
} from "lucide-react";

export default function StudioInspector({
  fitMode,
  onChangeFitMode,
  globalDuration,
  onChangeGlobalDuration,
  onApplyFramingToAll,
  activeItem,
  onUpdateActiveItem,
  onAutoSnapBeats,
  beatFilter,
  onChangeBeatFilter,
  audioBuffer,
  activeBeatCount,
}) {
  const framingModes = [
    {
      id: "ambient-blur",
      name: "Ambient Blur",
      desc: "Zero black bars, soft ambient backdrop",
      badge: "Clean",
    },
    {
      id: "triple-stack",
      name: "3-Stack Split",
      desc: "Stacks wide 4:1 Midjourney 3 times",
      badge: "Viral",
    },
    {
      id: "cover",
      name: "Zoom Fill",
      desc: "Full-bleed crop filling 9:16 frame",
      badge: "Cover",
    },
    {
      id: "contain",
      name: "Studio Matte",
      desc: "Letterbox with obsidian matte",
      badge: "Matte",
    },
  ];

  return (
    <aside className="w-72 bg-[#141416] border-l border-white/[0.08] flex flex-col h-full select-none font-sans z-20 overflow-y-auto flex-shrink-0">
      
      {/* PANEL TITLE */}
      <div className="p-3.5 border-b border-white/[0.08] flex items-center justify-between bg-[#121214]">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">
            Inspector
          </span>
        </div>
        <span className="text-[10px] font-mono text-zinc-500">PROPERTIES</span>
      </div>

      <div className="p-4 space-y-6">
        
        {/* 1. FRAMING & REEL LAYOUT */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>Framing Mode</span>
            </span>
            <span className="text-[10px] font-mono text-cyan-400/80 uppercase">
              {fitMode}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {framingModes.map((mode) => {
              const isSelected = fitMode === mode.id;
              return (
                <button
                  key={mode.id}
                  onClick={() => onChangeFitMode(mode.id)}
                  className={`p-2 rounded-xl text-left border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-cyan-500/20 border-cyan-400 text-white shadow-xs"
                      : "bg-white/[0.03] hover:bg-white/[0.06] border-white/5 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold truncate">
                      {mode.name}
                    </span>
                    <span className="text-[8px] font-mono px-1 rounded bg-white/10 text-zinc-300">
                      {mode.badge}
                    </span>
                  </div>
                  <p className="text-[9px] text-zinc-500 line-clamp-1 mt-0.5">
                    {mode.desc}
                  </p>
                </button>
              );
            })}
          </div>

          <button
            onClick={onApplyFramingToAll}
            className="w-full py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white border border-white/10 text-[11px] font-semibold transition-colors cursor-pointer"
          >
            Apply "{fitMode}" to All Clips
          </button>
        </div>

        {/* 2. RHYTHM & GLOBAL SPEED */}
        <div className="space-y-3 border-t border-white/[0.06] pt-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-amber-400" />
              <span>Default Cut Speed</span>
            </span>
            <span className="text-xs font-mono font-bold text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded">
              {globalDuration.toFixed(2)}s
            </span>
          </div>

          <input
            type="range"
            min="0.10"
            max="0.60"
            step="0.02"
            value={globalDuration}
            onChange={(e) => onChangeGlobalDuration(parseFloat(e.target.value))}
            className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-amber-400"
          />

          <div className="flex justify-between text-[10px] font-mono text-zinc-500">
            <span>Fast (0.10s)</span>
            <span>0.20s (TikTok Beat)</span>
            <span>Relaxed (0.60s)</span>
          </div>
        </div>

        {/* 3. BEAT SNAP ENGINE */}
        <div className="space-y-3 border-t border-white/[0.06] pt-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-cyan-400" />
              <span>Beat Snapping</span>
            </span>
            {activeBeatCount > 0 && (
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-400/10 px-1.5 py-0.5 rounded">
                {activeBeatCount} onsets
              </span>
            )}
          </div>

          {audioBuffer ? (
            <div className="space-y-2">
              {/* Sensitivity selector */}
              <div className="grid grid-cols-3 gap-1 p-1 bg-black/40 rounded-lg border border-white/10 text-[10px] font-medium text-center">
                {["tight", "balanced", "all"].map((filter) => (
                  <button
                    key={filter}
                    onClick={() => onChangeBeatFilter(filter)}
                    className={`py-1 rounded capitalize transition-colors cursor-pointer ${
                      beatFilter === filter
                        ? "bg-white/20 text-cyan-300 font-bold"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              {/* Snap Action Button */}
              <button
                onClick={onAutoSnapBeats}
                className="w-full py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-black text-xs font-bold shadow-md shadow-cyan-500/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Zap className="w-3.5 h-3.5 fill-black" />
                <span>Snap Cuts to Beats (0.0001s)</span>
              </button>
            </div>
          ) : (
            <p className="text-[11px] text-zinc-500 italic">
              Upload an audio track on the left to enable auto beat-snapping.
            </p>
          )}
        </div>

        {/* 4. ACTIVE CLIP TRANSFORM (If selected) */}
        {activeItem && (
          <div className="space-y-3 border-t border-white/[0.06] pt-5">
            <span className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
              <Crop className="w-3.5 h-3.5 text-cyan-400" />
              <span>Active Clip Transform</span>
            </span>

            {/* Pan Y */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-zinc-400">
                <span>Pan Y (Vertical)</span>
                <span className="font-mono text-white">
                  {(activeItem.panY ?? 0) > 0 ? `+${activeItem.panY ?? 0}%` : `${activeItem.panY ?? 0}%`}
                </span>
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
                className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Zoom */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-zinc-400">
                <span>Scale / Zoom</span>
                <span className="font-mono text-white">
                  {(activeItem.zoom ?? 1.0).toFixed(2)}x
                </span>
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
                className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>
          </div>
        )}

      </div>
    </aside>
  );
}
