import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 3110;
const CDP_PORT = 9298;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Starting Next.js server on port", PORT);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    shell: true,
    stdio: "pipe",
  });

  let ready = false;
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`http://localhost:${PORT}`);
      if (res.ok) {
        ready = true;
        break;
      }
    } catch (e) {}
    await sleep(500);
  }

  if (!ready) {
    server.kill();
    process.exit(1);
  }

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

  await sleep(3000);

  try {
    const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const targets = await listRes.json();
    const p = targets.find((t) => t.type === "page");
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

    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
      screenOrientation: { angle: 0, type: "portraitPrimary" },
    });

    await sleep(1500);

    // Test: Apply App Shell CSS dynamically in browser
    const evalRes = await send("Runtime.evaluate", {
      expression: `
        (() => {
          // Check what scrollingElement is before
          const before = {
            scrollingElement: document.scrollingElement.tagName,
            windowScrollY: window.scrollY,
            bodyScrollTop: document.body.scrollTop,
            docScrollTop: document.documentElement.scrollTop,
          };

          // Apply lock to html
          document.documentElement.style.overflow = 'hidden';
          document.documentElement.style.height = '100%';
          document.documentElement.style.width = '100%';

          document.body.style.overflowY = 'auto';
          document.body.style.height = '100%';
          document.body.style.position = 'fixed';
          document.body.style.width = '100%';

          return before;
        })()
      `,
      returnByValue: true,
    });
    console.log("Before lock:", evalRes.result.value);

    // Now try scrolling document.body
    await send("Runtime.evaluate", {
      expression: `document.body.scrollTo({ top: 800, behavior: 'instant' });`,
    });
    await sleep(300);

    const afterRes = await send("Runtime.evaluate", {
      expression: `
        (() => {
          return {
            windowScrollY: window.scrollY,
            bodyScrollTop: document.body.scrollTop,
            docScrollTop: document.documentElement.scrollTop,
            bodyScrollHeight: document.body.scrollHeight,
          };
        })()
      `,
      returnByValue: true,
    });
    console.log("After body scroll to 800:", afterRes.result.value);

    ws.close();
  } catch (e) {
    console.error("Test error:", e);
  } finally {
    edge.kill();
    server.kill();
  }
}

main();
