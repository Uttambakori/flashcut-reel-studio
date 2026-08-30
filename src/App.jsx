import React, { useState, useEffect, useRef } from "react";
import StudioHeader from "./components/StudioHeader";
import StudioSidebar from "./components/StudioSidebar";
import StudioViewport from "./components/StudioViewport";
import StudioInspector from "./components/StudioInspector";
import StudioTimeline from "./components/StudioTimeline";
import OnboardingTourModal from "./components/OnboardingTourModal";
import ProjectManagerModal from "./components/ProjectManagerModal";
import ItemEditorModal from "./components/ItemEditorModal";
import ExportModal from "./components/ExportModal";
import { SAMPLE_IMAGES } from "./utils/sampleImages";
import { ASPECT_RATIOS } from "./utils/canvasRenderer";
import { AudioPlayer, decodeAudioData } from "./utils/audioEngine";
import { detectBeats, snapImagesToBeats } from "./utils/beatDetector";

export default function App() {
  // 1. Projects & Saved State (Figma-Style Project System)
  const [projects, setProjects] = useState(() => {
    const saved = localStorage.getItem("flashcut_saved_projects_v2");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return [
      {
        id: "proj-default",
        title: "Tokyo Editorial Reel #01",
        itemCount: 9,
        duration: 1.8,
        updatedAt: "Just now",
      },
    ];
  });

  const [currentProjectId, setCurrentProjectId] = useState("proj-default");
  const [projectTitle, setProjectTitle] = useState("Tokyo Editorial Reel #01");

  // 2. Media Items State (Initializes with 9 Curated Editorial & 4:1 Midjourney Master Artworks)
  const [items, setItems] = useState(() => {
    const savedItems = localStorage.getItem("flashcut_current_items_v2");
    if (savedItems) {
      try {
        const parsed = JSON.parse(savedItems);
        if (parsed && parsed.length > 0) return parsed;
      } catch (e) {}
    }
    return SAMPLE_IMAGES;
  });

  const [activeItemIndex, setActiveItemIndex] = useState(0);
  const [imageElements, setImageElements] = useState(new Map());

  // 3. Framing & Aspect Ratio Settings
  const [aspectRatioKey, setAspectRatioKey] = useState("9:16");
  const [fitMode, setFitMode] = useState("ambient-blur");
  const [globalDuration, setGlobalDuration] = useState(0.20);
  const [transitionEffect, setTransitionEffect] = useState("hard-cut");

  // 4. Master Playback Transport State
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // 5. Audio Engine State
  const [audioBuffer, setAudioBuffer] = useState(null);
  const [audioName, setAudioName] = useState(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(15.0);
  const [beatFilter, setBeatFilter] = useState("all");
  const [activeBeatCount, setActiveBeatCount] = useState(0);

  const audioPlayerRef = useRef(null);
  if (!audioPlayerRef.current) {
    audioPlayerRef.current = new AudioPlayer();
  }

  // 6. Modals & First-Time Interactive Tour
  const [isTourOpen, setIsTourOpen] = useState(() => {
    return !localStorage.getItem("flashcut_tour_completed_v2");
  });
  const [isProjectManagerOpen, setIsProjectManagerOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [selectedItemForEdit, setSelectedItemForEdit] = useState(null);
  const [selectedItemIndex, setSelectedItemIndex] = useState(null);

  // Hidden File Inputs
  const imageFileInputRef = useRef(null);
  const audioFileInputRef = useRef(null);

  // Preload Image Cache for smooth 60fps canvas playback
  const preloadImage = (id, url) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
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
      const nextMap = new Map();
      results.forEach(({ id, img }) => {
        if (img) nextMap.set(id, img);
      });
      setImageElements(nextMap);
    });
    return () => {
      isCancelled = true;
    };
  }, [items]);

  // Persist Current Items in localStorage
  useEffect(() => {
    localStorage.setItem("flashcut_current_items_v2", JSON.stringify(items));
  }, [items]);

  // Synchronize Audio Player Clock with Canvas & Timeline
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

  // Recalculate Beats whenever audioBuffer changes
  useEffect(() => {
    if (!audioBuffer) {
      setActiveBeatCount(0);
      return;
    }
    const detected = detectBeats(audioBuffer, {
      startTime: trimStart,
      endTime: trimEnd || audioBuffer.duration,
      sensitivity: beatFilter,
    });
    setActiveBeatCount(detected.length);
  }, [audioBuffer, trimStart, trimEnd, beatFilter]);

  // Master Play / Pause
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

  const handleRewind = () => {
    setCurrentTime(0);
    const player = audioPlayerRef.current;
    if (player) player.seek(0);
  };

  // Keyboard Shortcuts: Space to Play/Pause, J to Rewind
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.code === "Space") {
        e.preventDefault();
        handleTogglePlay(!isPlaying);
      } else if (e.code === "KeyJ") {
        e.preventDefault();
        handleRewind();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying, currentTime]);

  // Apply Framing to All Clips Batch Action
  const handleApplyFramingToAll = () => {
    const updated = items.map((it) => ({
      ...it,
      framing: fitMode,
    }));
    setItems(updated);
  };

  // Auto-Snap Cuts to Beats Action
  const handleAutoSnapBeats = () => {
    if (!audioBuffer || !items.length) return;
    const detected = detectBeats(audioBuffer, {
      startTime: trimStart,
      endTime: trimEnd || audioBuffer.duration,
      sensitivity: beatFilter,
    });
    const targetDuration = Math.max(0.1, (trimEnd || audioBuffer.duration) - trimStart);
    const snapped = snapImagesToBeats(
      items,
      detected.map((d) => d.time),
      targetDuration,
      { heroMultiplier: 3.0 }
    );
    setItems(snapped);
    handleRewind();
  };

  // Load Curated Aesthetic Presets
  const handleLoadPresets = () => {
    setItems(SAMPLE_IMAGES);
    setActiveItemIndex(0);
    handleRewind();
  };

  // Image Upload Handler
  const handleImageFiles = (files) => {
    if (!files || !files.length) return;
    const newItems = Array.from(files).map((file, idx) => ({
      id: `custom-${Date.now()}-${idx}`,
      url: URL.createObjectURL(file),
      name: file.name.replace(/\.[^/.]+$/, ""),
      duration: null,
      framing: fitMode,
      zoom: 1.0,
      panY: 0,
      panX: 0,
    }));
    setItems((prev) => [...prev, ...newItems]);
  };

  // Audio Upload Handler
  const handleAudioFile = async (file) => {
    if (!file) return;
    try {
      const buffer = await decodeAudioData(file);
      setAudioBuffer(buffer);
      setAudioName(file.name.replace(/\.[^/.]+$/, ""));
      setTrimStart(0);
      const endSec = Math.min(buffer.duration, 30.0);
      setTrimEnd(endSec);
      audioPlayerRef.current.loadBuffer(buffer, 0, endSec);
    } catch (err) {
      console.error("Failed to decode audio:", err);
    }
  };

  // Project Manager Handlers
  const handleCreateProject = (title) => {
    const newProj = {
      id: `proj-${Date.now()}`,
      title,
      itemCount: 0,
      duration: 15,
      updatedAt: "Just now",
    };
    const updated = [newProj, ...projects];
    setProjects(updated);
    localStorage.setItem("flashcut_saved_projects_v2", JSON.stringify(updated));
    setCurrentProjectId(newProj.id);
    setProjectTitle(title);
    setItems([]);
  };

  const handleDuplicateProject = (projId) => {
    const target = projects.find((p) => p.id === projId);
    if (!target) return;
    const dup = {
      ...target,
      id: `proj-${Date.now()}`,
      title: `${target.title} (Copy)`,
      updatedAt: "Just now",
    };
    const updated = [dup, ...projects];
    setProjects(updated);
    localStorage.setItem("flashcut_saved_projects_v2", JSON.stringify(updated));
  };

  const handleDeleteProject = (projId) => {
    const updated = projects.filter((p) => p.id !== projId);
    setProjects(updated);
    localStorage.setItem("flashcut_saved_projects_v2", JSON.stringify(updated));
    if (currentProjectId === projId && updated.length > 0) {
      setCurrentProjectId(updated[0].id);
      setProjectTitle(updated[0].title);
    }
  };

  const handleCloseTour = () => {
    setIsTourOpen(false);
    localStorage.setItem("flashcut_tour_completed_v2", "true");
  };

  const currentAspectRatio = ASPECT_RATIOS[aspectRatioKey] || ASPECT_RATIOS["9:16"];
  const activeItem = items[activeItemIndex] || null;

  return (
    <div className="flex flex-col h-screen w-screen bg-[#121214] text-white select-none overflow-hidden font-sans">
      
      {/* 1. FIGMA-STYLE STUDIO APPLICATION BAR */}
      <StudioHeader
        projectTitle={projectTitle}
        onRenameTitle={setProjectTitle}
        onOpenProjectManager={() => setIsProjectManagerOpen(true)}
        onOpenTour={() => setIsTourOpen(true)}
        onOpenExport={() => setIsExportModalOpen(true)}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onRewind={handleRewind}
        currentTime={currentTime}
        totalDuration={
          audioBuffer ? (trimEnd || audioBuffer.duration) - trimStart : items.length * globalDuration
        }
        aspectRatioKey={aspectRatioKey}
        onChangeAspectRatio={setAspectRatioKey}
        activeBeatCount={activeBeatCount}
      />

      {/* 2. MAIN WORKSPACE (Left Asset Library + Center Monitor + Right Inspector) */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* LEFT SIDEBAR: Assets & Clips */}
        <StudioSidebar
          items={items}
          setItems={setItems}
          onOpenUpload={() => imageFileInputRef.current?.click()}
          onOpenAudioUpload={() => audioFileInputRef.current?.click()}
          onLoadPresets={handleLoadPresets}
          onEditItem={(item, idx) => {
            setSelectedItemForEdit(item);
            setSelectedItemIndex(idx);
          }}
          audioName={audioName}
          audioBuffer={audioBuffer}
          onOpenProjectManager={() => setIsProjectManagerOpen(true)}
          activeItemIndex={activeItemIndex}
          onSelectItem={setActiveItemIndex}
        />

        {/* CENTER STAGE: 9:16 Cinema Monitor Viewport */}
        <StudioViewport
          items={items}
          globalDuration={globalDuration}
          aspectRatio={currentAspectRatio}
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
          onSeek={(t) => {
            setCurrentTime(t);
            if (audioPlayerRef.current) audioPlayerRef.current.seek(t);
          }}
        />

        {/* RIGHT INSPECTOR: Contextual Properties */}
        <StudioInspector
          fitMode={fitMode}
          onChangeFitMode={setFitMode}
          globalDuration={globalDuration}
          onChangeGlobalDuration={setGlobalDuration}
          onApplyFramingToAll={handleApplyFramingToAll}
          activeItem={activeItem}
          onUpdateActiveItem={(changes) => {
            if (activeItemIndex === null) return;
            const updated = [...items];
            updated[activeItemIndex] = { ...updated[activeItemIndex], ...changes };
            setItems(updated);
          }}
          onAutoSnapBeats={handleAutoSnapBeats}
          beatFilter={beatFilter}
          onChangeBeatFilter={setBeatFilter}
          audioBuffer={audioBuffer}
          activeBeatCount={activeBeatCount}
        />

      </div>

      {/* 3. MULTI-TRACK PROFESSIONAL TIMELINE */}
      <StudioTimeline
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
        setIsPlaying={setIsPlaying}
        globalDuration={globalDuration}
        onOpenAudioUpload={() => audioFileInputRef.current?.click()}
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
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.[0]) handleAudioFile(e.target.files[0]);
        }}
      />

      {/* 4. MODALS */}
      <OnboardingTourModal
        isOpen={isTourOpen}
        onClose={handleCloseTour}
      />

      <ProjectManagerModal
        isOpen={isProjectManagerOpen}
        onClose={() => setIsProjectManagerOpen(false)}
        projects={projects}
        currentProjectId={currentProjectId}
        onSelectProject={(id) => {
          const proj = projects.find((p) => p.id === id);
          if (proj) {
            setCurrentProjectId(proj.id);
            setProjectTitle(proj.title);
          }
        }}
        onCreateProject={handleCreateProject}
        onDeleteProject={handleDeleteProject}
        onDuplicateProject={handleDuplicateProject}
      />

      {selectedItemForEdit && (
        <ItemEditorModal
          item={selectedItemForEdit}
          index={selectedItemIndex}
          isOpen={Boolean(selectedItemForEdit)}
          onClose={() => setSelectedItemForEdit(null)}
          onSave={(updatedItem) => {
            const updated = [...items];
            updated[selectedItemIndex] = updatedItem;
            setItems(updated);
            setSelectedItemForEdit(null);
          }}
          globalDuration={globalDuration}
        />
      )}

      {isExportModalOpen && (
        <ExportModal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          items={items}
          globalDuration={globalDuration}
          aspectRatio={currentAspectRatio}
          fitMode={fitMode}
          transitionEffect={transitionEffect}
          audioBuffer={audioBuffer}
          trimStart={trimStart}
          trimEnd={trimEnd}
          audioPlayer={audioPlayerRef.current}
        />
      )}

    </div>
  );
}
