import React, { useState } from "react";
import {
  X,
  Sparkles,
  Layers,
  Music,
  Sliders,
  Download,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
} from "lucide-react";

export default function CleanTourModal({ isOpen, onClose }) {
  const [step, setStep] = useState(0);

  if (!isOpen) return null;

  const tourSteps = [
    {
      title: "Welcome to FlashCut",
      subtitle: "Editorial Beat-Synced Reel Studio",
      icon: <Sparkles className="w-6 h-6 text-[var(--accent-coral)]" />,
      description:
        "FlashCut transforms still images and wide Midjourney artwork into rhythm-locked, high-energy 9:16 vertical reels with sub-millisecond beat snapping.",
      tip: "Runs 100% in your browser. Zero cloud uploads, zero privacy lag.",
    },
    {
      title: "10 Numbered Template Frames",
      subtitle: "Instant Viewport Readiness",
      icon: <Layers className="w-6 h-6 text-sky-500" />,
      description:
        "We've preloaded 10 clean numbered template frames (01 to 10). Click '+ Add Photos' or drop your images to replace them anytime.",
      tip: "Drag photos horizontally in the bottom filmstrip to reorder your sequence.",
    },
    {
      title: "Instant 1-Click Framing",
      subtitle: "Never post awkward black bars",
      icon: <Sliders className="w-6 h-6 text-amber-500" />,
      description:
        "Click any framing mode—Ambient Blur, 3-Stack Split, Full Cover, or Matte—and it immediately applies to all your clips in real time.",
      tip: "Use the 'Clip Reframing' sliders to customize Pan Y and Zoom on any active photo.",
    },
    {
      title: "Audio Waveform & Beat Snapping",
      subtitle: "Musical Kick & Snare Alignment",
      icon: <Music className="w-6 h-6 text-[var(--accent-coral)]" />,
      description:
        "Upload any MP3/WAV song. FlashCut analyzes musical transients and lets you click 'Snap Cuts to Beats' to lock each image cut directly to audio transients.",
      tip: "Drag the left and right coral handles on the timeline waveform to trim your audio loop.",
    },
    {
      title: "High-Definition Video Export",
      subtitle: "Hardware-Accelerated MP4",
      icon: <Download className="w-6 h-6 text-emerald-500" />,
      description:
        "When your cut is ready, click 'Export' in the top bar to render 1080p or 4K MP4 reels directly to your device.",
      tip: "Press [Space] anywhere to play or pause your reel!",
    },
  ];

  const current = tourSteps[step];
  const isLast = step === tourSteps.length - 1;

  const handleNext = () => {
    if (isLast) {
      onClose();
    } else {
      setStep((s) => s + 1);
    }
  };

  const handlePrev = () => {
    setStep((s) => Math.max(0, s - 1));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn select-none font-sans">
      <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl space-y-5 text-[var(--text-primary)] relative transition-colors">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-biscuit)] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Progress Step Indicators */}
        <div className="flex items-center gap-1.5 pt-1">
          {tourSteps.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === step
                  ? "w-6 bg-[var(--accent-coral)]"
                  : i < step
                  ? "w-2 bg-[var(--text-secondary)]"
                  : "w-2 bg-[var(--border-subtle)]"
              }`}
            />
          ))}
          <span className="text-[11px] font-mono text-[var(--text-secondary)] ml-auto">
            {step + 1} / {tourSteps.length}
          </span>
        </div>

        {/* Step Icon & Title */}
        <div className="space-y-1.5">
          <div className="w-10 h-10 rounded-2xl bg-[var(--bg-biscuit)] flex items-center justify-center mb-2 border border-[var(--border-subtle)]">
            {current.icon}
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {current.title}
          </h3>
          <p className="text-[11px] font-mono text-[var(--accent-coral)] font-semibold uppercase tracking-wider">
            {current.subtitle}
          </p>
        </div>

        {/* Description */}
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          {current.description}
        </p>

        {/* Pro Tip */}
        <div className="p-3 rounded-2xl bg-[var(--bg-biscuit)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] flex items-start gap-2">
          <span className="text-[var(--accent-coral)] font-bold font-mono">TIP:</span>
          <span>{current.tip}</span>
        </div>

        {/* Navigation Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
          <button
            onClick={handlePrev}
            disabled={step === 0}
            className={`flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full transition-colors ${
              step === 0
                ? "opacity-20 cursor-not-allowed"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-biscuit)] cursor-pointer"
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-3 py-1.5 rounded-full transition-colors cursor-pointer"
            >
              Skip
            </button>

            <button
              onClick={handleNext}
              className="pill-btn-primary !py-2 !px-4 text-xs flex items-center gap-1.5 bg-[var(--accent-coral)] text-white hover:opacity-90 border-transparent shadow-xs"
            >
              <span>{isLast ? "Start Creating" : "Next"}</span>
              {isLast ? (
                <CheckCircle className="w-3.5 h-3.5" />
              ) : (
                <ArrowRight className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
