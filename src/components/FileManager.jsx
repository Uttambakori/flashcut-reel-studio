import React, { useState, useMemo } from "react";
import {
  Search,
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
  Clock,
  ArrowLeft,
  ArrowRight,
  GripVertical,
  Crop,
} from "lucide-react";

export default function FileManager({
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
  onSwitchToAudio,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all"); // 'all', 'recent', 'hero'
  const [viewMode, setViewMode] = useState("grid"); // 'grid' or 'list'
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [inspectItem, setInspectItem] = useState(null);
  const [inspectIndex, setInspectIndex] = useState(0);

  // Drag and Drop state
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  // Filter items based on search query and active tab
  const filteredItems = useMemo(() => {
    return items.filter((item, idx) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = (item.name || "").toLowerCase().includes(q);
        const matchesIndex = String(idx + 1).includes(q);
        if (!matchesName && !matchesIndex) return false;
      }

      if (activeFilter === "hero") {
        return Boolean(item.isHero);
      }
      if (activeFilter === "recent") {
        return item.id.includes("upload") || idx >= Math.max(0, items.length - 8);
      }

      return true;
    });
  }, [items, searchQuery, activeFilter]);

  const heroCount = items.filter((it) => Boolean(it.isHero)).length;
  const recentCount = items.filter((it, idx) => it.id.includes("upload") || idx >= Math.max(0, items.length - 8)).length;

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
    if (selectedIds.size === filteredItems.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredItems.map((it) => it.id)));
    }
  };

  const deleteSelected = () => {
    if (selectedIds.size === 0) return;
    setItems((prev) => prev.filter((it) => !selectedIds.has(it.id)));
    setSelectedIds(new Set());
  };

  const toggleHero = (e, indexInFullList) => {
    e.stopPropagation();
    const updated = [...items];
    const it = updated[indexInFullList];
    const nextIsHero = !it.isHero;
    updated[indexInFullList] = {
      ...it,
      isHero: nextIsHero,
      duration: nextIsHero ? Math.max(0.6, (it.duration || globalDuration) * 3) : null,
    };
    setItems(updated);
  };

  // Reorder nudge functions
  const moveItem = (fromIdx, toIdx, e) => {
    e?.stopPropagation();
    if (toIdx < 0 || toIdx >= items.length) return;
    const updated = [...items];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);
    setItems(updated);
  };

  // HTML5 Drag and Drop Handlers
  const handleDragStart = (index, e) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", index);
  };

  const handleDragOver = (index, e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDrop = (dropIndex, e) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }
    const updated = [...items];
    const [moved] = updated.splice(draggedIndex, 1);
    updated.splice(dropIndex, 0, moved);
    setItems(updated);
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const openInspect = (item, index, e) => {
    e?.stopPropagation();
    setInspectItem(item);
    setInspectIndex(index);
  };

  const nextInspect = () => {
    if (inspectIndex < filteredItems.length - 1) {
      setInspectIndex(inspectIndex + 1);
      setInspectItem(filteredItems[inspectIndex + 1]);
    }
  };

  const prevInspect = () => {
    if (inspectIndex > 0) {
      setInspectIndex(inspectIndex - 1);
      setInspectItem(filteredItems[inspectIndex - 1]);
    }
  };

  return (
    <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-3xl p-5 sm:p-6 shadow-sm space-y-4 transition-colors">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-normal text-[var(--text-primary)] font-display tracking-tight">
              Media Sequence
            </h2>
            <span className="pill-tag-coral text-xs">
              {items.length} Files
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Drag any card to reorder. Star your favorite frames to hold longer.
          </p>
        </div>

        {/* View Switcher & Primary Action */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-[var(--bg-biscuit)] p-0.5 rounded-full border border-[var(--border-subtle)]">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 px-3 rounded-full text-xs font-medium transition-all cursor-pointer flex items-center gap-1 ${
                viewMode === "grid"
                  ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] shadow-sm font-semibold"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Grid</span>
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-1.5 px-3 rounded-full text-xs font-medium transition-all cursor-pointer flex items-center gap-1 ${
                viewMode === "list"
                  ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] shadow-sm font-semibold"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
          </div>

          <button
            onClick={onTriggerUpload}
            className="pill-btn-primary text-xs flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Photos</span>
          </button>
        </div>
      </div>

      {/* Search & Category Filter Pills */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by filename or #01..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-8 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:border-[var(--border-strong)] transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setActiveFilter("all")}
            className={`cursor-pointer transition-all ${
              activeFilter === "all"
                ? "pill-tag-coral shadow-sm"
                : "pill-tag-biscuit hover:opacity-80"
            }`}
          >
            <span>All ({items.length})</span>
          </button>

          <button
            onClick={() => setActiveFilter("recent")}
            className={`cursor-pointer transition-all ${
              activeFilter === "recent"
                ? "pill-tag-coral shadow-sm"
                : "pill-tag-biscuit hover:opacity-80"
            }`}
          >
            <Clock className="w-3 h-3 mr-1 inline" />
            <span>Recently Added ({recentCount})</span>
          </button>

          <button
            onClick={() => setActiveFilter("hero")}
            className={`cursor-pointer transition-all ${
              activeFilter === "hero"
                ? "pill-tag-coral shadow-sm"
                : "pill-tag-outline hover:opacity-80"
            }`}
          >
            <Star className="w-3 h-3 mr-1 inline fill-[var(--accent-coral)] text-[var(--accent-coral)]" />
            <span>Hero Holds ({heroCount})</span>
          </button>
        </div>
      </div>

      {/* Bulk Operations Toolbar */}
      {items.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-[var(--bg-biscuit)] border border-[var(--border-subtle)] text-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={toggleSelectAll}
              className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {selectedIds.size === filteredItems.length && filteredItems.length > 0 ? (
                <CheckSquare className="w-3.5 h-3.5 text-[var(--accent-coral)]" />
              ) : (
                <Square className="w-3.5 h-3.5 text-[var(--text-tertiary)]" />
              )}
              <span>{selectedIds.size > 0 ? `${selectedIds.size} Selected` : "Select All"}</span>
            </button>

            {selectedIds.size > 0 && (
              <button
                onClick={deleteSelected}
                className="flex items-center gap-1 px-2.5 py-0.5 text-xs text-[var(--accent-coral)] bg-red-500/10 hover:bg-red-500/20 rounded-full font-medium transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Delete</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 flex-wrap">
            <button
              onClick={onShuffleAll}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-card)] hover:bg-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-subtle)] font-medium transition-colors cursor-pointer text-xs"
              title="Shuffle sequence randomly"
            >
              <Shuffle className="w-3 h-3 text-[var(--text-secondary)]" />
              <span>Shuffle</span>
            </button>

            <button
              onClick={onReverseAll}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-card)] hover:bg-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-subtle)] font-medium transition-colors cursor-pointer text-xs"
              title="Reverse sequence order"
            >
              <ArrowLeftRight className="w-3 h-3 text-[var(--text-secondary)]" />
              <span>Reverse</span>
            </button>

            <button
              onClick={onDuplicateAll}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-card)] hover:bg-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-subtle)] font-medium transition-colors cursor-pointer text-xs"
              title="Duplicate entire sequence to double cut count"
            >
              <Copy className="w-3 h-3 text-[var(--text-secondary)]" />
              <span>x2 Repeat</span>
            </button>
          </div>
        </div>
      )}

      {/* PINTEREST GALLERY GRID WITH DRAG & DROP REORDERING */}
      {viewMode === "grid" && filteredItems.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 max-h-[380px] overflow-y-auto pr-1">
          {filteredItems.map((item, localIdx) => {
            const originalIndex = items.findIndex((it) => it.id === item.id);
            const isPlayingNow = activeItemIndex === originalIndex;
            const isHero = Boolean(item.isHero);
            const isSelected = selectedIds.has(item.id);
            const displayDuration = item.duration || globalDuration;
            const isDraggingThis = draggedIndex === originalIndex;
            const isDragTarget = dragOverIndex === originalIndex;

            return (
              <div
                key={item.id}
                draggable
                onDragStart={(e) => handleDragStart(originalIndex, e)}
                onDragOver={(e) => handleDragOver(originalIndex, e)}
                onDragEnd={handleDragEnd}
                onDrop={(e) => handleDrop(originalIndex, e)}
                onClick={() => onSelectItem(item, originalIndex)}
                className={`group relative rounded-2xl overflow-hidden cursor-grab active:cursor-grabbing border transition-all duration-150 select-none aspect-[3/4] bg-[var(--bg-biscuit)] ${
                  isDraggingThis
                    ? "opacity-30 scale-95 border-dashed border-[var(--accent-coral)]"
                    : isDragTarget
                    ? "ring-2 ring-[var(--accent-coral)] scale-105 z-20 shadow-xl"
                    : isPlayingNow
                    ? "ring-2 ring-[var(--accent-coral)] border-[var(--accent-coral)] scale-[1.02] shadow-md z-10"
                    : isSelected
                    ? "ring-2 ring-[var(--text-primary)] border-[var(--text-primary)]"
                    : isHero
                    ? "border-[var(--accent-coral)] shadow-sm shadow-[var(--accent-coral)]/20"
                    : "border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
                }`}
              >
                {/* Artwork */}
                <img
                  src={item.url}
                  alt={item.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 pointer-events-none"
                  loading="lazy"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/40 pointer-events-none" />

                {/* Index Pill */}
                <div className="absolute top-2 left-2 text-[10px] font-mono font-bold bg-black/60 backdrop-blur-sm text-white px-2 py-0.5 rounded-full border border-white/15">
                  #{String(originalIndex + 1).padStart(2, "0")}
                </div>

                {/* Select Checkbox */}
                <button
                  onClick={(e) => toggleSelect(item.id, e)}
                  className="absolute top-2 left-11 p-0.5 rounded-md text-white opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 backdrop-blur-sm border border-white/15"
                >
                  {isSelected ? (
                    <CheckSquare className="w-3.5 h-3.5 text-[var(--accent-coral)]" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-white/80" />
                  )}
                </button>

                {/* Framing & Transform Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectItem(item, originalIndex);
                  }}
                  className="absolute top-2 right-9 p-1.5 rounded-full bg-black/60 backdrop-blur-sm text-white/80 hover:text-white hover:bg-black/80 border border-white/15 transition-transform cursor-pointer hover:scale-110 z-20"
                  title="Adjust Framing & Aspect Ratio (Wide 4:1 to 9:16)"
                >
                  <Crop className="w-3.5 h-3.5" />
                </button>

                {/* Star Hero Button */}
                <button
                  onClick={(e) => toggleHero(e, originalIndex)}
                  className={`absolute top-2 right-2 p-1.5 rounded-full transition-transform cursor-pointer hover:scale-110 z-20 ${
                    isHero
                      ? "bg-[var(--accent-coral)] text-white shadow-md"
                      : "bg-black/60 backdrop-blur-sm text-white/80 hover:text-white hover:bg-black/80 border border-white/15"
                  }`}
                  title={isHero ? "Hero Hold Active (Holds 3x Longer)" : "Star as Hero Hold"}
                >
                  <Star className={`w-3.5 h-3.5 ${isHero ? "fill-white" : ""}`} />
                </button>

                {/* Quick Nudge Reorder Buttons on Hover */}
                <div className="absolute inset-y-0 left-0 right-0 flex items-center justify-between px-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                  {originalIndex > 0 ? (
                    <button
                      onClick={(e) => moveItem(originalIndex, originalIndex - 1, e)}
                      className="p-1 rounded-full bg-black/70 hover:bg-black text-white pointer-events-auto transition-colors cursor-pointer"
                      title="Move Left"
                    >
                      <ArrowLeft className="w-3 h-3" />
                    </button>
                  ) : <div />}

                  {originalIndex < items.length - 1 ? (
                    <button
                      onClick={(e) => moveItem(originalIndex, originalIndex + 1, e)}
                      className="p-1 rounded-full bg-black/70 hover:bg-black text-white pointer-events-auto transition-colors cursor-pointer"
                      title="Move Right"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ) : <div />}
                </div>

                {/* Bottom Metadata Pill */}
                <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-none">
                  <div
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full backdrop-blur-sm ${
                      isHero
                        ? "bg-[var(--accent-coral)] text-white"
                        : "bg-black/70 text-white border border-white/15"
                    }`}
                  >
                    {isHero ? "★ " : ""}{displayDuration.toFixed(2)}s
                  </div>

                  <button
                    onClick={(e) => openInspect(item, localIdx, e)}
                    className="p-1 rounded-full bg-black/70 text-white border border-white/15 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto hover:bg-white hover:text-black"
                    title="Inspect Image"
                  >
                    <Maximize2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* COMPACT LIST VIEW */}
      {viewMode === "list" && filteredItems.length > 0 && (
        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
          {filteredItems.map((item, localIdx) => {
            const originalIndex = items.findIndex((it) => it.id === item.id);
            const isPlayingNow = activeItemIndex === originalIndex;
            const isHero = Boolean(item.isHero);
            const isSelected = selectedIds.has(item.id);
            const displayDuration = item.duration || globalDuration;

            return (
              <div
                key={item.id}
                draggable
                onDragStart={(e) => handleDragStart(originalIndex, e)}
                onDragOver={(e) => handleDragOver(originalIndex, e)}
                onDragEnd={handleDragEnd}
                onDrop={(e) => handleDrop(originalIndex, e)}
                onClick={() => onSelectItem(item, originalIndex)}
                className={`flex items-center justify-between p-2.5 rounded-2xl border transition-all cursor-grab active:cursor-grabbing select-none bg-[var(--bg-biscuit)] ${
                  isPlayingNow
                    ? "border-[var(--accent-coral)] ring-1 ring-[var(--accent-coral)]"
                    : isSelected
                    ? "border-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <GripVertical className="w-4 h-4 text-[var(--text-tertiary)]" />

                  <button
                    onClick={(e) => toggleSelect(item.id, e)}
                    className="p-0.5 text-[var(--text-secondary)]"
                  >
                    {isSelected ? (
                      <CheckSquare className="w-4 h-4 text-[var(--accent-coral)]" />
                    ) : (
                      <Square className="w-4 h-4 text-[var(--text-tertiary)]" />
                    )}
                  </button>

                  <img
                    src={item.url}
                    alt={item.name}
                    className="w-12 h-12 rounded-xl object-cover"
                  />

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-[var(--text-primary)]">
                        #{String(originalIndex + 1).padStart(2, "0")}
                      </span>
                      <span className="text-xs font-medium text-[var(--text-primary)] truncate max-w-xs">
                        {item.name}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-[var(--text-secondary)]">
                      {displayDuration.toFixed(2)}s {isHero ? "• (Hero Hold)" : ""}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => toggleHero(e, originalIndex)}
                    className={`p-1.5 rounded-full transition-transform cursor-pointer ${
                      isHero
                        ? "bg-[var(--accent-coral)] text-white"
                        : "bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${isHero ? "fill-white" : ""}`} />
                  </button>

                  <button
                    onClick={(e) => openInspect(item, localIdx, e)}
                    className="p-1.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Empty State when zero items */}
      {items.length === 0 && (
        <div
          onClick={onTriggerUpload}
          className="border-2 border-dashed border-[var(--border-subtle)] hover:border-[var(--accent-coral)] rounded-3xl p-10 text-center cursor-pointer transition-colors bg-[var(--bg-biscuit)] group"
        >
          <div className="w-12 h-12 rounded-2xl bg-[var(--bg-card)] text-[var(--accent-coral)] flex items-center justify-center mx-auto mb-3 transition-transform group-hover:scale-110 shadow-sm border border-[var(--border-subtle)]">
            <Plus className="w-6 h-6" />
          </div>
          <h3 className="text-base font-normal text-[var(--text-primary)] font-display mb-1">
            Drop 20 to 50+ Images Here
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            or click to import photos from your device (PNG, JPG, WebP)
          </p>
        </div>
      )}

      {/* Bottom Step Guide CTA */}
      {items.length > 0 && onSwitchToAudio && (
        <div className="pt-2 flex items-center justify-between border-t border-[var(--border-subtle)] text-xs">
          <span className="text-[var(--text-secondary)]">
            {items.length} images loaded • Ready for rhythm synchronization
          </span>
          <button
            onClick={onSwitchToAudio}
            className="pill-btn-primary text-xs flex items-center gap-1.5"
          >
            <span>Next: Audio & Beat Sync</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Lightbox Inspect Modal */}
      {inspectItem && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative max-w-2xl w-full bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-[var(--accent-coral)]">
                  #{inspectIndex + 1} of {filteredItems.length}
                </span>
                <span className="text-xs font-medium text-[var(--text-primary)] truncate max-w-xs">
                  {inspectItem.name}
                </span>
              </div>
              <button
                onClick={() => setInspectItem(null)}
                className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-biscuit)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative max-h-[60vh] flex items-center justify-center overflow-hidden bg-black rounded-2xl">
              <img
                src={inspectItem.url}
                alt={inspectItem.name}
                className="max-h-[60vh] w-auto object-contain"
              />

              {inspectIndex > 0 && (
                <button
                  onClick={prevInspect}
                  className="absolute left-3 p-2 rounded-full bg-black/60 hover:bg-black/90 text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              {inspectIndex < filteredItems.length - 1 && (
                <button
                  onClick={nextInspect}
                  className="absolute right-3 p-2 rounded-full bg-black/60 hover:bg-black/90 text-white transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between pt-1 text-xs">
              <div className="text-[var(--text-secondary)] font-mono">
                Duration: <strong className="text-[var(--text-primary)]">{(inspectItem.duration || globalDuration).toFixed(2)}s</strong>
              </div>
              <button
                onClick={(e) => toggleHero(e, items.findIndex((it) => it.id === inspectItem.id))}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full font-semibold transition-all cursor-pointer ${
                  inspectItem.isHero
                    ? "bg-[var(--accent-coral)] text-white shadow-sm"
                    : "pill-btn-secondary"
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${inspectItem.isHero ? "fill-white" : ""}`} />
                <span>{inspectItem.isHero ? "Hero Hold Active (3x)" : "Set as Hero Hold"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
