let px = 0.5, py = 0.5, pz = -2.0;
let camZ = 3.2;
const delta = 0.016;

for (let frame = 0; frame < 100; frame++) {
  camZ -= 0.6 * delta; // camera moves forward
  const vz = 20.0;
  pz += vz * delta;
  if (pz > camZ - 0.2) {
    pz = -12.0;
    px = 0.5;
    py = 0.5;
  }
}

console.log("After 100 frames: px =", px, "py =", py, "pz =", pz.toFixed(2), "camZ =", camZ.toFixed(2));

