import { spawn } from "child_process";
import fs from "fs";

const PORT = 3150;
const DEBUG_PORT = 9390;
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function main() {
  console.log(`Starting Next.js on port ${PORT}...`);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    cwd: "c:/Users/roych/OneDrive/Documents/Portfolio Web",
    shell: true,
    stdio: "ignore",
  });

  await new Promise((r) => setTimeout(r, 6500));

  console.log("Launching Edge in iPhone 14 Pro emulation (390x844)...");
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${DEBUG_PORT}`,
      "--window-size=390,844",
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
    if (!pageTarget) throw new Error("No page target found");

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

    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });

    console.log("Dismissing preloader...");
    await new Promise((r) => setTimeout(r, 5500));
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btn = document.querySelector("[aria-label='Atelier Preloader']");
          if (btn) btn.click();
          const btns = Array.from(document.querySelectorAll("button"));
          const tapBtn = btns.find(b => b.textContent && b.textContent.includes("TAP TO STEP INSIDE"));
          if (tapBtn) tapBtn.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 4000));

    // Open NAVIGATE and click STATEMENT to enter portfolio and activate mascot
    console.log("Entering portfolio...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const navBtn = document.querySelector("button[aria-label='Toggle Navigation Menu']");
          if (navBtn) navBtn.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1000));

    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll("button"));
          const stmt = buttons.find(b => b.textContent && b.textContent.includes("STATEMENT"));
          if (stmt) stmt.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 2500));

    // Capture mobile view with mascot pod
    console.log("Capturing mobile view with mascot pod...");
    const shotMobile = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/mascot_mobile_view.png`, Buffer.from(shotMobile.data, "base64"));
    console.log("Saved mascot_mobile_view.png");

    // Scroll to Creed (around 3000px)
    console.log("Scrolling to Creed...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const scroller = document.getElementById("app-scroller");
          if (scroller) scroller.scrollTop = 3000;
          if (window.ScrollTrigger) window.ScrollTrigger.update();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1500));

    const shotCreed = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/mascot_creed_scrolled.png`, Buffer.from(shotCreed.data, "base64"));
    console.log("Saved mascot_creed_scrolled.png");

    // Desktop view test
    console.log("Switching to Desktop resolution (1280x800)...");
    await send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 800,
      deviceScaleFactor: 2,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 1500));

    const shotDesktop = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/mascot_desktop_view.png`, Buffer.from(shotDesktop.data, "base64"));
    console.log("Saved mascot_desktop_view.png");

    ws.close();
    console.log("MASCOT VERIFICATION COMPLETE!");
  } catch (err) {
    console.error("Verification error:", err);
  } finally {
    edge.kill();
    server.kill();
    process.exit(0);
  }
}

main();
