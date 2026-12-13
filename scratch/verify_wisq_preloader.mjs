import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3175;
const CDP_PORT = 9375;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Starting Next.js on port", PORT);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    shell: true,
    stdio: "pipe",
  });

  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`http://localhost:${PORT}`);
      if (res.ok) {
        console.log("Next.js server is ready!");
        break;
      }
    } catch (e) {}
    await sleep(500);
  }

  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${CDP_PORT}`,
      `--window-size=1440,900`,
      `http://localhost:${PORT}`,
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

    // 1. Desktop: Photorealistic 3D Room & Laptop loading state (~600ms)
    console.log("Capturing 3D Studio & Minimalist Screen (Desktop)...");
    await sleep(600);
    await takeSnap("v36_wisq_01_desktop_loading.png");

    // 2. Desktop: 100% Ready State (~2200ms)
    console.log("Waiting for 100% ready state...");
    await sleep(2200);
    await takeSnap("v36_wisq_02_desktop_ready.png");

    // 3. Move mouse to demonstrate 3D spatial tilt
    console.log("Simulating mouse parallax...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: 1100,
      y: 200,
    });
    await sleep(400);
    await takeSnap("v36_wisq_03_desktop_parallax.png");

    // 4. Trigger 3D Dolly Zoom via Enter keypress
    console.log("Triggering 3D Camera Dolly Zoom...");
    await send("Input.dispatchKeyEvent", {
      type: "keyDown",
      key: "Enter",
      code: "Enter",
    });
    await send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key: "Enter",
      code: "Enter",
    });

    // 5. Capture mid-zoom (~750ms in)
    await sleep(750);
    await takeSnap("v36_wisq_04_desktop_zoom_mid.png");

    // 6. Capture terrace hero fully revealed (~1600ms later)
    await sleep(1600);
    await takeSnap("v36_wisq_05_desktop_terrace.png");

    // 7. Mobile Verification at 390x844
    console.log("Switching to Mobile 390x844...");
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });

    await send("Page.reload");
    await sleep(800);
    await takeSnap("v36_wisq_06_mobile_loading.png");

    await sleep(2200);
    await takeSnap("v36_wisq_07_mobile_ready.png");

    console.log("All visual verification tests completed successfully!");
  } catch (err) {
    console.error("Test error:", err);
  } finally {
    edge.kill();
    server.kill();
    process.exit(0);
  }
}

main();

