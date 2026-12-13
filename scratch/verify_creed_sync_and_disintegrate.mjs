import { spawn } from "child_process";
import fs from "fs";

const PORT = 3134;
const DEBUG_PORT = 9374;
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

    console.log("Waiting for preloader...");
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

    // Open NAVIGATE and click STATEMENT to enter Creed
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

    // TEST 1: Click Station 03 pill button in Creed
    console.log("Clicking Station 03 pill button...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll("button"));
          const btn03 = buttons.find(b => b.textContent && b.textContent.trim() === "03");
          if (btn03) btn03.click();
        })()
      `,
    });
    // Wait for smooth Lenis scroll and disintegration animation to settle at Station 03
    await new Promise((r) => setTimeout(r, 2200));

    const shotStation03 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/verify_creed_button_synced_scroll.png`, Buffer.from(shotStation03.data, "base64"));
    console.log("Captured verify_creed_button_synced_scroll.png");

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

    // TEST 2: Creed Exit via Apekon Triangular Shards (at 4750px)
    console.log("Scrolling to Creed Exit disintegration (4750px)...");
    await setScroll(4750);
    const shotExit = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/verify_apekon_creed_exit_disintegrate.png`, Buffer.from(shotExit.data, "base64"));
    console.log("Captured verify_apekon_creed_exit_disintegrate.png");

    // TEST 3: Projects emergence through triangular shatter canvas (at 5050px)
    console.log("Scrolling to Projects shatter emergence (5050px)...");
    await setScroll(5050);
    const shotEmergence = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/verify_apekon_projects_shatter_reveal.png`, Buffer.from(shotEmergence.data, "base64"));
    console.log("Captured verify_apekon_projects_shatter_reveal.png");

    // TEST 4: Projects settled (at 5300px)
    console.log("Scrolling to Projects settled (5300px)...");
    await setScroll(5300);
    const shotSettled = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/verify_apekon_projects_settled.png`, Buffer.from(shotSettled.data, "base64"));
    console.log("Captured verify_apekon_projects_settled.png");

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
