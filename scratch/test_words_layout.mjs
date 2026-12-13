import opentype from "opentype.js";
import fs from "fs";

const buffer = fs.readFileSync("public/fonts/CitadelScriptStd.otf");
const font = opentype.parse(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));

const fontSize = 140;
const startY = 150;

// Whole word "Let's" layout with full OpenType features
const pathLets = font.getPath("Let's", 20, startY, fontSize);
const boxLets = pathLets.getBoundingBox();

// Whole word "Build" layout with full OpenType features
const pathBuild = font.getPath("Build", boxLets.x2 + 40, startY, fontSize);
const boxBuild = pathBuild.getBoundingBox();

console.log("Lets box:", boxLets);
console.log("Build box:", boxBuild);

const pad = 20;
const minX = boxLets.x1 - pad;
const minY = Math.min(boxLets.y1, boxBuild.y1) - pad;
const maxX = boxBuild.x2 + pad;
const maxY = Math.max(boxLets.y2, boxBuild.y2) + pad;

const viewBox = `${Math.floor(minX)} ${Math.floor(minY)} ${Math.ceil(maxX - minX)} ${Math.ceil(maxY - minY)}`;
console.log("ViewBox:", viewBox);

fs.writeFileSync("scratch/words_data.json", JSON.stringify({
  viewBox,
  dLets: pathLets.toPathData(2),
  dBuild: pathBuild.toPathData(2),
  boxLets,
  boxBuild
}, null, 2));

