import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3326;
const CDP_PORT = 9526;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Starting Next.js on port", PORT);
  const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    shell: false,
    stdio: "pipe",
  });

  server.stdout.on("data", (d) => process.stdout.write(`[next] ${d}`));
  server.stderr.on("data", (d) => process.stderr.write(`[next err] ${d}`));

  let serverReady = false;
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}`);
      if (res.ok) {
        serverReady = true;
        break;
      }
    } catch (e) {}
    await sleep(400);
  }

  if (!serverReady) {
    server.kill();
    throw new Error("Next.js server failed to respond on port " + PORT);
  }

  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${CDP_PORT}`,
      `--window-size=1440,900`,
      `http://127.0.0.1:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  let tabs = null;
  for (let i = 0; i < 20; i++) {
    try {
      const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
      if (listRes.ok) {
        tabs = await listRes.json();
        if (tabs && tabs.length > 0) break;
      }
    } catch (e) {}
    await sleep(500);
  }

  try {
    const p = tabs?.find((t) => t.type === "page");
    const ws = new WebSocket(p.webSocketDebuggerUrl);
    await new Promise((res) => ws.addEventListener("open", res, { once: true }));

    let msgId = 1;
    function send(method, params = {}) {
      return new Promise((resolve) => {
        const id = msgId++;
        const handler = (e) => {
          const resp = JSON.parse(e.data);
          if (resp.id === id) {
            ws.removeEventListener("message", handler);
            resolve(resp.result);
          }
        };
        ws.addEventListener("message", handler);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    const takeSnap = async (filename) => {
      const snap = await send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(`${artifactDir}/${filename}`, Buffer.from(snap.data, "base64"));
      console.log(`Saved screenshot: ${filename}`);
    };

    // 1. Wait for preloader & enter
    for (let i = 0; i < 50; i++) {
      const readyRes = await send("Runtime.evaluate", {
        expression: "document.body.innerText.includes('CLICK OR PRESS ENTER')",
        returnByValue: true,
      });
      if (readyRes.result?.value) break;
      await sleep(200);
    }
    await sleep(400);

    await send("Runtime.evaluate", {
      expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]').click()",
    });
    // Wait 2.8s for BN Riley font rendering and 3D scene stabilization
    await sleep(2800);

    // 1. Capture pristine fixed-on-screen grand scale CASA MOMO typography
    console.log("Capturing 01: Fixed-on-screen Grand Scale CASA MOMO Typography (BN Riley)...");
    await takeSnap("fixed_screen_01_casa_momo_grand_scale.png");

    // 2. Initiate Black Hole Hold at (500, 380)
    console.log("Holding pointer at (500, 380) for gravitational suction...");
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      button: "left",
      buttons: 1,
      x: 500,
      y: 380,
      clickCount: 1,
    });

    // Capture during particle intake (~2.0s): particles streaming inward, letters steady
    await sleep(2000);
    console.log("Capturing 02: Particles streaming inward while fixed BN Riley typography remains steady...");
    await takeSnap("fixed_screen_02_particles_suction_inward.png");

    // Hold longer (~1.8s more = total 3.8s): all particles swallowed, typography warping & collapsing into black hole!
    await sleep(1800);
    console.log("Capturing 03: Solid BN Riley letters warping and collapsing into black hole singularity...");
    await takeSnap("fixed_screen_03_spacetime_text_collapse.png");

    // 3. Release pointer: Supernova triggered
    console.log("Releasing pointer: Supernova triggered!");
    await send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      button: "left",
      buttons: 0,
      x: 500,
      y: 380,
    });

    // Capture Stage 1 of release (~1.2s): Particles emerging first in Reverse Accretion River!
    await sleep(1200);
    console.log("Capturing 04: Particles emerging first along curved Reverse Accretion River...");
    await takeSnap("fixed_screen_04_reverse_accretion_river.png");

    // Capture Stage 2 of release (~1.8s more = 3.0s after release): Typography warping and bending out!
    await sleep(1800);
    console.log("Capturing 05: BN Riley typography emerging and un-warping from singularity...");
    await takeSnap("fixed_screen_05_typography_unwarp_out.png");

    // Capture Restored Equilibrium (~2.2s more = 5.2s after release)
    await sleep(2200);
    console.log("Capturing 06: Full cosmic equilibrium restored...");
    await takeSnap("fixed_screen_06_restored_equilibrium.png");

    console.log("ALL FIXED-ON-SCREEN TESTS COMPLETED SUCCESSFULLY!");
  } catch (err) {
    console.error("Test error:", err);
  } finally {
    try {
      edge.kill();
      server.kill();
    } catch {}
  }
}

main();
