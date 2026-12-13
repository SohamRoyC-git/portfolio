import { spawn } from "child_process";
import fs from "fs";

const PORT = 3165;
const DEBUG_PORT = 9399;
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function main() {
  console.log(`Starting Next.js on port ${PORT}...`);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    cwd: "c:/Users/roych/OneDrive/Documents/Portfolio Web",
    shell: true,
    stdio: "ignore",
  });

  await new Promise((r) => setTimeout(r, 6000));

  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${DEBUG_PORT}`,
      "--window-size=1280,800",
      `http://localhost:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  let targets = null;
  for (let i = 0; i < 15; i++) {
    try {
      await new Promise((r) => setTimeout(r, 1000));
      const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`);
      if (res.ok) {
        targets = await res.json();
        if (targets && targets.length > 0) break;
      }
    } catch (e) {}
  }
  if (!targets) throw new Error("Edge remote debugging not available");

  try {
    const pageTarget = targets.find((t) => t.type === "page");
    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));

    let msgId = 1;
    function send(method, params = {}) {
      return new Promise((resolve) => {
        const id = msgId++;
        const handler = (event) => {
          const res = JSON.parse(event.data);
          if (res.id === id) {
            ws.removeEventListener("message", handler);
            resolve(res.result);
          }
        };
        ws.addEventListener("message", handler);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    // Dismiss preloader
    await new Promise((r) => setTimeout(r, 4500));
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btn = document.querySelector("[aria-label='Atelier Preloader']");
          if (btn) btn.click();
          const tapBtn = Array.from(document.querySelectorAll("button")).find(b => b.textContent && b.textContent.includes("TAP TO STEP INSIDE"));
          if (tapBtn) tapBtn.click();
        })()
      `,
    });
    // Wait for WELCOME -> TO -> MY -> PORTFOLIO pen draw (6.5s)
    await new Promise((r) => setTimeout(r, 7500));

    const shotStudio = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/restored_3d_attractor.png`, Buffer.from(shotStudio.data, "base64"));
    console.log("Saved restored_3d_attractor.png");

    // Enter Portfolio via NAVIGATE -> INDEX
    await send("Runtime.evaluate", {
      expression: `document.querySelector("button[aria-label='Toggle Navigation Menu']")?.click()`,
    });
    await new Promise((r) => setTimeout(r, 800));
    await send("Runtime.evaluate", {
      expression: `Array.from(document.querySelectorAll("button")).find(b => b.textContent?.includes("INDEX"))?.click()`,
    });
    await new Promise((r) => setTimeout(r, 1500));

    // Check desktop video playing status and scroll 400px down to see wine-red semi-circle rising OVER hero text
    const videoCheck = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const v = document.querySelector("section video");
          const scroller = document.getElementById("app-scroller");
          if (scroller) scroller.scrollTop = 420;
          if (window.ScrollTrigger) window.ScrollTrigger.update();
          return v ? { paused: v.paused, readyState: v.readyState } : null;
        })()
      `,
      returnByValue: true,
    });
    console.log("Desktop Hero video status:", JSON.stringify(videoCheck?.result?.value));
    await new Promise((r) => setTimeout(r, 800));

    const shotHeroSemi = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/restored_hero_semicircle.png`, Buffer.from(shotHeroSemi.data, "base64"));
    console.log("Saved restored_hero_semicircle.png");

    ws.close();
  } finally {
    edge.kill();
    server.kill();
    process.exit(0);
  }
}

main();
