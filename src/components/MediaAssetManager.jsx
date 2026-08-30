import React, { useState } from "react";
import {
  Grid,
  List,
  Plus,
  Shuffle,
  ArrowLeftRight,
  Copy,
  Star,
  Trash2,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
  CheckSquare,
  Square,
  Sparkles,
} from "lucide-react";

export default function MediaAssetManager({
  items,
  setItems,
  globalDuration,
  activeItemIndex,
  onSelectItem,
  onTriggerUpload,
  onDuplicateAll,
  onReverseAll,
  onShuffleAll,
  onClearAll,
}) {
  const [viewMode, setViewMode] = useState("grid"); // Pinterest-style grid as primary!
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [inspectItem, setInspectItem] = useState(null);
  const [inspectIndex, setInspectIndex] = useState(0);

  const heroCount = items.filter((it) => Boolean(it.isHero)).length;

  const toggleSelect = (id, e) => {
    e.stopPropagation();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === items.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(items.map((it) => it.id)));
    }
  };

  const deleteSelected = () => {
    if (selectedIds.size === 0) return;
    setItems((prev) => prev.filter((it) => !selectedIds.has(it.id)));
    setSelectedIds(new Set());
  };

  const toggleHero = (e, index) => {
    e.stopPropagation();
    const updated = [...items];
    const it = updated[index];
    const nextIsHero = !it.isHero;
    updated[index] = {
      ...it,
      isHero: nextIsHero,
      duration: nextIsHero ? Math.max(0.6, (it.duration || globalDuration) * 3) : null,
    };
    setItems(updated);
  };

  const openInspect = (item, index, e) => {
    e?.stopPropagation();
    setInspectItem(item);
    setInspectIndex(index);
  };

  const nextInspect = () => {
    if (inspectIndex < items.length - 1) {
      setInspectIndex(inspectIndex + 1);
      setInspectItem(items[inspectIndex + 1]);
    }
  };

  const prevInspect = () => {
    if (inspectIndex > 0) {
      setInspectIndex(inspectIndex - 1);
      setInspectItem(items[inspectIndex - 1]);
    }
  };

  return (
    <div className="bg-[#101014] border border-[#27272a] rounded-xl p-4 sm:p-5 space-y-4">
      {/* Editorial Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272a] pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-[#ff3800] font-bold tracking-wider uppercase">
              [ 01 // SEQUENCE ]
            </span>
            <h2 className="text-base font-bold text-white tracking-tight uppercase font-heading">
              Media Asset Catalog
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 border border-[#3f3f46] text-[#a1a1aa] bg-[#18181b]">
              {items.length} ITEMS
            </span>
          </div>
          <p className="text-xs text-[#71717a] font-mono mt-0.5">
            Pinterest-style image board. Reorder, star Hero Holds, and curate cut sequence.
          </p>
        </div>

        {/* View Switcher & Import */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-[#18181b] border border-[#27272a] p-0.5 rounded-lg">
            <button
              onClick={() => setViewMode("grid")}
              className={`px-2.5 py-1 text-xs font-mono transition-colors cursor-pointer rounded ${
                viewMode === "grid"
                  ? "bg-white text-black font-bold"
                  : "text-[#a1a1aa] hover:text-white"
              }`}
              title="Pinterest Gallery Grid"
            >
              <Grid className="w-3.5 h-3.5 inline mr-1" />
              <span>GRID</span>
            </button>
            <button
              onClick={() => setViewMode("filmstrip")}
              className={`px-2.5 py-1 text-xs font-mono transition-colors cursor-pointer rounded ${
                viewMode === "filmstrip"
                  ? "bg-white text-black font-bold"
                  : "text-[#a1a1aa] hover:text-white"
              }`}
              title="Timeline Filmstrip"
            >
              <List className="w-3.5 h-3.5 inline mr-1" />
              <span>STRIP</span>
            </button>
          </div>

          <button
            onClick={onTriggerUpload}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold bg-white text-black hover:bg-[#e4e4e7] transition-all cursor-pointer rounded-lg shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>ADD MEDIA</span>
          </button>
        </div>
      </div>

      {/* Modernist Editorial Action Bar */}
      {items.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 bg-[#141418] border border-[#27272a] px-3 py-2 rounded-lg text-xs font-mono">
          <div className="flex items-center gap-3">
            <button
              onClick={toggleSelectAll}
              className="flex items-center gap-1.5 text-[#a1a1aa] hover:text-white transition-colors cursor-pointer"
            >
              {selectedIds.size === items.length && items.length > 0 ? (
                <CheckSquare className="w-3.5 h-3.5 text-[#ff3800]" />
              ) : (
                <Square className="w-3.5 h-3.5 text-[#71717a]" />
              )}
              <span>{selectedIds.size > 0 ? `${selectedIds.size} SELECTED` : "SELECT ALL"}</span>
            </button>

            {selectedIds.size > 0 && (
              <button
                onClick={deleteSelected}
                className="flex items-center gap-1 px-2 py-0.5 text-[11px] text-[#ff3800] hover:bg-[#ff3800]/10 border border-[#ff3800]/40 rounded transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>DELETE</span>
              </button>
            )}

            {heroCount > 0 && (
              <span className="flex items-center gap-1 text-[11px] text-[#ff3800] font-bold">
                <Star className="w-3 h-3 fill-[#ff3800]" />
                <span>{heroCount} HERO HOLD{heroCount > 1 ? "S" : ""}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onShuffleAll}
              className="flex items-center gap-1 px-2.5 py-1 bg-[#1c1c22] hover:bg-[#27272a] text-[#d4d4d8] hover:text-white border border-[#27272a] rounded transition-colors cursor-pointer text-[11px]"
              title="Randomize montage sequence"
            >
              <Shuffle className="w-3 h-3 text-[#71717a]" />
              <span>SHUFFLE</span>
            </button>

            <button
              onClick={onReverseAll}
              className="flex items-center gap-1 px-2.5 py-1 bg-[#1c1c22] hover:bg-[#27272a] text-[#d4d4d8] hover:text-white border border-[#27272a] rounded transition-colors cursor-pointer text-[11px]"
              title="Reverse montage order"
            >
              <ArrowLeftRight className="w-3 h-3 text-[#71717a]" />
              <span>REVERSE</span>
            </button>

            <button
              onClick={onDuplicateAll}
              className="flex items-center gap-1 px-2.5 py-1 bg-[#1c1c22] hover:bg-[#27272a] text-[#d4d4d8] hover:text-white border border-[#27272a] rounded transition-colors cursor-pointer text-[11px]"
              title="Double sequence (e.g. 20 -> 40 cuts)"
            >
              <Copy className="w-3 h-3 text-[#71717a]" />
              <span>x2 LOOP</span>
            </button>
          </div>
        </div>
      )}

      {/* Pinterest-Style Media Grid (Primary View) */}
      {viewMode === "grid" && items.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 max-h-[420px] overflow-y-auto pr-1">
          {items.map((item, index) => {
            const isPlayingNow = activeItemIndex === index;
            const isHero = Boolean(item.isHero);
            const isSelected = selectedIds.has(item.id);
            const displayDuration = item.duration || globalDuration;

            return (
              <div
                key={item.id}
                onClick={() => onSelectItem(item, index)}
                className={`group relative rounded-lg overflow-hidden cursor-pointer border transition-all duration-150 select-none aspect-[3/4] bg-[#0c0c0f] ${
                  isPlayingNow
                    ? "border-white ring-2 ring-white/50 scale-[1.02] shadow-xl z-10"
                    : isSelected
                    ? "border-[#ff3800] ring-1 ring-[#ff3800]"
                    : isHero
                    ? "border-[#ff3800] shadow-md shadow-[#ff3800]/10"
                    : "border-[#27272a] hover:border-[#52525b]"
                }`}
              >
                {/* Artwork Image */}
                <img
                  src={item.url}
                  alt={item.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />

                {/* Editorial Vignette Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/50 pointer-events-none transition-opacity group-hover:opacity-90" />

                {/* Micro Index Marker [ 01 ] */}
                <div className="absolute top-2 left-2 text-[10px] font-mono font-bold bg-black/80 text-white px-1.5 py-0.5 rounded border border-white/10 backdrop-blur-sm">
                  {String(index + 1).padStart(2, "0")}
                </div>

                {/* Batch Checkbox */}
                <button
                  onClick={(e) => toggleSelect(item.id, e)}
                  className="absolute top-2 left-9 p-0.5 rounded text-white opacity-0 group-hover:opacity-100 transition-opacity bg-black/80 border border-white/10"
                >
                  {isSelected ? (
                    <CheckSquare className="w-3.5 h-3.5 text-[#ff3800]" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-[#a1a1aa]" />
                  )}
                </button>

                {/* Pinterest-Style Top Right Star Button */}
                <button
                  onClick={(e) => toggleHero(e, index)}
                  className={`absolute top-2 right-2 p-1.5 rounded transition-transform cursor-pointer hover:scale-110 z-20 ${
                    isHero
                      ? "bg-[#ff3800] text-white shadow-md shadow-[#ff3800]/40"
                      : "bg-black/70 text-[#a1a1aa] hover:text-white hover:bg-black border border-white/10"
                  }`}
                  title={isHero ? "Hero Hold Active (Holds 3x Longer)" : "Set as Hero Hold"}
                >
                  <Star className={`w-3.5 h-3.5 ${isHero ? "fill-white" : ""}`} />
                </button>

                {/* Bottom Metadata Pill: Duration & Hero Tag */}
                <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-none">
                  <div
                    className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded backdrop-blur-sm ${
                      isHero
                        ? "bg-[#ff3800] text-white"
                        : "bg-black/80 text-white border border-white/10"
                    }`}
                  >
                    {isHero ? "★ " : ""}{displayDuration.toFixed(2)}s
                  </div>

                  {/* Lightbox Zoom Icon on Hover */}
                  <button
                    onClick={(e) => openInspect(item, index, e)}
                    className="p-1 rounded bg-black/80 text-white border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto hover:bg-white hover:text-black"
                    title="Inspect Full Image"
                  >
                    <Maximize2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Filmstrip View (Alternative compact mode) */}
      {viewMode === "filmstrip" && items.length > 0 && (
        <div className="flex gap-2.5 overflow-x-auto pb-3 pt-1">
          {items.map((item, index) => {
            const isPlayingNow = activeItemIndex === index;
            const isHero = Boolean(item.isHero);
            const isSelected = selectedIds.has(item.id);
            const displayDuration = item.duration || globalDuration;

            return (
              <div
                key={item.id}
                onClick={() => onSelectItem(item, index)}
                className={`group relative flex-shrink-0 w-24 h-32 rounded-lg overflow-hidden cursor-pointer border transition-all select-none bg-[#0c0c0f] ${
                  isPlayingNow
                    ? "border-white ring-2 ring-white/50 scale-105 z-10 shadow-xl"
                    : isSelected
                    ? "border-[#ff3800] ring-1 ring-[#ff3800]"
                    : isHero
                    ? "border-[#ff3800]"
                    : "border-[#27272a] hover:border-[#52525b]"
                }`}
              >
                <img
                  src={item.url}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/50 pointer-events-none" />

                <div className="absolute top-1.5 left-1.5 text-[9px] font-mono font-bold bg-black/80 text-white px-1 rounded border border-white/10">
                  {String(index + 1).padStart(2, "0")}
                </div>

                <button
                  onClick={(e) => toggleHero(e, index)}
                  className={`absolute top-1.5 right-1.5 p-1 rounded transition-transform cursor-pointer ${
                    isHero
                      ? "bg-[#ff3800] text-white"
                      : "bg-black/70 text-[#a1a1aa] hover:text-white border border-white/10"
                  }`}
                >
                  <Star className={`w-3 h-3 ${isHero ? "fill-white" : ""}`} />
                </button>

                <div
                  className={`absolute bottom-1.5 left-1.5 right-1.5 text-center text-[9px] font-mono font-bold py-0.5 rounded ${
                    isHero ? "bg-[#ff3800] text-white" : "bg-black/80 text-white border border-white/10"
                  }`}
                >
                  {displayDuration.toFixed(2)}s
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {items.length === 0 && (
        <div
          onClick={onTriggerUpload}
          className="border border-dashed border-[#3f3f46] hover:border-white rounded-xl p-12 text-center cursor-pointer transition-colors bg-[#0c0c0f] group"
        >
          <div className="w-12 h-12 rounded-lg bg-[#18181b] group-hover:bg-white group-hover:text-black text-white flex items-center justify-center mx-auto mb-3 transition-colors border border-[#27272a]">
            <Plus className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider font-heading mb-1">
            DROP 20 TO 50+ MIDJOURNEY IMAGES HERE
          </h3>
          <p className="text-xs text-[#71717a] font-mono">
            or click to import files from desktop (PNG, JPG, WebP)
          </p>
        </div>
      )}

      {/* Editorial Lightbox Modal */}
      {inspectItem && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative max-w-3xl w-full bg-[#101014] border border-[#27272a] rounded-xl p-4 sm:p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#27272a] pb-3">
              <div className="flex items-center gap-2.5 font-mono text-xs">
                <span className="text-[#ff3800] font-bold">
                  [ #{String(inspectIndex + 1).padStart(2, "0")} / {items.length} ]
                </span>
                <span className="text-[#a1a1aa] truncate max-w-xs">{inspectItem.name}</span>
              </div>
              <button
                onClick={() => setInspectItem(null)}
                className="p-1 rounded text-[#71717a] hover:text-white hover:bg-[#1f1f24] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative max-h-[65vh] flex items-center justify-center overflow-hidden bg-black rounded-lg">
              <img
                src={inspectItem.url}
                alt={inspectItem.name}
                className="max-h-[65vh] w-auto object-contain"
              />

              {inspectIndex > 0 && (
                <button
                  onClick={prevInspect}
                  className="absolute left-3 p-2.5 rounded bg-black/70 hover:bg-white hover:text-black text-white transition-colors cursor-pointer border border-white/10"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              {inspectIndex < items.length - 1 && (
                <button
                  onClick={nextInspect}
                  className="absolute right-3 p-2.5 rounded bg-black/70 hover:bg-white hover:text-black text-white transition-colors cursor-pointer border border-white/10"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between pt-1 font-mono text-xs">
              <div className="text-[#71717a]">
                CUT DURATION: <strong className="text-white">{(inspectItem.duration || globalDuration).toFixed(2)}s</strong>
              </div>
              <button
                onClick={(e) => toggleHero(e, inspectIndex)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded font-bold transition-all cursor-pointer ${
                  inspectItem.isHero
                    ? "bg-[#ff3800] text-white"
                    : "bg-[#1f1f24] text-[#d4d4d8] hover:text-white border border-[#3f3f46]"
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${inspectItem.isHero ? "fill-white" : ""}`} />
                <span>{inspectItem.isHero ? "HERO HOLD (3x DURATION)" : "SET AS HERO HOLD"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
