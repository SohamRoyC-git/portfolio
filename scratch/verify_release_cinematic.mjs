import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3306;
const CDP_PORT = 9506;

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
    await sleep(1800);

    // 3. Capture Velvet Obsidian Studio Mist Overview with 12k particles
    console.log("Capturing 1. Velvet Obsidian Studio Mist (12k particles)...");
    await takeSnap("obsidian_01_lorenz_velvet_mist.png");

    // 4. Hold at point (720, 480) - initiate cascading accretion stream intake
    console.log("Pressing pointer to initiate cascading accretion intake...");
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      button: "left",
      buttons: 1,
      x: 720,
      y: 480,
      clickCount: 1,
    });

    // Capture midway through intake (1.3s) - showing structure spiraling into black hole
    await sleep(1300);
    console.log("Capturing 2. Cascading Accretion Stream Intake (1.3s in)...");
    await takeSnap("obsidian_02_cascading_accretion_intake.png");

    // Continue holding to 2.8s for full singularity void
    await sleep(1600);
    console.log("Capturing 3. Full Singularity Void with Pulsating Core (>2.8s)...");
    await takeSnap("obsidian_03_singularity_void.png");

    // 5. Release hold for reverse unspooling flow
    console.log("Releasing hold to trigger reverse unspooling flow...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      button: "left",
      buttons: 0,
      x: 720,
      y: 480,
    });

    // Capture reverse unspooling stream (~400ms post-release)
    await sleep(400);
    console.log("Capturing 4. Reverse Unspooling Stream (400ms post-release)...");
    await takeSnap("obsidian_04_reverse_unspooling_bloom.png");

    // Capture reconnected equilibrium (~2200ms post-release)
    await sleep(1800);
    console.log("Capturing 5. Reconnected Dynamic Equilibrium...");
    await takeSnap("obsidian_05_reconnected_equilibrium.png");

    console.log("ALL OBSIDIAN SHOWCASE SCREENSHOTS GENERATED!");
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
