import fs from "fs";
import path from "path";

const files = ["computer.glb", "gaming_desktop.glb", "keyboard.gltf", "headphones.gltf", "controller.glb", "table.gltf"];

for (const file of files) {
  const p = path.join("public", "models", file);
  if (!fs.existsSync(p)) continue;
  try {
    if (file.endsWith(".gltf")) {
      const json = JSON.parse(fs.readFileSync(p, "utf8"));
      console.log(`=== ${file} ===`);
      console.log("nodes:", json.nodes?.slice(0, 10).map(n => n.name));
      console.log("mesh count:", json.meshes?.length);
      console.log("materials:", json.materials?.slice(0, 10).map(m => m.name));
      console.log("extensionsRequired:", json.extensionsRequired);
    } else {
      const buf = fs.readFileSync(p);
      const jsonLen = buf.readUInt32LE(12);
      const jsonStr = buf.toString("utf8", 20, 20 + jsonLen);
      const json = JSON.parse(jsonStr);
      console.log(`=== ${file} ===`);
      console.log("nodes:", json.nodes?.slice(0, 15).map(n => n.name));
      console.log("mesh count:", json.meshes?.length);
      console.log("materials:", json.materials?.slice(0, 10).map(m => m.name));
      console.log("extensionsRequired:", json.extensionsRequired);
    }
  } catch (e) {
    console.error(`Error reading ${file}:`, e.message);
  }
}

