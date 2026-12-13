import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3098;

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
      `--remote-debugging-port=9280`,
      `--window-size=1440,950`,
      `http://localhost:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  await sleep(4000);

  try {
    const listRes = await fetch("http://127.0.0.1:9280/json/list");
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

    // Capture mid-drawing (~1.8s)
    await sleep(1800);
    console.log("Capturing v18_final_stroke_mid_drawing.png...");
    const snap1 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v18_final_stroke_mid_drawing.png`, Buffer.from(snap1.data, "base64"));

    // Wait for stroke + typewriter to complete (~2.5s more)
    await sleep(2500);
    console.log("Capturing v18_final_stroke_complete.png...");
    const snap2 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v18_final_stroke_complete.png`, Buffer.from(snap2.data, "base64"));

    // 2. Scroll away to #monument-matrix
    console.log("Scrolling away to #monument-matrix...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const el = document.getElementById('monument-matrix');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        })()
      `,
    });
    await sleep(1500);

    // 3. Re-enter the terminal section
    console.log("Re-entering #terminal-headline to verify replay...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const el = document.getElementById('terminal-headline');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        })()
      `,
    });

    // Wait ~1.8s
    await sleep(1800);
    console.log("Capturing v18_final_stroke_replaying.png...");
    const snap3 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v18_final_stroke_replaying.png`, Buffer.from(snap3.data, "base64"));

    console.log("All v18 verification screenshots captured successfully!");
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

