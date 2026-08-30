import React, { useState } from "react";
import {
  X,
  Star,
  Clock,
  ArrowLeft,
  ArrowRight,
  Copy,
  Trash2,
  Check,
  RotateCw,
  Crop,
  Layers,
  Sparkles,
  Maximize2,
  Sliders,
} from "lucide-react";

export default function ItemEditorModal({
  item,
  index,
  totalItems,
  globalDuration,
  onClose,
  onUpdateDuration,
  onUpdateFraming,
  onApplyFramingToAll,
  onMove,
  onDuplicate,
  onDelete,
}) {
  if (!item) return null;

  const isHero = item.duration !== null && item.duration !== undefined && item.duration > 0;
  const currentItemDuration = isHero ? item.duration : globalDuration;

  // Framing state for this item
  const [fitMode, setFitMode] = useState(item.fitMode || "ambient-blur");
  const [panY, setPanY] = useState(item.panY || 0);
  const [panX, setPanX] = useState(item.panX || 0);
  const [zoom, setZoom] = useState(item.zoom || 1.0);
  const [rotation, setRotation] = useState(item.rotation || 0);
  const [appliedAllNotice, setAppliedAllNotice] = useState(false);

  const HERO_PRESETS = [
    { label: "0.8s", val: 0.8 },
    { label: "1.2s", val: 1.2 },
    { label: "1.5s", val: 1.5 },
    { label: "2.0s", val: 2.0 },
    { label: "3.0s", val: 3.0 },
  ];

  const FRAMING_MODES = [
    {
      id: "ambient-blur",
      label: "Ambient Blur",
      desc: "Lush blurred background fills 9:16 with zero black bars",
    },
    {
      id: "triple-stack",
      label: "Cinematic 3-Stack",
      desc: "Stacks 4:1 wide image 3 times vertically (Viral Reel look)",
    },
    {
      id: "cover",
      label: "Zoom to Fill",
      desc: "Scales image to cover entire 9:16 screen",
    },
    {
      id: "contain",
      label: "Studio Matte",
      desc: "Shows 100% of image with clean dark letterbox",
    },
  ];

  const updateFramingState = (updates) => {
    const nextState = {
      fitMode,
      panX,
      panY,
      zoom,
      rotation,
      ...updates,
    };
    if (updates.fitMode !== undefined) setFitMode(updates.fitMode);
    if (updates.panX !== undefined) setPanX(updates.panX);
    if (updates.panY !== undefined) setPanY(updates.panY);
    if (updates.zoom !== undefined) setZoom(updates.zoom);
    if (updates.rotation !== undefined) setRotation(updates.rotation);

    if (onUpdateFraming) {
      onUpdateFraming(item.id, nextState);
    }
  };

  const handleRotate = () => {
    const nextRotation = (rotation + 90) % 360;
    updateFramingState({ rotation: nextRotation });
  };

  const handleApplyToAll = () => {
    if (onApplyFramingToAll) {
      onApplyFramingToAll({
        fitMode,
        panX,
        panY,
        zoom,
        rotation,
      });
      setAppliedAllNotice(true);
      setTimeout(() => setAppliedAllNotice(false), 3000);
    }
  };

  const handleResetFraming = () => {
    updateFramingState({
      fitMode: "ambient-blur",
      panX: 0,
      panY: 0,
      zoom: 1.0,
      rotation: 0,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn font-sans">
      <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl flex flex-col transition-colors max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-biscuit)]">
          <div className="flex items-center gap-2.5">
            <span className="pill-tag-coral text-xs">
              Frame #{index + 1} of {totalItems}
            </span>
            <h3 className="text-base font-normal text-[var(--text-primary)] font-display tracking-tight">
              Image Framing & Timing
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 space-y-6 overflow-y-auto">
          {/* TOP SECTION: LIVE 9:16 PREVIEW & QUICK ROTATE */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
            {/* 9:16 Mini Viewport */}
            <div className="sm:col-span-5 flex justify-center">
              <div
                className="relative w-44 rounded-2xl overflow-hidden bg-black border border-[var(--border-subtle)] shadow-xl flex items-center justify-center"
                style={{ aspectRatio: "9/16" }}
              >
                {/* Simulated Ambient Blur */}
                {fitMode === "ambient-blur" && (
                  <img
                    src={item.url}
                    alt="ambient background"
                    className="absolute inset-0 w-full h-full object-cover blur-md brightness-50 scale-125 pointer-events-none"
                  />
                )}

                {/* Triple Stack Preview */}
                {fitMode === "triple-stack" ? (
                  <div className="absolute inset-0 flex flex-col justify-around py-3 px-1 pointer-events-none">
                    {[0, 1, 2].map((k) => (
                      <img
                        key={k}
                        src={item.url}
                        alt="stack strip"
                        className="w-full h-auto object-cover rounded shadow-md"
                      />
                    ))}
                  </div>
                ) : (
                  /* Standard Image with Transforms */
                  <img
                    src={item.url}
                    alt={item.name}
                    style={{
                      transform: `scale(${zoom}) translate(${panX}%, ${panY}%) rotate(${rotation}deg)`,
                      transition: "transform 0.15s ease",
                    }}
                    className={`relative z-10 max-w-full max-h-full ${
                      fitMode === "cover" ? "w-full h-full object-cover" : "object-contain"
                    }`}
                  />
                )}

                <div className="absolute top-2 left-2 text-[9px] font-mono font-bold bg-black/70 text-white px-2 py-0.5 rounded-full border border-white/10 z-20">
                  9:16 Framing
                </div>
              </div>
            </div>

            {/* Quick Framing Details */}
            <div className="sm:col-span-7 space-y-3 text-xs">
              <div>
                <h4 className="font-semibold text-sm text-[var(--text-primary)]">
                  Wide Image Framing Options
                </h4>
                <p className="text-[var(--text-secondary)] mt-0.5">
                  Your Midjourney 4:1 image is wider than standard vertical video. Choose how to present it without awkward letterboxing:
                </p>
              </div>

              {/* Framing Mode Pills */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                {FRAMING_MODES.map((m) => {
                  const isSelected = fitMode === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => updateFramingState({ fitMode: m.id })}
                      className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] font-semibold border-transparent shadow-sm"
                          : "bg-[var(--bg-biscuit)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <div className="font-bold text-xs">{m.label}</div>
                      <div className="text-[10px] opacity-75 truncate mt-0.5">{m.desc}</div>
                    </button>
                  );
                })}
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={handleRotate}
                  className="pill-btn-secondary text-xs flex items-center gap-1.5 !py-1.5"
                  title="Rotate 90 degrees clockwise"
                >
                  <RotateCw className="w-3.5 h-3.5 text-[var(--accent-coral)]" />
                  <span>Rotate 90° ({rotation}°)</span>
                </button>

                <button
                  onClick={handleResetFraming}
                  className="text-xs text-[var(--text-tertiary)] hover:text-[var(--accent-coral)] px-2 transition-colors cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

          {/* MANUAL TRANSFORM & POSITION SLIDERS */}
          <div className="bg-[var(--bg-biscuit)] border border-[var(--border-subtle)] rounded-2xl p-4 space-y-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-[var(--accent-coral)]" />
                <span>Manual Position & Scale Adjustments</span>
              </span>
              <button
                onClick={handleApplyToAll}
                className="pill-btn-primary !py-1 !px-3 text-xs flex items-center gap-1.5"
                title="Apply this exact framing to all images in the sequence"
              >
                <Sparkles className="w-3 h-3" />
                <span>Apply to All Images</span>
              </button>
            </div>

            {appliedAllNotice && (
              <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl text-xs">
                <Check className="w-3.5 h-3.5" />
                <span>Applied framing settings to all {totalItems} images!</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {/* Zoom Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>Zoom / Scale:</span>
                  <span className="font-mono font-bold text-[var(--text-primary)]">{zoom.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min="0.6"
                  max="2.5"
                  step="0.05"
                  value={zoom}
                  onChange={(e) => updateFramingState({ zoom: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-[var(--bg-card)] rounded-full appearance-none cursor-pointer accent-[var(--accent-coral)]"
                />
              </div>

              {/* Vertical Pan Y Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>Vertical Pan (Y):</span>
                  <span className="font-mono font-bold text-[var(--text-primary)]">{panY}%</span>
                </div>
                <input
                  type="range"
                  min="-60"
                  max="60"
                  step="2"
                  value={panY}
                  onChange={(e) => updateFramingState({ panY: parseInt(e.target.value, 10) })}
                  className="w-full h-1.5 bg-[var(--bg-card)] rounded-full appearance-none cursor-pointer accent-[var(--accent-coral)]"
                />
              </div>

              {/* Horizontal Pan X Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>Horizontal Pan (X):</span>
                  <span className="font-mono font-bold text-[var(--text-primary)]">{panX}%</span>
                </div>
                <input
                  type="range"
                  min="-60"
                  max="60"
                  step="2"
                  value={panX}
                  onChange={(e) => updateFramingState({ panX: parseInt(e.target.value, 10) })}
                  className="w-full h-1.5 bg-[var(--bg-card)] rounded-full appearance-none cursor-pointer accent-[var(--accent-coral)]"
                />
              </div>
            </div>

            {/* Quick Focal Presets */}
            <div className="flex items-center gap-1.5 pt-1 text-[11px] text-[var(--text-secondary)]">
              <span>Quick Focus:</span>
              {[
                { label: "Top", py: -35, px: 0 },
                { label: "Center", py: 0, px: 0 },
                { label: "Bottom", py: 35, px: 0 },
                { label: "Left", py: 0, px: -35 },
                { label: "Right", py: 0, px: 35 },
              ].map((p) => (
                <button
                  key={p.label}
                  onClick={() => updateFramingState({ panY: p.py, panX: p.px })}
                  className="px-2 py-0.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* DURATION & HERO HOLD SECTION */}
          <div className="bg-[var(--bg-biscuit)] border border-[var(--border-subtle)] rounded-2xl p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Star className={`w-4 h-4 ${isHero ? "text-[var(--accent-coral)] fill-[var(--accent-coral)]" : "text-[var(--text-tertiary)]"}`} />
                <span className="font-semibold text-[var(--text-primary)]">
                  Hero Hold ("Long Cut")
                </span>
              </div>

              {isHero ? (
                <button
                  onClick={() => onUpdateDuration(item.id, null)}
                  className="text-xs text-[var(--accent-coral)] hover:underline cursor-pointer"
                >
                  Reset to default ({globalDuration.toFixed(2)}s)
                </button>
              ) : (
                <button
                  onClick={() => onUpdateDuration(item.id, 1.2)}
                  className="pill-btn-biscuit text-xs !py-1"
                >
                  + Make Hero Frame
                </button>
              )}
            </div>

            <p className="text-[var(--text-secondary)]">
              Hold this standout image longer (1–2 seconds) while other images flash rapidly with the beat.
            </p>

            {isHero && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">Hold Duration:</span>
                  <span className="font-mono font-bold text-[var(--accent-coral)] bg-[var(--bg-card)] px-2.5 py-0.5 rounded-full border border-[var(--border-subtle)]">
                    {item.duration.toFixed(2)}s
                  </span>
                </div>
                <input
                  type="range"
                  min="0.30"
                  max="4.00"
                  step="0.05"
                  value={item.duration}
                  onChange={(e) => onUpdateDuration(item.id, parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-[var(--bg-card)] rounded-full appearance-none cursor-pointer accent-[var(--accent-coral)]"
                />

                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] text-[var(--text-secondary)]">Presets:</span>
                  {HERO_PRESETS.map((p) => (
                    <button
                      key={p.val}
                      onClick={() => onUpdateDuration(item.id, p.val)}
                      className={`px-2.5 py-1 rounded-full text-xs font-mono transition-colors cursor-pointer border ${
                        Math.abs(item.duration - p.val) < 0.05
                          ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] font-bold border-transparent"
                          : "bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* QUICK REORDER, DUPLICATE, DELETE ACTIONS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
            <button
              onClick={() => onMove(index, index - 1)}
              disabled={index === 0}
              className="flex items-center justify-center gap-1.5 p-2 rounded-2xl bg-[var(--bg-biscuit)] hover:bg-[var(--bg-canvas)] disabled:opacity-30 text-[var(--text-primary)] font-medium border border-[var(--border-subtle)] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Move Left</span>
            </button>

            <button
              onClick={() => onMove(index, index + 1)}
              disabled={index === totalItems - 1}
              className="flex items-center justify-center gap-1.5 p-2 rounded-2xl bg-[var(--bg-biscuit)] hover:bg-[var(--bg-canvas)] disabled:opacity-30 text-[var(--text-primary)] font-medium border border-[var(--border-subtle)] cursor-pointer"
            >
              <span>Move Right</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => onDuplicate(item)}
              className="flex items-center justify-center gap-1.5 p-2 rounded-2xl bg-[var(--bg-biscuit)] hover:bg-[var(--bg-canvas)] text-[var(--text-primary)] font-medium border border-[var(--border-subtle)] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-[var(--accent-coral)]" />
              <span>Duplicate</span>
            </button>

            <button
              onClick={() => {
                onDelete(item.id);
                onClose();
              }}
              className="flex items-center justify-center gap-1.5 p-2 rounded-2xl bg-red-500/10 hover:bg-red-500/20 text-[var(--accent-coral)] font-medium border border-red-500/20 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-biscuit)] flex items-center justify-between">
          <span className="text-[11px] text-[var(--text-secondary)]">
            Changes save automatically
          </span>
          <button
            onClick={onClose}
            className="pill-btn-primary text-xs"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
