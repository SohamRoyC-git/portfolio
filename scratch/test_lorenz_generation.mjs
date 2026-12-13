// Calculate smooth closed Lorenz loop and check distribution
const sigma = 10.0;
const rho = 28.0;
const beta = 8.0 / 3.0;
const dt = 0.004;
const WARMUP = 4000;
const STEPS = 24000;

let x = 0.1, y = 0.0, z = 0.0;

for (let i = 0; i < WARMUP; i++) {
  const f = (cx, cy, cz) => [
    sigma * (cy - cx),
    cx * (rho - cz) - cy,
    cx * cy - beta * cz,
  ];
  const [k1x, k1y, k1z] = f(x, y, z);
  const [k2x, k2y, k2z] = f(x + 0.5 * dt * k1x, y + 0.5 * dt * k1y, z + 0.5 * dt * k1z);
  const [k3x, k3y, k3z] = f(x + 0.5 * dt * k2x, y + 0.5 * dt * k2y, z + 0.5 * dt * k2z);
  const [k4x, k4y, k4z] = f(x + dt * k3x, y + dt * k3y, z + dt * k3z);

  x += (dt / 6.0) * (k1x + 2 * k2x + 2 * k3x + k4x);
  y += (dt / 6.0) * (k1y + 2 * k2y + 2 * k3y + k4y);
  z += (dt / 6.0) * (k1z + 2 * k2z + 2 * k3z + k4z);
}

let minX = Infinity, maxX = -Infinity;
let minY = Infinity, maxY = -Infinity;
let minZ = Infinity, maxZ = -Infinity;

const points = [];
for (let i = 0; i < STEPS; i++) {
  const f = (cx, cy, cz) => [
    sigma * (cy - cx),
    cx * (rho - cz) - cy,
    cx * cy - beta * cz,
  ];
  const [k1x, k1y, k1z] = f(x, y, z);
  const [k2x, k2y, k2z] = f(x + 0.5 * dt * k1x, y + 0.5 * dt * k1y, z + 0.5 * dt * k1z);
  const [k3x, k3y, k3z] = f(x + 0.5 * dt * k2x, y + 0.5 * dt * k2y, z + 0.5 * dt * k2z);
  const [k4x, k4y, k4z] = f(x + dt * k3x, y + dt * k3y, z + dt * k3z);

  x += (dt / 6.0) * (k1x + 2 * k2x + 2 * k3x + k4x);
  y += (dt / 6.0) * (k1y + 2 * k2y + 2 * k3y + k4y);
  z += (dt / 6.0) * (k1z + 2 * k2z + 2 * k3z + k4z);

  if (x < minX) minX = x; if (x > maxX) maxX = x;
  if (y < minY) minY = y; if (y > maxY) maxY = y;
  if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  points.push({ x, y, z });
}

console.log("X range:", minX.toFixed(2), "to", maxX.toFixed(2), "mid:", ((minX + maxX)/2).toFixed(2));
console.log("Y range:", minY.toFixed(2), "to", maxY.toFixed(2), "mid:", ((minY + maxY)/2).toFixed(2));
console.log("Z range:", minZ.toFixed(2), "to", maxZ.toFixed(2), "mid:", ((minZ + maxZ)/2).toFixed(2));

// Check symmetry: left lobe count vs right lobe count
const leftCount = points.filter(p => p.x < 0).length;
const rightCount = points.filter(p => p.x >= 0).length;
console.log(`Left lobe: ${leftCount} (${(leftCount/STEPS*100).toFixed(1)}%), Right lobe: ${rightCount} (${(rightCount/STEPS*100).toFixed(1)}%)`);

