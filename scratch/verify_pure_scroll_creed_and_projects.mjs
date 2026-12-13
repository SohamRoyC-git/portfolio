import { spawn } from "child_process";
import fs from "fs";

const PORT = 3146;
const DEBUG_PORT = 9386;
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

    // Open NAVIGATE and click STATEMENT to unlock scroller and enter Creed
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
    await new Promise((r) => setTimeout(r, 2500));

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

    // 1. Creed Station 01 (Academic Core) via natural scroll
    console.log("Scrolling to Creed Station 01 (2400px)...");
    await setScroll(2400);
    const shot01 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/verify_pure_scroll_creed_station1.png`, Buffer.from(shot01.data, "base64"));
    console.log("Captured verify_pure_scroll_creed_station1.png");

    // 2. Creed Station 02 (European Operations) via natural scroll
    console.log("Scrolling to Creed Station 02 (3100px)...");
    await setScroll(3100);
    const shot02 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/verify_pure_scroll_creed_station2.png`, Buffer.from(shot02.data, "base64"));
    console.log("Captured verify_pure_scroll_creed_station2.png");

    // 3. Creed Station 03 (High-Performance Core) via natural scroll
    console.log("Scrolling to Creed Station 03 (3650px)...");
    await setScroll(3650);
    const shot03 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/verify_pure_scroll_creed_station3.png`, Buffer.from(shot03.data, "base64"));
    console.log("Captured verify_pure_scroll_creed_station3.png");

    // 4. Creed Station 04 (Algorithmic Foundation) via natural scroll
    console.log("Scrolling to Creed Station 04 (4100px)...");
    await setScroll(4100);
    const shot04 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/verify_pure_scroll_creed_station4.png`, Buffer.from(shot04.data, "base64"));
    console.log("Captured verify_pure_scroll_creed_station4.png");

    // 5. Creed Exit: In-place triangular shatter into Projects (at 4350px)
    console.log("Scrolling to Creed exit triangular shatter (4350px)...");
    await setScroll(4350);
    const shotExit = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/verify_pure_scroll_creed_exit_shatter.png`, Buffer.from(shotExit.data, "base64"));
    console.log("Captured verify_pure_scroll_creed_exit_shatter.png");

    // 6. Projects arrived IN-PLACE at top: 0 (at 4600px - zero sliding up from below!)
    console.log("Scrolling to Projects in-place at top: 0 (4600px)...");
    await setScroll(4600);
    const shotProjects = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/verify_pure_scroll_projects_inplace.png`, Buffer.from(shotProjects.data, "base64"));
    console.log("Captured verify_pure_scroll_projects_inplace.png");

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
