import { spawn, execSync } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e/scratch";

// HTML test page simulating the 2-phase rising ellipse
const html = `
<!DOCTYPE html>
<html>
<head>
<style>
  body, html { margin: 0; padding: 0; width: 100vw; height: 100vh; overflow: hidden; background: #08080A; }
  .hero-bg {
    position: absolute; inset: 0;
    background: linear-gradient(135deg, #1E3A8A, #3B82F6);
    display: flex; align-items: center; justify-content: center;
    color: white; font-family: sans-serif; font-size: 32px; font-weight: bold;
  }
  .stage-curve {
    position: absolute; inset: 0;
    background: #2D0A12;
    display: flex; align-items: center; justify-content: center;
    color: #EAD7C0; font-family: sans-serif; font-size: 36px; font-weight: bold;
  }
</style>
</head>
<body>
  <div class="hero-bg">HERO SECTION BACKGROUND</div>
  <div id="curve" class="stage-curve">
    STATEMENT STAGE
  </div>
</body>
</html>
`;

fs.writeFileSync(`${artifactDir}/test_two_phase.html`, html);

async function main() {
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=9298`,
      `--window-size=1440,900`,
      `file:///${artifactDir.replace(/\\/g, "/")}/test_two_phase.html`,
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

    // Test sequence:
    // Phase 1: Ellipse rising from bottom to top. Apex touches top at step 3!
    // Phase 2: From step 3 to step 5, corners expand until it becomes a full rectangle!
    const steps = [
      { name: "step1_start_below", clip: "ellipse(85% 75% at 50% 175%)" }, // apex at 100% (hidden)
      { name: "step2_rising_halfway", clip: "ellipse(85% 75% at 50% 125%)" }, // apex at 50%
      { name: "step3_apex_touches_top", clip: "ellipse(85% 75% at 50% 75%)" }, // apex at 75-75 = 0% (exact top touched!)
      { name: "step4_corners_filling", clip: "ellipse(115% 105% at 50% 60%)" }, // corners filling in
      { name: "step5_full_rectangle", clip: "ellipse(150% 150% at 50% 50%)" }, // full rectangle completed!
    ];

    for (const s of steps) {
      await send("Runtime.evaluate", {
        expression: `document.getElementById("curve").style.clipPath = "${s.clip}";`,
      });
      await new Promise((r) => setTimeout(r, 300));
      const shot = await send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(`${artifactDir}/${s.name}.png`, Buffer.from(shot.data, "base64"));
      console.log(`Saved ${s.name}.png`);
    }

    ws.close();
  } finally {
    try {
      execSync("taskkill /F /IM msedge.exe");
    } catch (e) {}
  }
}

main().catch(console.error);

