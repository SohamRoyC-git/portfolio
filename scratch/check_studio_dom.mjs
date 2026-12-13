import { spawn } from "child_process";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 3302;
const CDP_PORT = 9505;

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
      `--window-size=1440,900`,
      `http://127.0.0.1:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  let tabs = null;
  for (let i = 0; i < 20; i++) {
    try {
      const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
      if (listRes.ok) {
        tabs = await listRes.json();
        if (tabs && tabs.length > 0) break;
      }
    } catch (e) {}
    await sleep(400);
  }

  const p = tabs?.find((t) => t.type === "page");
  const ws = new WebSocket(p.webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener("open", res, { once: true }));

  let msgId = 1;
  function send(method, params = {}) {
    return new Promise((resolve) => {
      const id = msgId++;
      const handler = (e) => {
        const resp = JSON.parse(e.data);
        if (resp.id === id) {
          ws.removeEventListener("message", handler);
          resolve(resp.result);
        }
      };
      ws.addEventListener("message", handler);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  // Check state of #monument-studio-3d and #hero-wrapper
  const res = await send("Runtime.evaluate", {
    expression: `
      (() => {
        const studio = document.getElementById('monument-studio-3d');
        const hero = document.getElementById('hero-wrapper');
        const scroller = document.getElementById('app-scroller');
        return {
          studioClasses: studio ? studio.className : null,
          studioOpacity: studio ? window.getComputedStyle(studio).opacity : null,
          studioZIndex: studio ? window.getComputedStyle(studio).zIndex : null,
          scrollerZIndex: scroller ? window.getComputedStyle(scroller).zIndex : null,
        };
      })()
    `,
    returnByValue: true,
  });

  console.log("Result:", res.result?.value);
  edge.kill();
}

main();

