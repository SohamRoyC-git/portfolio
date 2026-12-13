import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3255;
const CDP_PORT = 9455;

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

    // 1. Preloader state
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
    await takeSnap("v41_01_preloader.png");

    // 2. Click to enter Option B1 3D Room
    console.log("2. Entering Option B1 3D Room Workspace...");
    await send("Runtime.evaluate", {
      expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]').click()",
    });
    await sleep(1500);
    await takeSnap("v41_02_3d_room_overview.png");

    // 3. Test Scroll Lock at Desk Setup
    console.log("3. Testing scroll lock at desk setup...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseWheel",
      x: 720,
      y: 450,
      deltaX: 0,
      deltaY: 1500,
    });
    await sleep(400);

    const scrollCheck1 = await send("Runtime.evaluate", {
      expression: `({
        scrollerScrollTop: document.getElementById('app-scroller')?.scrollTop || 0,
        bodyOverflow: getComputedStyle(document.getElementById('app-scroller')).overflowY
      })`,
      returnByValue: true,
    });
    console.log("Desk Scroll Lock Verification:", scrollCheck1.result.value);
    await takeSnap("v41_03_desk_scroll_locked.png");

    // 4. Test Gamepad (Projects Modal)
    console.log("4. Testing Gamepad (Projects Modal)...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Projects'))?.click()",
    });
    await sleep(600);
    await takeSnap("v41_04_modal_projects.png");

    // Close Modal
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
    await takeSnap("v41_05_modal_specs.png");

    // Close Modal via ESC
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

    // 6. Test Headset Hobbies & Soundscape
    console.log("6. Testing Headset Hobbies Modal...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Hobbies'))?.click()",
    });
    await sleep(600);
    await takeSnap("v41_06_modal_hobbies.png");

    // Close Modal
    await send("Runtime.evaluate", {
      expression: "document.querySelector('button[aria-label=\"Close modal\"]')?.click()",
    });
    await sleep(500);

    // 7. Test Mechanical Keyboard CLI Terminal
    console.log("7. Testing Mechanical Keyboard CLI Terminal...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('CLI Terminal'))?.click()",
    });
    await sleep(600);
    await takeSnap("v41_07_modal_terminal.png");

    // Close Terminal
    await send("Runtime.evaluate", {
      expression: "document.querySelector('button[aria-label=\"Close terminal\"]')?.click()",
    });
    await sleep(500);

    // 8. 3D Camera Flight into BenQ Screen (Enter Website)
    console.log("8. Executing 3D camera flight into BenQ screen...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Enter Website'))?.click()",
    });
    await sleep(1800); // Wait for 3D camera flight
    await takeSnap("v41_08_entered_portfolio_hero.png");

    // 9. Scroll Down into Portfolio Website
    console.log("9. Scrolling down into Portfolio Website...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseWheel",
      x: 720,
      y: 450,
      deltaX: 0,
      deltaY: 1000,
    });
    await sleep(800);
    await takeSnap("v41_09_scrolled_to_statement.png");

    // 10. Scroll All the Way Back Up: Verify CANNOT scroll back into the desk!
    console.log("10. Scrolling all the way UP to test desk isolation...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseWheel",
      x: 720,
      y: 450,
      deltaX: 0,
      deltaY: -2000,
    });
    await sleep(800);

    const scrollCheck2 = await send("Runtime.evaluate", {
      expression: `({
        scrollerScrollTop: document.getElementById('app-scroller')?.scrollTop || 0,
        studioActive: document.getElementById('monument-studio-3d')?.classList.contains('pointer-events-auto')
      })`,
      returnByValue: true,
    });
    console.log("Scroll Back Up Verification (Must NOT return to desk):", scrollCheck2.result.value);
    await takeSnap("v41_10_top_stops_at_hero.png");

    // 11. Test Returning to Desk via MasterNav "3D STUDIO"
    console.log("11. Testing returning to desk via navigation...");
    await send("Runtime.evaluate", {
      expression: "document.querySelector('button[aria-label=\"Open navigation menu\"]')?.click()",
    });
    await sleep(500);
    await takeSnap("v41_11_nav_drawer_open.png");

    // Click "3D STUDIO" in Nav Drawer
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button, a, span')).find(el => el.innerText?.includes('3D STUDIO'))?.click()",
    });
    await sleep(1200);
    await takeSnap("v41_12_returned_to_3d_studio.png");

    // 12. Mobile Responsiveness Test (390 x 844)
    console.log("12. Testing Mobile Viewport (390 x 844)...");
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
    await takeSnap("v41_13_mobile_3d_room.png");

    console.log("Option B1 Verification fully completed!");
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

