import { spawn } from "child_process";
import fs from "fs";

const PORT = 3180;
const DEBUG_PORT = 9420;
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function main() {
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
        if (targets.length) break;
      }
    } catch {}
  }
  if (!targets) throw new Error("Edge target unavailable");

  try {
    const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
    await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));

    let msgId = 1;
    const send = (method, params = {}) =>
      new Promise((resolve) => {
        const id = msgId++;
        const h = (e) => {
          const r = JSON.parse(e.data);
          if (r.id === id) {
            ws.removeEventListener("message", h);
            resolve(r.result);
          }
        };
        ws.addEventListener("message", h);
        ws.send(JSON.stringify({ id, method, params }));
      });

    // Wait 3.2s for 60fps SR Monogram to complete drawing
    await new Promise((r) => setTimeout(r, 3200));

    const shotPreloader = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/preloader_sr_ready.png`, Buffer.from(shotPreloader.data, "base64"));
    console.log("Saved preloader_sr_ready.png");

    // Click preloader to trigger 2D liquid obsidian wave wash & capture mid-wash (~450ms in)
    await send("Runtime.evaluate", {
      expression: `document.querySelector("[aria-label='Atelier Preloader']")?.click()`,
    });
    await new Promise((r) => setTimeout(r, 450));

    const shotWash = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/preloader_liquid_wash.png`, Buffer.from(shotWash.data, "base64"));
    console.log("Saved preloader_liquid_wash.png");

    await new Promise((r) => setTimeout(r, 2500));

    // Navigate to CREED
    await send("Runtime.evaluate", {
      expression: `document.querySelector("button[aria-label='Toggle Navigation Menu']")?.click()`,
    });
    await new Promise((r) => setTimeout(r, 700));
    await send("Runtime.evaluate", {
      expression: `Array.from(document.querySelectorAll("button")).find(b => b.textContent?.includes("CREED"))?.click()`,
    });
    await new Promise((r) => setTimeout(r, 1500));

    const shotCreed = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/creed_gold_forest.png`, Buffer.from(shotCreed.data, "base64"));
    console.log("Saved creed_gold_forest.png");

    // Navigate to BLUEPRINT (Tech Stack)
    await send("Runtime.evaluate", {
      expression: `document.querySelector("button[aria-label='Toggle Navigation Menu']")?.click()`,
    });
    await new Promise((r) => setTimeout(r, 700));
    await send("Runtime.evaluate", {
      expression: `Array.from(document.querySelectorAll("button")).find(b => b.textContent?.includes("BLUEPRINT"))?.click()`,
    });
    await new Promise((r) => setTimeout(r, 1500));

    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const scroller = document.getElementById("app-scroller");
          if (scroller) scroller.scrollTop += 180;
          if (window.ScrollTrigger) window.ScrollTrigger.update();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1200));

    const shotMatrix = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/matrix_gold_forest.png`, Buffer.from(shotMatrix.data, "base64"));
    console.log("Saved matrix_gold_forest.png");

    ws.close();
  } finally {
    edge.kill();
    server.kill();
    process.exit(0);
  }
}

main();
