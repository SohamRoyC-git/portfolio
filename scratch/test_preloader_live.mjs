import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3140;
const CDP_PORT = 9340;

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

    // 1. Wait for loading bar to reach 100% and show "PRESS ANY KEY TO ENTER"
    console.log("Waiting for preloader 100% ready state...");
    await sleep(2200);

    await takeSnap("v32_preloader_01_ready_desktop.png");

    // 2. Trigger "Enter" (click anywhere on screen) to initiate the Breeze Reveal
    console.log("Triggering Breeze Reveal...");
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      x: 720,
      y: 450,
      button: "left",
      clickCount: 1,
    });
    await send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      x: 720,
      y: 450,
      button: "left",
      clickCount: 1,
    });

    // Capture breeze mid-flight (~350ms)
    await sleep(350);
    await takeSnap("v32_preloader_02_breeze_flying.png");

    // Capture full hero reveal (~800ms)
    await sleep(800);
    await takeSnap("v32_preloader_03_hero_revealed.png");

    ws.close();
  } catch (err) {
    console.error("Test error:", err);
  } finally {
    edge.kill();
    server.kill();
  }
}

main().catch(console.error);

