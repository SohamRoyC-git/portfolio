import { spawn, execSync } from "child_process";
import fs from "fs";

const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function main() {
  console.log("Starting Next.js on port 3089...");
  const server = spawn("npx", ["next", "start", "-p", "3089"], {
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
      "--remote-debugging-port=9273",
      "--window-size=390,844",
      "http://localhost:3089",
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 4500));

  try {
    const versionRes = await fetch("http://127.0.0.1:9273/json/list");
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

    // Open NAVIGATE drawer and click STATEMENT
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
      await new Promise((r) => setTimeout(r, 1600));
    }

    // 01: Clean illuminated Quote
    console.log("Setting scroll to 1950px for clean Quote...");
    await setScroll(1950);
    const shot01 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/rotary_dial_01_quote_clean.png`, Buffer.from(shot01.data, "base64"));
    console.log("Captured rotary_dial_01_quote_clean.png");

    // 02: Station 01 (Academic Core) with 3D Rotary Dial and Apple Liquid Glass Card
    console.log("Setting scroll to 2380px for Rotary Dial Station 01...");
    await setScroll(2380);
    const shot02 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/rotary_dial_02_station01_academic.png`, Buffer.from(shot02.data, "base64"));
    console.log("Captured rotary_dial_02_station01_academic.png");

    // 03: Click selector button [ European Ops ]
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
    const shot03 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/rotary_dial_03_station02_european.png`, Buffer.from(shot03.data, "base64"));
    console.log("Captured rotary_dial_03_station02_european.png");

    // 04: Click selector button [ Localization ]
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
    const shot04 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/rotary_dial_04_station03_localization.png`, Buffer.from(shot04.data, "base64"));
    console.log("Captured rotary_dial_04_station03_localization.png");

    // 05: Click Collapse button on card to test minimal hairline dock
    console.log("Clicking Collapse button...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll("button"));
          const btn = btns.find(b => b.textContent && b.textContent.includes("Collapse"));
          if (btn) btn.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1000));
    const shot05 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/rotary_dial_05_collapsed_dock.png`, Buffer.from(shot05.data, "base64"));
    console.log("Captured rotary_dial_05_collapsed_dock.png");

    console.log("All Tactile Rotary Dial captures completed successfully!");
    ws.close();
  } catch (err) {
    console.error("CDP execution error:", err);
  } finally {
    try { execSync("taskkill /F /IM msedge.exe /T", { stdio: "ignore" }); } catch {}
    try { server.kill(); } catch {}
    process.exit(0);
  }
}

main();

