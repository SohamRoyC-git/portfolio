import { spawn } from "child_process";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 3122;
const CDP_PORT = 9312;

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
    await send("Emulation.setTouchEmulationEnabled", { enabled: true });

    await sleep(2000);

    // Initial State Check
    const initial = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const scroller = document.getElementById('app-scroller');
          return {
            windowScrollY: window.scrollY,
            htmlOverflow: getComputedStyle(document.documentElement).overflow,
            bodyOverflow: getComputedStyle(document.body).overflow,
            scrollerExists: !!scroller,
            scrollerScrollTop: scroller ? scroller.scrollTop : null,
            scrollerScrollHeight: scroller ? scroller.scrollHeight : null,
          };
        })()
      `,
      returnByValue: true,
    });
    console.log("Initial state:", initial.result.value);

    // Now scroll the scroller to 800px
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const scroller = document.getElementById('app-scroller');
          if (scroller) scroller.scrollTo({ top: 800, behavior: 'instant' });
        })()
      `,
    });
    await sleep(600);

    const afterScroll = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const scroller = document.getElementById('app-scroller');
          return {
            windowScrollY: window.scrollY,
            scrollerScrollTop: scroller ? scroller.scrollTop : null,
          };
        })()
      `,
      returnByValue: true,
    });
    console.log("After scroll to 800:", afterScroll.result.value);

    ws.close();
  } catch (err) {
    console.error("Test error:", err);
  } finally {
    edge.kill();
    server.kill();
  }
}

main();
