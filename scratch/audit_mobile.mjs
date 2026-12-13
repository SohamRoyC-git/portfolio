import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3095;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Starting Next.js production server on port", PORT);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    shell: true,
    stdio: "pipe",
  });

  server.stdout.on("data", (d) => console.log(`[Next]: ${d}`));
  server.stderr.on("data", (d) => console.error(`[Next ERR]: ${d}`));

  await sleep(4000);

  console.log("Launching Headless Edge in Mobile Viewport (390x844)...");
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=9284`,
      `--window-size=390,844`,
      `http://localhost:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  await sleep(4000);

  try {
    const listRes = await fetch("http://127.0.0.1:9284/json/list");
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

    // Set mobile device emulation (touch, mobile viewport)
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 3,
      mobile: true,
      screenOrientation: { angle: 0, type: "portraitPrimary" }
    });
    await send("Emulation.setTouchEmulationEnabled", { enabled: true });

    await sleep(2000);

    // 1. Capture Hero
    console.log("Capturing mobile_01_hero.png...");
    const snap1 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/mobile_01_hero.png`, Buffer.from(snap1.data, "base64"));

    // 2. Open Navigation Menu to inspect mobile menu
    console.log("Testing Mobile Navigation Menu...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const navBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('NAVIGATE'));
          if (navBtn) navBtn.click();
        })()
      `,
    });
    await sleep(600);
    console.log("Capturing mobile_02_nav_menu.png...");
    const snap2 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/mobile_02_nav_menu.png`, Buffer.from(snap2.data, "base64"));

    // Close menu
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const closeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('CLOSE'));
          if (closeBtn) closeBtn.click();
        })()
      `,
    });
    await sleep(500);

    // 3. Scroll to Tech Stack (#monument-matrix)
    console.log("Scrolling to #monument-matrix...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const el = document.getElementById('monument-matrix');
          if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
        })()
      `,
    });
    await sleep(1500);
    console.log("Capturing mobile_03_tech_stack.png...");
    const snap3 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/mobile_03_tech_stack.png`, Buffer.from(snap3.data, "base64"));

    // 4. Scroll to Contact (#monument-terminal)
    console.log("Scrolling to #monument-terminal...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const el = document.getElementById('monument-terminal');
          if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
        })()
      `,
    });
    await sleep(3500); // let handwriting finish
    console.log("Capturing mobile_04_contact_card.png...");
    const snap4 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/mobile_04_contact_card.png`, Buffer.from(snap4.data, "base64"));

    // 5. Test card flip on mobile
    console.log("Testing Mobile Card Flip...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const flipBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('TRANSMIT DIRECT MESSAGE'));
          if (flipBtn) flipBtn.click();
        })()
      `,
    });
    await sleep(800);
    console.log("Capturing mobile_05_contact_form_flipped.png...");
    const snap5 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/mobile_05_contact_form_flipped.png`, Buffer.from(snap5.data, "base64"));

    // 6. Check for horizontal overflow bugs on mobile
    const overflowCheck = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const docWidth = document.documentElement.offsetWidth;
          const bodyWidth = document.body.offsetWidth;
          const windowWidth = window.innerWidth;
          const badEls = [];
          document.querySelectorAll('*').forEach(el => {
            const rect = el.getBoundingClientRect();
            if (rect.right > windowWidth + 2) {
              badEls.push({
                tag: el.tagName,
                id: el.id,
                className: el.className,
                right: rect.right,
                width: rect.width
              });
            }
          });
          return { docWidth, bodyWidth, windowWidth, badCount: badEls.length, badEls: badEls.slice(0, 10) };
        })()
      `,
      returnByValue: true
    });
    console.log("Overflow check result:", JSON.stringify(overflowCheck.result.value, null, 2));

    console.log("All mobile audit captures complete!");
    ws.close();
  } catch (err) {
    console.error("CDP err:", err);
  } finally {
    try {
      edge.kill();
      server.kill();
    } catch (e) {}
    process.exit(0);
  }
}

main();

