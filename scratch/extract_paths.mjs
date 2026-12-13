import opentype from "opentype.js";
import fs from "fs";

try {
  const buffer = fs.readFileSync("public/fonts/CitadelScriptStd.otf");
  const font = opentype.parse(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));

  const fontSize = 140;
  
  // Get paths for "Let's" and "Build"
  const pathLets = font.getPath("Let's", 20, 160, fontSize);
  const pathBuild = font.getPath("Build", 20, 160, fontSize);
  const pathTogether = font.getPath("Let's Build", 20, 160, fontSize);

  console.log("Together Bounding Box:", pathTogether.getBoundingBox());
  
  const boxTogether = pathTogether.getBoundingBox();
  const width = Math.ceil(boxTogether.x2 - boxTogether.x1 + 40);
  const height = Math.ceil(boxTogether.y2 - boxTogether.y1 + 40);

  fs.writeFileSync("scratch/path_together.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${boxTogether.x1 - 20} ${boxTogether.y1 - 20} ${width} ${height}"><path d="${pathTogether.toPathData(2)}" fill="#FFFDF8"/></svg>`);

  fs.writeFileSync("scratch/path_lets.d", pathLets.toPathData(2));
  fs.writeFileSync("scratch/path_build.d", pathBuild.toPathData(2));
  fs.writeFileSync("scratch/path_together.d", pathTogether.toPathData(2));

  console.log("Successfully extracted SVG paths! Width:", width, "Height:", height);
} catch (e) {
  console.error("Error:", e);
}
