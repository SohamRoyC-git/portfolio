import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3130;
const CDP_PORT = 9330;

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
      `--window-size=390,844`,
      `http://localhost:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  await sleep(2500);

  try {
    const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const tabs = await listRes.json();
    const p = tabs.find((t) => t.type === "page");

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

    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
      screenOrientation: { angle: 0, type: "portraitPrimary" },
    });
    await send("Emulation.setTouchEmulationEnabled", { enabled: true });

    await sleep(2000);

    const scrollTo = async (y, wait = 800) => {
      await send("Runtime.evaluate", {
        expression: `
          if (window.lenis) {
            window.lenis.scrollTo(${y}, { immediate: true });
          } else {
            const s = document.getElementById('app-scroller');
            if (s) s.scrollTop = ${y};
            else window.scrollTo(0, ${y});
          }
          if (window.ScrollTrigger) {
            window.ScrollTrigger.update();
          }
        `,
      });
      await sleep(wait);
    };

    const takeSnap = async (filename) => {
      const snap = await send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(`${artifactDir}/${filename}`, Buffer.from(snap.data, "base64"));
      console.log(`Saved screenshot: ${filename}`);
    };

    // Frame 1: Hero
    console.log("Frame 1: Scroll 0px (Terrace Hero)...");
    await scrollTo(0);
    await takeSnap("v31_dawn_01_hero.png");

    // Frame 2: Twilight Quote fully illuminated (~1400px)
    console.log("Frame 2: Scroll 1400px (Twilight Quote)...");
    await scrollTo(1400);
    await takeSnap("v31_dawn_02_quote.png");

    // Frame 3: Sunrise Breaking & God-Rays (~1500px - end of MonumentalHero pin)
    console.log("Frame 3: Scroll 1500px (Sunrise Breaking)...");
    await scrollTo(1500);
    await takeSnap("v31_dawn_03_sunrise.png");

    // Frame 4: Sheet 01 NSEC Docked on Terrace Plinth (~2600px)
    console.log("Frame 4: Scroll 2600px (Sheet 01 NSEC)...");
    await scrollTo(2600);
    await takeSnap("v31_dawn_04_sheet01.png");

    // Frame 5: Sheet 02 Latvia Stacking (~3300px)
    console.log("Frame 5: Scroll 3300px (Sheet 02 Latvia)...");
    await scrollTo(3300);
    await takeSnap("v31_dawn_05_sheet02.png");

    // Frame 6: Sheet 03 Engine Stacking (~3800px)
    console.log("Frame 6: Scroll 3800px (Sheet 03 Engine)...");
    await scrollTo(3800);
    await takeSnap("v31_dawn_06_sheet03.png");

    // Frame 7: Sheet 04 Heritage Stacking (~4300px)
    console.log("Frame 7: Scroll 4300px (Sheet 04 Heritage)...");
    await scrollTo(4300);
    await takeSnap("v31_dawn_07_sheet04.png");

    ws.close();
  } catch (err) {
    console.error("Test error:", err);
  } finally {
    edge.kill();
    server.kill();
  }
}

main().catch(console.error);
