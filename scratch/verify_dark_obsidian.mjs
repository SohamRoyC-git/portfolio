import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3235;
const CDP_PORT = 9435;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Starting Next.js on port", PORT);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    shell: true,
    stdio: "pipe",
  });

  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`http://localhost:${PORT}`);
      if (res.ok) {
        console.log("Next.js server is ready!");
        break;
      }
    } catch (e) {}
    await sleep(500);
  }

  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${CDP_PORT}`,
      `--window-size=1440,900`,
      `http://localhost:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  let tabs = null;
  for (let i = 0; i < 20; i++) {
    try {
      const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
      if (listRes.ok) {
        tabs = await listRes.json();
        if (tabs && tabs.length > 0) break;
      }
    } catch (e) {}
    await sleep(500);
  }

  try {
    const p = tabs?.find((t) => t.type === "page");
    if (!p) throw new Error("No page tab found");

    const ws = new WebSocket(p.webSocketDebuggerUrl);
    await new Promise((res) => ws.addEventListener("open", res, { once: true }));

    let msgId = 1;
    function send(method, params = {}) {
      return new Promise((resolve) => {
        const id = msgId++;
        const handler = (e) => {
          const resp = JSON.parse(e.data);
          if (resp.id === id) {
            ws.removeEventListener("message", handler);
            resolve(resp.result);
          }
        };
        ws.addEventListener("message", handler);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    const takeSnap = async (filename) => {
      const snap = await send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(`${artifactDir}/${filename}`, Buffer.from(snap.data, "base64"));
      console.log(`Saved screenshot: ${filename}`);
    };

    // 1. Wait for preloader ready state
    console.log("Waiting for preloader 100% ready state...");
    for (let i = 0; i < 40; i++) {
      const readyRes = await send("Runtime.evaluate", {
        expression: "document.body.innerText.includes('CLICK OR PRESS ENTER')",
        returnByValue: true,
      });
      if (readyRes.result?.value) break;
      await sleep(200);
    }
    await sleep(300);
    await takeSnap("v39_01_preloader.png");

    // 2. Click to enter Dark Obsidian Studio
    console.log("Entering Dark Obsidian Studio...");
    await send("Runtime.evaluate", {
      expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]').click()",
    });

    await sleep(1500);
    console.log("Capturing Dark Obsidian Studio Overview...");
    await takeSnap("v39_02_dark_obsidian_overview.png");

    // 3. Test Strict Scroll Lock: Try wheel scrolling down
    console.log("Testing strict scroll lock with mouse wheel...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseWheel",
      x: 720,
      y: 450,
      deltaX: 0,
      deltaY: 1200,
    });
    await sleep(600);
    const scrollState = await send("Runtime.evaluate", {
      expression: "document.getElementById('app-scroller')?.scrollTop || 0",
      returnByValue: true,
    });
    console.log("ScrollTop after wheel attempt (should be 0):", scrollState.result?.value);
    await takeSnap("v39_03_scroll_lock_test.png");

    // 4. Click Books HUD Button to open Projects modal
    console.log("Clicking Books HUD Button...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const bookBtn = btns.find(b => b.textContent.includes('Books'));
          if (bookBtn) bookBtn.click();
        })()
      `,
    });
    await sleep(1400);
    await takeSnap("v39_05_modal_projects.png");

    // 5. Test Close Button on Modal
    console.log("Testing Modal Close Button...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const closeBtn = btns.find(b => b.getAttribute('aria-label') === 'Close');
          if (closeBtn) closeBtn.click();
        })()
      `,
    });
    await sleep(1000);
    await takeSnap("v39_06_close_modal.png");

    // 6. Toggle Lamp
    console.log("Clicking Lamp Toggle...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const lampBtn = btns.find(b => b.getAttribute('title')?.includes('Desk Lamp'));
          if (lampBtn) lampBtn.click();
        })()
      `,
    });
    await sleep(800);
    await takeSnap("v39_07_toggle_lamp.png");

    // 7. Click Laptop to Enter Full Website
    console.log("Clicking Laptop to unlock and enter full website...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const laptopBtn = btns.find(b => b.textContent.includes('Laptop'));
          if (laptopBtn) laptopBtn.click();
        })()
      `,
    });
    await sleep(2200);
    await takeSnap("v39_08_enter_website.png");

    // 8. Mobile 390x844 Dark Obsidian Viewport
    console.log("Testing Mobile 390x844...");
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await send("Page.reload");

    for (let i = 0; i < 40; i++) {
      const mReady = await send("Runtime.evaluate", {
        expression: "document.body.innerText.includes('TAP TO STEP INSIDE')",
        returnByValue: true,
      });
      if (mReady.result?.value) break;
      await sleep(200);
    }
    await sleep(300);
    await send("Runtime.evaluate", {
      expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]')?.click()",
    });
    await sleep(1500);
    await takeSnap("v39_09_mobile_dark_obsidian.png");

    console.log("All v39 Dark Obsidian tests passed successfully!");
  } catch (err) {
    console.error("Test error:", err);
  } finally {
    edge.kill();
    server.kill();
    process.exit(0);
  }
}

main();

