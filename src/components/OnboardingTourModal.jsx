import React, { useState } from "react";
import {
  X,
  Sparkles,
  Music,
  Monitor,
  Layers,
  Zap,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
} from "lucide-react";

export default function OnboardingTourModal({ isOpen, onClose }) {
  const [step, setStep] = useState(0);

  if (!isOpen) return null;

  const tourSteps = [
    {
      title: "Welcome to FlashCut Studio 2.0",
      subtitle: "The Pro Beat-Synced Vertical Video Workstation",
      icon: <Sparkles className="w-8 h-8 text-amber-400" />,
      description:
        "FlashCut Studio is an editorial-grade workstation designed to turn still images and wide 4:1 Midjourney artwork into viral, rhythm-locked 9:16 vertical reels with sub-millisecond precision.",
      tip: "Everything runs 100% client-side in your browser. Zero cloud uploads required.",
    },
    {
      title: "Import & 4:1 Framing Modes",
      subtitle: "Never post awkward black bars again",
      icon: <Layers className="w-8 h-8 text-cyan-400" />,
      description:
        "Wide 4:1 or 16:9 images are automatically reframed using 4 cinematic modes: Cinematic 3-Stack (stacks your wide still 3 times vertically), Ambient Blur (soft ambient background), Zoom Fill, or Matte.",
      tip: "Customize Pan Y, Pan X, and Zoom in the Right Inspector Panel.",
    },
    {
      title: "Spectral Flux Beat Engine",
      subtitle: "Sub-millisecond audio transient snapping",
      icon: <Music className="w-8 h-8 text-rose-400" />,
      description:
        "Our audio engine uses biquad filtering to isolate kicks (<160Hz) and snares to detect musical beats. Click 'Auto-Snap Cuts' to mathematically lock image cuts to musical beats down to 0.0001 seconds.",
      tip: "You can also tap the [B] key in real time while music is playing to drop manual markers.",
    },
    {
      title: "Multi-Track Precision Timeline",
      subtitle: "Figma & Premiere level scrubbing",
      icon: <Monitor className="w-8 h-8 text-emerald-400" />,
      description:
        "The bottom timeline features a dual-track layout: Video Clip Strips on Track 1, and Audio Waveform with diamond beat pins on Track 2. Scrub, zoom from 1x to 5x, and drag loop brackets effortlessly.",
      tip: "Press [Space] anywhere to toggle instant playback.",
    },
    {
      title: "Hardware-Accelerated 4K Export",
      subtitle: "WebCodecs GPU MP4 Rendering",
      icon: <Zap className="w-8 h-8 text-indigo-400" />,
      description:
        "When your cut is locked, click 'Export 4K MP4'. Our WebCodecs pipeline renders frame-by-frame directly to your GPU at up to 60fps, multiplexing pristine AAC audio into a production-ready MP4.",
      tip: "Ready to create your first reel? Let's build!",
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn select-none font-sans">
      <div className="bg-[#18181b] border border-white/10 rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6 text-white relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Progress Dots */}
        <div className="flex items-center gap-1.5 pt-1">
          {tourSteps.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === step
                  ? "w-6 bg-cyan-400"
                  : i < step
                  ? "w-2 bg-white/40"
                  : "w-2 bg-white/10"
              }`}
            />
          ))}
          <span className="text-[11px] font-mono text-zinc-400 ml-auto">
            {step + 1} / {tourSteps.length}
          </span>
        </div>

        {/* Icon & Title */}
        <div className="space-y-2">
          <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
            {current.icon}
          </div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            {current.title}
          </h3>
          <p className="text-xs font-medium text-cyan-400 uppercase tracking-wider font-mono">
            {current.subtitle}
          </p>
        </div>

        {/* Description */}
        <p className="text-sm text-zinc-300 leading-relaxed">
          {current.description}
        </p>

        {/* Pro Tip Callout */}
        <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-start gap-2.5 text-xs text-zinc-300">
          <span className="text-amber-400 font-bold font-mono">PRO TIP:</span>
          <span>{current.tip}</span>
        </div>

        {/* Navigation Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-white/10">
          <button
            onClick={handlePrev}
            disabled={step === 0}
            className={`flex items-center gap-1 text-xs font-semibold px-3 py-2 rounded-lg transition-colors ${
              step === 0
                ? "opacity-30 cursor-not-allowed text-zinc-500"
                : "text-zinc-300 hover:text-white hover:bg-white/10 cursor-pointer"
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="text-xs text-zinc-400 hover:text-white px-3 py-2 rounded-lg transition-colors cursor-pointer"
            >
              Skip Tour
            </button>

            <button
              onClick={handleNext}
              className="flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black shadow-lg shadow-cyan-500/20 transition-all cursor-pointer active:scale-95"
            >
              <span>{isLast ? "Launch Studio" : "Next"}</span>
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
