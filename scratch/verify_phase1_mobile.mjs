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
  console.log("Starting Next.js server on port", PORT);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    shell: true,
    stdio: "pipe",
  });

  server.stdout.on("data", (d) => console.log(`[Next]: ${d}`));
  server.stderr.on("data", (d) => console.error(`[Next ERR]: ${d}`));

  console.log("Waiting for Next.js to become ready...");
  let ready = false;
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`http://localhost:${PORT}`);
      if (res.ok) {
        ready = true;
        console.log("Next.js is ready!");
        break;
      }
    } catch (e) {}
    await sleep(500);
  }

  if (!ready) {
    console.error("Next.js failed to start in time.");
    server.kill();
    process.exit(1);
  }

  console.log("Launching Headless Edge at 390x844 (iPhone viewport)...");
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

  await sleep(3500);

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

    // 1. Mobile Device Emulation (iPhone 14 Pro: 390x844)
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
      screenOrientation: { angle: 0, type: "portraitPrimary" },
    });
    await send("Emulation.setTouchEmulationEnabled", { enabled: true });

    await sleep(2500);

    // Check if app-scroller is found
    const scrollerCheck = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const s = document.getElementById('app-scroller');
          return {
            found: !!s,
            scrollHeight: s ? s.scrollHeight : null,
            scrollTop: s ? s.scrollTop : null,
            windowScrollY: window.scrollY,
          };
        })()
      `,
      returnByValue: true,
    });
    console.log("Scroller check on page load:", scrollerCheck.result.value);

    // Frame 1: Hero Initial State (Living Terrace)
    console.log("Capturing v26_portal_01_terrace.png...");
    const snap1 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v26_portal_01_terrace.png`, Buffer.from(snap1.data, "base64"));

    // Frame 2: Hero Identity Reading Hold (Scroll 560px -> 36.8% progress)
    console.log("Scrolling 560px into 3D Tunnel (Identity Reading Hold)...");
    await send("Runtime.evaluate", {
      expression: `if (window.lenis) { window.lenis.scrollTo(560, { immediate: true }); } else { const s = document.getElementById('app-scroller'); if (s) s.scrollTop = 560; else window.scrollTo(0, 560); }`,
    });
    await sleep(600);
    console.log("Capturing v26_portal_02_identity.png...");
    const snap2 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v26_portal_02_identity.png`, Buffer.from(snap2.data, "base64"));

    // Frame 3: Luminous Stargate Aperture Ignition & Gateway Hold (Scroll 850px -> 55.9% progress)
    console.log("Scrolling 850px (Stargate Portal Gateway in landscape)...");
    await send("Runtime.evaluate", {
      expression: `if (window.lenis) { window.lenis.scrollTo(850, { immediate: true }); } else { const s = document.getElementById('app-scroller'); if (s) s.scrollTop = 850; else window.scrollTo(0, 850); }`,
    });
    await sleep(600);
    console.log("Capturing v26_portal_03_stargate_ignition.png...");
    const snap3 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v26_portal_03_stargate_ignition.png`, Buffer.from(snap3.data, "base64"));

    // Frame 4: Portal Plunge & Breach (Scroll 1000px -> 65.8% progress)
    console.log("Scrolling 1000px (Plunging through stargate ring into twilight realm)...");
    await send("Runtime.evaluate", {
      expression: `if (window.lenis) { window.lenis.scrollTo(1000, { immediate: true }); } else { const s = document.getElementById('app-scroller'); if (s) s.scrollTop = 1000; else window.scrollTo(0, 1000); }`,
    });
    await sleep(600);
    console.log("Capturing v26_portal_04_plunge_breach.png...");
    const snap4 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v26_portal_04_plunge_breach.png`, Buffer.from(snap4.data, "base64"));

    // Frame 5: Twilight Realm Illumination (Scroll 1440px -> 94.8% progress)
    console.log("Scrolling 1440px (Twilight Realm Forge Text Fill Wave Complete)...");
    await send("Runtime.evaluate", {
      expression: `if (window.lenis) { window.lenis.scrollTo(1440, { immediate: true }); } else { const s = document.getElementById('app-scroller'); if (s) s.scrollTop = 1440; else window.scrollTo(0, 1440); }`,
    });
    await sleep(600);
    console.log("Capturing v26_portal_05_twilight_illuminated.png...");
    const snap5 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v26_portal_05_twilight_illuminated.png`, Buffer.from(snap5.data, "base64"));

    // Check Dimensions & Horizontal Overflow
    const overflowResult = await send("Runtime.evaluate", {
      expression: `
        (() => {
          return {
            windowWidth: window.innerWidth,
            docWidth: document.documentElement.offsetWidth,
            bodyWidth: document.body.offsetWidth,
            scrollWidth: document.documentElement.scrollWidth,
            scrollY: window.scrollY,
          };
        })()
      `,
      returnByValue: true,
    });
    console.log("Overflow & Viewport Metrics:", overflowResult.result.value);

    ws.close();
  } catch (err) {
    console.error("Verification failed:", err);
  } finally {
    edge.kill();
    server.kill();
    process.exit(0);
  }
}

main();
