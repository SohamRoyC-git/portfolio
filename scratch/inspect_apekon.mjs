import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const DEBUG_PORT = 9322;
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";

async function main() {
  console.log("Launching Edge to inspect apekon.com...");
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

    console.log("Waiting for apekon.com to load...");
    await new Promise((r) => setTimeout(r, 6500));

    // Capture initial hero
    let shot = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/apekon_01_hero.png`, Buffer.from(shot.data, "base64"));
    console.log("Captured apekon_01_hero.png");

    // Scroll down 700px to see reveal styles
    await send("Runtime.evaluate", { expression: "window.scrollBy(0, 700)" });
    await new Promise((r) => setTimeout(r, 2000));
    shot = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/apekon_02_scroll_700.png`, Buffer.from(shot.data, "base64"));
    console.log("Captured apekon_02_scroll_700.png");

    // Scroll down 1000px more
    await send("Runtime.evaluate", { expression: "window.scrollBy(0, 1000)" });
    await new Promise((r) => setTimeout(r, 2000));
    shot = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/apekon_03_scroll_1700.png`, Buffer.from(shot.data, "base64"));
    console.log("Captured apekon_03_scroll_1700.png");

    // Scroll down 1500px more
    await send("Runtime.evaluate", { expression: "window.scrollBy(0, 1500)" });
    await new Promise((r) => setTimeout(r, 2000));
    shot = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/apekon_04_scroll_3200.png`, Buffer.from(shot.data, "base64"));
    console.log("Captured apekon_04_scroll_3200.png");

    // Inspect their DOM, text, structure, animations
    const pageData = await send("Runtime.evaluate", {
      expression: `
        (() => {
          return {
            title: document.title,
            headings: Array.from(document.querySelectorAll("h1, h2, h3, h4, p")).map(h => h.textContent.trim().slice(0, 80)).filter(Boolean).slice(0, 20),
            animations: Array.from(document.querySelectorAll("[data-animation], [class*='reveal'], [class*='fade'], [class*='scroll']")).map(el => el.className).slice(0, 15),
            scripts: Array.from(document.querySelectorAll("script")).map(s => s.src).filter(Boolean)
          };
        })()
      `,
      returnByValue: true,
    });
    console.log("Page Data:", JSON.stringify(pageData.result.value, null, 2));

    ws.close();
  } catch (e) {
    console.error("Inspect error:", e);
  } finally {
    edge.kill();
    process.exit(0);
  }
}

main();

