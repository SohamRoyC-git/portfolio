import { spawn } from "child_process";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 3110;
const CDP_PORT = 9298;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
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

    // Test what happens with window scroll vs body scroll
    const res = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const results = [];
          // 1. Current state
          results.push({
            step: 'initial',
            windowScrollY: window.scrollY,
            bodyScrollTop: document.body.scrollTop,
            documentElementScrollTop: document.documentElement.scrollTop,
          });

          // Test window scroll to 800
          window.scrollTo(0, 800);
          results.push({
            step: 'after_window_scroll',
            windowScrollY: window.scrollY,
            bodyScrollTop: document.body.scrollTop,
            documentElementScrollTop: document.documentElement.scrollTop,
          });

          return results;
        })()
      `,
      returnByValue: true,
    });
    console.log("Scroll results:", JSON.stringify(res.result.value, null, 2));

    ws.close();
  } catch (err) {
    console.error("Error:", err);
  } finally {
    edge.kill();
    server.kill();
  }
}

main();

