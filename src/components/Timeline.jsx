import React, { useState } from "react";
import {
  Film,
  Plus,
  Shuffle,
  ArrowLeftRight,
  Copy,
  Star,
  Trash2,
  Edit3,
  GripVertical,
  CheckCircle2,
} from "lucide-react";

export default function Timeline({
  items,
  setItems,
  globalDuration,
  activeItemIndex,
  onSelectItem,
  onTriggerUpload,
  onDuplicateAll,
  onReverseAll,
  onShuffleAll,
}) {
  const [draggedIndex, setDraggedIndex] = useState(null);

  // Drag and drop reordering
  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e, targetIndex) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) return;

    const updated = [...items];
    const [moved] = updated.splice(draggedIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setItems(updated);
    setDraggedIndex(null);
  };

  const heroCount = items.filter((it) => Boolean(it.isHero)).length;

  const toggleHero = (e, index) => {
    e.stopPropagation();
    const updated = [...items];
    const item = updated[index];
    const nextIsHero = !item.isHero;
    updated[index] = {
      ...item,
      isHero: nextIsHero,
      duration: nextIsHero ? Math.max(0.6, (item.duration || globalDuration) * 3) : null,
    };
    setItems(updated);
  };

  return (
    <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
      {/* Header & Bulk Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-pink-500/20 text-pink-400">
            <Film className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
              📸 1. Images & Sequence
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-purple-300 font-mono">
                {items.length} images
              </span>
            </h2>
          </div>
        </div>

        {/* Bulk tools */}
        {items.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            {heroCount > 0 && (
              <span className="flex items-center gap-1 px-2 py-1 rounded bg-amber-950/60 border border-amber-800/60 text-amber-300 font-medium text-[11px]">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                {heroCount} Hero Hold{heroCount > 1 ? "s" : ""}
              </span>
            )}

            <button
              onClick={onShuffleAll}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
              title="Shuffle clip sequence"
            >
              <Shuffle className="w-3.5 h-3.5 text-purple-400" />
              <span>Shuffle</span>
            </button>

            <button
              onClick={onReverseAll}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
              title="Reverse clip sequence"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-400" />
              <span>Reverse</span>
            </button>

            <button
              onClick={onDuplicateAll}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
              title="Duplicate entire sequence (e.g. loop 20 images to 40)"
            >
              <Copy className="w-3.5 h-3.5 text-pink-400" />
              <span>x2 Loop</span>
            </button>

            <button
              onClick={onTriggerUpload}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add More</span>
            </button>
          </div>
        )}
      </div>

      {/* Filmstrip Reel Cards */}
      {items.length === 0 ? (
        <div
          onClick={onTriggerUpload}
          className="border-2 border-dashed border-slate-800 hover:border-purple-500/50 rounded-xl p-8 text-center cursor-pointer transition-colors bg-slate-950/40 group"
        >
          <div className="w-12 h-12 rounded-full bg-purple-500/10 group-hover:bg-purple-500/20 text-purple-400 flex items-center justify-center mx-auto mb-2 transition-colors">
            <Plus className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-white mb-1">
            Drag & Drop Midjourney Images Here
          </h3>
          <p className="text-xs text-slate-400">
            or click to browse from your computer (PNG, JPG, WebP)
          </p>
        </div>
      ) : (
        <div className="relative">
          <div className="flex gap-2.5 overflow-x-auto pb-3 pt-1 scroll-smooth focus:outline-none">
            {items.map((item, index) => {
              const isPlayingNow = activeItemIndex === index;
              const isHero = Boolean(item.isHero);
              const displayDuration = item.duration || globalDuration;

              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDrop={(e) => handleDrop(e, index)}
                  onClick={() => onSelectItem(item, index)}
                  className={`group relative flex-shrink-0 w-24 h-32 rounded-xl overflow-hidden cursor-pointer border-2 transition-all select-none ${
                    isPlayingNow
                      ? "border-purple-400 ring-2 ring-purple-500/50 scale-105 z-10 shadow-lg shadow-purple-500/30"
                      : isHero
                      ? "border-amber-500/90 shadow-md shadow-amber-500/20 hover:border-amber-400"
                      : "border-slate-800 hover:border-slate-600"
                  }`}
                >
                  {/* Thumbnail Image */}
                  <img
                    src={item.url}
                    alt={item.name}
                    className="w-full h-full object-cover bg-slate-950 transition-transform group-hover:scale-105"
                  />

                  {/* Gradient bottom shadow */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 pointer-events-none" />

                  {/* Index badge (top-left) */}
                  <div className="absolute top-1.5 left-1.5 bg-black/70 backdrop-blur-sm text-[10px] font-mono font-bold text-white px-1.5 py-0.5 rounded">
                    #{index + 1}
                  </div>

                  {/* Clickable Star Toggle (top-right) */}
                  <button
                    onClick={(e) => toggleHero(e, index)}
                    className={`absolute top-1.5 right-1.5 p-1 rounded-md transition-transform cursor-pointer hover:scale-110 z-20 ${
                      isHero
                        ? "bg-amber-500 text-black shadow-md"
                        : "bg-black/60 text-slate-400 hover:text-amber-300 hover:bg-black/80"
                    }`}
                    title={isHero ? "Hero Hold active (holds longer)" : "Star as Hero Hold"}
                  >
                    <Star className={`w-3 h-3 ${isHero ? "fill-black" : ""}`} />
                  </button>

                  {/* Duration Badge (bottom) */}
                  <div
                    className={`absolute bottom-1.5 left-1.5 right-1.5 text-center text-[10px] font-mono font-bold py-0.5 rounded backdrop-blur-sm ${
                      isHero
                        ? "bg-amber-500 text-black shadow-sm"
                        : "bg-black/70 text-purple-300 border border-purple-500/30"
                    }`}
                  >
                    {displayDuration.toFixed(2)}s
                  </div>

                  {/* Hover edit prompt */}
                  <div className="absolute inset-0 bg-purple-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity pointer-events-none">
                    <div className="p-1 rounded-full bg-white/20 text-white">
                      <Edit3 className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Quick Add More Card at end of reel */}
            <div
              onClick={onTriggerUpload}
              className="flex-shrink-0 w-24 h-32 rounded-xl border-2 border-dashed border-slate-800 hover:border-purple-500/50 hover:bg-slate-800/40 flex flex-col items-center justify-center text-slate-500 hover:text-purple-300 transition-colors cursor-pointer"
            >
              <Plus className="w-6 h-6 mb-1" />
              <span className="text-[11px] font-medium">Add</span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
