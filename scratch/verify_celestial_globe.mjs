import { spawn, execSync } from "child_process";
import fs from "fs";

const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function main() {
  console.log("Starting Next.js on port 3083...");
  const server = spawn("npx", ["next", "start", "-p", "3083"], {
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
      "--remote-debugging-port=9263",
      "--window-size=390,844",
      "http://localhost:3083",
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 4500));

  try {
    const versionRes = await fetch("http://127.0.0.1:9263/json/list");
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
        const btn = document.querySelector("[aria-label='Atelier Preloader']");
        if (btn) btn.click();
      `,
    });
    await new Promise((r) => setTimeout(r, 1500));

    // Open NAVIGATE drawer and click STATEMENT to engage Lenis
    console.log("Opening navigation drawer...");
    await send("Runtime.evaluate", {
      expression: `
        const navBtn = document.querySelector("button[aria-label='Toggle Navigation Menu']");
        if (navBtn) navBtn.click();
      `,
    });
    await new Promise((r) => setTimeout(r, 1000));

    console.log("Clicking STATEMENT link...");
    await send("Runtime.evaluate", {
      expression: `
        const buttons = Array.from(document.querySelectorAll("button"));
        const stmt = buttons.find(b => b.textContent && b.textContent.includes("STATEMENT"));
        if (stmt) stmt.click();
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
      await new Promise((r) => setTimeout(r, 1500));
    }

    // 01: Scroll into Creed (Pillar 01: NSEC AIML)
    console.log("Setting scroll to 2380px for Pillar 01 (NSEC AIML)...");
    await setScroll(2380);
    const shot01 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/celestial_globe_01_pillar01_nsec.png`, Buffer.from(shot01.data, "base64"));
    console.log("Captured celestial_globe_01_pillar01_nsec.png");

    // 02: Simulate pointer/touch drag on 3D canvas to spin the globe
    console.log("Simulating touch drag on 3D canvas to freely rotate globe...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const canvas = document.querySelector("canvas.touch-none") || document.querySelector("canvas");
          if (canvas) {
            const rect = canvas.getBoundingClientRect();
            const startX = rect.left + rect.width * 0.5;
            const startY = rect.top + rect.height * 0.5;
            canvas.dispatchEvent(new PointerEvent("pointerdown", {
              bubbles: true,
              cancelable: true,
              pointerId: 1,
              clientX: startX,
              clientY: startY
            }));
            canvas.dispatchEvent(new PointerEvent("pointermove", {
              bubbles: true,
              cancelable: true,
              pointerId: 1,
              clientX: startX - 85,
              clientY: startY - 15
            }));
            canvas.dispatchEvent(new PointerEvent("pointerup", {
              bubbles: true,
              cancelable: true,
              pointerId: 1,
              clientX: startX - 85,
              clientY: startY - 15
            }));
          }
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 800));
    const shot02 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/celestial_globe_02_spun_rotation.png`, Buffer.from(shot02.data, "base64"));
    console.log("Captured celestial_globe_02_spun_rotation.png");

    // 03: Tap Quick-Selector Tab [ LCF RIGA ]
    console.log("Clicking quick selector tab [ LCF RIGA ]...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll("button"));
          const lcfBtn = btns.find(b => b.textContent && b.textContent.includes("LCF"));
          if (lcfBtn) lcfBtn.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1000));
    const shot03 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/celestial_globe_03_tab_lcf.png`, Buffer.from(shot03.data, "base64"));
    console.log("Captured celestial_globe_03_tab_lcf.png");

    // 04: Tap Quick-Selector Tab [ 5MS ENGINE ]
    console.log("Clicking quick selector tab [ 5MS ENGINE ]...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll("button"));
          const engineBtn = btns.find(b => b.textContent && b.textContent.includes("5MS"));
          if (engineBtn) engineBtn.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1000));
    const shot04 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/celestial_globe_04_tab_engine.png`, Buffer.from(shot04.data, "base64"));
    console.log("Captured celestial_globe_04_tab_engine.png");

    // 05: Tap Quick-Selector Tab [ HERITAGE ]
    console.log("Clicking quick selector tab [ HERITAGE ]...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll("button"));
          const heritageBtn = btns.find(b => b.textContent && b.textContent.includes("HERITAGE"));
          if (heritageBtn) heritageBtn.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1000));
    const shot05 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/celestial_globe_05_tab_heritage.png`, Buffer.from(shot05.data, "base64"));
    console.log("Captured celestial_globe_05_tab_heritage.png");

    // 06: Smooth transition out into Movement 03
    console.log("Setting scroll to 4150px for transition into Movement 03...");
    await setScroll(4150);
    const shot06 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/celestial_globe_06_transition_movement03.png`, Buffer.from(shot06.data, "base64"));
    console.log("Captured celestial_globe_06_transition_movement03.png");

    console.log("All Celestial Globe captures completed successfully!");
    ws.close();
  } catch (err) {
    console.error("CDP execution error:", err);
  } finally {
    try {
      execSync("taskkill /F /IM msedge.exe /T", { stdio: "ignore" });
    } catch {}
    try {
      server.kill();
    } catch {}
    process.exit(0);
  }
}

main();

