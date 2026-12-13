import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3155;
const CDP_PORT = 9355;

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

  await sleep(2000);

  try {
    const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const tabs = await listRes.json();
    const p = tabs.find((t) => t.type === "page");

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

    // 1. Desktop Stage 1: Initial Name Reveal (at ~400ms)
    console.log("Capturing Stage 1: SOHAM dot-matrix name...");
    await sleep(500);
    await takeSnap("v34_monolith_01_name_desktop.png");

    // 2. Desktop Stage 2 / 3: After buffer completes (~2500ms)
    console.log("Waiting for asset preloading & ready prompt...");
    await sleep(2200);
    await takeSnap("v34_monolith_02_ready_desktop.png");

    // 3. Trigger 3D Dolly Zoom via Enter keypress
    console.log("Triggering 3D Dolly Zoom via Enter keypress...");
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

    // 4. Capture mid-zoom (~700ms in)
    await sleep(700);
    await takeSnap("v34_monolith_03_zoom_mid.png");

    // 5. Capture full terrace hero reveal (~1500ms later)
    await sleep(1500);
    await takeSnap("v34_monolith_04_terrace_revealed.png");

    // 6. Mobile Test at 390x844
    console.log("Switching to Mobile 390x844...");
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });

    await send("Page.reload");
    await sleep(600);
    await takeSnap("v34_monolith_05_mobile_name.png");

    await sleep(2200);
    await takeSnap("v34_monolith_06_mobile_ready.png");

    // Tap to enter on mobile
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      x: 195,
      y: 422,
      button: "left",
      clickCount: 1,
    });
    await send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      x: 195,
      y: 422,
      button: "left",
      clickCount: 1,
    });

    await sleep(1800);
    await takeSnap("v34_monolith_07_mobile_terrace.png");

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

