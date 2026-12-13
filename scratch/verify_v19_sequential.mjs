import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3096;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Starting Next.js production server on port", PORT);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    shell: true,
    stdio: "pipe",
  });

  server.stdout.on("data", (d) => console.log(`[Next]: ${d}`));
  server.stderr.on("data", (d) => console.error(`[Next ERR]: ${d}`));

  await sleep(4000);

  console.log("Launching Headless Edge...");
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=9282`,
      `--window-size=1440,950`,
      `http://localhost:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  await sleep(4000);

  try {
    const listRes = await fetch("http://127.0.0.1:9282/json/list");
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

    await sleep(2000);

    // 1. Scroll directly to #terminal-headline
    console.log("Scrolling smoothly into view of #terminal-headline...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const el = document.getElementById('terminal-headline');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        })()
      `,
    });

    // Capture 1: mid "Let's" (~1.1s)
    await sleep(1100);
    console.log("Capturing v19_seq_frame_1_lets.png...");
    const snap1 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v19_seq_frame_1_lets.png`, Buffer.from(snap1.data, "base64"));

    // Capture 2: starting "Build" (~1.2s more)
    await sleep(1200);
    console.log("Capturing v19_seq_frame_2_build_start.png...");
    const snap2 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v19_seq_frame_2_build_start.png`, Buffer.from(snap2.data, "base64"));

    // Capture 3: mid "Build" (~0.8s more)
    await sleep(800);
    console.log("Capturing v19_seq_frame_3_build_mid.png...");
    const snap3 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v19_seq_frame_3_build_mid.png`, Buffer.from(snap3.data, "base64"));

    // Capture 4: typing SOMETHING REAL (~1.2s more)
    await sleep(1200);
    console.log("Capturing v19_seq_frame_4_typing.png...");
    const snap4 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v19_seq_frame_4_typing.png`, Buffer.from(snap4.data, "base64"));

    // Capture 5: complete (~1.5s more)
    await sleep(1500);
    console.log("Capturing v19_seq_frame_5_complete.png...");
    const snap5 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v19_seq_frame_5_complete.png`, Buffer.from(snap5.data, "base64"));

    console.log("All sequential verification screenshots captured successfully!");
    ws.close();
  } catch (err) {
    console.error("CDP error:", err);
  } finally {
    try {
      edge.kill();
      server.kill();
    } catch (e) {}
    process.exit(0);
  }
}

main();

