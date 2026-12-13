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
      `--window-size=390,844`,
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

    const progressList = [
      { name: "mobile_02_rising_25", clip: "ellipse(150% 80% at 50% 160%)" },
      { name: "mobile_03_midpoint_50", clip: "ellipse(140% 90% at 50% 120%)" },
      { name: "mobile_04_near_top_75", clip: "ellipse(140% 110% at 50% 80%)" },
      { name: "mobile_05_full_rect_100", clip: "ellipse(150% 150% at 50% 50%)" },
    ];

    for (const p of progressList) {
      await send("Runtime.evaluate", {
        expression: `document.getElementById("curve").style.clipPath = "${p.clip}";`,
      });
      await new Promise((r) => setTimeout(r, 300));
      const shot = await send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(`${artifactDir}/${p.name}.png`, Buffer.from(shot.data, "base64"));
      console.log(`Saved ${p.name}.png`);
    }

    ws.close();
  } finally {
    try {
      execSync("taskkill /F /IM msedge.exe");
    } catch (e) {}
  }
}

main().catch(console.error);

