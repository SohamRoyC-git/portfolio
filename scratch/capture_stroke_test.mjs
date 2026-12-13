import { spawn } from "child_process";
import fs from "fs";
import http from "http";
import path from "path";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3088;

// Simple static server for scratch
const server = http.createServer((req, res) => {
  const filePath = path.join(process.cwd(), "scratch", req.url === "/" ? "test_per_letter_flow.html" : req.url);
  if (fs.existsSync(filePath)) {
    const ext = path.extname(filePath);
    const contentType = ext === ".html" ? "text/html" : ext === ".json" ? "application/json" : "text/plain";
    res.writeHead(200, { "Content-Type": contentType });
    res.end(fs.readFileSync(filePath));
  } else {
    res.writeHead(404);
    res.end("Not found");
  }
});

server.listen(PORT, async () => {
  console.log("Static server listening on", PORT);

  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=9277`,
      `--window-size=1280,800`,
      `http://localhost:${PORT}/test_per_letter_flow.html`,
    ],
    { stdio: "ignore" }
  );

  await new Promise(r => setTimeout(r, 2500));

  try {
    const listRes = await fetch("http://127.0.0.1:9277/json/list");
    const targets = await listRes.json();
    const p = targets.find((t) => t.type === "page");
    if (!p) throw new Error("No page found");

    const ws = new WebSocket(p.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener("open", r, { once: true }));

    let id = 1;
    const send = (method, params = {}) =>
      new Promise((resolve) => {
        const curId = id++;
        const handler = (e) => {
          const d = JSON.parse(e.data);
          if (d.id === curId) {
            ws.removeEventListener("message", handler);
            resolve(d.result);
          }
        };
        ws.addEventListener("message", handler);
        ws.send(JSON.stringify({ id: curId, method, params }));
      });

    // Capture mid-drawing of "Let's" (~0.8s into animation)
    await new Promise(r => setTimeout(r, 800));
    console.log("Capturing stroke_frame_1_lets.png...");
    const snap1 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/stroke_frame_1_lets.png`, Buffer.from(snap1.data, "base64"));

    // Capture mid-drawing of "Build" (~1.8s)
    await new Promise(r => setTimeout(r, 1000));
    console.log("Capturing stroke_frame_2_build.png...");
    const snap2 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/stroke_frame_2_build.png`, Buffer.from(snap2.data, "base64"));

    // Capture full completion (~3.5s)
    await new Promise(r => setTimeout(r, 1800));
    console.log("Capturing stroke_frame_3_complete.png...");
    const snap3 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/stroke_frame_3_complete.png`, Buffer.from(snap3.data, "base64"));

    console.log("Captured all stroke test frames!");
    ws.close();
  } catch (err) {
    console.error("CDP err:", err);
  } finally {
    edge.kill();
    server.close();
    process.exit(0);
  }
});

