import opentype from "opentype.js";
import fs from "fs";

const buffer = fs.readFileSync("public/fonts/CitadelScriptStd.otf");
const font = opentype.parse(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));

const fontSize = 140;
const startY = 150;

function getWordPaths(text, startX = 20) {
  let curX = startX;
  const letters = [];

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const glyph = font.charToGlyph(char);
    
    // Check kerning if font has it
    if (i > 0) {
      const prevGlyph = font.charToGlyph(text[i - 1]);
      const kern = font.getKerningValue(prevGlyph, glyph);
      if (kern) {
        curX += kern * (fontSize / font.unitsPerEm);
      }
    }

    const gPath = glyph.getPath(curX, startY, fontSize);
    const box = gPath.getBoundingBox();
    const d = gPath.toPathData(2);

    letters.push({
      char,
      index: i,
      x: curX,
      box,
      d
    });

    curX += glyph.advanceWidth * (fontSize / font.unitsPerEm);
  }

  return { letters, endX: curX };
}

// Extract "Let's"
const letsResult = getWordPaths("Let's", 20);
// Add word spacing
const spaceWidth = 45;
// Extract "Build"
const buildResult = getWordPaths("Build", letsResult.endX + spaceWidth);

const allLetters = [
  ...letsResult.letters.map(l => ({ ...l, word: "lets" })),
  ...buildResult.letters.map(l => ({ ...l, word: "build" }))
];

// Calculate global viewBox
let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
allLetters.forEach(l => {
  if (l.box.x1 < minX) minX = l.box.x1;
  if (l.box.y1 < minY) minY = l.box.y1;
  if (l.box.x2 > maxX) maxX = l.box.x2;
  if (l.box.y2 > maxY) maxY = l.box.y2;
});

const pad = 15;
const viewBox = `${Math.floor(minX - pad)} ${Math.floor(minY - pad)} ${Math.ceil(maxX - minX + pad * 2)} ${Math.ceil(maxY - minY + pad * 2)}`;

fs.writeFileSync("scratch/calligraphy_data.json", JSON.stringify({
  viewBox,
  bounds: { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY },
  letters: allLetters
}, null, 2));

console.log("ViewBox:", viewBox);
console.log("Extracted", allLetters.length, "letters successfully!");

