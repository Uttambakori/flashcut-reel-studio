/**
 * Canvas Video Renderer for FlashCut Pro
 * Handles frame-by-frame rendering, transitions, aspect ratios,
 * and advanced framing modes (Ambient Blur, Cinematic 3-Stack, Pan & Zoom, Rotation)
 * specifically optimized for wide/panoramic Midjourney images in 9:16 vertical reels.
 */

export const ASPECT_RATIOS = {
  "9:16": { width: 1080, height: 1920, label: "9:16 (Instagram Reel / TikTok / Shorts)" },
  "1:1": { width: 1080, height: 1080, label: "1:1 (Square Post)" },
  "16:9": { width: 1920, height: 1080, label: "16:9 (YouTube Landscape)" },
};

/**
 * Calculates start and end timestamps for each item in the timeline.
 */
export function calculateTimeline(items, globalDuration = 0.2) {
  if (!items || items.length === 0) {
    return {
      timeline: [],
      totalDuration: 0,
    };
  }

  let currentTime = 0;
  const timeline = items.map((item, index) => {
    const duration = item.duration || globalDuration;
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
 * Supports:
 * - 'ambient-blur': Fills vertical 9:16 space with blurred ambient background of the image
 * - 'triple-stack': Stacks wide image 3 times vertically for cinematic TikTok/Reel split aesthetic
 * - 'cover': Scales to fill screen
 * - 'contain': Letterbox with matte background
 * - Custom per-image transforms: panX, panY, zoom, rotation
 */
export function renderFrame(ctx, options) {
  const {
    targetWidth,
    targetHeight,
    currentImage,
    nextImage,
    fitMode = "ambient-blur", // 'ambient-blur', 'triple-stack', 'cover', 'contain'
    transitionEffect = "hard-cut", // 'hard-cut', 'white-flash', 'black-flash', 'zoom-pulse', 'dissolve'
    flashDuration = 0.08,
    elapsedInSlide = 0,
    slideDuration = 0.2,
    progress = 0,
    currentItem = null,
    nextItem = null,
  } = options;

  // Clear canvas
  ctx.clearRect(0, 0, targetWidth, targetHeight);
  ctx.fillStyle = "#0c0c0e";
  ctx.fillRect(0, 0, targetWidth, targetHeight);

  if (!currentImage || !currentImage.complete || currentImage.naturalWidth === 0) {
    ctx.fillStyle = "#1e222d";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 28px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Loading Frame...", targetWidth / 2, targetHeight / 2);
    return;
  }

  // Calculate zoom factor for punchy zoom-pulse effect on clip entrance
  let scaleMultiplier = 1;
  let panXOffset = 0;
  if (transitionEffect === "zoom-pulse") {
    const punchDuration = Math.min(0.14, slideDuration * 0.5);
    if (elapsedInSlide < punchDuration) {
      const punchFactor = 1 - (elapsedInSlide / punchDuration);
      scaleMultiplier = 1 + (0.18 * punchFactor);
    }
  } else if (transitionEffect === "whip") {
    const whipDuration = Math.min(0.10, slideDuration * 0.5);
    if (elapsedInSlide < whipDuration) {
      const whipFactor = 1 - (elapsedInSlide / whipDuration);
      panXOffset = -whipFactor * 30; // 30% whip offset
    }
  }

  // Determine effective framing mode (per-item override or global)
  const effectiveMode = currentItem?.fitMode || fitMode || "ambient-blur";
  const itemPanX = currentItem?.panX || 0; // -100 to 100
  const itemPanY = currentItem?.panY || 0; // -100 to 100
  const itemZoom = currentItem?.zoom || 1.0; // 0.5 to 3.0
  const itemRotation = currentItem?.rotation || 0; // 0, 90, 180, 270

  // 1. Draw Background & Image according to framing mode
  drawFramedImage(ctx, currentImage, targetWidth, targetHeight, {
    mode: effectiveMode,
    scale: scaleMultiplier * itemZoom,
    panX: itemPanX + panXOffset,
    panY: itemPanY,
    rotation: itemRotation,
  });

  // 2. Transitions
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
  // Dissolve
  else if (transitionEffect === "dissolve" && nextImage && nextImage.complete && nextImage.naturalWidth > 0) {
    const transitionWindow = 0.25;
    if (progress > (1 - transitionWindow) && slideDuration >= 0.25) {
      const dissolveAlpha = (progress - (1 - transitionWindow)) / transitionWindow;
      const nextEffectiveMode = nextItem?.fitMode || fitMode || "ambient-blur";
      ctx.save();
      ctx.globalAlpha = Math.min(1, Math.max(0, dissolveAlpha));
      drawFramedImage(ctx, nextImage, targetWidth, targetHeight, {
        mode: nextEffectiveMode,
        scale: 1,
        panX: nextItem?.panX || 0,
        panY: nextItem?.panY || 0,
        rotation: nextItem?.rotation || 0,
      });
      ctx.restore();
    }
  }
}

/**
 * Renders an image onto the canvas based on framing rules:
 * - 'ambient-blur': Fills vertical space with blurred ambient background
 * - 'triple-stack': Stacks wide image 3 times vertically
 * - 'cover': Zooms to fill
 * - 'contain': Letterbox with clean black/matte borders
 */
function drawFramedImage(ctx, img, targetW, targetH, options = {}) {
  const {
    mode = "ambient-blur",
    scale = 1.0,
    panX = 0, // percentage -100 to 100
    panY = 0, // percentage -100 to 100
    rotation = 0, // degrees
  } = options;

  const imgW = img.naturalWidth;
  const imgH = img.naturalHeight;
  if (!imgW || !imgH) return;

  // MODE 1: TRIPLE-STACK (Viral split-screen for wide 4:1 or 16:9 images)
  if (mode === "triple-stack") {
    // Calculate proportional height for full width
    const stripH = targetW * (imgH / imgW);
    const spacing = 16;
    const totalContentH = stripH * 3 + spacing * 2;
    const startY = (targetH - totalContentH) / 2;

    // Draw dark blurred ambient background behind stacks
    ctx.save();
    ctx.filter = "blur(35px) brightness(0.35)";
    ctx.drawImage(img, -targetW * 0.2, -targetH * 0.2, targetW * 1.4, targetH * 1.4);
    ctx.restore();

    // Draw 3 horizontal strips stacked vertically
    for (let i = 0; i < 3; i++) {
      const y = startY + i * (stripH + spacing);
      ctx.save();
      // Drop shadow for each strip
      ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 6;
      ctx.drawImage(img, 0, y, targetW, stripH);
      ctx.restore();
    }
    return;
  }

  // MODE 2: AMBIENT BLUR (Blurred backdrop + centered crisp image)
  if (mode === "ambient-blur" || mode === "contain-blur") {
    // 1. Draw stretched, heavily blurred ambient background
    ctx.save();
    ctx.filter = "blur(40px) brightness(0.42) saturate(1.2)";
    const bgScale = 1.25;
    const bgW = targetW * bgScale;
    const bgH = targetH * bgScale;
    const bgX = (targetW - bgW) / 2;
    const bgY = (targetH - bgH) / 2;
    ctx.drawImage(img, bgX, bgY, bgW, bgH);
    ctx.restore();

    // 2. Draw crisp centered image with realistic drop shadow
    const hRatio = targetW / imgW;
    const vRatio = targetH / imgH;
    const ratio = Math.min(hRatio, vRatio) * scale;
    const renderW = imgW * ratio;
    const renderH = imgH * ratio;

    const offsetX = (panX / 100) * (targetW * 0.35);
    const offsetY = (panY / 100) * (targetH * 0.35);
    const posX = (targetW - renderW) / 2 + offsetX;
    const posY = (targetH - renderH) / 2 + offsetY;

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 8;

    if (rotation !== 0) {
      ctx.translate(targetW / 2 + offsetX, targetH / 2 + offsetY);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(img, -renderW / 2, -renderH / 2, renderW, renderH);
    } else {
      ctx.drawImage(img, posX, posY, renderW, renderH);
    }
    ctx.restore();
    return;
  }

  // MODE 3: COVER (Full screen zoom-to-fill with pan support)
  if (mode === "cover") {
    const hRatio = targetW / imgW;
    const vRatio = targetH / imgH;
    const ratio = Math.max(hRatio, vRatio) * scale;
    const renderW = imgW * ratio;
    const renderH = imgH * ratio;

    const extraW = Math.max(0, renderW - targetW);
    const extraH = Math.max(0, renderH - targetH);
    const offsetX = (panX / 100) * (extraW / 2);
    const offsetY = (panY / 100) * (extraH / 2);

    const posX = (targetW - renderW) / 2 + offsetX;
    const posY = (targetH - renderH) / 2 + offsetY;

    ctx.save();
    if (rotation !== 0) {
      ctx.translate(targetW / 2, targetH / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(img, -renderW / 2, -renderH / 2, renderW, renderH);
    } else {
      ctx.drawImage(img, posX, posY, renderW, renderH);
    }
    ctx.restore();
    return;
  }

  // MODE 4: CONTAIN (Clean Letterbox with studio matte background)
  const hRatio = targetW / imgW;
  const vRatio = targetH / imgH;
  const ratio = Math.min(hRatio, vRatio) * scale;
  const renderW = imgW * ratio;
  const renderH = imgH * ratio;

  const offsetX = (panX / 100) * (targetW * 0.3);
  const offsetY = (panY / 100) * (targetH * 0.3);
  const posX = (targetW - renderW) / 2 + offsetX;
  const posY = (targetH - renderH) / 2 + offsetY;

  ctx.save();
  if (rotation !== 0) {
    ctx.translate(targetW / 2 + offsetX, targetH / 2 + offsetY);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.drawImage(img, -renderW / 2, -renderH / 2, renderW, renderH);
  } else {
    ctx.drawImage(img, posX, posY, renderW, renderH);
  }
  ctx.restore();
}
