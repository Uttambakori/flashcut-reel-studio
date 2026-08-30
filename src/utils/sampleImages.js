// High-aesthetic self-contained sample AI artworks (offline-ready, zero CORS issues)
const createAestheticSvg = (color1, color2, color3, title, patternType) => {
  const patterns = {
    cyber: `<circle cx="540" cy="960" r="380" fill="url(#g2)" filter="url(#glow)"/>
            <polygon points="540,400 800,1200 280,1200" stroke="${color3}" stroke-width="6" fill="none" opacity="0.7"/>
            <circle cx="540" cy="960" r="200" stroke="${color2}" stroke-width="4" fill="none"/>`,
    portal: `<circle cx="540" cy="960" r="420" fill="none" stroke="${color2}" stroke-width="12" stroke-dasharray="20 15"/>
             <circle cx="540" cy="960" r="300" fill="url(#g2)"/>
             <circle cx="540" cy="960" r="160" fill="${color1}"/>`,
    prism: `<rect x="240" y="600" width="600" height="720" rx="40" fill="url(#g2)" transform="rotate(15 540 960)"/>
            <circle cx="540" cy="960" r="280" stroke="${color3}" stroke-width="8" fill="none"/>`,
    dimension: `<ellipse cx="540" cy="960" rx="420" ry="220" fill="none" stroke="${color3}" stroke-width="8" transform="rotate(-30 540 960)"/>
                <ellipse cx="540" cy="960" rx="420" ry="220" fill="none" stroke="${color2}" stroke-width="8" transform="rotate(30 540 960)"/>
                <circle cx="540" cy="960" r="180" fill="url(#g2)"/>`,
  };

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#05060b"/>
        <stop offset="50%" stop-color="${color1}"/>
        <stop offset="100%" stop-color="#000000"/>
      </linearGradient>
      <radialGradient id="g2" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${color2}" stop-opacity="0.9"/>
        <stop offset="70%" stop-color="${color3}" stop-opacity="0.4"/>
        <stop offset="100%" stop-color="transparent"/>
      </radialGradient>
      <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="60" result="blur"/>
        <feComposite in="SourceGraphic" in2="blur" operator="over"/>
      </filter>
    </defs>
    <rect width="1080" height="1920" fill="url(#bg)"/>
    ${patterns[patternType] || patterns.cyber}
    <text x="540" y="1600" text-anchor="middle" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="44" font-weight="800" letter-spacing="4">${title.toUpperCase()}</text>
    <text x="540" y="1660" text-anchor="middle" fill="${color2}" font-family="-apple-system, sans-serif" font-size="24" font-weight="600" letter-spacing="6">MIDJOURNEY SHOWCASE</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export const SAMPLE_IMAGES = [
  {
    id: "sample-1",
    url: createAestheticSvg("#1e1b4b", "#818cf8", "#ec4899", "Neon Cyberpunk #01", "cyber"),
    name: "Neon Cyberpunk #01",
    duration: null,
  },
  {
    id: "sample-2",
    url: createAestheticSvg("#022c22", "#34d399", "#38bdf8", "Emerald Portal #02", "portal"),
    name: "Emerald Portal #02",
    duration: null,
  },
  {
    id: "sample-3",
    url: createAestheticSvg("#4c0519", "#fb7185", "#f43f5e", "Crimson Dimension #03", "dimension"),
    name: "Crimson Dimension #03",
    duration: null,
  },
  {
    id: "sample-4",
    url: createAestheticSvg("#3b0764", "#c084fc", "#f472b6", "Hero Artwork: Astral Queen", "prism"),
    name: "Hero Artwork: Astral Queen",
    duration: 1.2, // Demonstrates Hero Frame / Long Cut
    isHero: true,
  },
  {
    id: "sample-5",
    url: createAestheticSvg("#172554", "#60a5fa", "#a855f7", "Electric Matrix #05", "cyber"),
    name: "Electric Matrix #05",
    duration: null,
  },
  {
    id: "sample-6",
    url: createAestheticSvg("#2e1065", "#d946ef", "#06b6d4", "Synthwave Horizon #06", "portal"),
    name: "Synthwave Horizon #06",
    duration: null,
  },
  {
    id: "sample-7",
    url: createAestheticSvg("#451a03", "#fbbf24", "#f97316", "Solar Core #07", "dimension"),
    name: "Solar Core #07",
    duration: null,
  },
  {
    id: "sample-8",
    url: createAestheticSvg("#0f172a", "#38bdf8", "#818cf8", "Deep Void #08", "prism"),
    name: "Deep Void #08",
    duration: null,
  },
  {
    id: "sample-9",
    url: createAestheticSvg("#14532d", "#4ade80", "#facc15", "Quantum Bio #09", "cyber"),
    name: "Quantum Bio #09",
    duration: null,
  },
  {
    id: "sample-10",
    url: createAestheticSvg("#701a75", "#f472b6", "#e879f9", "Hero Artwork: Neon Valkyrie", "portal"),
    name: "Hero Artwork: Neon Valkyrie",
    duration: 1.0, // Hero Frame
    isHero: true,
  },
  {
    id: "sample-11",
    url: createAestheticSvg("#1e293b", "#94a3b8", "#e2e8f0", "Platinum Monolith #11", "prism"),
    name: "Platinum Monolith #11",
    duration: null,
  },
  {
    id: "sample-12",
    url: createAestheticSvg("#581c87", "#e879f9", "#38bdf8", "Multiverse Bloom #12", "dimension"),
    name: "Multiverse Bloom #12",
    duration: null,
  },
];

