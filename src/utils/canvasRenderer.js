// Canvas Rendering Engine for FlashCut Studio
// Handles aspect ratios, 60fps rendering, transition effects, and frame computation.

export const ASPECT_RATIOS = {
  "9:16": { width: 1080, height: 1920, label: "9:16 Reels / TikTok" },
  "1:1": { width: 1080, height: 1080, label: "1:1 Square Feed" },
  "4:5": { width: 1080, height: 1350, label: "4:5 Portrait Feed" },
  "16:9": { width: 1920, height: 1080, label: "16:9 Landscape" },
};

/**
 * Calculates cumulative timings for all items on the timeline.
 */
export function calculateTimeline(items, globalDuration) {
  let currentTime = 0;
  const timeline = items.map((item, index) => {
    const duration = (item.duration !== null && item.duration !== undefined && item.duration > 0)
      ? item.duration
      : globalDuration;
    const start = currentTime;
    const end = currentTime + duration;
    currentTime = end;
    return {
      index,
      item,
      duration,
      start,
      end,
    };
  });

  return {
    timeline,
    totalDuration: currentTime,
  };
}

/**
 * Returns active slide info at exact playback time (in seconds).
 */
export function getSlideAtTime(timelineData, currentTime) {
  const { timeline, totalDuration } = timelineData;
  if (!timeline.length) return null;

  // Handle looping or clamp to duration
  const loopedTime = totalDuration > 0 ? (currentTime % totalDuration) : 0;

  for (let i = 0; i < timeline.length; i++) {
    const seg = timeline[i];
    if (loopedTime >= seg.start && (loopedTime < seg.end || i === timeline.length - 1)) {
      const elapsedInSlide = loopedTime - seg.start;
      const progress = seg.duration > 0 ? Math.min(1, Math.max(0, elapsedInSlide / seg.duration)) : 0;
      const nextSeg = timeline[(i + 1) % timeline.length];
      return {
        index: i,
        segment: seg,
        item: seg.item,
        elapsedInSlide,
        slideDuration: seg.duration,
        progress,
        nextItem: nextSeg ? nextSeg.item : null,
      };
    }
  }

  const last = timeline[timeline.length - 1];
  return {
    index: timeline.length - 1,
    segment: last,
    item: last.item,
    elapsedInSlide: last.duration,
    slideDuration: last.duration,
    progress: 1,
    nextItem: timeline[0].item,
  };
}

/**
 * Draws a single frame onto a 2D canvas context.
 */
export function renderFrame(ctx, options) {
  const {
    targetWidth,
    targetHeight,
    currentImage,
    nextImage,
    fitMode = "cover", // 'cover' or 'contain'
    transitionEffect = "hard-cut", // 'hard-cut', 'white-flash', 'black-flash', 'zoom-pulse', 'dissolve'
    flashDuration = 0.08, // in seconds
    elapsedInSlide = 0,
    slideDuration = 0.2,
    progress = 0,
  } = options;

  // Clear canvas
  ctx.clearRect(0, 0, targetWidth, targetHeight);
  ctx.fillStyle = "#050608";
  ctx.fillRect(0, 0, targetWidth, targetHeight);

  if (!currentImage || !currentImage.complete || currentImage.naturalWidth === 0) {
    // Placeholder while image loads
    ctx.fillStyle = "#1e222d";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 32px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Loading Frame...", targetWidth / 2, targetHeight / 2);
    return;
  }

  // Calculate zoom factor for zoom-pulse effect
  let scaleMultiplier = 1;
  if (transitionEffect === "zoom-pulse") {
    // Subtle, punchy push-in over the cut duration
    scaleMultiplier = 1 + (0.05 * Math.sin(progress * Math.PI * 0.5));
  }

  // 1. If fit mode is 'contain', draw a blurred background first
  if (fitMode === "contain") {
    ctx.save();
    ctx.filter = "blur(30px) brightness(0.4)";
    drawImageScaled(ctx, currentImage, targetWidth, targetHeight, "cover", 1.1);
    ctx.restore();
  }

  // 2. Draw current image
  ctx.save();
  drawImageScaled(ctx, currentImage, targetWidth, targetHeight, fitMode, scaleMultiplier);
  ctx.restore();

  // 3. Handle Transitions
  // White Flash
  if (transitionEffect === "white-flash") {
    const flashTime = Math.min(flashDuration, slideDuration * 0.4);
    if (elapsedInSlide < flashTime) {
      const flashOpacity = 1 - (elapsedInSlide / flashTime);
      ctx.save();
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0, Math.min(1, flashOpacity * 0.9))})`;
      ctx.fillRect(0, 0, targetWidth, targetHeight);
      ctx.restore();
    }
  }
  // Black Strobe
  else if (transitionEffect === "black-flash") {
    const flashTime = Math.min(flashDuration, slideDuration * 0.4);
    if (elapsedInSlide < flashTime) {
      const flashOpacity = 1 - (elapsedInSlide / flashTime);
      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0, Math.min(1, flashOpacity * 0.9))})`;
      ctx.fillRect(0, 0, targetWidth, targetHeight);
      ctx.restore();
    }
  }
  // Dissolve (smooth cross-fade in the last 20% of the slide)
  else if (transitionEffect === "dissolve" && nextImage && nextImage.complete && nextImage.naturalWidth > 0) {
    const transitionWindow = 0.25; // last 25% of slide duration
    if (progress > (1 - transitionWindow) && slideDuration >= 0.25) {
      const dissolveAlpha = (progress - (1 - transitionWindow)) / transitionWindow;
      ctx.save();
      ctx.globalAlpha = Math.min(1, Math.max(0, dissolveAlpha));
      drawImageScaled(ctx, nextImage, targetWidth, targetHeight, fitMode, 1);
      ctx.restore();
    }
  }
}

/**
 * Draws an image fitted to a target canvas with 'cover' or 'contain' rules and optional scaling.
 */
function drawImageScaled(ctx, img, targetW, targetH, mode = "cover", scale = 1) {
  const imgW = img.naturalWidth;
  const imgH = img.naturalHeight;
  if (!imgW || !imgH) return;

  const hRatio = targetW / imgW;
  const vRatio = targetH / imgH;

  let ratio;
  if (mode === "contain") {
    ratio = Math.min(hRatio, vRatio);
  } else {
    // cover
    ratio = Math.max(hRatio, vRatio);
  }

  ratio *= scale;

  const renderW = imgW * ratio;
  const renderH = imgH * ratio;
  const centerShiftX = (targetW - renderW) / 2;
  const centerShiftY = (targetH - renderH) / 2;

  ctx.drawImage(img, centerShiftX, centerShiftY, renderW, renderH);
}
