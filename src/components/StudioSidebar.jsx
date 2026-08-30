import React, { useState } from "react";
import {
  UploadCloud,
  Film,
  Music,
  FolderOpen,
  Plus,
  Trash2,
  Crop,
  Sparkles,
  Layers,
  Volume2,
  ChevronRight,
  RefreshCw,
  Shuffle,
} from "lucide-react";
import { SAMPLE_IMAGES } from "../utils/sampleImages";

export default function StudioSidebar({
  items,
  setItems,
  onOpenUpload,
  onOpenAudioUpload,
  onEditItem,
  onLoadPresets,
  audioName,
  audioBuffer,
  onOpenProjectManager,
  activeItemIndex,
  onSelectItem,
}) {
  const [activeTab, setActiveTab] = useState("clips"); // 'clips' | 'audio'

  return (
    <aside className="w-72 bg-[#141416] border-r border-white/[0.08] flex flex-col h-full select-none font-sans z-20 flex-shrink-0">
      
      {/* 1. TABS HEADER */}
      <div className="flex items-center border-b border-white/[0.08] p-2 gap-1 bg-[#121214]">
        <button
          onClick={() => setActiveTab("clips")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeTab === "clips"
              ? "bg-white/10 text-white shadow-xs"
              : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
          }`}
        >
          <Film className="w-3.5 h-3.5" />
          <span>Clips ({items.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("audio")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeTab === "audio"
              ? "bg-white/10 text-white shadow-xs"
              : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
          }`}
        >
          <Music className="w-3.5 h-3.5" />
          <span>Audio</span>
          {audioBuffer && (
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
          )}
        </button>
      </div>

      {/* 2. TAB BODY: CLIPS */}
      {activeTab === "clips" && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Quick Toolbar: Upload & Preset Actions */}
          <div className="p-3 border-b border-white/[0.06] space-y-2 bg-[#161618]">
            <div className="flex gap-2">
              <button
                onClick={onOpenUpload}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs transition-colors cursor-pointer border border-white/10"
              >
                <Plus className="w-3.5 h-3.5 text-cyan-400" />
                <span>Add Photos</span>
              </button>

              <button
                onClick={onLoadPresets}
                title="Load 9 curated editorial Midjourney & Kosheto master artworks"
                className="px-3 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Presets</span>
              </button>
            </div>

            <p className="text-[10px] text-zinc-500 font-mono text-center">
              Drag images or 4:1 Midjourney panoramas
            </p>
          </div>

          {/* Media Items Scrollable List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-6 text-center text-zinc-500 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400">
                  <Film className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-zinc-300">No media loaded</p>
                  <p className="text-[11px] text-zinc-500">
                    Click "Presets" above or drop images to begin.
                  </p>
                </div>
              </div>
            ) : (
              items.map((item, idx) => {
                const isSelected = idx === activeItemIndex;
                const framingName = item.framing || "ambient-blur";
                return (
                  <div
                    key={item.id || idx}
                    onClick={() => onSelectItem(idx)}
                    className={`flex items-center justify-between p-2 rounded-xl border transition-all cursor-pointer group ${
                      isSelected
                        ? "bg-cyan-500/15 border-cyan-500/50 text-white"
                        : "bg-white/[0.02] hover:bg-white/[0.06] border-white/5 text-zinc-300 hover:text-white"
                    }`}
                  >
                    {/* Thumbnail & Index */}
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-[10px] font-mono text-zinc-500 w-4 text-center">
                        {idx + 1}
                      </span>
                      <div className="w-9 h-9 rounded-lg overflow-hidden bg-black/50 border border-white/10 flex-shrink-0 relative">
                        <img
                          src={item.url}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate max-w-[110px]">
                          {item.name || `Clip ${idx + 1}`}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[9px] font-mono text-zinc-400 bg-white/5 px-1 rounded">
                            {item.duration ? `${item.duration.toFixed(2)}s` : "Auto"}
                          </span>
                          <span className="text-[9px] font-mono text-cyan-400/80 bg-cyan-400/10 px-1 rounded truncate">
                            {framingName}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Edit / Delete */}
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditItem(item, idx);
                        }}
                        title="Edit framing & zoom"
                        className="p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-cyan-400 transition-colors"
                      >
                        <Crop className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setItems((prev) => prev.filter((_, i) => i !== idx));
                        }}
                        title="Remove clip"
                        className="p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-rose-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 3. TAB BODY: AUDIO */}
      {activeTab === "audio" && (
        <div className="flex-1 p-4 space-y-4 overflow-y-auto">
          {audioBuffer ? (
            <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                  <Volume2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    {audioName || "Song Track"}
                  </p>
                  <p className="text-[11px] font-mono text-zinc-400">
                    Duration: {audioBuffer.duration.toFixed(1)}s
                  </p>
                </div>
              </div>

              <button
                onClick={onOpenAudioUpload}
                className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white transition-colors cursor-pointer border border-white/10"
              >
                Change Audio Track
              </button>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-white/[0.02] border border-dashed border-white/15 text-center space-y-3">
              <Music className="w-8 h-8 text-zinc-500 mx-auto" />
              <div>
                <p className="text-xs font-bold text-white">No Audio Track Loaded</p>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Upload an MP3 or WAV to enable beat-sync snapping.
                </p>
              </div>
              <button
                onClick={onOpenAudioUpload}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs transition-colors cursor-pointer"
              >
                Choose Audio File
              </button>
            </div>
          )}
        </div>
      )}

    </aside>
  );
}
