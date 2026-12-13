import http from "http";
import fs from "fs";
import path from "path";
import { spawn } from "child_process";

const PORT = 8089;
const CDP_PORT = 9489;
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

const mimeTypes = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".wasm": "application/wasm",
  ".json": "application/json",
  ".gltf": "model/gltf+json",
  ".glb": "model/gltf-binary",
  ".bin": "application/octet-stream",
  ".png": "image/png",
  ".jpg": "image/jpeg"
};

const server = http.createServer((req, res) => {
  let reqPath = req.url.split("?")[0];
  if (reqPath === "/") reqPath = "/scratch/test_models.html";

  let filePath;
  if (reqPath.startsWith("/node_modules/")) {
    filePath = path.join(process.cwd(), reqPath);
  } else if (reqPath.startsWith("/models/") || reqPath.startsWith("/draco/")) {
    filePath = path.join(process.cwd(), "public", reqPath);
  } else {
    filePath = path.join(process.cwd(), reqPath.replace(/^\//, ""));
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath);
    res.writeHead(200, {
      "Content-Type": mimeTypes[ext] || "application/octet-stream",
      "Access-Control-Allow-Origin": "*"
    });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404);
    res.end("Not found: " + reqPath);
  }
});

server.listen(PORT, async () => {
  console.log("Static server running on http://localhost:" + PORT);

  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${CDP_PORT}`,
      `--window-size=1280,800`,
      `http://localhost:${PORT}`
    ],
    { stdio: "ignore" }
  );

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  let ws = null;

  for (let i = 0; i < 20; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
      if (res.ok) {
        const tabs = await res.json();
        const p = tabs.find(t => t.type === "page");
        if (p) {
          ws = new WebSocket(p.webSocketDebuggerUrl);
          await new Promise(r => ws.addEventListener("open", r, { once: true }));
          break;
        }
      }
    } catch (e) {}
    await sleep(500);
  }

  if (!ws) {
    console.error("Failed to connect to CDP");
    edge.kill();
    server.close();
    process.exit(1);
  }

  console.log("Connected to CDP! Waiting 3s for models to load...");
  await sleep(3500);

  let id = 1;
  const send = (method, params = {}) => new Promise((resolve) => {
    const curId = id++;
    const handler = (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.id === curId) {
        ws.removeEventListener("message", handler);
        resolve(msg.result);
      }
    };
    ws.addEventListener("message", handler);
    ws.send(JSON.stringify({ id: curId, method, params }));
  });

  const res = await send("Runtime.evaluate", {
    expression: "JSON.stringify(window.__MODEL_RESULTS__)",
    returnByValue: true
  });

  console.log("Model loading results:");
  console.log(res?.result?.value);

  // Capture screenshot
  const shot = await send("Page.captureScreenshot", { format: "png" });
  if (shot?.data) {
    fs.writeFileSync("scratch/models_test_render.png", Buffer.from(shot.data, "base64"));
    console.log("Saved screenshot to scratch/models_test_render.png");
  }

  edge.kill();
  server.close();
  process.exit(0);
});

