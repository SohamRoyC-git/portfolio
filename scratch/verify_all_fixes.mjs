import { spawn } from "child_process";
import fs from "fs";

const PORT = 3114;
const DEBUG_PORT = 9354;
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

    // Dismiss preloader to enter starting screen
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
    // Wait for the typography on the starting screen to fully bloom
    await new Promise((r) => setTimeout(r, 4200));

    // 1. Capture Starting Screen (Studio3DWorkspace: "WELCOME TO" single line)
    console.log("Capturing starting screen...");
    const shotStart = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/verify_starting_screen_fixed.png`, Buffer.from(shotStart.data, "base64"));
    console.log("Captured verify_starting_screen_fixed.png");

    // Open NAVIGATE drawer and click STATEMENT to enter Creed
    console.log("Navigating to STATEMENT / Creed...");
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

    // Scroll to Creed (2380px)
    console.log("Setting scroll to 2380px for Creed...");
    await setScroll(2380);

    // 2. Capture Creed without white glare on top right
    const shotCreed = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/verify_creed_no_glare.png`, Buffer.from(shotCreed.data, "base64"));
    console.log("Captured verify_creed_no_glare.png");

    // 3. Scroll towards Projects (Movement 03) to trigger the Creed -> Projects Apekon disintegration bridge
    console.log("Scrolling towards Projects (3400px)...");
    await setScroll(3400);

    const shotProjectsBridge = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/verify_creed_to_projects_disintegrate.png`, Buffer.from(shotProjectsBridge.data, "base64"));
    console.log("Captured verify_creed_to_projects_disintegrate.png");

    // Settle inside Projects
    console.log("Scrolling fully into Projects (3750px)...");
    await setScroll(3750);
    const shotProjects = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/verify_projects_settled.png`, Buffer.from(shotProjects.data, "base64"));
    console.log("Captured verify_projects_settled.png");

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
