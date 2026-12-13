// Benchmark physics loop for 50,000 particles
const COUNT = 50000;
const pos = new Float32Array(COUNT * 3);
const target = new Float32Array(COUNT * 3);
const vel = new Float32Array(COUNT * 3);

// Initialize
for (let i = 0; i < COUNT * 3; i++) {
  pos[i] = (Math.random() - 0.5) * 2;
  target[i] = (Math.random() - 0.5) * 2;
  vel[i] = 0;
}

const mouseX = 0.2;
const mouseY = 0.1;
const isHolding = true;
const holdX = 0.0;
const holdY = 0.0;
const dt = 0.016;

console.log("Benchmarking 100 frames of 50,000 particles physics...");
const t0 = performance.now();

for (let frame = 0; frame < 100; frame++) {
  for (let i = 0; i < COUNT; i++) {
    const idx = i * 3;
    let px = pos[idx];
    let py = pos[idx + 1];
    let pz = pos[idx + 2];
    let vx = vel[idx];
    let vy = vel[idx + 1];
    let vz = vel[idx + 2];

    if (isHolding) {
      // Black hole pull
      const dx = holdX - px;
      const dy = holdY - py;
      const d = Math.sqrt(dx * dx + dy * dy) + 0.05;
      vx += (dx / d * 2.5 - dy / d * 1.2) * dt;
      vy += (dy / d * 2.5 + dx / d * 1.2) * dt;
      vz += (-pz) * dt * 2.0;
      vx *= 0.92;
      vy *= 0.92;
      vz *= 0.92;
    } else {
      // Spring return to target
      vx += (target[idx] - px) * 8.0 * dt;
      vy += (target[idx + 1] - py) * 8.0 * dt;
      vz += (target[idx + 2] - pz) * 8.0 * dt;

      // Mouse scatter
      const mdx = px - mouseX;
      const mdy = py - mouseY;
      const md2 = mdx * mdx + mdy * mdy;
      if (md2 < 0.25) {
        const md = Math.sqrt(md2) + 0.001;
        const force = (0.5 - md) * 4.0;
        vx += (mdx / md) * force * dt;
        vy += (mdy / md) * force * dt;
      }

      vx *= 0.92;
      vy *= 0.92;
      vz *= 0.92;
    }

    pos[idx] = px + vx;
    pos[idx + 1] = py + vy;
    pos[idx + 2] = pz + vz;
    vel[idx] = vx;
    vel[idx + 1] = vy;
    vel[idx + 2] = vz;
  }
}

const t1 = performance.now();
const avgMs = (t1 - t0) / 100;
console.log(`100 frames completed in ${(t1 - t0).toFixed(2)}ms`);
console.log(`Average time per frame: ${avgMs.toFixed(2)}ms!`);
console.log(`Frame rate capability: ${(1000 / avgMs).toFixed(0)} FPS!`);

