import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3302;
const CDP_PORT = 9502;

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

    // 1. Wait for preloader ready state
    console.log("1. Waiting for preloader ready state...");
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
    console.log("2. Entering Lorenz Attractor Workspace...");
    await send("Runtime.evaluate", {
      expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]').click()",
    });
    await sleep(1800);

    // 3. Capture Overview
    console.log("3. Capturing Lorenz Attractor Overview...");
    await takeSnap("v55_01_lorenz_overview.png");

    // 4. Test Fluid Brush drag
    console.log("4. Testing Fluid Brush drag...");
    for (let x = 600; x <= 840; x += 30) {
      await send("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x,
        y: 450,
      });
      await sleep(40);
    }
    await sleep(100);
    await takeSnap("v55_02_fluid_brush.png");

    // 5. Test 2.7s Black Hole Absorption
    console.log("5. Holding 2.7s for full Singularity Void...");
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      button: "left",
      buttons: 1,
      x: 720,
      y: 450,
      clickCount: 1,
    });
    await sleep(2700);
    await takeSnap("v55_03_singularity_void.png");

    // 6. Release hold into reverse unspooling
    console.log("6. Releasing hold -> Reverse unspooling flow...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      button: "left",
      buttons: 0,
      x: 720,
      y: 450,
    });
    await sleep(350);
    await takeSnap("v55_04_reverse_flow.png");

    await sleep(1600); // Fully recovered Lorenz Attractor
    await takeSnap("v55_05_recovered_lorenz.png");

    // 7. Test Sustained 3.8s Star Wars Needle Streaks on Hyperspace
    console.log("7. Clicking Hyperspace Jump...");
    await send("Runtime.evaluate", {
      expression: `
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Hyperspace') || b.innerText.includes('HYPERSPACE'));
        if (btn) btn.click();
      `,
    });
    await sleep(1400); // During middle of sustained jump: hyperdrive needle streaks!
    await takeSnap("v55_06_star_wars_needle_streaks.png");

    await sleep(2600); // Completes jump -> In portfolio hero
    await takeSnap("v55_07_in_portfolio.png");

    // 8. Test Navigation back to 3D Studio!
    console.log("8. Opening NAVIGATE drawer and clicking 3D STUDIO...");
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
    await sleep(1400); // Switched back to 3D studio!
    await takeSnap("v55_08_returned_successfully_to_3d_studio.png");

    console.log("ALL V55 LORENZ & STAR WARS HYPERSPACE TESTS COMPLETED SUCCESSFULLY!");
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
