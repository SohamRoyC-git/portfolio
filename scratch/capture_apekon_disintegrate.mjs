import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const DEBUG_PORT = 9332;
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";

async function main() {
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${DEBUG_PORT}`,
      "--window-size=390,844",
      "https://apekon.com/",
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 5000));

  try {
    const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`);
    const tabs = await res.json();
    const tab = tabs.find((t) => t.type === "page") || tabs[0];
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener("open", r, { once: true }));

    let id = 1;
    function send(method, params = {}) {
      return new Promise((resolve) => {
        const msgId = id++;
        const handler = (event) => {
          const d = JSON.parse(event.data);
          if (d.id === msgId) {
            ws.removeEventListener("message", handler);
            resolve(d.result);
          }
        };
        ws.addEventListener("message", handler);
        ws.send(JSON.stringify({ id: msgId, method, params }));
      });
    }

    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
      hasTouch: true,
    });

    console.log("Waiting for apekon to load...");
    await new Promise((r) => setTimeout(r, 6000));

    // Inspect shaders and transition logic in window
    const info = await send("Runtime.evaluate", {
      expression: `
        (() => {
          return {
            hasBarba: !!window.barba,
            hasGSAP: !!window.gsap,
            hasThree: !!window.THREE,
            canvasCount: document.querySelectorAll('canvas').length,
            htmlClasses: document.documentElement.className,
          };
        })()
      `,
      returnByValue: true,
    });
    console.log("Environment info:", JSON.stringify(info.result.value, null, 2));

    // Click MENU
    console.log("Clicking MENU...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll("button, a"));
          const menu = btns.find(b => b.textContent && b.textContent.includes("MENU"));
          if (menu) menu.click();
        })()
      `,
    });

    await new Promise((r) => setTimeout(r, 300));
    let shot = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/apekon_menu_open.png`, Buffer.from(shot.data, "base64"));

    // Now click a navigation link
    console.log("Clicking link in menu...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const links = Array.from(document.querySelectorAll("nav a, .menu a, a[href*='work'], a[href*='services'], a[href*='about']"));
          if (links.length > 0) links[0].click();
        })()
      `,
    });

    // Capture fast sequence during transition (disintegration / shader wipe)
    for (let i = 1; i <= 6; i++) {
      await new Promise((r) => setTimeout(r, 120));
      let s = await send("Page.captureScreenshot");
      fs.writeFileSync(`${artifactDir}/apekon_disintegrate_${i}.png`, Buffer.from(s.data, "base64"));
      console.log(`Captured apekon_disintegrate_${i}.png`);
    }

    ws.close();
  } catch (e) {
    console.error("Disintegrate capture error:", e);
  } finally {
    edge.kill();
    process.exit(0);
  }
}

main();

