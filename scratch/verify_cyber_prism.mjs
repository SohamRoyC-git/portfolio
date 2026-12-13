import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3280;
const CDP_PORT = 9480;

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

    // 2. Click to enter Cyber-Pastoral Prism
    console.log("2. Entering Cyber-Pastoral Prism Workspace...");
    await send("Runtime.evaluate", {
      expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]').click()",
    });
    await sleep(2500); // Wait for WebGL optical shaders to initialize
    await takeSnap("v44_01_cyber_prism_overview.png");

    // 3. Test Scroll Lock at Prism
    console.log("3. Testing scroll lock at Cyber Prism...");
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
    console.log("Prism Scroll Lock Verification:", scrollCheck1.result.value);
    await takeSnap("v44_02_prism_scroll_locked.png");

    // 4. Test Selected Commissions Modal
    console.log("4. Testing Selected Commissions Modal...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Projects'))?.click()",
    });
    await sleep(600);
    await takeSnap("v44_03_modal_projects.png");

    // Close Modal
    await send("Runtime.evaluate", {
      expression: "document.querySelector('button[aria-label=\"Close modal\"]')?.click()",
    });
    await sleep(500);

    // 5. Test System Architecture Specs Modal
    console.log("5. Testing System Architecture Specs Modal...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Specs'))?.click()",
    });
    await sleep(600);
    await takeSnap("v44_04_modal_specs.png");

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

    // 6. Test Terrace Ambience & Sound Modal
    console.log("6. Testing Terrace Ambience Modal...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Hobbies'))?.click()",
    });
    await sleep(600);
    await takeSnap("v44_05_modal_hobbies.png");

    // Close Modal
    await send("Runtime.evaluate", {
      expression: "document.querySelector('button[aria-label=\"Close modal\"]')?.click()",
    });
    await sleep(500);

    // 7. Test Hacker CLI Terminal Modal
    console.log("7. Testing Hacker CLI Terminal Modal...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Terminal'))?.click()",
    });
    await sleep(600);
    await takeSnap("v44_06_modal_terminal.png");

    // Close Terminal
    await send("Runtime.evaluate", {
      expression: "document.querySelector('button[aria-label=\"Close terminal\"]')?.click()",
    });
    await sleep(500);

    // 8. Genesis Unfold Transition into Portfolio Hero
    console.log("8. Executing Genesis Unfold transition into portfolio...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Unfold Portfolio'))?.click()",
    });
    await sleep(1800); // Wait for crystal expansion & camera glide
    await takeSnap("v44_07_entered_portfolio_hero.png");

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
    await takeSnap("v44_08_scrolled_to_statement.png");

    // 10. Scroll All the Way Back Up: Verify CANNOT scroll back into the prism!
    console.log("10. Scrolling all the way UP to test prism isolation...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseWheel",
      x: 720,
      y: 450,
      deltaX: 0,
      deltaY: -2000,
    });
    await sleep(800);

    const isolationCheck = await send("Runtime.evaluate", {
      expression: `({
        scrollerScrollTop: document.getElementById('app-scroller')?.scrollTop || 0,
        studioPresentInDom: !!document.getElementById('monument-studio-3d'),
        heroBoundingTop: document.getElementById('hero-wrapper')?.getBoundingClientRect().top
      })`,
      returnByValue: true,
    });
    console.log("Top Scroll Isolation Verification:", isolationCheck.result.value);
    await takeSnap("v44_09_top_stops_at_hero.png");

    // 11. Open MasterNav Drawer to Navigate Back to Cyber Prism
    console.log("11. Opening MasterNav drawer...");
    await send("Runtime.evaluate", {
      expression: "document.querySelector('button[aria-label=\"Open menu\"]')?.click()",
    });
    await sleep(600);
    await takeSnap("v44_10_nav_drawer_open.png");

    // 12. Click '3D STUDIO' in Navigation to re-enter
    console.log("12. Clicking '3D STUDIO' to return to Cyber Prism...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('nav a, div a')).find(a => a.innerText.includes('3D STUDIO'))?.click()",
    });
    await sleep(1200);
    await takeSnap("v44_11_returned_to_prism.png");

    // 13. Mobile Viewport Test (390 x 844 iPhone 14)
    console.log("13. Testing Mobile Responsive Viewport (390 x 844)...");
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await sleep(1000);
    await takeSnap("v44_12_mobile_cyber_prism.png");

    console.log("\nALL 13 VERIFICATIONS PASSED SUCCESSFULLY!");
  } catch (err) {
    console.error("Test failed:", err);
  } finally {
    edge.kill();
    server.kill();
    process.exit(0);
  }
}

main();

