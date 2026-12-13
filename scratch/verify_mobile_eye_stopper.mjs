import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3307;
const CDP_PORT = 9507;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    shell: false,
    stdio: "pipe",
  });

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

  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${CDP_PORT}`,
      `--window-size=390,844`,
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

    // Set mobile device metrics emulation
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 3,
      mobile: true,
    });

    for (let i = 0; i < 50; i++) {
      const readyRes = await send("Runtime.evaluate", {
        expression: "document.body.innerText.includes('CLICK OR PRESS ENTER')",
        returnByValue: true,
      });
      if (readyRes.result?.value) break;
      await sleep(200);
    }
    await sleep(400);

    // Enter 3D studio
    await send("Runtime.evaluate", {
      expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]').click()",
    });
    await sleep(1800);

    const snap = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/mobile_01_eye_stopper_portrait.png`, Buffer.from(snap.data, "base64"));
    console.log("Saved mobile_01_eye_stopper_portrait.png");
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

