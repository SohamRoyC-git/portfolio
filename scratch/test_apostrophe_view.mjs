import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";

const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    @font-face {
      font-family: "Citadel Script Std";
      src: url("file:///c:/Users/roych/OneDrive/Documents/Portfolio Web/public/fonts/CitadelScriptStd.otf") format("opentype");
    }
    body {
      background: #120408;
      color: #FFFDF8;
      font-family: "Citadel Script Std", cursive;
      font-size: 100px;
      padding: 50px;
    }
    .box1 { display: inline-flex; align-items: baseline; }
    .box2 { display: inline-block; }
  </style>
</head>
<body>
  <div style="font-size: 30px; font-family: sans-serif; color: #FF8C38; margin-bottom: 20px;">
    Citadel Script Apostrophe Test:
  </div>
  <div class="box2" style="margin-bottom: 30px;">
    Unified word: Let's Build
  </div>
  <div class="box2" style="margin-bottom: 30px;">
    Typographic quote: Let’s Build
  </div>
  <div class="box1">
    <span>L</span><span>e</span><span>t</span><span style="display:inline-block; overflow:visible; min-width: 25px;">'</span><span>s</span>
    <span style="width: 30px;"></span>
    <span>B</span><span>u</span><span>i</span><span>l</span><span>d</span>
  </div>
</body>
</html>
`;

fs.writeFileSync(`${artifactDir}/test_apostrophe_render.html`, html);

async function main() {
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=9287`,
      `--window-size=1200,800`,
      `file:///${artifactDir.replace(/\\/g, "/")}/test_apostrophe_render.html`,
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 2000));

  try {
    const listRes = await fetch("http://127.0.0.1:9287/json/list");
    const targets = await listRes.json();
    const p = targets.find((t) => t.type === "page");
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

    await new Promise((r) => setTimeout(r, 1000));
    const snap = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/test_apostrophe_snap.png`, Buffer.from(snap.data, "base64"));
    console.log("Captured test_apostrophe_snap.png");
    ws.close();
  } catch (e) {
    console.error(e);
  } finally {
    edge.kill();
    process.exit(0);
  }
}

main();

