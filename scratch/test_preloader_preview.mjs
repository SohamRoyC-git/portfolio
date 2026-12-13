import { spawn } from "child_process";
import fs from "fs";
import http from "http";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const HTTP_PORT = 3134;
const CDP_PORT = 9334;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const htmlContent = fs.readFileSync("scratch/test_preloader.html", "utf-8");
  const server = http.createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(htmlContent);
  });

  server.listen(HTTP_PORT, "127.0.0.1");

  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${CDP_PORT}`,
      `--window-size=1440,900`,
      `http://127.0.0.1:${HTTP_PORT}`,
    ],
    { stdio: "ignore" }
  );

  await sleep(1500);

  try {
    const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const tabs = await listRes.json();
    const p = tabs.find((t) => t.type === "page");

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

    // 1. Desktop shot
    await sleep(600);
    let shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/preloader_desktop_preview.png`, Buffer.from(shot.data, "base64"));
    console.log("Desktop shot captured!");

    // 2. Mobile shot
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await sleep(400);
    shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/preloader_mobile_preview.png`, Buffer.from(shot.data, "base64"));
    console.log("Mobile shot captured!");

    ws.close();
  } finally {
    edge.kill();
    server.close();
  }
}

main().catch(console.error);

