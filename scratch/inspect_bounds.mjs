import fs from "fs";
import path from "path";

// Let's inspect the nodes and bounding boxes by parsing the GLTF/GLB JSON
const files = ["computer.glb", "gaming_desktop.glb", "keyboard.gltf", "headphones.gltf", "controller.glb", "table.gltf"];

for (const file of files) {
  const p = path.join("public", "models", file);
  if (!fs.existsSync(p)) continue;
  let json;
  if (file.endsWith(".gltf")) {
    json = JSON.parse(fs.readFileSync(p, "utf8"));
  } else {
    const buf = fs.readFileSync(p);
    const jsonLen = buf.readUInt32LE(12);
    json = JSON.parse(buf.toString("utf8", 20, 20 + jsonLen));
  }

  console.log(`\n================== ${file} ==================`);
  console.log("All nodes:");
  json.nodes?.forEach((n, i) => {
    console.log(`  [${i}] ${n.name || 'unnamed'} (mesh: ${n.mesh !== undefined ? n.mesh : 'none'}, children: ${n.children?.length || 0})`);
  });

  // Check accessors for min/max to get rough bounding box
  if (json.accessors) {
    let minAll = [Infinity, Infinity, Infinity];
    let maxAll = [-Infinity, -Infinity, -Infinity];
    json.accessors.forEach(acc => {
      if (acc.min && acc.max && acc.type === "VEC3") {
        for (let i = 0; i < 3; i++) {
          if (acc.min[i] < minAll[i]) minAll[i] = acc.min[i];
          if (acc.max[i] > maxAll[i]) maxAll[i] = acc.max[i];
        }
      }
    });
    console.log("Rough Bounds (min -> max):", minAll, "->", maxAll);
    const size = [maxAll[0] - minAll[0], maxAll[1] - minAll[1], maxAll[2] - minAll[2]];
    console.log("Rough Size (dx, dy, dz):", size);
  }
}

