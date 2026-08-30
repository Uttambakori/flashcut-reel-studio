/**
 * Default Initial Project: 1 to 10 Numbered Aesthetic Frames (01 to 10)
 * 100% self-contained data URIs — loads instantly in viewport with zero network latency or CORS failures.
 */

function createNumberedFrameSvg(num, bgGradient, accentColor) {
  const numStr = String(num).padStart(2, "0");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">
    <defs>
      <linearGradient id="g_${num}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgGradient[0]}"/>
        <stop offset="50%" stop-color="${bgGradient[1]}"/>
        <stop offset="100%" stop-color="${bgGradient[2]}"/>
      </linearGradient>
      <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
        <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1.5"/>
      </pattern>
    </defs>
    
    <!-- Background -->
    <rect width="1080" height="1920" fill="url(#g_${num})"/>
    <rect width="1080" height="1920" fill="url(#grid)"/>

    <!-- Subtle Inner Border Frame -->
    <rect x="60" y="80" width="960" height="1760" rx="40" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="3"/>

    <!-- Header Tag -->
    <text x="120" y="180" fill="rgba(255,255,255,0.5)" font-family="system-ui, sans-serif" font-size="28" font-weight="600" letter-spacing="4">FLASHCUT REEL // 9:16</text>
    <text x="960" y="180" text-anchor="end" fill="${accentColor}" font-family="system-ui, sans-serif" font-size="28" font-weight="700" letter-spacing="3">FRAME ${numStr}/10</text>

    <!-- Center Giant Editorial Number -->
    <circle cx="540" cy="960" r="320" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="2"/>
    <circle cx="540" cy="960" r="240" fill="rgba(0,0,0,0.2)"/>
    <text x="540" y="1035" text-anchor="middle" fill="#ffffff" font-family="Georgia, serif" font-size="220" font-weight="bold" letter-spacing="-6">${numStr}</text>

    <!-- Footer Instructions -->
    <text x="540" y="1640" text-anchor="middle" fill="rgba(255,255,255,0.85)" font-family="system-ui, sans-serif" font-size="34" font-weight="600" letter-spacing="2">CLICK "ADD PHOTOS" TO REPLACE</text>
    <text x="540" y="1700" text-anchor="middle" fill="rgba(255,255,255,0.45)" font-family="system-ui, sans-serif" font-size="24" font-weight="500" letter-spacing="3">BEAT-SYNCED MONTAGE TEMPLATE</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// 10 Curated Minimalist Editorial Palette Gradients
const FRAME_PALETTES = [
  { bg: ["#1c1917", "#292524", "#0c0a09"], accent: "#ff6e40" },
  { bg: ["#1e1b4b", "#312e81", "#0f172a"], accent: "#38bdf8" },
  { bg: ["#022c22", "#064e3b", "#021510"], accent: "#34d399" },
  { bg: ["#4c0519", "#881337", "#1c030b"], accent: "#fb7185" },
  { bg: ["#3b0764", "#581c87", "#150228"], accent: "#c084fc" },
  { bg: ["#451a03", "#78350f", "#1c0b02"], accent: "#fbbf24" },
  { bg: ["#172554", "#1e3a8a", "#091228"], accent: "#60a5fa" },
  { bg: ["#2e1065", "#4c1d95", "#13052c"], accent: "#e879f9" },
  { bg: ["#14532d", "#166534", "#082614"], accent: "#4ade80" },
  { bg: ["#262626", "#404040", "#171717"], accent: "#f59e0b" },
];

export const SAMPLE_IMAGES = Array.from({ length: 10 }, (_, i) => {
  const num = i + 1;
  const palette = FRAME_PALETTES[i] || FRAME_PALETTES[0];
  return {
    id: `default-frame-${num}`,
    name: `Frame ${String(num).padStart(2, "0")}`,
    url: createNumberedFrameSvg(num, palette.bg, palette.accent),
    duration: 0.20,
    framing: "ambient-blur",
    isHero: num === 10,
    zoom: 1.0,
    panY: 0,
    panX: 0,
  };
});
