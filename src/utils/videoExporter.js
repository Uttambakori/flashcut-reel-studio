import { Muxer, ArrayBufferTarget } from "mp4-muxer";
import { calculateTimeline, renderFrame, getSlideAtTime } from "./canvasRenderer";
import { getAudioContext } from "./audioEngine";

/**
 * Exports reel to an MP4 or WebM video blob.
 * @param {Object} config
 * @param {Array} config.items - Timeline images
 * @param {number} config.globalDuration - Default cut duration in seconds
 * @param {Object} config.aspectRatio - { width, height }
 * @param {string} config.fitMode - 'cover' or 'contain'
 * @param {string} config.transitionEffect - 'hard-cut', 'white-flash', etc.
 * @param {number} config.fps - 30 or 60
 * @param {Map<string, HTMLImageElement>} config.imageElements - Loaded HTMLImage elements
 * @param {AudioBuffer|null} config.audioBuffer - Optional audio soundtrack
 * @param {number} config.trimStart - Audio start offset
 * @param {Function} config.onProgress - (progress: number, currentFrame: number, totalFrames: number) => void
 * @returns {Promise<{ blob: Blob, url: string, filename: string, duration: number }>}
 */
export async function exportVideo(config) {
  const {
    items,
    globalDuration,
    aspectRatio,
    fitMode,
    transitionEffect,
    fps = 30,
    imageElements,
    audioBuffer = null,
    trimStart = 0,
    onProgress = () => {},
  } = config;

  const timelineData = calculateTimeline(items, globalDuration);
  const totalDuration = timelineData.totalDuration;

  if (totalDuration <= 0 || items.length === 0) {
    throw new Error("No images to export.");
  }

  // Ensure width and height are even numbers (H.264 requirement)
  const width = Math.floor(aspectRatio.width / 2) * 2;
  const height = Math.floor(aspectRatio.height / 2) * 2;
  const totalFrames = Math.max(1, Math.round(totalDuration * fps));

  // Create offscreen rendering canvas
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });

  // When audio is included, use MediaRecorder to mix canvas stream with audio track
  if (audioBuffer) {
    return await exportWithMediaRecorder({
      canvas,
      ctx,
      width,
      height,
      fps,
      totalFrames,
      totalDuration,
      timelineData,
      imageElements,
      fitMode,
      transitionEffect,
      audioBuffer,
      trimStart,
      onProgress,
    });
  }

  // Test if WebCodecs VideoEncoder + mp4-muxer is supported for pure video
  const supportsWebCodecs = typeof window !== "undefined" && "VideoEncoder" in window;

  if (supportsWebCodecs) {
    try {
      return await exportWithWebCodecs({
        canvas,
        ctx,
        width,
        height,

        fps,
        totalFrames,
        totalDuration,
        timelineData,
        imageElements,
        fitMode,
        transitionEffect,
        onProgress,
      });
    } catch (err) {
      console.warn("WebCodecs export encountered an error, falling back to MediaRecorder:", err);
      // Fallback below
    }
  }

  // Fallback: Canvas MediaRecorder
  return await exportWithMediaRecorder({
    canvas,
    ctx,
    width,
    height,
    fps,
    totalFrames,
    totalDuration,
    timelineData,
    imageElements,
    fitMode,
    transitionEffect,
    onProgress,
  });
}

/**
 * Offline frame-by-frame rendering with WebCodecs and mp4-muxer.
 * Renders significantly faster than real-time.
 */
