import { spawn, execSync } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e/scratch";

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

    const steps = [
      { name: "dome_01_rising_35", clip: "ellipse(70% 166% at 50% 216%)" }, // apex at 50% up
      { name: "dome_02_apex_touches_top_70", clip: "ellipse(70% 166% at 50% 166%)" }, // apex touches 0%, corners at 50%
      { name: "dome_03_corner_fill_85", clip: "ellipse(110% 160% at 50% 110%)" }, // corners filling
      { name: "dome_04_full_rectangle_100", clip: "ellipse(150% 150% at 50% 50%)" }, // full rectangle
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

