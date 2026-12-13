import { spawn } from "child_process";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 3118;
const CDP_PORT = 9308;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Checking if Next.js on port", PORT, "is already running...");
  let server = null;
  try {
    const res = await fetch(`http://localhost:${PORT}`);
    if (res.ok) console.log("Next.js already running on port", PORT);
  } catch (e) {
    console.log("Starting Next.js on port", PORT);
    server = spawn("npx", ["next", "start", "-p", String(PORT)], {
      shell: true,
      stdio: "pipe",
    });
    for (let i = 0; i < 30; i++) {
      try {
        const res = await fetch(`http://localhost:${PORT}`);
        if (res.ok) break;
      } catch (err) {}
      await sleep(500);
    }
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

  await sleep(2500);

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

    await sleep(1000);

    const info = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const hero = document.getElementById("monument-hero");
          const creed = document.getElementById("monument-creed");
          const s = document.getElementById("app-scroller");
          return {
            heroHeight: hero ? hero.offsetHeight : null,
            creedHeight: creed ? creed.offsetHeight : null,
            creedOffsetTop: creed ? creed.offsetTop : null,
            scrollerScrollHeight: s ? s.scrollHeight : null,
          };
        })()
      `,
      returnByValue: true,
    });

    console.log("DOM info:", info.result.value);
    ws.close();
  } catch (err) {
    console.error("Error:", err);
  } finally {
    edge.kill();
    if (server) server.kill();
    process.exit(0);
  }
}

main();

