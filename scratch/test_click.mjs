import { spawn } from "child_process";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 3195;
const CDP_PORT = 9395;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function test() {
  const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
  const tabs = await listRes.json();
  const p = tabs.find((t) => t.type === "page");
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

  // Check what document elements exist
  const evalRes = await send("Runtime.evaluate", {
    expression: `
      (() => {
        const preloader = document.querySelector('[aria-label="Atelier Preloader"]');
        const studio = document.getElementById("monument-studio-3d");
        return {
          preloaderExists: !!preloader,
          studioExists: !!studio,
          preloaderOpacity: preloader ? window.getComputedStyle(preloader).opacity : null,
          preloaderDisplay: preloader ? window.getComputedStyle(preloader).display : null,
        };
      })()
    `,
    returnByValue: true,
  });

  console.log("DOM state:", evalRes);

  // Trigger click directly in DOM
  const clickRes = await send("Runtime.evaluate", {
    expression: `
      (() => {
        const preloader = document.querySelector('[aria-label="Atelier Preloader"]');
        if (preloader) {
          preloader.click();
          return "Clicked!";
        }
        return "No preloader found";
      })()
    `,
    returnByValue: true,
  });
  console.log("Click result:", clickRes);

  await sleep(1200);

  const afterClick = await send("Runtime.evaluate", {
    expression: `
      (() => {
        const preloader = document.querySelector('[aria-label="Atelier Preloader"]');
        return {
          preloaderStillInDOM: !!preloader,
        };
      })()
    `,
    returnByValue: true,
  });
  console.log("After click:", afterClick);

  process.exit(0);
}

test();

