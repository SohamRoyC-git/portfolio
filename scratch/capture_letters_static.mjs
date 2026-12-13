import { spawn } from "child_process";
import fs from "fs";
import http from "http";
import path from "path";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3087;

const server = http.createServer((req, res) => {
  const filePath = path.join(process.cwd(), "scratch", req.url === "/" ? "test_letters_static.html" : req.url);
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
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=9276`,
      `--window-size=1280,600`,
      `http://localhost:${PORT}/test_letters_static.html`,
    ],
    { stdio: "ignore" }
  );

  await new Promise(r => setTimeout(r, 1500));

  try {
    const listRes = await fetch("http://127.0.0.1:9276/json/list");
    const targets = await listRes.json();
    const p = targets.find((t) => t.type === "page");
    const ws = new WebSocket(p.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener("open", r, { once: true }));

    const send = (method, params = {}) =>
      new Promise((resolve) => {
        const curId = Math.floor(Math.random() * 100000);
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

    await new Promise(r => setTimeout(r, 800));
    const snap = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/test_letters_static_check.png`, Buffer.from(snap.data, "base64"));
    console.log("Captured test_letters_static_check.png successfully!");
    ws.close();
  } catch (err) {
    console.error(err);
  } finally {
    edge.kill();
    server.close();
    process.exit(0);
  }
});

