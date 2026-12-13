import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3097;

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
      `--remote-debugging-port=9290`,
      `--window-size=1440,950`,
      `http://localhost:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  await sleep(4000);

  try {
    const listRes = await fetch("http://127.0.0.1:9290/json/list");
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

    // 1. Scroll to Technical Matrix (#monument-matrix)
    console.log("Scrolling to #monument-matrix...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const el = document.getElementById('monument-matrix');
          if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
        })()
      `,
    });
    await sleep(1500);

    console.log("Capturing v14_technical_matrix_tech_stack.png...");
    const snap1 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v14_technical_matrix_tech_stack.png`, Buffer.from(snap1.data, "base64"));

    // 2. Scroll to Contact Terminal (#monument-terminal)
    console.log("Scrolling to #monument-terminal...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const el = document.getElementById('monument-terminal');
          if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
        })()
      `,
    });
    await sleep(1500);

    console.log("Capturing v14_contact_3d_card_front_and_form.png...");
    const snap2 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v14_contact_3d_card_front_and_form.png`, Buffer.from(snap2.data, "base64"));

    // 3. Click the 3D card or flip button to flip to back face (QR code)
    console.log("Flipping 3D card to back face...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const flipBtn = document.querySelector('button:has(svg.lucide-rotate-cw)');
          if (flipBtn) flipBtn.click();
        })()
      `,
    });
    await sleep(800); // Allow flip transition

    console.log("Capturing v14_contact_3d_card_back_qr.png...");
    const snap3 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v14_contact_3d_card_back_qr.png`, Buffer.from(snap3.data, "base64"));

    console.log("All v14 screenshots captured successfully!");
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

