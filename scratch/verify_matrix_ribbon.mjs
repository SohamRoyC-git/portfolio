import { spawn } from "child_process";
import fs from "fs";

const PORT = 3175;
const DEBUG_PORT = 9418;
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

    // Dismiss preloader & navigate to BLUEPRINT (#monument-matrix)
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
      expression: `Array.from(document.querySelectorAll("button")).find(b => b.textContent?.includes("BLUEPRINT"))?.click()`,
    });
    await new Promise((r) => setTimeout(r, 2000));

    // Scroll slightly past top of matrix so sideways ribbon is drawn well into view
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

    const shotDesktop = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/matrix_desktop_ribbon.png`, Buffer.from(shotDesktop.data, "base64"));
    console.log("Saved matrix_desktop_ribbon.png");

    // Switch to Mobile (390x844) to confirm mobile stays dark
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const el = document.getElementById("monument-matrix");
          if (el) el.scrollIntoView({ behavior: "instant" });
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1200));

    const shotMobile = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/matrix_mobile_dark.png`, Buffer.from(shotMobile.data, "base64"));
    console.log("Saved matrix_mobile_dark.png");

    ws.close();
  } finally {
    edge.kill();
    server.kill();
    process.exit(0);
  }
}

main();
