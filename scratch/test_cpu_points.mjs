// Test CPU point-cloud generation
const PARTICLE_COUNT = 80000;
const positions = new Float32Array(PARTICLE_COUNT * 3);
const colors = new Float32Array(PARTICLE_COUNT * 3);

// Generate CPU structure:
// 1. Central Core Die (40% of particles)
// 2. Bus Traces & Interconnects (25% of particles)
// 3. Substrate & Heat Spreader Frame (20% of particles)
// 4. Pin Grid Array (10% of particles)
// 5. Ambient Micro-Dust Halo (5% of particles)

let idx = 0;
function addPoint(x, y, z, shade) {
  if (idx >= PARTICLE_COUNT) return;
  positions[idx * 3] = x;
  positions[idx * 3 + 1] = y;
  positions[idx * 3 + 2] = z;
  colors[idx * 3] = shade[0];
  colors[idx * 3 + 1] = shade[1];
  colors[idx * 3 + 2] = shade[2];
  idx++;
}

// Sand / Champagne palette variants
const SAND_LIGHT = [0.98, 0.94, 0.88]; // #FFF8F0
const SAND_MID = [0.92, 0.84, 0.73];   // #EBD6BA
const SAND_WARM = [0.85, 0.74, 0.60];  // #D9BD99
const SAND_DARK = [0.72, 0.60, 0.46];  // #B89975

console.log("Testing procedural CPU point generation...");

// 1. Central Core Die: 4x4 compute cluster
const dieSize = 1.0;
const dieCount = Math.floor(PARTICLE_COUNT * 0.40);
for (let i = 0; i < dieCount; i++) {
  // 16 core blocks
  const coreX = Math.floor(Math.random() * 4);
  const coreY = Math.floor(Math.random() * 4);
  const coreOriginX = -dieSize * 0.5 + coreX * (dieSize / 4) + 0.02;
  const coreOriginY = -dieSize * 0.5 + coreY * (dieSize / 4) + 0.02;
  const x = coreOriginX + Math.random() * (dieSize / 4 - 0.04);
  const y = coreOriginY + Math.random() * (dieSize / 4 - 0.04);
  const z = (Math.random() - 0.5) * 0.04;
  const shade = Math.random() > 0.5 ? SAND_LIGHT : SAND_MID;
  addPoint(x, y, z, shade);
}

// 2. Bus Traces & Interconnects
const traceCount = Math.floor(PARTICLE_COUNT * 0.25);
for (let i = 0; i < traceCount; i++) {
  const angle = (Math.floor(Math.random() * 32) / 32) * Math.PI * 2;
  const r = 0.55 + Math.random() * 0.55;
  const x = Math.cos(angle) * r + (Math.random() - 0.5) * 0.02;
  const y = Math.sin(angle) * r + (Math.random() - 0.5) * 0.02;
  const z = (Math.random() - 0.5) * 0.03;
  addPoint(x, y, z, Math.random() > 0.6 ? SAND_WARM : SAND_MID);
}

// 3. Substrate & Outer Heat Spreader Frame
const frameCount = Math.floor(PARTICLE_COUNT * 0.20);
const frameSize = 1.8;
for (let i = 0; i < frameCount; i++) {
  // Beveled outer square
  const side = Math.floor(Math.random() * 4);
  let x = 0, y = 0;
  const t = (Math.random() - 0.5) * frameSize;
  const offset = frameSize * 0.5 * (Math.random() > 0.5 ? 1 : -1);
  if (side === 0 || side === 1) {
    x = t;
    y = offset + (Math.random() - 0.5) * 0.05;
  } else {
    x = offset + (Math.random() - 0.5) * 0.05;
    y = t;
  }
  const z = (Math.random() - 0.5) * 0.06;
  addPoint(x, y, z, Math.random() > 0.7 ? SAND_LIGHT : SAND_DARK);
}

// 4. Pin Grid Array (Perimeter Contact Pins)
const pinCount = Math.floor(PARTICLE_COUNT * 0.10);
for (let i = 0; i < pinCount; i++) {
  const pinX = (Math.floor(Math.random() * 28) - 14) * 0.07;
  const pinY = (Math.floor(Math.random() * 28) - 14) * 0.07;
  // skip center die
  if (Math.abs(pinX) < 0.6 && Math.abs(pinY) < 0.6) continue;
  addPoint(pinX, pinY, -0.05 + (Math.random() - 0.5) * 0.02, SAND_WARM);
}

// 5. Fill remaining with ambient dust halo
while (idx < PARTICLE_COUNT) {
  const r = Math.random() * 2.2;
  const theta = Math.random() * Math.PI * 2;
  const phi = (Math.random() - 0.5) * Math.PI;
  const x = r * Math.cos(theta) * Math.cos(phi);
  const y = r * Math.sin(theta) * Math.cos(phi);
  const z = r * Math.sin(phi) * 0.25;
  addPoint(x, y, z, SAND_DARK);
}

console.log(`Successfully generated ${idx} CPU structure particles!`);

