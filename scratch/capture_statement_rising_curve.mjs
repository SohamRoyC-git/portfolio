import { spawn, execSync } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3099;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Starting server on port", PORT);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    shell: true,
    stdio: "inherit",
  });

  await sleep(4000);

  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=9299`,
      `--window-size=1440,950`,
      `http://localhost:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  await sleep(3500);

  try {
    const listRes = await fetch("http://127.0.0.1:9299/json/list");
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

    // Wait 3.5s for skeleton loader to fade
    await sleep(3500);

    // 1. Scroll to the exact point the section locks at top top:
    // Apex touches the absolute top edge (y=0) while shoulders are curved!
    await send("Runtime.evaluate", {
      expression: `
        const el = document.getElementById("monument-statement");
        if (el) {
          el.scrollIntoView({ behavior: "instant" });
        }
      `,
    });
    await sleep(1500);

    let shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v11_pinned_01_apex_at_absolute_top.png`, Buffer.from(shot.data, "base64"));
    console.log("Saved v11_pinned_01_apex_at_absolute_top.png");

    // 2. Scroll 120px further while pinned: corners filling out
    await send("Runtime.evaluate", {
      expression: `window.scrollBy(0, 120);`,
    });
    await sleep(1500);

    shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v11_pinned_02_corners_filling_scroll.png`, Buffer.from(shot.data, "base64"));
    console.log("Saved v11_pinned_02_corners_filling_scroll.png");

    // 3. Scroll 250px further: corners fully filled into rectangle
    await send("Runtime.evaluate", {
      expression: `window.scrollBy(0, 150);`,
    });
    await sleep(1500);

    shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v11_pinned_03_completed_rectangle.png`, Buffer.from(shot.data, "base64"));
    console.log("Saved v11_pinned_03_completed_rectangle.png");

    // 4. Scroll 250px further: text unmasking upwards
    await send("Runtime.evaluate", {
      expression: `window.scrollBy(0, 250);`,
    });
    await sleep(1500);

    shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v11_pinned_04_text_unmasking.png`, Buffer.from(shot.data, "base64"));
    console.log("Saved v11_pinned_04_text_unmasking.png");

    ws.close();
  } finally {
    try {
      execSync("taskkill /F /IM msedge.exe");
    } catch (e) {}
    try {
      server.kill("SIGTERM");
      process.kill(server.pid);
    } catch (e) {}
    try {
      execSync("taskkill /F /IM node.exe /FI \"WINDOWTITLE eq *3099*\"");
    } catch (e) {}
  }

  console.log("All pinned statement screenshots captured successfully!");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  try {
    execSync("taskkill /F /IM msedge.exe");
  } catch (e) {}
  process.exit(1);
});
