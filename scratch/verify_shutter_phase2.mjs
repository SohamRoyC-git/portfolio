import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3118;
const CDP_PORT = 9308;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Checking Next.js server on port", PORT);
  let server = null;
  try {
    const res = await fetch(`http://localhost:${PORT}`);
    if (res.ok) console.log("Next.js is already running!");
  } catch (e) {
    console.log("Starting Next.js on port", PORT);
    server = spawn("npx", ["next", "start", "-p", String(PORT)], {
      shell: true,
      stdio: "pipe",
    });
    for (let i = 0; i < 30; i++) {
      try {
        const res = await fetch(`http://localhost:${PORT}`);
        if (res.ok) {
          console.log("Next.js is ready!");
          break;
        }
      } catch (err) {}
      await sleep(500);
    }
  }

  console.log("Launching Edge at 390x844 (iPhone 14 Pro)...");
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

  await sleep(3000);

  try {
    const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const targets = await listRes.json();
    const p = targets.find((t) => t.type === "page");
    if (!p) throw new Error("No page found");

    const ws = new WebSocket(p.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener("open", r, { once: true }));

    let id = 1;
    const send = (method, params = {}) =>
      new Promise((resolve) => {
        const curId = id++;
        const handler = (e) => {
          const d = JSON.parse(e.data);
          if (d.id === curId) {
            ws.removeEventListener("message", handler);
            resolve(d.result);
          }
        };
        ws.addEventListener("message", handler);
        ws.send(JSON.stringify({ id: curId, method, params }));
      });

    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
      screenOrientation: { angle: 0, type: "portraitPrimary" },
    });
    await send("Emulation.setTouchEmulationEnabled", { enabled: true });

    await sleep(2500);

    const scrollTo = async (y) => {
      await send("Runtime.evaluate", {
        expression: `
          if (window.lenis) {
            window.lenis.scrollTo(${y}, { immediate: true });
          } else {
            const s = document.getElementById('app-scroller');
            if (s) s.scrollTop = ${y};
            else window.scrollTo(0, ${y});
          }
        `,
      });
      await sleep(750);
    };

    const takeSnap = async (filename) => {
      const snap = await send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(`${artifactDir}/${filename}`, Buffer.from(snap.data, "base64"));
      console.log(`Saved screenshot: ${filename}`);
    };

    // Frame 1: Twilight Quote (Scroll 1400px - inside MonumentalHero)
    console.log("Frame 1: Scroll 1400px (Twilight Quote)...");
    await scrollTo(1400);
    await takeSnap("v29_shutter_01_twilight_quote.png");

    // Frame 2: Monocoque Shutter Clamped Shut (Scroll 1515px - end of MonumentalHero pin)
    console.log("Frame 2: Scroll 1515px (Airlock Sealed)...");
    await scrollTo(1515);
    await takeSnap("v29_shutter_02_shutter_sealed.png");

    // Frame 3: Shutter Parting Open (Scroll 2500px - start of ArchitecturalCreed)
    console.log("Frame 3: Scroll 2500px (Airlock Parting Open / Sheet 01 Reveal)...");
    await scrollTo(2500);
    await takeSnap("v29_shutter_03_shutter_opening.png");

    // Frame 4: Sheet 01 Reading Hold (Scroll 2800px)
    console.log("Frame 4: Scroll 2800px (Sheet 01 NSEC AIML)...");
    await scrollTo(2800);
    await takeSnap("v29_shutter_04_sheet01_nsec.png");

    // Frame 5: Sheet 02 Stacks Over Sheet 01 (Scroll 3300px)
    console.log("Frame 5: Scroll 3300px (Sheet 02 Latvian Cricket Federation)...");
    await scrollTo(3300);
    await takeSnap("v29_shutter_05_sheet02_latvia.png");

    // Frame 6: Sheet 03 Stacks Over Sheet 02 (Scroll 3800px)
    console.log("Frame 6: Scroll 3800px (Sheet 03 Localization Engine)...");
    await scrollTo(3800);
    await takeSnap("v29_shutter_06_sheet03_engine.png");

    // Frame 7: Sheet 04 Stacks as Final Distinction (Scroll 4300px)
    console.log("Frame 7: Scroll 4300px (Sheet 04 Distinction Plinth)...");
    await scrollTo(4300);
    await takeSnap("v29_shutter_07_sheet04_heritage.png");

    // Check Metrics & Dimensions
    const metrics = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const s = document.getElementById('app-scroller');
          const hero = document.getElementById('monument-hero');
          const creed = document.getElementById('monument-creed');
          return {
            windowScrollY: window.scrollY,
            scrollerScrollTop: s ? s.scrollTop : null,
            heroHeight: hero ? hero.offsetHeight : null,
            creedOffsetTop: creed ? creed.offsetTop : null,
            windowWidth: window.innerWidth,
            docWidth: document.documentElement.offsetWidth,
            bodyWidth: document.body.offsetWidth,
            scrollWidth: document.documentElement.scrollWidth,
          };
        })()
      `,
      returnByValue: true,
    });
    console.log("Final Metrics:", metrics.result.value);

    ws.close();
  } catch (err) {
    console.error("Verification error:", err);
  } finally {
    edge.kill();
    if (server) server.kill();
    process.exit(0);
  }
}

main();
