import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 3270;
const CDP_PORT = 9471;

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
      `http://localhost:${PORT}`,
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
    await sleep(500);
  }

  try {
    const p = tabs?.find((t) => t.type === "page");
    if (!p) throw new Error("No page tab found");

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

    // Enable console logs
    await send("Console.enable");
    ws.addEventListener("message", (e) => {
      const msg = JSON.parse(e.data);
      if (msg.method === "Console.messageAdded") {
        console.log("Browser Console:", msg.params.message.text);
      }
    });

    // Enter 3D studio
    await sleep(1500);
    await send("Runtime.evaluate", {
      expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]').click()",
    });

    await sleep(3000);

    // Inspect scene children
    const checkRes = await send("Runtime.evaluate", {
      expression: `
        (() => {
          // Find Three scene
          const canvas = document.querySelector('canvas');
          return {
            hasCanvas: !!canvas,
            canvasWidth: canvas?.width,
            canvasHeight: canvas?.height
          };
        })()
      `,
      returnByValue: true,
    });
    console.log("Canvas check:", checkRes.result.value);

  } catch (e) {
    console.error(e);
  } finally {
    edge.kill();
    process.exit(0);
  }
}
main();

