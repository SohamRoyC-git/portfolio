import { spawn, execSync } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e/scratch";

// HTML test page simulating the rising curve over the hero
const html = `
<!DOCTYPE html>
<html>
<head>
<style>
  body, html { margin: 0; padding: 0; width: 100vw; height: 100vh; overflow: hidden; background: #08080A; }
  .hero-bg {
    position: absolute; inset: 0;
    background: linear-gradient(135deg, #1A365D, #2B6CB0);
    display: flex; align-items: center; justify-content: center;
    color: white; font-family: sans-serif; font-size: 32px; font-weight: bold;
  }
  .stage-curve {
    position: absolute; inset: 0;
    background: #2D0A12;
    border-top: 1px solid rgba(234, 215, 192, 0.4);
    display: flex; align-items: center; justify-content: center;
    color: #EAD7C0; font-family: sans-serif; font-size: 36px; font-weight: bold;
  }
</style>
</head>
<body>
  <div class="hero-bg">MONUMENTAL HERO BACKGROUND</div>
  <div id="curve" class="stage-curve">
    ARCHITECTURAL STATEMENT STAGE
  </div>
</body>
</html>
`;

fs.writeFileSync(`${artifactDir}/test_curve.html`, html);

async function main() {
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=9298`,
      `--window-size=1440,900`,
      `file:///${artifactDir.replace(/\\/g, "/")}/test_curve.html`,
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 2000));

  try {
    const listRes = await fetch("http://127.0.0.1:9298/json/list");
    const targets = await listRes.json();
    const p = targets.find((t) => t.type === "page");
    const ws = new WebSocket(p.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener("open", r, { once: true }));

    let id = 1;
    const send = (method, params = {}) =>
      new Promise((res) => {
        const curId = id++;
        const handler = (e) => {
          const d = JSON.parse(e.data);
          if (d.id === curId) {
            ws.removeEventListener("message", handler);
            res(d.result);
          }
        };
        ws.addEventListener("message", handler);
        ws.send(JSON.stringify({ id: curId, method, params }));
      });

    // Test different progress values
    const progressList = [
      { name: "01_start", clip: "ellipse(140% 100% at 50% 200%)" },
      { name: "02_rising_25", clip: "ellipse(140% 100% at 50% 160%)" },
      { name: "03_midpoint_50", clip: "ellipse(135% 105% at 50% 120%)" },
      { name: "04_near_top_75", clip: "ellipse(130% 115% at 50% 80%)" },
      { name: "05_full_rect_100", clip: "ellipse(140% 140% at 50% 50%)" },
    ];

    for (const p of progressList) {
      await send("Runtime.evaluate", {
        expression: `document.getElementById("curve").style.clipPath = "${p.clip}";`,
      });
      await new Promise((r) => setTimeout(r, 300));
      const shot = await send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(`${artifactDir}/curve_${p.name}.png`, Buffer.from(shot.data, "base64"));
      console.log(`Saved curve_${p.name}.png`);
    }

    ws.close();
  } finally {
    try {
      execSync("taskkill /F /IM msedge.exe");
    } catch (e) {}
  }
}

main().catch(console.error);

