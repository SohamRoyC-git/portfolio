import opentype from "opentype.js";
import fs from "fs";

const buffer = fs.readFileSync("public/fonts/CitadelScriptStd.otf");
const font = opentype.parse(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));

const fontSize = 140;
const startX = 20;
const startY = 160;

const glyphs = font.stringToGlyphs("Let's Build");
console.log("Total glyphs:", glyphs.length);

let curX = startX;
const letters = [];

for (let i = 0; i < glyphs.length; i++) {
  const glyph = glyphs[i];
  const char = String.fromCharCode(glyph.unicode);
  console.log(`Glyph ${i}: name=${glyph.name}, unicode=${glyph.unicode}, char=${char}, adv=${glyph.advanceWidth}`);

  if (glyph.unicode === 32) { // Space
    curX += glyph.advanceWidth * (fontSize / font.unitsPerEm);
    continue;
  }

  const gPath = glyph.getPath(curX, startY, fontSize);
  const box = gPath.getBoundingBox();
  const d = gPath.toPathData(2);

  letters.push({
    id: `letter_${i}`,
    char,
    x: curX,
    box,
    d
  });

  curX += glyph.advanceWidth * (fontSize / font.unitsPerEm);
}

// Global bounding box across all letters
let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
letters.forEach(l => {
  if (l.box.x1 < minX) minX = l.box.x1;
  if (l.box.y1 < minY) minY = l.box.y1;
  if (l.box.x2 > maxX) maxX = l.box.x2;
  if (l.box.y2 > maxY) maxY = l.box.y2;
});

const pad = 15;
const viewBox = `${Math.floor(minX - pad)} ${Math.floor(minY - pad)} ${Math.ceil(maxX - minX + pad * 2)} ${Math.ceil(maxY - minY + pad * 2)}`;

console.log("Letters count:", letters.length);
console.log("ViewBox:", viewBox);

fs.writeFileSync("scratch/individual_letters.json", JSON.stringify({
  viewBox,
  letters
}, null, 2));

