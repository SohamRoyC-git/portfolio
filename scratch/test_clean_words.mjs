import opentype from "opentype.js";
import fs from "fs";

const buffer = fs.readFileSync("public/fonts/CitadelScriptStd.otf");
const font = opentype.parse(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));

const fontSize = 140;
const startX = 20;
const startY = 160;

// Get full glyph layout for "Let's Build"
const glyphs = font.stringToGlyphs("Let's Build");
console.log("Glyphs count:", glyphs.length);

let curX = startX;
const pathLets = new opentype.Path();
const pathBuild = new opentype.Path();

let currentWord = "lets";

for (let i = 0; i < glyphs.length; i++) {
  const glyph = glyphs[i];
  if (glyph.unicode === 32) { // space
    currentWord = "build";
    curX += glyph.advanceWidth * (fontSize / font.unitsPerEm);
    continue;
  }

  // Get glyph path at curX, startY
  const gPath = glyph.getPath(curX, startY, fontSize);
  const targetPath = currentWord === "lets" ? pathLets : pathBuild;

  // Append commands
  gPath.commands.forEach(cmd => {
    targetPath.commands.push(cmd);
  });

  curX += glyph.advanceWidth * (fontSize / font.unitsPerEm);
}

const dLets = pathLets.toPathData(2);
const dBuild = pathBuild.toPathData(2);

console.log("dLets has NaN:", dLets.includes("NaN"));
console.log("dBuild has NaN:", dBuild.includes("NaN"));

const boxTogether = font.getPath("Let's Build", startX, startY, fontSize).getBoundingBox();
const pad = 15;
const viewBox = `${Math.floor(boxTogether.x1 - pad)} ${Math.floor(boxTogether.y1 - pad)} ${Math.ceil(boxTogether.x2 - boxTogether.x1 + pad * 2)} ${Math.ceil(boxTogether.y2 - boxTogether.y1 + pad * 2)}`;

console.log("Clean ViewBox:", viewBox);

fs.writeFileSync("scratch/clean_words.json", JSON.stringify({
  viewBox,
  dLets,
  dBuild
}, null, 2));

console.log("Done!");

