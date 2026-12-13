import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3100;
const CDP_PORT = 9290;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Starting Next.js server on port", PORT);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    shell: true,
    stdio: "pipe",
  });

  server.stdout.on("data", (d) => console.log(`[Next]: ${d}`));
  server.stderr.on("data", (d) => console.error(`[Next ERR]: ${d}`));

  console.log("Waiting for Next.js to become ready...");
  let ready = false;
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`http://localhost:${PORT}`);
      if (res.ok) {
        ready = true;
        console.log("Next.js is ready!");
        break;
      }
    } catch (e) {}
    await sleep(500);
  }

  if (!ready) {
    console.error("Next.js failed to start in time.");
    server.kill();
    process.exit(1);
  }

  console.log("Launching Headless Edge at 390x844 (iPhone viewport)...");
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${CDP_PORT}`,
      `--window-size=390,844`,
      `http://localhost:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  await sleep(3500);

  try {
    const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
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

    // 1. Mobile Device Emulation
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
      screenOrientation: { angle: 0, type: "portraitPrimary" },
    });
    await send("Emulation.setTouchEmulationEnabled", { enabled: true });

    await sleep(1500);

    // Capture 1: Hero Top
    console.log("Capturing v20_mobile_hero.png...");
    const snap1 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v20_mobile_hero.png`, Buffer.from(snap1.data, "base64"));

    // Capture 2: Tech Matrix (Tap an icon in Marquee to verify it lights up)
    console.log("Navigating to Tech Stack (#monument-matrix)...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const el = document.getElementById('monument-matrix');
          if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
        })()
      `,
    });
    await sleep(1000);
    // Tap a marquee logo (e.g. Next.js in col 1)
    console.log("Tapping marquee icon to verify lighting up...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btn = document.querySelector('button[key^="col1-nextjs"], div[class*="animate-marquee"] button');
          if (btn) btn.click();
        })()
      `,
    });
    await sleep(600);
    console.log("Capturing v21_mobile_matrix_lit.png...");
    const snap2 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v21_mobile_matrix_lit.png`, Buffer.from(snap2.data, "base64"));

    // Capture 3: Contact Section & SOMETHING REAL typing
    console.log("Navigating to Contact (#monument-terminal)...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const el = document.getElementById('monument-terminal');
          if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
        })()
      `,
    });
    await sleep(3500); // let handwriting and typing finish
    console.log("Capturing v21_mobile_something_real_unclipped.png...");
    const snap3 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v21_mobile_something_real_unclipped.png`, Buffer.from(snap3.data, "base64"));

    // Capture 4: Statement section without ellipse
    console.log("Navigating to Statement (#monument-statement)...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const el = document.getElementById('monument-statement');
          if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
        })()
      `,
    });
    await sleep(1000);
    console.log("Capturing v21_mobile_statement_no_ellipse.png...");
    const snap4 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v21_mobile_statement_no_ellipse.png`, Buffer.from(snap4.data, "base64"));

    // Check Horizontal Overflow
    const overflowResult = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const docWidth = document.documentElement.offsetWidth;
          const windowWidth = window.innerWidth;
          const badEls = [];
          document.querySelectorAll('*').forEach(el => {
            const rect = el.getBoundingClientRect();
            if (rect.right > windowWidth + 2) {
              badEls.push({
                tag: el.tagName,
                id: el.id,
                className: el.className ? String(el.className).slice(0, 50) : '',
                right: Math.round(rect.right),
                width: Math.round(rect.width)
              });
            }
          });
          return { docWidth, windowWidth, badCount: badEls.length, sample: badEls.slice(0, 5) };
        })()
      `,
      returnByValue: true,
    });

    console.log("Horizontal overflow verification:", JSON.stringify(overflowResult.result.value, null, 2));

    console.log("Mobile audit finished successfully!");
    ws.close();
  } catch (err) {
    console.error("Test error:", err);
  } finally {
    try {
      edge.kill();
      server.kill();
    } catch (e) {}
    process.exit(0);
  }
}

main();

