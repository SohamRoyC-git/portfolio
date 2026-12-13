import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3294;
const CDP_PORT = 9494;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    shell: false,
    stdio: "pipe",
  });

  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}`);
      if (res.ok) break;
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

  try {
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

    const takeSnap = async (filename) => {
      const snap = await send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(`${artifactDir}/${filename}`, Buffer.from(snap.data, "base64"));
      console.log(`Saved screenshot: ${filename}`);
    };

    // 1. Enter Studio
    await sleep(2000);
    await send("Runtime.evaluate", {
      expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]')?.click()",
    });
    await sleep(1500);

    // 2. Click Hyperspace to go to portfolio
    console.log("Warping to portfolio...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('HYPERSPACE'))?.click()",
    });
    await sleep(2500); // Now in portfolio

    await takeSnap("test_nav_01_portfolio.png");

    // 3. Open NAVIGATE Menu
    console.log("Opening NAVIGATE Menu...");
    await send("Runtime.evaluate", {
      expression: `
        const navBtn = document.querySelector('button[aria-label=\"Toggle Navigation Menu\"]');
        if (navBtn) navBtn.click();
      `,
    });
    await sleep(800);
    await takeSnap("test_nav_02_menu_open.png");

    // 4. Click '3D STUDIO'
    console.log("Clicking '3D STUDIO'...");
    const clickRes = await send("Runtime.evaluate", {
      expression: `
        const studioBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('3D STUDIO'));
        if (studioBtn) {
          studioBtn.click();
          'CLICKED 3D STUDIO';
        } else {
          '3D STUDIO NOT FOUND';
        }
      `,
      returnByValue: true,
    });
    console.log("Click result:", clickRes.result?.value);
    await sleep(1000);

    // 5. Check what's visible
    const debugInfo = await send("Runtime.evaluate", {
      expression: `
        const studioEl = document.getElementById('monument-studio-3d');
        JSON.stringify({
          studioClasses: studioEl?.className,
          studioOpacity: window.getComputedStyle(studioEl).opacity,
          studioDisplay: window.getComputedStyle(studioEl).display,
          studioPointerEvents: window.getComputedStyle(studioEl).pointerEvents,
          studioZIndex: window.getComputedStyle(studioEl).zIndex,
        });
      `,
      returnByValue: true,
    });
    console.log("Studio element state:", debugInfo.result?.value);

    await takeSnap("test_nav_03_after_studio_click.png");
  } catch (e) {
    console.error(e);
  } finally {
    edge.kill();
    server.kill();
  }
}

main();

