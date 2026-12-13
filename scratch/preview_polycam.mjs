import { spawn } from "child_process";
import http from "http";
import fs from "fs";
import path from "path";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3888;
const CDP_PORT = 9888;

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

const server = http.createServer((req, res) => {
  if (req.url === "/" || req.url === "/index.html") {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(fs.readFileSync("scratch/test_polycam_render.html"));
  } else if (req.url.startsWith("/models/")) {
    const file = path.join("public", req.url);
    if (fs.existsSync(file)) {
      res.writeHead(200, { "Content-Type": "model/gltf-binary" });
      res.end(fs.readFileSync(file));
    } else {
      res.writeHead(404);
      res.end();
    }
  } else {
    res.writeHead(404);
    res.end();
  }
});

server.listen(PORT, async () => {
  console.log("Static server running on", PORT);

  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${CDP_PORT}`,
      `--window-size=1280,720`,
      `http://localhost:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  await sleep(1500);

  try {
    const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const tabs = await listRes.json();
    const p = tabs?.find((t) => t.type === "page");
    if (!p) throw new Error("No page");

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

    // Wait for model ready
    for (let i = 0; i < 30; i++) {
      const ready = await send("Runtime.evaluate", { expression: "window.__MODEL_READY === true", returnByValue: true });
      if (ready.result?.value) break;
      await sleep(300);
    }
    await sleep(500);

    const snap = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/polycam_raw_preview.png`, Buffer.from(snap.data, "base64"));
    console.log("Saved polycam_raw_preview.png!");

    ws.close();
  } catch (err) {
    console.error(err);
  } finally {
    edge.kill();
    server.close();
    process.exit(0);
  }
});

