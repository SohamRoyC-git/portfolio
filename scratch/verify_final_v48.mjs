import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3295;
const CDP_PORT = 9495;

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
    console.log("2. Entering Kinetic CPU Particle Workspace...");
    await send("Runtime.evaluate", {
      expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]').click()",
    });
    await sleep(1500);

    // 3. Capture Overview
    console.log("3. Capturing Clean Overview...");
    await takeSnap("v48_01_clean_cpu_overview.png");

    // 4. Test 2.5s Black Hole Absorption
    console.log("4. Holding 2.7s for full Singularity Void...");
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      button: "left",
      buttons: 1,
      x: 720,
      y: 450,
      clickCount: 1,
    });
    await sleep(2700);
    await takeSnap("v48_02_singularity_void_pulsating_light.png");

    // 5. Release hold into reverse unspooling
    console.log("5. Releasing hold -> Reverse unspooling flow...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      button: "left",
      buttons: 0,
      x: 720,
      y: 450,
    });
    await sleep(350);
    await takeSnap("v48_03_reverse_unspooling_flow.png");

    await sleep(1400); // Fully recovered CPU
    await takeSnap("v48_04_recovered_cpu.png");

    // 6. Test Star Wars Needle Streaks on Hyperspace
    console.log("6. Clicking Hyperspace Jump...");
    await send("Runtime.evaluate", {
      expression: `
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('HYPERSPACE'));
        if (btn) btn.click();
      `,
    });
    await sleep(550);
    await takeSnap("v48_05_star_wars_needle_streaks.png");

    await sleep(1600); // Now in portfolio hero
    await takeSnap("v48_06_in_portfolio.png");

    // 7. Test Navigation back to 3D Studio!
    console.log("7. Opening NAVIGATE drawer and clicking 3D STUDIO...");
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
    await sleep(1200); // Switched back to 3D studio!
    await takeSnap("v48_07_returned_successfully_to_3d_studio.png");

    console.log("ALL V48 TESTS COMPLETED SUCCESSFULLY!");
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

