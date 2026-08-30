import React from "react";
import { Plus, ArrowRight, Sun, Moon, Sparkles, Trash2, Film, Clock } from "lucide-react";

export default function Header({
  itemsCount,
  totalDuration,
  onLoadSamples,
  onClearAll,
  onOpenExport,
  onTriggerUpload,
  theme,
  setTheme,
}) {
  const toggleTheme = () => {
    if (typeof setTheme === "function") {
      setTheme(theme === "dark" ? "light" : "dark");
    }
  };


  return (
    <header className="sticky top-0 z-40 px-4 sm:px-8 py-3.5 transition-colors border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
        {/* Brand & Editorial Title */}
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-[var(--bg-biscuit)] border border-[var(--border-subtle)] flex items-center justify-center font-display font-bold text-lg text-[var(--accent-coral)] shadow-sm">
            K
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-normal tracking-tight text-[var(--text-primary)] font-display">
              Kinetic Studio
            </h1>
            <p className="text-xs text-[var(--text-secondary)] tracking-normal hidden sm:block">
              Beat-synchronized editorial montage engine
            </p>
          </div>
        </div>

        {/* Center Live Telemetry Pill */}
        {itemsCount > 0 && (
          <div className="hidden md:flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[var(--bg-biscuit)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)]">
            <span className="font-semibold">{itemsCount} images</span>
            <span className="text-[var(--border-strong)]">•</span>
            <span className="font-mono text-[var(--accent-coral)] font-bold">{totalDuration.toFixed(2)}s runtime</span>
            <span className="text-[var(--border-strong)]">•</span>
            <span className="text-[var(--text-secondary)]">9:16 Reel</span>
          </div>
        )}

        {/* Right Controls: Theme Switcher & Actions */}
        <div className="flex items-center gap-2.5">
          {/* Light / Dark Mode Pill Switcher */}
          <button
            onClick={toggleTheme}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-biscuit)] hover:bg-[var(--bg-biscuit-hover)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] transition-all cursor-pointer"
            title={`Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`}
          >
            {theme === "dark" ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-700" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>

          {itemsCount === 0 ? (
            <button
              onClick={onLoadSamples}
              className="pill-btn-biscuit text-xs"
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5 text-[var(--accent-coral)]" />
              <span>Load Curated Art (12)</span>
            </button>
          ) : (
            <>
              <button
                onClick={onTriggerUpload}
                className="pill-btn-secondary text-xs"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                <span className="hidden sm:inline">Import Media</span>
              </button>

              <button
                onClick={onClearAll}
                className="text-xs text-[var(--text-tertiary)] hover:text-[var(--accent-coral)] px-2 py-1 transition-colors cursor-pointer"
              >
                Clear
              </button>
            </>
          )}

          {/* Primary Action Button (Solid Pill from Design System) */}
          <button
            onClick={onOpenExport}
            disabled={itemsCount === 0}
            className="pill-btn-primary text-xs flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span>Export Reel</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
