import { spawn } from "child_process";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 3110;
const CDP_PORT = 9298;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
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
    await send("Emulation.setTouchEmulationEnabled", { enabled: true });

    await sleep(1500);

    const initial = await send("Runtime.evaluate", {
      expression: `
        (() => {
          return {
            windowScrollY: window.scrollY,
            windowHeight: window.innerHeight,
            documentHeight: document.documentElement.clientHeight,
            bodyHeight: document.body.clientHeight,
          };
        })()
      `,
      returnByValue: true,
    });
    console.log("Initial state:", initial.result.value);

    // Synthesize touch scroll gesture
    await send("Input.synthesizeScrollGesture", {
      x: 200,
      y: 600,
      xDistance: 0,
      yDistance: -400,
      gestureSourceType: "touch",
    });

    await sleep(800);

    const afterScroll = await send("Runtime.evaluate", {
      expression: `
        (() => {
          return {
            windowScrollY: window.scrollY,
            windowHeight: window.innerHeight,
            documentHeight: document.documentElement.clientHeight,
            bodyHeight: document.body.clientHeight,
          };
        })()
      `,
      returnByValue: true,
    });
    console.log("After touch gesture:", afterScroll.result.value);

    ws.close();
  } catch (err) {
    console.error("Error:", err);
  } finally {
    edge.kill();
  }
}

main();

