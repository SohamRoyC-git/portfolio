import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3303;
const CDP_PORT = 9503;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Starting Next.js on port", PORT);
  const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    shell: false,
    stdio: "pipe",
  });

  let serverReady = false;
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}`);
      if (res.ok) {
        serverReady = true;
        break;
      }
    } catch (e) {}
    await sleep(400);
  }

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
    await sleep(500);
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

  // 1. Preloader click
  for (let i = 0; i < 50; i++) {
    const ready = await send("Runtime.evaluate", {
      expression: "document.body.innerText.includes('CLICK OR PRESS ENTER')",
      returnByValue: true,
    });
    if (ready.result?.value) break;
    await sleep(200);
  }
  await send("Runtime.evaluate", {
    expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]').click()",
  });
  await sleep(1500);

  // 2. Click Hyperspace Jump
  await send("Runtime.evaluate", {
    expression: `
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Hyperspace') || b.innerText.includes('HYPERSPACE'));
      if (btn) btn.click();
    `,
  });
  await sleep(4000); // Now in portfolio

  // Check state in portfolio
  let state = await send("Runtime.evaluate", {
    expression: `
      (() => {
        const studio = document.getElementById('monument-studio-3d');
        return {
          studioClasses: studio?.className,
          studioOpacity: studio ? window.getComputedStyle(studio).opacity : null,
          studioDisplay: studio ? window.getComputedStyle(studio).display : null,
          studioVisibility: studio ? window.getComputedStyle(studio).visibility : null,
        };
      })()
    `,
    returnByValue: true,
  });
  console.log("In portfolio:", state.result?.value);

  // 3. Open NAVIGATE and click 3D STUDIO
  await send("Runtime.evaluate", {
    expression: `
      const navBtn = document.querySelector('button[aria-label="Toggle Navigation Menu"]');
      if (navBtn) navBtn.click();
    `,
  });
  await sleep(700);

  const clicked = await send("Runtime.evaluate", {
    expression: `
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const studioBtn = buttons.find(b => b.innerText.includes('3D STUDIO'));
        if (studioBtn) {
          studioBtn.click();
          return { found: true, text: studioBtn.innerText };
        }
        return { found: false, allButtons: buttons.map(b => b.innerText) };
      })()
    `,
    returnByValue: true,
  });
  console.log("Clicked 3D Studio:", clicked.result?.value);

  await sleep(2000); // Wait for transition

  state = await send("Runtime.evaluate", {
    expression: `
      (() => {
        const studio = document.getElementById('monument-studio-3d');
        const hero = document.getElementById('hero-wrapper');
        return {
          studioClasses: studio?.className,
          studioOpacity: studio ? window.getComputedStyle(studio).opacity : null,
          studioZIndex: studio ? window.getComputedStyle(studio).zIndex : null,
          heroOpacity: hero ? window.getComputedStyle(hero).opacity : null,
        };
      })()
    `,
    returnByValue: true,
  });
  console.log("Returned to studio:", state.result?.value);

  const snap = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(`${artifactDir}/v56_diagnose_return.png`, Buffer.from(snap.data, "base64"));
  console.log("Saved v56_diagnose_return.png");

  edge.kill();
  server.kill();
}

main();