async function exportWithWebCodecs({
  canvas,
  ctx,
  width,
  height,
  fps,
  totalFrames,
  totalDuration,
  timelineData,
  imageElements,
  fitMode,
  transitionEffect,
  onProgress,
}) {
  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: {
      codec: "avc",
      width,
      height,
    },
    fastStart: "in-memory",
    firstTimestampBehavior: "offset",
  });

  // Pick H.264 profile
  // Level 5.1 Main profile supports 1080x1920 up to 60fps
  let codecString = "avc1.4d0033"; // Main Profile Level 5.1
  const configCandidate = {
    codec: codecString,
    width,
    height,
    bitrate: width >= 1080 ? 12_000_000 : 6_000_000,
    framerate: fps,
  };

  try {
    const support = await VideoEncoder.isConfigSupported(configCandidate);
    if (!support.supported) {
      // Try baseline profile
      codecString = "avc1.420033";
      configCandidate.codec = codecString;
    }
  } catch (e) {
    // Keep candidate
  }

  let videoEncoderError = null;
  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => {
      console.error("VideoEncoder error:", e);
      videoEncoderError = e;
    },
  });

  videoEncoder.configure(configCandidate);

  const frameIntervalSec = 1 / fps;
  const frameIntervalMicros = Math.round(1_000_000 / fps);

  for (let frameIndex = 0; frameIndex < totalFrames; frameIndex++) {
    if (videoEncoderError) {
      throw videoEncoderError;
    }

    const currentTime = frameIndex * frameIntervalSec;
    const slideInfo = getSlideAtTime(timelineData, currentTime);

    if (slideInfo) {
      const currentImgEl = imageElements ? imageElements.get(slideInfo.item.id) : null;
      const nextImgEl = slideInfo.nextItem && imageElements ? imageElements.get(slideInfo.nextItem.id) : null;

      renderFrame(ctx, {
        targetWidth: width,
        targetHeight: height,
        currentImage: currentImgEl,
        nextImage: nextImgEl,
        fitMode,
        transitionEffect,
        elapsedInSlide: slideInfo.elapsedInSlide,
        slideDuration: slideInfo.slideDuration,
        progress: slideInfo.progress,
        currentItem: slideInfo.item,
        nextItem: slideInfo.nextItem,
      });
    }

    const timestampMicros = frameIndex * frameIntervalMicros;
    const videoFrame = new VideoFrame(canvas, {
      timestamp: timestampMicros,
      duration: frameIntervalMicros,
    });

    const isKeyframe = frameIndex % Math.round(fps * 2) === 0;
    videoEncoder.encode(videoFrame, { keyFrame: isKeyframe });
    videoFrame.close();

    // Prevent encoder queue from overflowing
    if (videoEncoder.encodeQueueSize > 15) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    if (frameIndex % 3 === 0 || frameIndex === totalFrames - 1) {
      onProgress(Math.round(((frameIndex + 1) / totalFrames) * 100), frameIndex + 1, totalFrames);
      // Yield to main thread for UI responsiveness
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  await videoEncoder.flush();
  videoEncoder.close();
  muxer.finalize();

  const buffer = muxer.target.buffer;
  const blob = new Blob([buffer], { type: "video/mp4" });
  const url = URL.createObjectURL(blob);
  const filename = `FlashCut_Reel_${Date.now()}.mp4`;

  return {
    blob,
    url,
    filename,
    duration: totalDuration,
  };
}

/**
 * MediaRecorder export with optional audio track mixing.
 */
async function exportWithMediaRecorder({
  canvas,
  ctx,
  width,
  height,
  fps,
  totalFrames,
  totalDuration,
  timelineData,
  imageElements,
  fitMode,
  transitionEffect,
  audioBuffer = null,
  trimStart = 0,
  onProgress,
}) {
  return new Promise((resolve, reject) => {
    try {
      const canvasStream = canvas.captureStream(fps);
      const tracks = [...canvasStream.getVideoTracks()];

      let audioSource = null;
      let audioDest = null;

      if (audioBuffer) {
        if (audioBuffer.isHtmlAudio && audioBuffer.element) {
          const el = audioBuffer.element;
          let audioTrack = null;
          if (typeof el.captureStream === "function") {
            audioTrack = el.captureStream().getAudioTracks()[0];
          } else if (typeof el.mozCaptureStream === "function") {
            audioTrack = el.mozCaptureStream().getAudioTracks()[0];
          }
          if (audioTrack) {
            tracks.push(audioTrack);
          }
        } else if (audioBuffer.duration) {
          const audioCtx = getAudioContext();
          audioDest = audioCtx.createMediaStreamDestination();
          audioSource = audioCtx.createBufferSource();
          audioSource.buffer = audioBuffer;
          audioSource.connect(audioDest);
          const audioTrack = audioDest.stream.getAudioTracks()[0];
          if (audioTrack) {
            tracks.push(audioTrack);
          }
        }
      }

      const stream = new MediaStream(tracks);

      let mimeType = "video/webm;codecs=vp9";
      if (MediaRecorder.isTypeSupported("video/mp4")) {
        mimeType = "video/mp4";
      } else if (MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")) {
        mimeType = "video/webm;codecs=vp8,opus";
      } else if (MediaRecorder.isTypeSupported("video/webm")) {
        mimeType = "video/webm";
      }

      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 8_000_000,
      });

      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = () => {
        if (audioBuffer && audioBuffer.isHtmlAudio && audioBuffer.element) {
          audioBuffer.element.pause();
        }
        if (audioSource) {
          try {
            audioSource.stop();
            audioSource.disconnect();
          } catch (e) {}
        }

        const isMp4 = mimeType.includes("mp4");
        const extension = isMp4 ? "mp4" : "webm";
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const filename = `FlashCut_Reel_${Date.now()}.${extension}`;
        resolve({ blob, url, filename, duration: totalDuration });
      };

      recorder.onerror = (e) => reject(e);
      recorder.start();

      if (audioBuffer && audioBuffer.isHtmlAudio && audioBuffer.element) {
        audioBuffer.element.currentTime = trimStart;
        audioBuffer.element.play().catch(() => {});
      } else if (audioSource) {
        audioSource.start(0, trimStart, totalDuration);
      }


      let currentFrame = 0;
      const frameInterval = 1000 / fps;

      const renderNext = () => {
        if (currentFrame >= totalFrames) {
          recorder.stop();
          return;
        }

        const currentTime = currentFrame / fps;
        const slideInfo = getSlideAtTime(timelineData, currentTime);

        if (slideInfo) {
          const currentImgEl = imageElements ? imageElements.get(slideInfo.item.id) : null;
          const nextImgEl = slideInfo.nextItem && imageElements ? imageElements.get(slideInfo.nextItem.id) : null;

          renderFrame(ctx, {
            targetWidth: width,
            targetHeight: height,
            currentImage: currentImgEl,
            nextImage: nextImgEl,
            fitMode,
            transitionEffect,
            elapsedInSlide: slideInfo.elapsedInSlide,
            slideDuration: slideInfo.slideDuration,
            progress: slideInfo.progress,
            currentItem: slideInfo.item,
            nextItem: slideInfo.nextItem,
          });
        }

        currentFrame++;
        onProgress(Math.round((currentFrame / totalFrames) * 100), currentFrame, totalFrames);

        setTimeout(renderNext, frameInterval);
      };

      renderNext();
    } catch (err) {
      reject(err);
    }
  });
}

