import React, { useState, useEffect, useRef } from "react";
import Header from "./components/Header";
import CanvasPreview from "./components/CanvasPreview";
import UnifiedTimeline from "./components/UnifiedTimeline";
import FileManager from "./components/FileManager";
import ItemEditorModal from "./components/ItemEditorModal";
import ExportModal from "./components/ExportModal";
import { SAMPLE_IMAGES } from "./utils/sampleImages";
import { calculateTimeline, ASPECT_RATIOS } from "./utils/canvasRenderer";
import { AudioPlayer } from "./utils/audioEngine";
import { decodeAudioData } from "./utils/audioEngine";
import {
  UploadCloud,
  FolderArchive,
  Music,
  Sliders,
  ArrowRight,
  Sparkles,
  Crop,
  Layers,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export default function App() {
  // Theme state: 'light' or 'dark'
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("kinetic-theme") || "light";
  });

  useEffect(() => {
    localStorage.setItem("kinetic-theme", theme);
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  // State
  const [items, setItems] = useState([]);
  const [imageElements, setImageElements] = useState(new Map());
  const [globalDuration, setGlobalDuration] = useState(0.20);
  const [aspectRatioKey, setAspectRatioKey] = useState("9:16");
  const [fitMode, setFitMode] = useState("ambient-blur");
  const [transitionEffect, setTransitionEffect] = useState("hard-cut");

  // Playback state
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeItemIndex, setActiveItemIndex] = useState(0);

  // Asset Tray Toggle
  const [isAssetTrayOpen, setIsAssetTrayOpen] = useState(true);

  // Modals
  const [selectedItemForEdit, setSelectedItemForEdit] = useState(null);
  const [selectedItemIndex, setSelectedItemIndex] = useState(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Audio state
  const [audioBuffer, setAudioBuffer] = useState(null);
  const [audioName, setAudioName] = useState(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(15.0);
  const audioPlayerRef = useRef(null);

  if (!audioPlayerRef.current) {
    audioPlayerRef.current = new AudioPlayer();
  }

  // Master clock: Synchronize audio player time updates with canvas and timeline
  useEffect(() => {
    const player = audioPlayerRef.current;
    if (!player) return;
    player.onTimeUpdate = (timeInWindow) => {
      setCurrentTime(timeInWindow);
    };
    player.onEnded = () => {
      setIsPlaying(false);
    };
  }, []);

  // Unified Play / Pause
  const handleTogglePlay = (shouldPlay) => {
    setIsPlaying(shouldPlay);
    const player = audioPlayerRef.current;
    if (!player) return;

    if (shouldPlay) {
      player.play(currentTime);
    } else {
      player.pause();
    }
  };

  const handleSeek = (newTime) => {
    setCurrentTime(newTime);
    const player = audioPlayerRef.current;
    if (player) {
      player.seek(newTime);
    }
  };

  // Hidden File Inputs
  const imageFileInputRef = useRef(null);
  const audioFileInputRef = useRef(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  // Preload Image Cache
  const preloadImage = (id, url) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve({ id, img });
      img.onerror = () => {
        console.warn("Failed to load image:", url);
        resolve({ id, img: null });
      };
      img.src = url;
    });
  };

  useEffect(() => {
    let isCancelled = false;

    const loadMissing = async () => {
      const newMap = new Map(imageElements);
      const toLoad = items.filter((item) => !newMap.has(item.id));

      if (toLoad.length === 0) return;

      const promises = toLoad.map((item) => preloadImage(item.id, item.url));
      const loaded = await Promise.all(promises);

      if (!isCancelled) {
        loaded.forEach(({ id, img }) => {
          if (img) newMap.set(id, img);
        });
        setImageElements(new Map(newMap));
      }
    };

    loadMissing();

    return () => {
      isCancelled = true;
    };
  }, [items]);

  // Load Initial Curated Art
  useEffect(() => {
    handleLoadSamples();
  }, []);

  const handleLoadSamples = () => {
    setItems(SAMPLE_IMAGES);
    setCurrentTime(0);
    setIsPlaying(false);
  };

  const handleClearAll = () => {
    setItems([]);
    setCurrentTime(0);
    setIsPlaying(false);
    setImageElements(new Map());
  };

  // Image File Handling
  const handleFiles = (files) => {
    if (!files || files.length === 0) return;

    const newItems = Array.from(files).map((file, idx) => {
      const url = URL.createObjectURL(file);
      return {
        id: `upload-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 7)}`,
        url,
        name: file.name,
        duration: null,
        isHero: false,
        file,
      };
    });

    setItems((prev) => [...prev, ...newItems]);
  };

  const onImageFileInputChange = (e) => {
    handleFiles(e.target.files);
    e.target.value = "";
  };

  // Audio File Handling
  const processAudioFile = async (file) => {
    if (!file) return;
    try {
      const result = await decodeAudioData(file);
      if (result.isHtmlAudio) {
        setAudioBuffer(result);
        setAudioName(file.name);
        setTrimStart(0);
        const dur = result.duration && !isNaN(result.duration) ? result.duration : 15;
        const initialTrimEnd = Math.min(dur, 15.0);
        setTrimEnd(initialTrimEnd);
        audioPlayerRef.current.setHtmlAudio(result.element, dur, 0, initialTrimEnd);
      } else {
        setAudioBuffer(result);
        setAudioName(file.name);
        setTrimStart(0);
        const initialTrimEnd = Math.min(result.duration, 15.0);
        setTrimEnd(initialTrimEnd);
        audioPlayerRef.current.setBuffer(result, 0, initialTrimEnd);
      }
    } catch (err) {
      console.error("Audio error:", err);
    }
  };

  const onAudioFileInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) processAudioFile(file);
    e.target.value = "";
  };

  const handleLoadDownloadedTrack = async () => {
    try {
      const response = await fetch("/audio/instagram-reel-audio-192kbps.mp3");
      const blob = await response.blob();
      const file = new File([blob], "instagram-reel-audio-192kbps.mp3", { type: "audio/mpeg" });
      await processAudioFile(file);
    } catch (err) {
      console.error("Failed to load sample track:", err);
    }
  };

  // Drag & Drop onto entire window
  const handleDragOverWindow = (e) => {
    e.preventDefault();
    setIsDraggingOver(true);
  };

  const handleDragLeaveWindow = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    setIsDraggingOver(false);
  };

  const handleDropWindow = (e) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files);
      const audio = files.find((f) => f.type.startsWith("audio") || f.type.startsWith("video") || f.name.endsWith(".mp3"));
      const images = files.filter((f) => f.type.startsWith("image"));

      if (audio) processAudioFile(audio);
      if (images.length > 0) handleFiles(images);
    }
  };

  // Bulk Sequence Operations
  const handleShuffleAll = () => {
    const shuffled = [...items].sort(() => Math.random() - 0.5);
    setItems(shuffled);
  };

  const handleReverseAll = () => {
    setItems([...items].reverse());
  };

  const handleDuplicateAll = () => {
    const duplicated = items.map((it) => ({
      ...it,
      id: `${it.id}-dup-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
    }));
    setItems([...items, ...duplicated]);
  };

  const handleSelectItem = (item, index) => {
    setSelectedItemForEdit(item);
    setSelectedItemIndex(index);
  };

  const handleUpdateItemDuration = (id, newDuration) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, duration: newDuration } : it))
    );
    if (selectedItemForEdit && selectedItemForEdit.id === id) {
      setSelectedItemForEdit((prev) => ({ ...prev, duration: newDuration }));
    }
  };

  const handleUpdateFraming = (id, framingConfig) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, ...framingConfig } : it))
    );
    if (selectedItemForEdit && selectedItemForEdit.id === id) {
      setSelectedItemForEdit((prev) => ({ ...prev, ...framingConfig }));
    }
  };

  const handleApplyFramingToAll = (framingConfig) => {
    if (framingConfig.fitMode) {
      setFitMode(framingConfig.fitMode);
    }
    setItems((prev) =>
      prev.map((it) => ({
        ...it,
        ...framingConfig,
      }))
    );
  };


  const handleMoveItem = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= items.length) return;
    const updated = [...items];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);
    setItems(updated);
    setSelectedItemIndex(toIdx);
  };

  const handleDuplicateItem = (item) => {
    const newItem = {
      ...item,
      id: `${item.id}-copy-${Date.now()}`,
    };
    const index = items.findIndex((it) => it.id === item.id);
    const updated = [...items];
    updated.splice(index + 1, 0, newItem);
    setItems(updated);
  };

  const handleDeleteItem = (id) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const timelineData = calculateTimeline(items, globalDuration);
  const totalDuration = timelineData.totalDuration;

  return (
    <div
      onDragOver={handleDragOverWindow}
      onDragLeave={handleDragLeaveWindow}
      onDrop={handleDropWindow}
      className={`min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col font-sans transition-colors ${
        theme === "dark" ? "dark" : ""
      }`}
    >
      {/* Hidden File Inputs */}
      <input
        ref={imageFileInputRef}
        type="file"
        multiple
        accept="image/*"
        onChange={onImageFileInputChange}
        className="hidden"
      />
      <input
        ref={audioFileInputRef}
        type="file"
        accept="audio/*,video/*,.mp3,.wav,.m4a,.aac,.mp4"
        onChange={onAudioFileInputChange}
        className="hidden"
      />

      {/* Drag & Drop Visual Overlay */}
      {isDraggingOver && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md border-4 border-dashed border-[var(--accent-coral)] flex flex-col items-center justify-center pointer-events-none animate-fadeIn">
          <UploadCloud className="w-16 h-16 text-[var(--accent-coral)] mb-4 animate-bounce" />
          <h2 className="text-2xl font-normal text-white font-display mb-1">
            Drop Photos or Music
          </h2>
          <p className="text-white/80 text-xs">Instantly import media into your montage timeline</p>
        </div>
      )}

      {/* Header */}
      <Header
        itemsCount={items.length}
        totalDuration={totalDuration}
        onLoadSamples={handleLoadSamples}
        onClearAll={handleClearAll}
        onOpenExport={() => setIsExportModalOpen(true)}
        onTriggerUpload={() => imageFileInputRef.current?.click()}
        theme={theme}
        setTheme={setTheme}
      />

      {/* QUICK WORKSTATION TOOLBAR */}
      <div className="bg-[var(--bg-card)] border-b border-[var(--border-subtle)] px-4 sm:px-8 py-2.5 shadow-sm">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Format & Style Pill Selectors */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Aspect Ratio */}
            <div className="flex items-center bg-[var(--bg-biscuit)] p-0.5 rounded-full border border-[var(--border-subtle)]">
              {["9:16", "1:1", "16:9"].map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => setAspectRatioKey(ratio)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                    aspectRatioKey === ratio
                      ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] shadow-sm font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>

            {/* Cut Transition */}
            <div className="flex items-center bg-[var(--bg-biscuit)] p-0.5 rounded-full border border-[var(--border-subtle)]">
              {[
                { id: "hard-cut", label: "Hard Cut" },
                { id: "white-flash", label: "White Flash" },
                { id: "zoom-pulse", label: "Zoom Pulse" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTransitionEffect(t.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                    transitionEffect === t.id
                      ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] shadow-sm font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Wide Image Framing Selector */}
            <div className="flex items-center bg-[var(--bg-biscuit)] p-0.5 rounded-full border border-[var(--border-subtle)] text-xs">
              {[
                { id: "ambient-blur", label: "🌌 Ambient Blur" },
                { id: "triple-stack", label: "🎞️ 3-Stack" },
                { id: "cover", label: "🔍 Zoom Fill" },
                { id: "contain", label: "⬛ Matte" },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setFitMode(m.id)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                    fitMode === m.id
                      ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] shadow-sm font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                  title={m.label}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Import Actions */}
          <div className="flex items-center gap-2">
            {!audioBuffer && (
              <button
                onClick={handleLoadDownloadedTrack}
                className="pill-btn-biscuit text-xs"
              >
                <Music className="w-3.5 h-3.5 mr-1 text-[var(--accent-coral)]" />
                <span>Load Downloaded Song</span>
              </button>
            )}

            <button
              onClick={() => imageFileInputRef.current?.click()}
              className="pill-btn-secondary text-xs"
            >
              <span>+ Add Photos</span>
            </button>

            <button
              onClick={() => setIsExportModalOpen(true)}
              disabled={items.length === 0}
              className="pill-btn-primary text-xs flex items-center gap-1 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <span>Export Video</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* SIDE-BY-SIDE WORKSPACE (LEFT: PREVIEW | RIGHT: TIMELINE & MEDIA) */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: CINEMA VIDEO MONITOR & FORMAT CONTROLS */}
        <div className="lg:col-span-5 flex flex-col items-center gap-4 sticky top-20">
          <CanvasPreview
            items={items}
            globalDuration={globalDuration}
            aspectRatio={ASPECT_RATIOS[aspectRatioKey]}
            fitMode={fitMode}
            transitionEffect={transitionEffect}
            imageElements={imageElements}
            currentTime={currentTime}
            setCurrentTime={setCurrentTime}
            isPlaying={isPlaying}
            setIsPlaying={handleTogglePlay}
            activeItemIndex={activeItemIndex}
            setActiveItemIndex={setActiveItemIndex}
            hasAudio={Boolean(audioBuffer)}
            onSeek={handleSeek}
          />

          {/* Compact Format & Transition Pill Bar */}
          <div className="w-full max-w-[380px] bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl p-3 space-y-2.5 shadow-sm">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-secondary)] font-medium">Aspect Ratio:</span>
              <div className="flex items-center bg-[var(--bg-biscuit)] p-0.5 rounded-full border border-[var(--border-subtle)]">
                {["9:16", "1:1", "16:9"].map((ratio) => (
                  <button
                    key={ratio}
                    onClick={() => setAspectRatioKey(ratio)}
                    className={`px-2.5 py-0.5 rounded-full font-medium transition-all cursor-pointer ${
                      aspectRatioKey === ratio
                        ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] font-semibold"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-secondary)] font-medium">Transition:</span>
              <div className="flex items-center bg-[var(--bg-biscuit)] p-0.5 rounded-full border border-[var(--border-subtle)]">
                {[
                  { id: "hard-cut", label: "Hard Cut" },
                  { id: "white-flash", label: "Flash" },
                  { id: "zoom-pulse", label: "Pulse" },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTransitionEffect(t.id)}
                    className={`px-2.5 py-0.5 rounded-full font-medium transition-all cursor-pointer ${
                      transitionEffect === t.id
                        ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] font-semibold"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1 pt-1 border-t border-[var(--border-subtle)] text-xs">
              <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                <span>Wide Image Framing:</span>
              </div>
              <div className="grid grid-cols-2 gap-1 bg-[var(--bg-biscuit)] p-1 rounded-xl border border-[var(--border-subtle)]">
                {[
                  { id: "ambient-blur", label: "🌌 Ambient" },
                  { id: "triple-stack", label: "🎞️ 3-Stack" },
                  { id: "cover", label: "🔍 Zoom" },
                  { id: "contain", label: "⬛ Matte" },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setFitMode(m.id)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                      fitMode === m.id
                        ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] font-semibold"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: RHYTHM TIMELINE & MEDIA ASSET LIBRARY */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. UNIFIED TIMELINE (Waveform + Image Clips) */}
          <UnifiedTimeline
            audioPlayer={audioPlayerRef.current}
            audioBuffer={audioBuffer}
            setAudioBuffer={setAudioBuffer}
            audioName={audioName}
            trimStart={trimStart}
            setTrimStart={setTrimStart}
            trimEnd={trimEnd}
            setTrimEnd={setTrimEnd}
            items={items}
            setItems={setItems}
            currentTime={currentTime}
            setCurrentTime={setCurrentTime}
            isPlaying={isPlaying}
            setIsPlaying={handleTogglePlay}
            globalDuration={globalDuration}
            onOpenAudioUpload={() => audioFileInputRef.current?.click()}
          />

          {/* 2. MEDIA ASSET MANAGER (Search, Filters, Grid, Drag & Drop) */}
          <FileManager
            items={items}
            setItems={setItems}
            globalDuration={globalDuration}
            activeItemIndex={activeItemIndex}
            onSelectItem={handleSelectItem}
            onTriggerUpload={() => imageFileInputRef.current?.click()}
            onDuplicateAll={handleDuplicateAll}
            onReverseAll={handleReverseAll}
            onShuffleAll={handleShuffleAll}
            onClearAll={handleClearAll}
          />
        </div>
      </main>


      {/* Modals */}
      {selectedItemForEdit && (
        <ItemEditorModal
          item={selectedItemForEdit}
          index={selectedItemIndex}
          totalItems={items.length}
          globalDuration={globalDuration}
          onClose={() => setSelectedItemForEdit(null)}
          onUpdateDuration={handleUpdateItemDuration}
          onUpdateFraming={handleUpdateFraming}
          onApplyFramingToAll={handleApplyFramingToAll}
          onMove={handleMoveItem}
          onDuplicate={handleDuplicateItem}
          onDelete={handleDeleteItem}
        />
      )}

      {isExportModalOpen && (
        <ExportModal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          items={items}
          globalDuration={globalDuration}
          aspectRatioKey={aspectRatioKey}
          fitMode={fitMode}
          transitionEffect={transitionEffect}
          imageElements={imageElements}
          audioBuffer={audioBuffer}
          trimStart={trimStart}
          audioName={audioName}
        />
      )}
    </div>
  );
}
