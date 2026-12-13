import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3310;
const CDP_PORT = 9510;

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

    // 1. Wait for preloader
    for (let i = 0; i < 50; i++) {
      const readyRes = await send("Runtime.evaluate", {
        expression: "document.body.innerText.includes('CLICK OR PRESS ENTER')",
        returnByValue: true,
      });
      if (readyRes.result?.value) break;
      await sleep(200);
    }
    await sleep(400);

    // 2. Enter 3D studio
    await send("Runtime.evaluate", {
      expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]').click()",
    });
    await sleep(2000);

    // 2b. Capture Desktop Overview (6.4k stardust embers, commanding bigger structure, bottom telemetry)
    console.log("Capturing 0. Desktop Overview with Bigger Structure & Telemetry...");
    await takeSnap("condense_00_desktop_bigger_structure.png");

    // 3. Initiate hold at (720, 480) for Direct Inward Intake into Black Hole
    console.log("Pressing pointer to initiate direct inward plunge intake...");
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      button: "left",
      buttons: 1,
      x: 720,
      y: 480,
      clickCount: 1,
    });

    // Capture midway through intake (1.2s) - verify NO circling ring, direct plunge
    await sleep(1200);
    console.log("Capturing 1. Direct Inward Plunge (1.2s in, no circle)...");
    await takeSnap("condense_01_direct_inward_intake.png");

    // Hold until >2.8s for complete singularity void
    await sleep(1800);
    console.log("Capturing 2. Full Singularity Void with Pulsating Core...");
    await takeSnap("condense_02_singularity_void.png");

    // Release hold to trigger Supernova & Slow Condensation
    console.log("Releasing hold for Supernova & Slow Condensation...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      button: "left",
      buttons: 0,
      x: 720,
      y: 480,
    });

    // Capture 3: Supernova 3D Blast & Shockwave (~240ms post-release)
    await sleep(240);
    console.log("Capturing 3. Supernova 3D Volumetric Starburst (240ms post-release)...");
    await takeSnap("condense_03_supernova_3d_blast.png");

    // Capture 4: Celestial Nebula Stardust Drift (~950ms post-release)
    await sleep(710);
    console.log("Capturing 4. Celestial Nebula Stardust Drift (950ms post-release)...");
    await takeSnap("condense_04_celestial_nebula_drift.png");

    // Capture 5: Slow Celestial Condensation (~2400ms post-release - wings slowly forming)
    await sleep(1450);
    console.log("Capturing 5. Slow Celestial Condensation into Lorenz Wings (2400ms post-release)...");
    await takeSnap("condense_05_slow_manifold_condensation.png");

    // Capture 6: Equilibrium Restored (~4000ms post-release)
    await sleep(1700);
    console.log("Capturing 6. Reconnected Equilibrium Flow...");
    await takeSnap("condense_06_equilibrium_reconnected.png");

    console.log("ALL SLOW CONDENSATION SCREENSHOTS GENERATED SUCCESSFULLY!");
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

