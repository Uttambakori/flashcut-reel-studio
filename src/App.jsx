import React, { useState, useEffect, useRef } from "react";
import { Loader2, Music, CheckCircle2 } from "lucide-react";
import CleanHeader from "./components/CleanHeader";
import CleanViewport from "./components/CleanViewport";
import CleanControls from "./components/CleanControls";
import CleanTimeline from "./components/CleanTimeline";
import CleanTourModal from "./components/CleanTourModal";
import ExportModal from "./components/ExportModal";
import { SAMPLE_IMAGES } from "./utils/sampleImages";
import { ASPECT_RATIOS } from "./utils/canvasRenderer";
import { AudioPlayer, decodeAudioData, getAudioContext } from "./utils/audioEngine";
import { detectBeats, snapImagesToBeats, findNearestBeat } from "./utils/beatDetector";

export default function App() {
  // 1. Theme: 'light' (default) or 'dark'
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("flashcut_theme") || "light";
  });

  useEffect(() => {
    localStorage.setItem("flashcut_theme", theme);
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  // 2. Initial Media Items: 10 Numbered Aesthetic Template Frames (01 to 10)
  const [items, setItems] = useState(() => {
    const saved = localStorage.getItem("flashcut_items_numbered_v6");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.length > 0) return parsed;
      } catch (e) {}
    }
    return SAMPLE_IMAGES;
  });

  const [activeItemIndex, setActiveItemIndex] = useState(0);
  const [imageElements, setImageElements] = useState(new Map());

  // 3. Framing & Transitions & Rhythm Settings
  const [aspectRatioKey, setAspectRatioKey] = useState("9:16");
  const [fitMode, setFitMode] = useState("ambient-blur");
  const [transitionEffect, setTransitionEffect] = useState("hard-cut");
  const [globalDuration, setGlobalDuration] = useState(0.20);
  const [beatSyncMode, setBeatSyncMode] = useState("fast"); // 'fast' (1/8), 'groove' (1/4), 'kicks'
  const [isMagneticSnap, setIsMagneticSnap] = useState(true);

  // 4. Playback State
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // 5. Audio State & Loading Indicator
  const [audioBuffer, setAudioBuffer] = useState(null);
  const [audioName, setAudioName] = useState(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(15.0);
  const [detectedBeats, setDetectedBeats] = useState([]);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [audioStatusMsg, setAudioStatusMsg] = useState("");

  const audioPlayerRef = useRef(null);
  if (!audioPlayerRef.current) {
    audioPlayerRef.current = new AudioPlayer();
  }

  // 6. Interactive Tour Modal & Export Modal
  const [isTourOpen, setIsTourOpen] = useState(() => {
    return !localStorage.getItem("flashcut_tour_completed_v6");
  });
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Hidden File Inputs
  const imageFileInputRef = useRef(null);
  const audioFileInputRef = useRef(null);

  // Preload Image Cache for 60fps canvas performance
  const preloadImage = (id, url) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ id, img });
      img.onerror = () => resolve({ id, img: null });
      img.src = url;
    });
  };

  useEffect(() => {
    if (!items.length) {
      setImageElements(new Map());
      return;
    }
    let isCancelled = false;
    Promise.all(items.map((it) => preloadImage(it.id, it.url))).then((results) => {
      if (isCancelled) return;
      const map = new Map();
      results.forEach(({ id, img }) => {
        if (img) map.set(id, img);
      });
      setImageElements(map);
    });
    return () => {
      isCancelled = true;
    };
  }, [items]);

  // Persist items in localStorage
  useEffect(() => {
    localStorage.setItem("flashcut_items_numbered_v6", JSON.stringify(items));
  }, [items]);

  // Synchronize Audio Player Clock with Canvas & Scrubber
  useEffect(() => {
    const player = audioPlayerRef.current;
    if (!player) return;
    player.onTimeUpdate = (timeInWindow) => {
      setCurrentTime(timeInWindow);
    };
    player.onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
  }, []);

  // Recalculate Beats whenever audioBuffer changes
  useEffect(() => {
    if (!audioBuffer) {
      setDetectedBeats([]);
      return;
    }
    const detected = detectBeats(audioBuffer, {
      startTime: trimStart,
      endTime: trimEnd || audioBuffer.duration,
      sensitivity: "balanced",
    });
    setDetectedBeats(detected);
  }, [audioBuffer, trimStart, trimEnd]);

  // Total Reel Duration Calculation
  const totalDuration = items.reduce(
    (acc, it) => acc + (it.duration || globalDuration),
    0
  );

  // Master Play / Pause
  const handleTogglePlay = (shouldPlay) => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    setIsPlaying(shouldPlay);
    const player = audioPlayerRef.current;
    if (!player) return;

    if (shouldPlay) {
      player.play(currentTime);
    } else {
      player.pause();
    }
  };

  const handleRewind = () => {
    setCurrentTime(0);
    const player = audioPlayerRef.current;
    if (player) player.seek(0);
  };

  // Keyboard shortcut: Spacebar to toggle Play/Pause
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.code === "Space") {
        e.preventDefault();
        handleTogglePlay(!isPlaying);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying, currentTime]);

  // Instant Framing Mode Selection: Automatically applies to ALL clips immediately
  const handleSelectFramingMode = (newMode) => {
    setFitMode(newMode);
    setItems((prev) =>
      prev.map((it) => ({
        ...it,
        framing: newMode,
      }))
    );
  };

  // Auto-Snap All Cuts to Beats using selected Rhythm Pattern
  const handleAutoSnapBeats = () => {
    if (!items.length) return;
    const audioSearchDuration = audioBuffer
      ? (trimEnd || audioBuffer.duration) - trimStart
      : totalDuration > 0
      ? totalDuration
      : 15;

    const snapped = snapImagesToBeats(
      items,
      detectedBeats,
      audioSearchDuration,
      { defaultSpeed: globalDuration, rhythmPattern: beatSyncMode }
    );
    setItems(snapped);
    handleRewind();
  };

  // Snap Selected Clip's Duration to Nearest Musical Beat
  const handleSnapActiveItemToBeat = () => {
    if (activeItemIndex === null || !items[activeItemIndex]) return;

    // Calculate start time of this clip in sequence
    let clipStart = 0;
    for (let i = 0; i < activeItemIndex; i++) {
      clipStart += items[i].duration || globalDuration;
    }

    const currentDur = items[activeItemIndex].duration || globalDuration;
    const currentEnd = clipStart + currentDur;

    // Find candidate beat points strictly after clipStart
    const beatsAfter = detectedBeats
      .map((b) => (typeof b === "number" ? b : b.time))
      .filter((t) => t > clipStart + 0.08);

    if (beatsAfter.length > 0) {
      // Find nearest beat to current end
      const nearest = findNearestBeat(currentEnd, beatsAfter, 1.5);
      const newDur = Number(Math.max(0.10, nearest - clipStart).toFixed(2));
      const updated = [...items];
      updated[activeItemIndex] = { ...updated[activeItemIndex], duration: newDur };
      setItems(updated);
    } else {
      // Grid 1/8 note snap
      const newDur = 0.23;
      const updated = [...items];
      updated[activeItemIndex] = { ...updated[activeItemIndex], duration: newDur };
      setItems(updated);
    }
  };

  // Reset to 1 to 10 Numbered Template Frames
  const handleLoadPresets = () => {
    setItems(SAMPLE_IMAGES);
    setActiveItemIndex(0);
    handleRewind();
  };

  // Image Upload Handler
  const handleImageFiles = (files) => {
    if (!files || !files.length) return;
    const newItems = Array.from(files).map((file, idx) => ({
      id: `photo-${Date.now()}-${idx}`,
      url: URL.createObjectURL(file),
      name: file.name.replace(/\.[^/.]+$/, ""),
      duration: globalDuration,
      framing: fitMode,
      zoom: 1.0,
      panY: 0,
      panX: 0,
    }));

    const isStillOnDefault = items.every((it) => it.id.startsWith("default-frame-"));
    if (isStillOnDefault) {
      setItems(newItems);
    } else {
      setItems((prev) => [...prev, ...newItems]);
    }
    setActiveItemIndex(0);
  };

  // Audio Upload Handler with Visual Loading Feedback
  const handleAudioFile = async (file) => {
    if (!file) return;
    setIsAudioLoading(true);
    setAudioStatusMsg("Decoding audio & analyzing beat transients...");

    try {
      const buffer = await decodeAudioData(file);
      setAudioBuffer(buffer);
      const cleanName = file.name.replace(/\.[^/.]+$/, "");
      setAudioName(cleanName);
      setTrimStart(0);
      const endSec = Math.min(buffer.duration, 30.0);
      setTrimEnd(endSec);

      // Load buffer into player with trim window
      audioPlayerRef.current.loadBuffer(buffer, 0, endSec);

      // Detect beats and auto-sync clips!
      const detected = detectBeats(buffer, {
        startTime: 0,
        endTime: endSec,
        sensitivity: "balanced",
      });
      setDetectedBeats(detected);

      if (items.length > 0 && detected.length > 0) {
        const snapped = snapImagesToBeats(
          items,
          detected,
          endSec,
          { defaultSpeed: globalDuration, rhythmPattern: beatSyncMode }
        );
        setItems(snapped);
      }

      setAudioStatusMsg(`Loaded "${cleanName}" (${detected.length} beats mapped)`);
      setTimeout(() => {
        setIsAudioLoading(false);
      }, 900);
    } catch (err) {
      console.error("Failed to decode audio:", err);
      alert(err.message || "Could not read audio file. Please try a standard MP3 or WAV.");
      setIsAudioLoading(false);
    }
  };

  const handleCloseTour = () => {
    setIsTourOpen(false);
    localStorage.setItem("flashcut_tour_completed_v6", "true");
  };

  const currentAspectRatio = ASPECT_RATIOS[aspectRatioKey] || ASPECT_RATIOS["9:16"];
  const activeItem = items[activeItemIndex] || null;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans flex flex-col transition-colors">
      
      {/* 1. TOP EDITORIAL HEADER */}
      <CleanHeader
        theme={theme}
        setTheme={setTheme}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onRewind={handleRewind}
        currentTime={currentTime}
        totalDuration={totalDuration}
        onOpenAudioUpload={() => audioFileInputRef.current?.click()}
        onOpenImageUpload={() => imageFileInputRef.current?.click()}
        onLoadPresets={handleLoadPresets}
        onOpenExport={() => setIsExportModalOpen(true)}
        onOpenTour={() => setIsTourOpen(true)}
        audioName={audioName}
        itemsCount={items.length}
      />

      {/* AUDIO LOADING OVERLAY TOAST */}
      {isAudioLoading && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-[var(--bg-card)] border border-[var(--border-subtle)] px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 animate-fadeIn">
          <Loader2 className="w-4 h-4 text-[var(--accent-coral)] animate-spin" />
          <span className="text-xs font-medium text-[var(--text-primary)]">
            {audioStatusMsg}
          </span>
        </div>
      )}

      {/* 2. MAIN STAGE */}
      <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-6 py-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        
        {/* Left Viewport Stage (Col 7) */}
        <div className="lg:col-span-7 flex justify-center">
          <CleanViewport
            items={items}
            globalDuration={globalDuration}
            aspectRatio={currentAspectRatio}
            aspectRatioKey={aspectRatioKey}
            onChangeAspectRatio={setAspectRatioKey}
            fitMode={fitMode}
            transitionEffect={transitionEffect}
            imageElements={imageElements}
            currentTime={currentTime}
            setCurrentTime={setCurrentTime}
            isPlaying={isPlaying}
            setIsPlaying={setIsPlaying}
            activeItemIndex={activeItemIndex}
            setActiveItemIndex={setActiveItemIndex}
            hasAudio={Boolean(audioBuffer)}
          />
        </div>

        {/* Right Controls Card (Col 5) */}
        <div className="lg:col-span-5 w-full max-w-md mx-auto">
          <CleanControls
            transitionEffect={transitionEffect}
            onChangeTransitionEffect={setTransitionEffect}
            fitMode={fitMode}
            onChangeFitMode={handleSelectFramingMode}
            globalDuration={globalDuration}
            onChangeGlobalDuration={(val) => {
              setGlobalDuration(val);
              setItems((prev) =>
                prev.map((it) => (it.isHero ? it : { ...it, duration: val }))
              );
            }}
            activeItem={activeItem}
            activeItemIndex={activeItemIndex}
            onUpdateActiveItem={(changes) => {
              if (activeItemIndex === null) return;
              const updated = [...items];
              updated[activeItemIndex] = { ...updated[activeItemIndex], ...changes };
              setItems(updated);
            }}
            onAutoSnapBeats={handleAutoSnapBeats}
            onSnapActiveItemToBeat={handleSnapActiveItemToBeat}
            beatSyncMode={beatSyncMode}
            onChangeBeatSyncMode={setBeatSyncMode}
            audioBuffer={audioBuffer}
            onOpenAudioUpload={() => audioFileInputRef.current?.click()}
            onOpenImageUpload={() => imageFileInputRef.current?.click()}
            itemsCount={items.length}
            isMagneticSnap={isMagneticSnap}
            onToggleMagneticSnap={() => setIsMagneticSnap(!isMagneticSnap)}
          />
        </div>

      </main>

      {/* 3. BOTTOM TIMELINE (Filmstrip + Audio Waveform with Zoom, Magnetic Snapping & Trims) */}
      <CleanTimeline
        items={items}
        setItems={setItems}
        currentTime={currentTime}
        setCurrentTime={setCurrentTime}
        totalDuration={totalDuration}
        globalDuration={globalDuration}
        audioBuffer={audioBuffer}
        audioPlayer={audioPlayerRef.current}
        onOpenImageUpload={() => imageFileInputRef.current?.click()}
        activeItemIndex={activeItemIndex}
        onSelectItem={setActiveItemIndex}
        trimStart={trimStart}
        setTrimStart={setTrimStart}
        trimEnd={trimEnd}
        setTrimEnd={setTrimEnd}
        detectedBeats={detectedBeats}
        isMagneticSnap={isMagneticSnap}
        setIsMagneticSnap={setIsMagneticSnap}
      />

      {/* HIDDEN FILE INPUTS */}
      <input
        ref={imageFileInputRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={(e) => handleImageFiles(e.target.files)}
      />
      <input
        ref={audioFileInputRef}
        type="file"
        accept="audio/*,video/mp4,video/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.[0]) handleAudioFile(e.target.files[0]);
        }}
      />

      {/* 4. ONBOARDING TOUR MODAL */}
      <CleanTourModal
        isOpen={isTourOpen}
        onClose={handleCloseTour}
      />

      {/* 5. EXPORT MODAL */}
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
