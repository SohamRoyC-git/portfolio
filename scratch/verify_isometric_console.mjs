import { spawn } from "child_process";
import fs from "fs";

const PORT = 3101;
const DEBUG_PORT = 9298;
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

  await new Promise((r) => setTimeout(r, 4500));

  try {
    const versionRes = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`);
    const targets = await versionRes.json();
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

    console.log("Waiting for preloader on mobile...");
    await new Promise((r) => setTimeout(r, 5000));

    // Dismiss preloader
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
    await new Promise((r) => setTimeout(r, 1800));

    // Open NAVIGATE drawer and click STATEMENT
    console.log("Opening navigation drawer...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const navBtn = document.querySelector("button[aria-label='Toggle Navigation Menu']");
          if (navBtn) navBtn.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1000));

    console.log("Clicking STATEMENT link...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll("button"));
          const stmt = buttons.find(b => b.textContent && b.textContent.includes("STATEMENT"));
          if (stmt) stmt.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 2200));

    async function setScroll(scrollY) {
      await send("Runtime.evaluate", {
        expression: `
          (() => {
            if (window.lenis) {
              window.lenis.scrollTo(${scrollY}, { immediate: true });
            }
            const scroller = document.getElementById("app-scroller");
            if (scroller) {
              scroller.scrollTop = ${scrollY};
            }
            if (window.ScrollTrigger) {
              window.ScrollTrigger.update();
            }
          })()
        `,
      });
      await new Promise((r) => setTimeout(r, 1600));
    }

    // 01: Creed Section at 2380px with 3D Isometric Console
    console.log("Setting scroll to 2380px for Creed Isometric Console...");
    await setScroll(2380);
    const shot01 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/console_01_academic.png`, Buffer.from(shot01.data, "base64"));
    console.log("Captured console_01_academic.png");

    // 02: Click selector button [ European Ops ]
    console.log("Clicking selector button [ European Ops ]...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll("button"));
          const btn = btns.find(b => b.textContent && b.textContent.includes("European"));
          if (btn) btn.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1200));
    const shot02 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/console_02_european.png`, Buffer.from(shot02.data, "base64"));
    console.log("Captured console_02_european.png");

    // 03: Click selector button [ Localization ]
    console.log("Clicking selector button [ Localization ]...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll("button"));
          const btn = btns.find(b => b.textContent && b.textContent.includes("Localization"));
          if (btn) btn.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1200));
    const shot03 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/console_03_localization.png`, Buffer.from(shot03.data, "base64"));
    console.log("Captured console_03_localization.png");

    // 04: Simulate Touch Drag on Canvas to demonstrate 3D Rotation
    console.log("Simulating 3D Touch Drag on Canvas...");
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      x: 195,
      y: 380,
      button: "left",
      clickCount: 1,
    });
    await send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: 275,
      y: 320,
    });
    await send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      x: 275,
      y: 320,
      button: "left",
    });
    await new Promise((r) => setTimeout(r, 1200));
    const shot04 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/console_04_tilted_drag.png`, Buffer.from(shot04.data, "base64"));
    console.log("Captured console_04_tilted_drag.png");

    console.log("All console captures complete!");
    ws.close();
  } catch (e) {
    console.error("Execution error:", e);
  } finally {
    edge.kill();
    server.kill();
    process.exit(0);
  }
}

main();
