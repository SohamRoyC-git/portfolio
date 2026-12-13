import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3095;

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
      `--remote-debugging-port=9288`,
      `--window-size=1440,950`,
      `http://localhost:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  await sleep(4000);

  try {
    const listRes = await fetch("http://127.0.0.1:9288/json/list");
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

    // 1. Scroll to Tech Stack (#monument-matrix)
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

    console.log("Capturing v16_tech_stack_4_columns_marquee.png...");
    const snap1 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v16_tech_stack_4_columns_marquee.png`, Buffer.from(snap1.data, "base64"));

    // 2. Click "Explore Tech Stack" to test row-wise transition
    console.log("Clicking Explore Tech Stack button...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const exploreBtn = btns.find(b => b.textContent && b.textContent.includes('Explore Tech Stack'));
          if (exploreBtn) exploreBtn.click();
        })()
      `,
    });
    await sleep(800);

    console.log("Capturing v16_tech_stack_row_wise_explore.png...");
    const snap2 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v16_tech_stack_row_wise_explore.png`, Buffer.from(snap2.data, "base64"));

    // 3. Scroll to Contact section (#monument-terminal)
    console.log("Scrolling to #monument-terminal...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const el = document.getElementById('monument-terminal');
          if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
        })()
      `,
    });

    // Wait for the slow signature handwriting (~2.3s) and typing to progress
    await sleep(3200);

    console.log("Capturing v16_contact_handwriting_signature.png...");
    const snap3 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v16_contact_handwriting_signature.png`, Buffer.from(snap3.data, "base64"));

    console.log("All v16 screenshots captured successfully!");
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

