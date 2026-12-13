import { spawn, execSync } from "child_process";
import fs from "fs";

const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function main() {
  console.log("Starting Next.js on port 3086...");
  const server = spawn("npx", ["next", "start", "-p", "3086"], {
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
      "--remote-debugging-port=9270",
      "--window-size=390,844",
      "http://localhost:3086",
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 4500));

  try {
    const versionRes = await fetch("http://127.0.0.1:9270/json/list");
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
      await new Promise((r) => setTimeout(r, 1600));
    }

    // 01: Clean illuminated Quote without orange glow or wireframe backgrounds
    console.log("Setting scroll to 1950px for clean Quote...");
    await setScroll(1950);
    const shot01 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/sculptural_globe_01_quote_clean.png`, Buffer.from(shot01.data, "base64"));
    console.log("Captured sculptural_globe_01_quote_clean.png");

    // 02: Smooth optical depth dissolve into Sculptural Ribbon Globe
    console.log("Setting scroll to 2350px for smooth optical depth dissolve...");
    await setScroll(2350);
    const shot02 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/sculptural_globe_02_transition_dissolve.png`, Buffer.from(shot02.data, "base64"));
    console.log("Captured sculptural_globe_02_transition_dissolve.png");

    // 03: Big Sculptural Ribbon Globe with Beacon 01 (NSEC AIML) active
    console.log("Setting scroll to 2520px for Beacon 01 (NSEC AIML)...");
    await setScroll(2520);
    const shot03 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/sculptural_globe_03_beacon01_nsec.png`, Buffer.from(shot03.data, "base64"));
    console.log("Captured sculptural_globe_03_beacon01_nsec.png");

    // 04: Switch to Beacon 02 (Latvian Cricket Federation)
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
    const shot04 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/sculptural_globe_04_beacon02_lcf.png`, Buffer.from(shot04.data, "base64"));
    console.log("Captured sculptural_globe_04_beacon02_lcf.png");

    // 05: Switch to Beacon 03 (< 5ms Engine)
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
    const shot05 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/sculptural_globe_05_beacon03_engine.png`, Buffer.from(shot05.data, "base64"));
    console.log("Captured sculptural_globe_05_beacon03_engine.png");

    // 06: Tap COLLAPSE to view the full unhindered Monumental Sculptural Globe
    console.log("Clicking COLLAPSE on monograph card...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll("button"));
          const collapseBtn = btns.find(b => b.textContent && b.textContent.includes("COLLAPSE"));
          if (collapseBtn) collapseBtn.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1000));
    const shot06 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/sculptural_globe_06_collapsed_full_orb.png`, Buffer.from(shot06.data, "base64"));
    console.log("Captured sculptural_globe_06_collapsed_full_orb.png");

    console.log("All Sculptural Ribbon Globe captures completed successfully!");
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

