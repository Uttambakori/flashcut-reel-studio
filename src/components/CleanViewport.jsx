import React, { useRef, useEffect, useCallback } from "react";
import { Play, Pause, Smartphone, Square, Monitor, Sparkles } from "lucide-react";
import { renderFrame, getSlideAtTime, calculateTimeline } from "../utils/canvasRenderer";

export default function CleanViewport({
  items,
  globalDuration,
  aspectRatio,
  aspectRatioKey,
  onChangeAspectRatio,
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
}) {
  const canvasRef = useRef(null);
  const animFrameId = useRef(null);
  const lastTimestamp = useRef(null);

  const timelineData = calculateTimeline(items, globalDuration);
  const totalDuration = timelineData.totalDuration;

  // Active slide details at current playback position
  const activeSlideInfo = getSlideAtTime(timelineData, currentTime);

  // Synchronize activeItemIndex with current playback
  useEffect(() => {
    if (activeSlideInfo && activeSlideInfo.index !== activeItemIndex) {
      setActiveItemIndex(activeSlideInfo.index);
    }
  }, [activeSlideInfo?.index, activeItemIndex, setActiveItemIndex]);

  // Main 60fps render loop
  const drawActiveFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (!activeSlideInfo) {
      // Empty state
      ctx.fillStyle = "#18181b";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#a1a1aa";
      ctx.font = "bold 22px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("No Photos Loaded", canvas.width / 2, canvas.height / 2 - 10);
      ctx.fillStyle = "#71717a";
      ctx.font = "14px sans-serif";
      ctx.fillText("Click Presets or Add Photos", canvas.width / 2, canvas.height / 2 + 18);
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
      fitMode: activeSlideInfo.item.framing || fitMode,
      transitionEffect,
      elapsedInSlide: activeSlideInfo.elapsedInSlide,
      slideDuration: activeSlideInfo.slideDuration,
      progress: activeSlideInfo.progress,
      currentItem: activeSlideInfo.item,
      nextItem: activeSlideInfo.nextItem,
    });
  }, [activeSlideInfo, imageElements, fitMode, transitionEffect]);

  // Redraw on time update or ratio changes
  useEffect(() => {
    drawActiveFrame();
  }, [drawActiveFrame, currentTime, aspectRatio]);

  // RAF loop when playing video without external audio clock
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
      const deltaSeconds = (timestamp - lastTimestamp.current) / 1000;
      lastTimestamp.current = timestamp;

      setCurrentTime((prev) => {
        const nextTime = prev + deltaSeconds;
        if (nextTime >= totalDuration) {
          return 0; // seamless loop
        }
        return nextTime;
      });

      animFrameId.current = requestAnimationFrame(loop);
    };

    animFrameId.current = requestAnimationFrame(loop);

    return () => {
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, [isPlaying, totalDuration, hasAudio, setCurrentTime]);

  const ratioFraction = aspectRatio.width / aspectRatio.height;

  return (
    <div className="flex flex-col items-center justify-center p-2 sm:p-4 select-none">
      
      {/* 9:16 Phone Monitor Card */}
      <div
        onClick={() => setIsPlaying(!isPlaying)}
        className="relative group cursor-pointer rounded-3xl overflow-hidden shadow-xl border border-[var(--border-subtle)] bg-black flex items-center justify-center transition-transform active:scale-[0.99]"
        style={{
          aspectRatio: `${ratioFraction}`,
          height: "calc(100vh - 350px)",
          maxHeight: "520px",
          minHeight: "360px",
        }}
      >
        {/* Canvas Engine */}
        <canvas
          ref={canvasRef}
          width={aspectRatio.width}
          height={aspectRatio.height}
          className="w-full h-full object-contain"
        />

        {/* Top-Left Framing Tag */}
        {activeSlideInfo && (
          <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md text-white text-[10px] font-mono px-3 py-1 rounded-full border border-white/10 flex items-center gap-1.5 pointer-events-none">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-coral)]" />
            <span className="capitalize">{activeSlideInfo.item.framing || fitMode}</span>
          </div>
        )}

        {/* Center Play Overlay when paused */}
        {!isPlaying && items.length > 0 && (
          <div className="absolute inset-0 bg-black/25 backdrop-blur-[1px] flex items-center justify-center pointer-events-none transition-opacity">
            <div className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center shadow-lg transform group-hover:scale-105 transition-transform">
              <Play className="w-5 h-5 fill-black translate-x-0.5" />
            </div>
          </div>
        )}

        {/* Bottom Index Badge */}
        {activeSlideInfo && (
          <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-md text-white text-[10px] px-2.5 py-0.5 rounded-full border border-white/10 font-mono pointer-events-none">
            <span className="text-[var(--accent-coral)] font-bold">
              {String(activeSlideInfo.index + 1).padStart(2, "0")}
            </span>
            <span className="opacity-50"> / </span>
            <span>{String(items.length).padStart(2, "0")}</span>
          </div>
        )}

        {/* Clip Duration Pill */}
        {activeSlideInfo && (
          <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-md text-white text-[10px] px-2.5 py-0.5 rounded-full border border-white/10 font-mono pointer-events-none">
            {(activeSlideInfo.item.duration || globalDuration).toFixed(2)}s
          </div>
        )}
      </div>

      {/* Aspect Ratio Pills (Segmented from Image 2) */}
      <div className="mt-3 flex items-center bg-[var(--bg-biscuit)] p-0.5 rounded-full border border-[var(--border-subtle)]">
        <button
          onClick={() => onChangeAspectRatio("9:16")}
          className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
            aspectRatioKey === "9:16"
              ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
          title="9:16 Instagram Reel / TikTok"
        >
          <Smartphone className="w-3 h-3" />
          <span>9:16</span>
        </button>

        <button
          onClick={() => onChangeAspectRatio("1:1")}
          className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
            aspectRatioKey === "1:1"
              ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
          title="1:1 Square Feed"
        >
          <Square className="w-3 h-3" />
          <span>1:1</span>
        </button>

        <button
          onClick={() => onChangeAspectRatio("16:9")}
          className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
            aspectRatioKey === "16:9"
              ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
          title="16:9 Widescreen"
        >
          <Monitor className="w-3 h-3" />
          <span>16:9</span>
        </button>
      </div>

    </div>
  );
}
