import { spawn } from "child_process";
import fs from "fs";

const PORT = 3170;
const DEBUG_PORT = 9415;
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

    // Dismiss preloader & enter portfolio via NAVIGATE -> CREED
    await new Promise((r) => setTimeout(r, 4500));
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          document.querySelector("[aria-label='Atelier Preloader']")?.click();
          Array.from(document.querySelectorAll("button")).find(b => b.textContent?.includes("TAP TO STEP INSIDE"))?.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 3500));

    await send("Runtime.evaluate", {
      expression: `document.querySelector("button[aria-label='Toggle Navigation Menu']")?.click()`,
    });
    await new Promise((r) => setTimeout(r, 800));
    await send("Runtime.evaluate", {
      expression: `Array.from(document.querySelectorAll("button")).find(b => b.textContent?.includes("CREED"))?.click()`,
    });
    await new Promise((r) => setTimeout(r, 2000));

    // Capture Header + Top of Ribbon
    const shot1 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/creed_header_ribbon.png`, Buffer.from(shot1.data, "base64"));
    console.log("Saved creed_header_ribbon.png");

    // Scroll down +600px through the alternating pillars & ribbon
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const scroller = document.getElementById("app-scroller");
          if (scroller) scroller.scrollTop += 620;
          if (window.ScrollTrigger) window.ScrollTrigger.update();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1500));

    const shot2 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/creed_pillars_flow.png`, Buffer.from(shot2.data, "base64"));
    console.log("Saved creed_pillars_flow.png");

    ws.close();
  } finally {
    edge.kill();
    server.kill();
    process.exit(0);
  }
}

main();
