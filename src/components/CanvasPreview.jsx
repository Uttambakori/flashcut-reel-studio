import React, { useRef, useEffect, useState, useCallback } from "react";
import { Play, Pause, RotateCcw, Repeat, Maximize2, Star, Zap } from "lucide-react";
import { renderFrame, getSlideAtTime, calculateTimeline } from "../utils/canvasRenderer";

export default function CanvasPreview({
  items,
  globalDuration,
  aspectRatio,
  fitMode,
  transitionEffect,
  imageElements,
  currentTime,
  setCurrentTime,
  isPlaying,
  setIsPlaying,
  activeItemIndex,
  setActiveItemIndex,
  hasAudio = false,
  onSeek = null,
}) {

  const canvasRef = useRef(null);
  const animFrameId = useRef(null);
  const lastTimestamp = useRef(null);
  const [isLooping, setIsLooping] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const timelineData = calculateTimeline(items, globalDuration);
  const totalDuration = timelineData.totalDuration;

  // Active slide details at current playback position
  const activeSlideInfo = getSlideAtTime(timelineData, currentTime);

  // Synchronize activeItemIndex with current playback
  useEffect(() => {
    if (activeSlideInfo && activeSlideInfo.index !== activeItemIndex) {
      setActiveItemIndex(activeSlideInfo.index);
    }
  }, [activeSlideInfo?.index]);

  // Main 60fps render loop
  const drawActiveFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (!activeSlideInfo) {
      // Empty state
      ctx.fillStyle = "#090a0f";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#475569";
      ctx.font = "16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Upload images to preview reel", canvas.width / 2, canvas.height / 2);
      return;
    }

    const currentImgEl = imageElements.get(activeSlideInfo.item.id);
    const nextImgEl = activeSlideInfo.nextItem
      ? imageElements.get(activeSlideInfo.nextItem.id)
      : null;

    renderFrame(ctx, {
      targetWidth: canvas.width,
      targetHeight: canvas.height,
      currentImage: currentImgEl,
      nextImage: nextImgEl,
      fitMode,
      transitionEffect,
      elapsedInSlide: activeSlideInfo.elapsedInSlide,
      slideDuration: activeSlideInfo.slideDuration,
      progress: activeSlideInfo.progress,
      currentItem: activeSlideInfo.item,
      nextItem: activeSlideInfo.nextItem,
    });
  }, [activeSlideInfo, imageElements, fitMode, transitionEffect]);

  // Redraw whenever currentTime or properties change
  useEffect(() => {
    drawActiveFrame();
  }, [drawActiveFrame, currentTime, aspectRatio]);

  // Animation frame runner for playback when pure video (no external audio clock)
  useEffect(() => {
    if (!isPlaying || totalDuration <= 0 || hasAudio) {
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
      lastTimestamp.current = null;
      return;
    }

    const loop = (timestamp) => {
      if (lastTimestamp.current === null) {
        lastTimestamp.current = timestamp;
      }
      const deltaSeconds = ((timestamp - lastTimestamp.current) / 1000) * playbackSpeed;
      lastTimestamp.current = timestamp;

      setCurrentTime((prev) => {
        let next = prev + deltaSeconds;
        if (next >= totalDuration) {
          if (isLooping) {
            next = next % totalDuration;
          } else {
            setIsPlaying(false);
            return totalDuration;
          }
        }
        return next;
      });

      animFrameId.current = requestAnimationFrame(loop);
    };

    animFrameId.current = requestAnimationFrame(loop);

    return () => {
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, [isPlaying, totalDuration, isLooping, playbackSpeed, hasAudio, setCurrentTime, setIsPlaying]);

  // Spacebar toggle play/pause
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === "Space" && e.target.tagName !== "INPUT" && e.target.tagName !== "TEXTAREA") {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setIsPlaying]);

  const handleSeek = (e) => {
    const newTime = parseFloat(e.target.value);
    setCurrentTime(newTime);
    if (onSeek) onSeek(newTime);
  };

  const handleRestart = () => {
    setCurrentTime(0);
    if (onSeek) onSeek(0);
    setIsPlaying(true);
  };


  // Determine aspect-ratio style for container
  const ratioFraction = aspectRatio.width / aspectRatio.height;

  return (
    <div className="flex flex-col items-center justify-center w-full">
      {/* Cinema / Device Monitor Container */}
      <div className="relative bg-[var(--bg-card)] rounded-3xl p-3.5 border border-[var(--border-subtle)] shadow-lg max-w-[340px] sm:max-w-[380px] w-full flex flex-col items-center group overflow-hidden transition-colors">
        {/* Top Notch Pill */}
        <div className="w-20 h-3 bg-[var(--bg-biscuit)] rounded-full mb-3 flex items-center justify-center border border-[var(--border-subtle)]">
          <div className="w-2 h-2 rounded-full bg-[var(--border-strong)]" />
        </div>

        {/* Video Canvas Viewport */}
        <div
          onClick={() => setIsPlaying(!isPlaying)}
          className="relative w-full rounded-2xl overflow-hidden bg-black cursor-pointer select-none flex items-center justify-center border border-black/40 shadow-inner"
          style={{
            aspectRatio: `${ratioFraction}`,
            maxHeight: "520px",
          }}
        >
          <canvas
            ref={canvasRef}
            width={aspectRatio.width}
            height={aspectRatio.height}
            className="w-full h-full object-contain"
          />

          {/* Overlay: Hero Frame Indicator */}
          {activeSlideInfo && activeSlideInfo.item.isHero && (
            <div className="absolute top-3 left-3 bg-[var(--accent-coral)] text-white text-[10px] font-mono font-bold px-3 py-1 rounded-full shadow-md flex items-center gap-1 pointer-events-none">
              <Star className="w-3 h-3 fill-white" />
              <span>Hero Hold ({(activeSlideInfo.item.duration || globalDuration * 3).toFixed(2)}s)</span>
            </div>
          )}

          {/* Overlay: Fast cut strobe indicator */}
          {activeSlideInfo && !activeSlideInfo.item.isHero && (
            <div className="absolute top-3 right-3 bg-black/70 backdrop-blur-md text-white text-[10px] font-mono font-medium px-2.5 py-0.5 rounded-full border border-white/15 flex items-center gap-1 pointer-events-none">
              <span className="text-[var(--accent-coral)]">●</span>
              <span>{(activeSlideInfo.item.duration || globalDuration).toFixed(2)}s Cut</span>
            </div>
          )}

          {/* Play Icon Overlay when paused */}
          {!isPlaying && items.length > 0 && (
            <div className="absolute inset-0 bg-black/35 backdrop-blur-[1px] flex items-center justify-center transition-opacity">
              <div className="w-14 h-14 rounded-full bg-white text-black flex items-center justify-center shadow-xl transform hover:scale-105 transition-transform">
                <Play className="w-6 h-6 fill-black translate-x-0.5" />
              </div>
            </div>
          )}

          {/* Frame Index Overlay */}
          {activeSlideInfo && (
            <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-md text-white text-[11px] px-2.5 py-0.5 rounded-full border border-white/15 font-mono pointer-events-none">
              <span className="text-[var(--accent-coral)] font-bold">{String(activeSlideInfo.index + 1).padStart(2, "0")}</span> / {String(items.length).padStart(2, "0")}
            </div>
          )}
        </div>

        {/* Timeline Scrubber Bar */}
        <div className="w-full mt-3 px-1">
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-secondary)] mb-1">
            <span className="text-[var(--text-primary)] font-bold">{currentTime.toFixed(2)}s</span>
            <span>{totalDuration.toFixed(2)}s</span>
          </div>

          <div className="relative flex items-center w-full">
            <input
              type="range"
              min="0"
              max={totalDuration || 1}
              step="0.01"
              value={currentTime}
              onChange={handleSeek}
              disabled={items.length === 0}
              className="w-full h-2 bg-[var(--bg-biscuit)] rounded-full appearance-none cursor-pointer accent-[var(--accent-coral)] focus:outline-none"
            />
          </div>
        </div>

        {/* Transport Controls (Pill Buttons) */}
        <div className="w-full mt-2.5 flex items-center justify-between px-1 text-xs">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              disabled={items.length === 0}
              className="pill-btn-primary !py-1.5 !px-4 flex items-center gap-1.5 disabled:opacity-30 disabled:cursor-not-allowed"
              title="Play / Pause (Space)"
            >
              {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current translate-x-0.5" />}
              <span>{isPlaying ? "Pause" : "Play"}</span>
            </button>

            <button
              onClick={handleRestart}
              disabled={items.length === 0}
              className="p-2 rounded-full bg-[var(--bg-biscuit)] hover:bg-[var(--bg-biscuit-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] transition-colors cursor-pointer disabled:opacity-30"
              title="Restart from beginning"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsLooping(!isLooping)}
              className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-all cursor-pointer flex items-center gap-1 ${
                isLooping
                  ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] border-transparent font-semibold shadow-sm"
                  : "bg-[var(--bg-biscuit)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]"
              }`}
              title="Toggle Loop Playback"
            >
              <Repeat className="w-3 h-3" />
              <span>Loop</span>
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}

