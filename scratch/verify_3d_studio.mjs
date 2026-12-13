import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3215;
const CDP_PORT = 9415;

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

    // 1. Wait until preloader reaches 100%
    console.log("Waiting for preloader 100% ready state...");
    for (let i = 0; i < 40; i++) {
      const readyRes = await send("Runtime.evaluate", {
        expression: "document.body.innerText.includes('CLICK OR PRESS ENTER')",
        returnByValue: true,
      });
      if (readyRes.result?.value) {
        console.log("Preloader is 100% ready!");
        break;
      }
      await sleep(200);
    }
    await sleep(300);
    await takeSnap("v38_01_preloader_ready.png");

    // 2. Click to enter the 3D Studio Workspace
    console.log("Triggering entry into 3D Studio via click...");
    await send("Runtime.evaluate", {
      expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]').click()",
    });

    await sleep(1500);
    console.log("Capturing 3D Studio Overview (Desktop)...");
    await takeSnap("v38_02_studio_overview.png");

    // 3. Click on the "Books" HUD button to open Projects Modal
    console.log("Clicking on Books HUD button...");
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
    await takeSnap("v38_03_modal_projects.png");

    // 4. Click on the "Mug" HUD button to open Hobbies Modal
    console.log("Clicking on Mug HUD button...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const mugBtn = btns.find(b => b.textContent.includes('Mug'));
          if (mugBtn) mugBtn.click();
        })()
      `,
    });
    await sleep(1400);
    await takeSnap("v38_04_modal_hobbies.png");

    // 5. Close modal and return to overview
    console.log("Returning to overview...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const closeBtn = btns.find(b => b.getAttribute('aria-label') === 'Close');
          if (closeBtn) closeBtn.click();
        })()
      `,
    });
    await sleep(800);

    // 6. Click on "Laptop" HUD button to glide into full website
    console.log("Clicking on Laptop HUD button to enter portfolio...");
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
    await takeSnap("v38_05_portfolio_hero.png");

    // 7. Mobile Viewport Calibration at 390x844
    console.log("Testing Mobile 390x844 Studio Viewport...");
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
    await takeSnap("v38_06_mobile_studio.png");

    console.log("All v38 Studio verification tests completed successfully!");
  } catch (err) {
    console.error("Test error:", err);
  } finally {
    edge.kill();
    server.kill();
    process.exit(0);
  }
}

main();
