import React from "react";
import { X, Star, Clock, ArrowLeft, ArrowRight, Copy, Trash2, Check } from "lucide-react";

export default function ItemEditorModal({
  item,
  index,
  totalItems,
  globalDuration,
  onClose,
  onUpdateDuration,
  onMove,
  onDuplicate,
  onDelete,
}) {
  if (!item) return null;

  const isHero = item.duration !== null && item.duration !== undefined && item.duration > 0;
  const currentItemDuration = isHero ? item.duration : globalDuration;

  const HERO_PRESETS = [
    { label: "0.8s", val: 0.8 },
    { label: "1.2s", val: 1.2 },
    { label: "1.5s", val: 1.5 },
    { label: "2.0s", val: 2.0 },
    { label: "3.0s", val: 3.0 },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-purple-950 text-purple-300 font-mono text-xs font-bold border border-purple-800/60">
              #{index + 1}
            </span>
            <h3 className="text-sm font-bold text-white">
              Frame Settings & Long Cut
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Image Preview */}
          <div className="relative w-full h-52 bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center">
            <img
              src={item.url}
              alt={item.name}
              className="max-w-full max-h-full object-contain rounded-lg"
            />
            {isHero && (
              <div className="absolute top-3 left-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 fill-white" />
                <span>Hero Frame: {item.duration}s</span>
              </div>
            )}
          </div>

          {/* Long Cut / Hero Hold Section */}
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Star className={`w-4 h-4 ${isHero ? "text-amber-400 fill-amber-400" : "text-slate-500"}`} />
                <span className="text-sm font-semibold text-white">
                  Hold this Image Longer ("Long Cut")
                </span>
              </div>

              {isHero ? (
                <button
                  onClick={() => onUpdateDuration(item.id, null)}
                  className="text-xs text-amber-400 hover:underline cursor-pointer"
                >
                  Reset to default ({globalDuration.toFixed(2)}s)
                </button>
              ) : (
                <button
                  onClick={() => onUpdateDuration(item.id, 1.5)}
                  className="px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 text-xs font-medium border border-amber-500/40 cursor-pointer"
                >
                  + Make Hero Frame
                </button>
              )}
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              In fast-paced reels, viewers love when standout Midjourney artworks hold for 1-2 seconds while others flash rapidly.
            </p>

            {isHero && (
              <div className="space-y-3 pt-2">
                {/* Duration Slider */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-400">Duration for this image:</span>
                    <span className="font-mono font-bold text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/60">
                      {item.duration.toFixed(2)} seconds
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.30"
                    max="5.00"
                    step="0.05"
                    value={item.duration}
                    onChange={(e) => onUpdateDuration(item.id, parseFloat(e.target.value))}
                    className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                </div>

                {/* Hero Duration Presets */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] text-slate-500">Quick hold:</span>
                  {HERO_PRESETS.map((p) => (
                    <button
                      key={p.val}
                      onClick={() => onUpdateDuration(item.id, p.val)}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                        item.duration === p.val
                          ? "bg-amber-500 text-black font-bold"
                          : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quick Actions (Reorder, Duplicate, Delete) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            <button
              onClick={() => onMove(index, index - 1)}
              disabled={index === 0}
              className="flex items-center justify-center gap-1.5 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 text-xs font-medium cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Move Left</span>
            </button>

            <button
              onClick={() => onMove(index, index + 1)}
              disabled={index === totalItems - 1}
              className="flex items-center justify-center gap-1.5 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 text-xs font-medium cursor-pointer"
            >
              <span>Move Right</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => onDuplicate(item)}
              className="flex items-center justify-center gap-1.5 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
            >
              <Copy className="w-4 h-4 text-purple-400" />
              <span>Duplicate</span>
            </button>

            <button
              onClick={() => {
                onDelete(item.id);
                onClose();
              }}
              className="flex items-center justify-center gap-1.5 p-2 rounded-xl bg-red-950/30 hover:bg-red-900/40 text-red-400 border border-red-900/40 text-xs font-medium cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/60 flex justify-end">
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-medium text-xs cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Done</span>
          </button>
        </div>
      </div>
    </div>
  );
}
