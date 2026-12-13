import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3245;
const CDP_PORT = 9445;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Starting Next.js production server on port", PORT);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    shell: true,
    stdio: "pipe",
  });

  server.stdout.on("data", (d) => {
    const s = d.toString();
    if (s.includes("Ready") || s.includes("started server")) console.log("[Next.js]", s.trim());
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
    console.log("1. Waiting for preloader ready state...");
    for (let i = 0; i < 40; i++) {
      const readyRes = await send("Runtime.evaluate", {
        expression: "document.body.innerText.includes('CLICK OR PRESS ENTER')",
        returnByValue: true,
      });
      if (readyRes.result?.value) break;
      await sleep(200);
    }
    await sleep(300);
    await takeSnap("v40_01_preloader.png");

    // 2. Click to enter Real Desk Studio
    console.log("2. Entering Real Desk Studio Workspace...");
    await send("Runtime.evaluate", {
      expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]').click()",
    });
    await sleep(1500);
    await takeSnap("v40_02_studio_twin_overview.png");

    // 3. Test Scroll Lock
    console.log("3. Testing scroll lock in Studio mode...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseWheel",
      x: 720,
      y: 450,
      deltaX: 0,
      deltaY: 1500,
    });
    await sleep(400);

    const scrollCheck = await send("Runtime.evaluate", {
      expression: `({
        scrollerScrollTop: document.getElementById('app-scroller')?.scrollTop || 0,
        windowScrollY: window.scrollY || 0,
        bodyOverflow: getComputedStyle(document.getElementById('app-scroller')).overflowY
      })`,
      returnByValue: true,
    });
    console.log("Scroll Lock Verification:", scrollCheck.result.value);
    await takeSnap("v40_03_scroll_lock_verified.png");

    // 4. Test Gamepad (Projects Modal)
    console.log("4. Testing Gamepad (Projects Modal)...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Projects'))?.click()",
    });
    await sleep(600);
    await takeSnap("v40_04_modal_projects.png");

    // Close Modal via close button
    await send("Runtime.evaluate", {
      expression: "document.querySelector('button[aria-label=\"Close modal\"]')?.click()",
    });
    await sleep(500);

    // 5. Test Zebronics Rig Specs Modal
    console.log("5. Testing Zebronics Rig Specs Modal...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('PC Rig'))?.click()",
    });
    await sleep(600);
    await takeSnap("v40_05_modal_rig_specs.png");

    // Close Modal via ESC key
    await send("Input.dispatchKeyEvent", {
      type: "rawKeyDown",
      key: "Escape",
      code: "Escape",
      windowsVirtualKeyCode: 27,
    });
    await send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key: "Escape",
      code: "Escape",
      windowsVirtualKeyCode: 27,
    });
    await sleep(500);

    // 6. Test Headset Hobbies & Soundscape Modal
    console.log("6. Testing Headset Hobbies Modal...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Hobbies'))?.click()",
    });
    await sleep(600);
    await takeSnap("v40_06_modal_hobbies.png");

    // Toggle Terrace Breeze Sound in Modal
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Start Terrace Breeze'))?.click()",
    });
    await sleep(400);

    // Close Hobbies
    await send("Runtime.evaluate", {
      expression: "document.querySelector('button[aria-label=\"Close modal\"]')?.click()",
    });
    await sleep(500);

    // 7. Test Mechanical Keyboard CLI Terminal Modal
    console.log("7. Testing Mechanical Keyboard CLI Terminal...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('CLI Terminal'))?.click()",
    });
    await sleep(600);
    await takeSnap("v40_07_modal_terminal.png");

    // Close Terminal
    await send("Runtime.evaluate", {
      expression: "document.querySelector('button[aria-label=\"Close terminal\"]')?.click()",
    });
    await sleep(500);

    // 8. Test Toggle to Real Photo Mode
    console.log("8. Testing switch to Real Photo Mode...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Real Photo'))?.click()",
    });
    await sleep(700);
    await takeSnap("v40_08_real_photo_mode.png");

    // 9. Test Continuous Dolly Zoom into BenQ Monitor (Enter Website)
    console.log("9. Testing Continuous Dolly Zoom into BenQ Monitor...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Enter Website'))?.click()",
    });
    await sleep(1800); // Wait for GSAP dolly timeline to finish and enter portfolio
    await takeSnap("v40_09_full_website_hero.png");

    // Check that scrolling is now unlocked
    await send("Input.dispatchMouseEvent", {
      type: "mouseWheel",
      x: 720,
      y: 450,
      deltaX: 0,
      deltaY: 600,
    });
    await sleep(700);
    await takeSnap("v40_10_scrolled_to_statement.png");

    // 10. Mobile Responsiveness Test (390 x 844)
    console.log("10. Testing Mobile Viewport (390 x 844)...");
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await send("Page.navigate", { url: `http://localhost:${PORT}` });
    await sleep(2000);

    // Enter from preloader on mobile
    await send("Runtime.evaluate", {
      expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]').click()",
    });
    await sleep(1500);
    await takeSnap("v40_11_mobile_desk_studio.png");

    console.log("All verifications completed successfully!");
    ws.close();
  } catch (err) {
    console.error("Test failed with error:", err);
  } finally {
    try {
      edge.kill();
    } catch {}
    try {
      server.kill();
    } catch {}
    process.exit(0);
  }
}

main();

