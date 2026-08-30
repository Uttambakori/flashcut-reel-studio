import React, { useRef, useEffect, useState, useCallback } from "react";
import { Play, Pause, Maximize2, Star, Smartphone, Layers, Eye } from "lucide-react";
import { renderFrame, getSlideAtTime, calculateTimeline } from "../utils/canvasRenderer";

export default function StudioViewport({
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
      ctx.fillStyle = "#0c0d0e";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#52525b";
      ctx.font = "bold 20px -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("NO MEDIA LOADED", canvas.width / 2, canvas.height / 2 - 10);
      ctx.fillStyle = "#3f3f46";
      ctx.font = "14px -apple-system, sans-serif";
      ctx.fillText("Click Presets or Drop Images", canvas.width / 2, canvas.height / 2 + 18);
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

  // Redraw whenever currentTime or properties change
  useEffect(() => {
    drawActiveFrame();
  }, [drawActiveFrame, currentTime, aspectRatio]);

  // Animation frame runner when pure video (no external audio clock)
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
          return 0; // Loop seamlessly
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
    <div className="flex-1 flex flex-col items-center justify-center p-4 relative overflow-hidden bg-[#0c0d0e] select-none">
      
      {/* Background Subtle Grid / Studio Floor */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(#fff 1px, transparent 1px)`,
          backgroundSize: "24px 24px",
        }}
      />

      {/* Center 9:16 Cinema Monitor Frame */}
      <div
        onClick={() => setIsPlaying(!isPlaying)}
        className="relative group cursor-pointer rounded-2xl overflow-hidden shadow-2xl border border-white/15 bg-black flex items-center justify-center transition-all"
        style={{
          aspectRatio: `${ratioFraction}`,
          height: "calc(100vh - 360px)",
          maxHeight: "560px",
          minHeight: "360px",
        }}
      >
        {/* Hardware Canvas */}
        <canvas
          ref={canvasRef}
          width={aspectRatio.width}
          height={aspectRatio.height}
          className="w-full h-full object-contain"
        />

        {/* Top-Left: Framing Mode Badge */}
        {activeSlideInfo && (
          <div className="absolute top-3 left-3 bg-black/75 backdrop-blur-md text-white text-[10px] font-mono px-2.5 py-1 rounded-full border border-white/15 flex items-center gap-1.5 pointer-events-none">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            <span className="capitalize">{activeSlideInfo.item.framing || fitMode}</span>
          </div>
        )}

        {/* Top-Right: Hero Hold Indicator */}
        {activeSlideInfo && activeSlideInfo.item.isHero && (
          <div className="absolute top-3 right-3 bg-amber-500 text-black text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full shadow-md flex items-center gap-1 pointer-events-none">
            <Star className="w-3 h-3 fill-black" />
            <span>HERO</span>
          </div>
        )}

        {/* Center: Play Overlay When Paused */}
        {!isPlaying && items.length > 0 && (
          <div className="absolute inset-0 bg-black/30 backdrop-blur-[1px] flex items-center justify-center pointer-events-none transition-opacity">
            <div className="w-14 h-14 rounded-full bg-white text-black flex items-center justify-center shadow-xl transform group-hover:scale-105 transition-transform">
              <Play className="w-6 h-6 fill-black translate-x-0.5" />
            </div>
          </div>
        )}

        {/* Bottom-Left: Frame Counter */}
        {activeSlideInfo && (
          <div className="absolute bottom-3 left-3 bg-black/75 backdrop-blur-md text-white text-[10px] px-2.5 py-1 rounded-full border border-white/15 font-mono pointer-events-none">
            <span className="text-cyan-400 font-bold">
              {String(activeSlideInfo.index + 1).padStart(2, "0")}
            </span>
            <span className="text-zinc-500"> / </span>
            <span>{String(items.length).padStart(2, "0")}</span>
          </div>
        )}

        {/* Bottom-Right: Duration of Current Clip */}
        {activeSlideInfo && (
          <div className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-md text-zinc-300 text-[10px] px-2 py-1 rounded-full border border-white/15 font-mono pointer-events-none">
            {(activeSlideInfo.item.duration || globalDuration).toFixed(2)}s
          </div>
        )}
      </div>

      {/* Monitor Bottom Sub-Bar */}
      <div className="mt-3 flex items-center gap-4 text-xs font-mono text-zinc-500">
        <span>{aspectRatio.label} ({aspectRatio.width}×{aspectRatio.height})</span>
        <span>•</span>
        <span>Space: Play / Pause</span>
      </div>

    </div>
  );
}
