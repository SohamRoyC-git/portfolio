import { spawn } from "child_process";
import fs from "fs";

const PORT = 3112;
const DEBUG_PORT = 9350;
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
    await new Promise((r) => setTimeout(r, 2000));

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

    // Scroll to Creed section (2380px)
    console.log("Setting scroll to 2380px for Creed...");
    await setScroll(2380);

    // 01: Capture Station 01 (Academic Core)
    const shot01 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/apekon_01_academic.png`, Buffer.from(shot01.data, "base64"));
    console.log("Captured apekon_01_academic.png");

    // Click Next Station and capture immediately mid-transition (triangular disintegration burst)
    console.log("Clicking Next Station to trigger disintegration burst...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll("button"));
          const nextBtn = btns.find(b => b.getAttribute("aria-label") === "Next station");
          if (nextBtn) nextBtn.click();
        })()
      `,
    });

    // Capture at 140ms (peak triangle shard laser wireframe burst)
    await new Promise((r) => setTimeout(r, 140));
    const shotBurst1 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/apekon_disintegrate_burst_1.png`, Buffer.from(shotBurst1.data, "base64"));
    console.log("Captured apekon_disintegrate_burst_1.png");

    // Capture at 280ms (chromatic dispersion + optical dust)
    await new Promise((r) => setTimeout(r, 140));
    const shotBurst2 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/apekon_disintegrate_burst_2.png`, Buffer.from(shotBurst2.data, "base64"));
    console.log("Captured apekon_disintegrate_burst_2.png");

    // Wait for transition to complete and capture Station 02 settled
    await new Promise((r) => setTimeout(r, 550));
    const shot02 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/apekon_02_european.png`, Buffer.from(shot02.data, "base64"));
    console.log("Captured apekon_02_european.png");

    // Click button "03" and capture
    console.log("Clicking button 03...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll("button"));
          const btn03 = btns.find(b => b.textContent && b.textContent.trim() === "03");
          if (btn03) btn03.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 160));
    const shotBurst3 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/apekon_disintegrate_burst_3.png`, Buffer.from(shotBurst3.data, "base64"));
    console.log("Captured apekon_disintegrate_burst_3.png");

    await new Promise((r) => setTimeout(r, 650));
    const shot03 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/apekon_03_localization.png`, Buffer.from(shot03.data, "base64"));
    console.log("Captured apekon_03_localization.png");

    ws.close();
  } catch (err) {
    console.error("Verification error:", err);
  } finally {
    edge.kill();
    server.kill();
    process.exit(0);
  }
}

main();
