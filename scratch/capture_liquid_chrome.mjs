import { spawn } from "child_process";
import fs from "fs";
import path from "path";

const DEBUG_PORT = 9302;
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const htmlPath = "file:///" + path.resolve("scratch/test_liquid_chrome.html").replace(/\\/g, "/");

async function main() {
  console.log("Launching Edge on port", DEBUG_PORT);
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${DEBUG_PORT}`,
      "--window-size=390,844",
      htmlPath,
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 4000));

  try {
    const versionRes = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`);
    const targets = await versionRes.json();
    const pageTarget = targets.find((t) => t.type === "page") || targets[0];

    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));

    let msgId = 1;
    function send(method, params = {}) {
      return new Promise((resolve) => {
        const id = msgId++;
        const handler = (event) => {
          const res = JSON.parse(event.data);
          if (res.id === id) {
            ws.removeEventListener("message", handler);
            resolve(res.result);
          }
        };
        ws.addEventListener("message", handler);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });

    await new Promise((r) => setTimeout(r, 2000));

    console.log("Capturing screenshot of Liquid Chrome prototype...");
    const shot = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/liquid_chrome_prototype.png`, Buffer.from(shot.data, "base64"));
    console.log("Captured liquid_chrome_prototype.png");

    ws.close();
  } catch (e) {
    console.error("Capture error:", e);
  } finally {
    edge.kill();
    process.exit(0);
  }
}

main();

