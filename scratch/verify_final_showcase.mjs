import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3304;
const CDP_PORT = 9504;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Starting Next.js on port", PORT);
  const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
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

    // 1. Preloader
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

    // 3. Capture Overview
    console.log("Capturing 1. Lorenz Attractor Overview...");
    await takeSnap("final_01_lorenz_overview.png");

    // 4. Test Fluid Brush drag
    console.log("Capturing 2. Fluid Brush Motion...");
    for (let x = 600; x <= 840; x += 30) {
      await send("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x,
        y: 450,
      });
      await sleep(40);
    }
    await sleep(100);
    await takeSnap("final_02_fluid_brush_motion.png");

    // 5. 2.7s Black Hole Absorption
    console.log("Capturing 3. 2.5s Singularity Void with Pulsating Light...");
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      button: "left",
      buttons: 1,
      x: 720,
      y: 450,
      clickCount: 1,
    });
    await sleep(2700);
    await takeSnap("final_03_singularity_void_pulsating_light.png");

    // 6. Release hold -> Reverse unspooling flow
    console.log("Capturing 4. Reverse Unspooling Scatter Flow...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      button: "left",
      buttons: 0,
      x: 720,
      y: 450,
    });
    await sleep(350);
    await takeSnap("final_04_reverse_unspooling_flow.png");

    await sleep(1800); // Fully recovered Lorenz Attractor

    // 7. Sustained 3.8s Star Wars Lightspeed Hyperspace Jump
    console.log("Capturing 5. Star Wars Lightspeed Hyperspace Jump...");
    await send("Runtime.evaluate", {
      expression: `
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Hyperspace') || b.innerText.includes('HYPERSPACE'));
        if (btn) btn.click();
      `,
    });
    await sleep(1400); // Capture needle streaks at peak hyperdrive velocity
    await takeSnap("final_05_star_wars_hyperspace_needle_streaks.png");

    // Allow full 3.8s hyperspace warp transition to complete
    await sleep(2800);
    console.log("Capturing 6. Portfolio Hero Section...");
    await takeSnap("final_06_portfolio_hero.png");

    // 8. Test Navigation roundtrip back to 3D Studio
    console.log("Capturing 7. Navigation Roundtrip back to 3D Studio...");
    await send("Runtime.evaluate", {
      expression: `
        const navBtn = document.querySelector('button[aria-label=\"Toggle Navigation Menu\"]');
        if (navBtn) navBtn.click();
      `,
    });
    await sleep(700);
    await send("Runtime.evaluate", {
      expression: `
        const studioBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('3D STUDIO'));
        if (studioBtn) studioBtn.click();
      `,
    });
    await sleep(2000); // Allow smooth transition and camera reset
    await takeSnap("final_07_returned_successfully_to_3d_studio.png");

    console.log("ALL SHOWCASE SCREENSHOTS GENERATED SUCCESSFULLY!");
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

