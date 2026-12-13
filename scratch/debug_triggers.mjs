import { spawn } from "child_process";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 3118;
const CDP_PORT = 9308;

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

    await sleep(2000);

    const debugInfo = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const scroller = document.getElementById('app-scroller');
          // Check triggers
          // In GSAP, ScrollTrigger is registered on gsap or ScrollTrigger
          const ST = window.ScrollTrigger || (window.gsap && window.gsap.plugins && window.gsap.plugins.ScrollTrigger);
          
          let triggers = [];
          if (ST) {
            triggers = ST.getAll().map(t => ({
              id: t.vars.id,
              scroller: t.scroller === window ? 'window' : (t.scroller.id || t.scroller.tagName),
              progress: t.progress,
              start: t.start,
              end: t.end,
            }));
          }

          // Let's test dispatching scroll on scroller
          scroller.scrollTop = 850;
          scroller.dispatchEvent(new Event('scroll'));

          let afterTriggers = [];
          if (ST) {
            ST.update();
            afterTriggers = ST.getAll().map(t => ({
              id: t.vars.id,
              scroller: t.scroller === window ? 'window' : (t.scroller.id || t.scroller.tagName),
              progress: t.progress,
              start: t.start,
              end: t.end,
            }));
          }

          return {
            triggers,
            afterTriggers,
            scrollerScrollTop: scroller.scrollTop,
          };
        })()
      `,
      returnByValue: true,
    });
    console.log("Debug info:", JSON.stringify(debugInfo.result.value, null, 2));

    ws.close();
  } catch (err) {
    console.error("Error:", err);
  } finally {
    edge.kill();
  }
}

main();

