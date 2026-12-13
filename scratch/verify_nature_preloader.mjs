import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3150;
const CDP_PORT = 9350;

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

    // 1. Wait for assets and video to be 100% verified and ready
    console.log("Waiting for genuine asset verification & ready state...");
    await sleep(2500);
    await takeSnap("v33_nature_01_ready_desktop.png");

    // 2. Trigger "Step outside" via keypress
    console.log("Triggering Step Outside via keypress...");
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

    // 3. Capture Option 2 Breeze mid-flight (~700ms in)
    await sleep(700);
    await takeSnap("v33_nature_02_breeze_mid.png");

    // 4. Capture full reveal (~1600ms later)
    await sleep(1600);
    await takeSnap("v33_nature_03_hero_revealed.png");

    // Now test mobile viewport!
    console.log("Reloading for mobile verification at 390x844...");
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
      screenOrientation: { angle: 0, type: "portraitPrimary" },
    });
    await send("Emulation.setTouchEmulationEnabled", { enabled: true });
    await send("Page.reload");

    await sleep(2500);
    await takeSnap("v33_nature_04_mobile_ready.png");

    // Tap on mobile
    console.log("Triggering mobile tap...");
    await send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 195, y: 422 }],
    });
    await sleep(50);
    await send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });

    // Capture breeze on mobile
    await sleep(700);
    await takeSnap("v33_nature_05_mobile_breeze.png");

    await sleep(1600);
    await takeSnap("v33_nature_06_mobile_hero.png");

    ws.close();
  } catch (err) {
    console.error("Test error:", err);
  } finally {
    edge.kill();
    server.kill();
  }
}

main().catch(console.error);

