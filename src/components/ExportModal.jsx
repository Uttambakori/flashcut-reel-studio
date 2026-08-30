import React, { useState } from "react";
import { X, Download, CheckCircle2, AlertCircle, Loader2, ArrowRight } from "lucide-react";
import confetti from "canvas-confetti";
import { exportVideo } from "../utils/videoExporter";
import { ASPECT_RATIOS } from "../utils/canvasRenderer";

export default function ExportModal({
  isOpen,
  onClose,
  items,
  globalDuration,
  aspectRatioKey,
  fitMode,
  transitionEffect,
  imageElements,
  audioBuffer = null,
  trimStart = 0,
  audioName = null,
}) {
  const [resolutionScale, setResolutionScale] = useState(1.0); // 1.0 = 1080p, 0.66 = 720p
  const [fps, setFps] = useState(30);
  const [includeAudio, setIncludeAudio] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [frameStats, setFrameStats] = useState({ current: 0, total: 0 });
  const [exportedResult, setExportedResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  if (!isOpen) return null;

  const baseAspect = ASPECT_RATIOS[aspectRatioKey];
  const exportWidth = Math.round((baseAspect.width * resolutionScale) / 2) * 2;
  const exportHeight = Math.round((baseAspect.height * resolutionScale) / 2) * 2;

  const handleStartExport = async () => {
    setIsExporting(true);
    setProgress(0);
    setErrorMsg(null);
    setExportedResult(null);

    try {
      const result = await exportVideo({
        items,
        globalDuration,
        aspectRatio: { width: exportWidth, height: exportHeight },
        fitMode,
        transitionEffect,
        fps,
        imageElements,
        audioBuffer: includeAudio && audioBuffer ? audioBuffer : null,
        trimStart: trimStart || 0,
        onProgress: (pct, current, total) => {
          setProgress(pct);
          setFrameStats({ current, total });
        },
      });

      setExportedResult(result);
      setIsExporting(false);

      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.6 },
      });
    } catch (err) {
      console.error("Export error:", err);
      setErrorMsg(err.message || "Export failed. Please check browser console.");
      setIsExporting(false);
    }
  };

  const handleDownload = () => {
    if (!exportedResult) return;
    const a = document.createElement("a");
    a.href = exportedResult.url;
    a.download = exportedResult.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn font-sans">
      <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl flex flex-col transition-colors">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-biscuit)]">
          <div>
            <h3 className="text-base font-normal text-[var(--text-primary)] font-display tracking-tight">
              Export Reel Video (MP4)
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Direct high-resolution video render with synchronized soundtrack
            </p>
          </div>
          {!isExporting && (
            <button
              onClick={onClose}
              className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 text-xs">
          {!exportedResult ? (
            <>
              <div className="space-y-4">
                {/* Resolution */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider block">
                    Output Resolution
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { scale: 1.0, label: "1080P", desc: `${baseAspect.width}×${baseAspect.height}` },
                      { scale: 0.66, label: "720P", desc: `${Math.round(baseAspect.width * 0.66)}×${Math.round(baseAspect.height * 0.66)}` },
                      { scale: 2.0, label: "4K UHD", desc: `${baseAspect.width * 2}×${baseAspect.height * 2}` },
                    ].map((r) => (
                      <button
                        key={r.scale}
                        onClick={() => setResolutionScale(r.scale)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          resolutionScale === r.scale
                            ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] border-transparent font-semibold shadow-sm"
                            : "bg-[var(--bg-biscuit)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        <div className="font-bold">{r.label}</div>
                        <div className="text-[10px] opacity-75">{r.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Frame Rate */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider block">
                    Frame Rate (FPS)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { rate: 60, label: "60 FPS (Cinematic)", desc: "Ultra-fluid high-speed strobe" },
                      { rate: 30, label: "30 FPS (Standard)", desc: "Optimized for social feeds" },
                    ].map((f) => (
                      <button
                        key={f.rate}
                        onClick={() => setFps(f.rate)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          fps === f.rate
                            ? "bg-[#18181b] dark:bg-white text-white dark:text-[#18181b] border-transparent font-semibold shadow-sm"
                            : "bg-[var(--bg-biscuit)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        <div className="font-bold">{f.label}</div>
                        <div className="text-[10px] opacity-75">{f.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Soundtrack Inclusion */}
                {audioBuffer && (
                  <div className="p-3.5 rounded-2xl bg-[var(--bg-biscuit)] border border-[var(--border-subtle)] flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">Include Soundtrack in Video</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        Bakes trimmed audio directly into the rendered MP4 file
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={includeAudio}
                      onChange={(e) => setIncludeAudio(e.target.checked)}
                      disabled={isExporting}
                      className="w-4 h-4 accent-[var(--accent-coral)] cursor-pointer"
                    />
                  </div>
                )}
              </div>

              {/* Progress */}
              {isExporting && (
                <div className="pt-2 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[var(--text-primary)] font-medium">
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-coral)]" />
                      Rendering frames...
                    </span>
                    <span className="font-bold">{progress}%</span>
                  </div>

                  <div className="w-full h-2 bg-[var(--bg-biscuit)] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent-coral)] transition-all duration-150 rounded-full"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <div className="text-[10px] text-[var(--text-secondary)] text-right font-mono">
                    Frame {frameStats.current} of {frameStats.total}
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/20 text-xs text-[var(--accent-coral)] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </>
          ) : (
            /* Complete State */
            <div className="space-y-4 text-center py-2">
              <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-6 h-6" />
              </div>

              <div>
                <h4 className="text-base font-normal text-[var(--text-primary)] font-display mb-1">
                  Reel Generated Successfully
                </h4>
                <p className="text-xs text-[var(--text-secondary)]">
                  Packaged and ready to publish to Instagram Reels, TikTok, or Shorts.
                </p>
              </div>

              <div className="max-h-56 overflow-hidden rounded-2xl bg-black border border-[var(--border-subtle)] flex items-center justify-center">
                <video
                  src={exportedResult.url}
                  controls
                  autoPlay
                  loop
                  className="max-h-56 rounded-xl"
                />
              </div>

              <button
                onClick={handleDownload}
                className="w-full pill-btn-primary !py-3 flex items-center justify-center gap-2 shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>Download Video File ({exportedResult.filename})</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        {!exportedResult && (
          <div className="px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-biscuit)] flex items-center justify-between">
            <span className="text-[11px] text-[var(--text-secondary)]">
              Direct client-side render • No watermarks
            </span>

            <button
              onClick={handleStartExport}
              disabled={isExporting}
              className="pill-btn-primary text-xs flex items-center gap-1.5 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Rendering...</span>
                </>
              ) : (
                <>
                  <span>Render Video</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
