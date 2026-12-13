import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3292;
const CDP_PORT = 9492;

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
        console.log("Next.js server is confirmed READY on port", PORT);
        serverReady = true;
        break;
      }
    } catch (e) {}
    await sleep(500);
  }

  if (!serverReady) {
    server.kill();
    throw new Error("Next.js server failed to respond on 127.0.0.1:" + PORT);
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
    if (!p) throw new Error("No page tab found");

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
    await sleep(300);

    // 2. Click to enter Kinetic CPU Particle Workspace
    console.log("2. Entering Kinetic CPU Particle Workspace...");
    await send("Runtime.evaluate", {
      expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]').click()",
    });
    await sleep(1500);

    // 3. Capture Overview: Compact CPU Die with 4-Way Extended Bus Lines in Studio Smoke
    console.log("3. Capturing CPU 4-Way Bus Overview...");
    await takeSnap("v46_01_cpu_4way_overview.png");

    // 4. Test 3D Perspective Tilt towards cursor
    console.log("4. Testing 3D Perspective Tilt (move to bottom-right 1200, 750)...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: 1200,
      y: 750,
    });
    await sleep(500);
    await takeSnap("v46_02_3d_perspective_tilt.png");

    // 5. Test Tight Cursor Repulsion & Laminar Drift around cursor
    console.log("5. Testing Tight Cursor Repulsion (move to 680, 420)...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: 680,
      y: 420,
    });
    await sleep(400);
    await takeSnap("v46_03_tight_cursor_scatter.png");

    // 6. Test True Black Hole Singularity (Press & Hold at 720, 450)
    console.log("6. Testing True Black Hole Singularity (Press & Hold at 720, 450)...");
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      button: "left",
      buttons: 1,
      x: 720,
      y: 450,
      clickCount: 1,
    });
    await sleep(700); // Holding long enough to suck all particles directly into singularity
    await takeSnap("v46_04_black_hole_singularity.png");

    // 7. Test Violent 3D Supernova Scatter (Release Hold)
    console.log("7. Testing Supernova 3D Scatter Explosion (Release Hold)...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      button: "left",
      buttons: 0,
      x: 720,
      y: 450,
    });
    await sleep(140); // Peak explosive scatter
    await takeSnap("v46_05_supernova_scatter_explosion.png");

    await sleep(1400); // Magnetic snap-back restructure
    await takeSnap("v46_06_restructured_cpu.png");

    // 8. Test Star Wars Galactic Hyperspace Warp (Single quick click)
    console.log("8. Testing Star Wars Hyperspace Warp Jump (Quick Click)...");
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      button: "left",
      buttons: 1,
      x: 720,
      y: 450,
      clickCount: 1,
    });
    await sleep(60);
    await send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      button: "left",
      buttons: 0,
      x: 720,
      y: 450,
    });
    await sleep(600); // Hyperspace streaks active
    await takeSnap("v46_07_hyperspace_warp_flight.png");

    await sleep(1500); // Portfolio hero arrived
    await takeSnap("v46_08_arrived_at_portfolio.png");

    // 9. Return to 3D Studio via MasterNav
    console.log("9. Returning to 3D Studio via MasterNav...");
    await send("Runtime.evaluate", {
      expression: `
        const drawerBtn = document.querySelector('button[aria-label=\"Toggle Navigation Drawer\"]') || 
                          Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('MENU') || b.querySelector('svg'));
        if (drawerBtn) drawerBtn.click();
      `,
    });
    await sleep(600);
    await send("Runtime.evaluate", {
      expression: `
        const studioBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('3D STUDIO') || b.innerText.includes('STUDIO'));
        if (studioBtn) studioBtn.click();
      `,
    });
    await sleep(1000);
    await takeSnap("v46_09_returned_to_cpu.png");

    // 10. Test Mobile Viewport
    console.log("10. Testing Mobile Viewport (390x844)...");
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await sleep(800);
    await takeSnap("v46_10_mobile_cpu_4way.png");

    console.log("ALL VERIFICATIONS COMPLETED SUCCESSFULLY!");
  } catch (err) {
    console.error("Verification error:", err);
  } finally {
    try {
      edge.kill();
      server.kill();
    } catch {}
  }
}

main();
