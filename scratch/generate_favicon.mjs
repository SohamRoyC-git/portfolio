import opentype from "opentype.js";
import fs from "fs";

const font = opentype.parse(fs.readFileSync("public/fonts/CitadelScriptStd.otf"));

// Target size 128x128
const canvasSize = 128;
const targetHeight = 72; // height of S
const glyph = font.charToGlyph("S");
const scale = targetHeight / (font.ascender - font.descender);

// Get path with font size adjusted so glyph is ~72px tall
// in Citadel Script: bbox y1: -74.2, y2: 0 for size 100
// So for size 100, height is 74.2.
const fontSize = (targetHeight / 74.2) * 100; // ~97
const sPath = font.getPath("S", 0, 0, fontSize);
const bbox = sPath.getBoundingBox();

const sWidth = bbox.x2 - bbox.x1;
const sHeight = bbox.y2 - bbox.y1;

// Center in 128x128
const offsetX = (canvasSize - sWidth) / 2 - bbox.x1;
const offsetY = (canvasSize - sHeight) / 2 - bbox.y1;

const centeredPath = font.getPath("S", offsetX, offsetY, fontSize);
const pathData = centeredPath.toPathData(2);

const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="100%" height="100%">
  <defs>
    <radialGradient id="bgGrad" cx="30%" cy="20%" r="90%">
      <stop offset="0%" stop-color="#1E0E14" />
      <stop offset="60%" stop-color="#0E080C" />
      <stop offset="100%" stop-color="#070406" />
    </radialGradient>
    <radialGradient id="amberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FF8C38" stop-opacity="0.32" />
      <stop offset="100%" stop-color="#FF8C38" stop-opacity="0" />
    </radialGradient>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#000000" flood-opacity="0.8" />
    </filter>
  </defs>

  <!-- Luxury Obsidian Squircle Base -->
  <rect x="2" y="2" width="124" height="124" rx="28" fill="url(#bgGrad)" stroke="#EAD7C0" stroke-opacity="0.25" stroke-width="2" />
  
  <!-- Subtle Amber Halo -->
  <circle cx="64" cy="64" r="50" fill="url(#amberGlow)" />
  
  <!-- Outer Hairline Horizon Accent -->
  <rect x="6" y="6" width="116" height="116" rx="24" fill="none" stroke="#FF8C38" stroke-opacity="0.18" stroke-width="1" />

  <!-- Authentic Citadel Script S in Italian Sand -->
  <path d="${pathData}" fill="#FFFDF8" filter="url(#softShadow)" />

  <!-- Coordinates / Node Accent Dot in Amber -->
  <circle cx="98" cy="30" r="3" fill="#FF8C38" />
  <circle cx="98" cy="30" r="5" fill="none" stroke="#FF8C38" stroke-opacity="0.5" stroke-width="1" />
</svg>`;

fs.writeFileSync("src/app/icon.svg", svgContent);
fs.writeFileSync("public/assets/favicon_script_s.svg", svgContent);
console.log("Successfully generated icon.svg!");

