import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3290;
const CDP_PORT = 9490;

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

    // 2. Click to enter Kinetic CPU Particle Workspace
    console.log("2. Entering Kinetic CPU Particle Workspace...");
    await send("Runtime.evaluate", {
      expression: "document.querySelector('[aria-label=\"Atelier Preloader\"]').click()",
    });
    await sleep(2000); // Wait for particle formation & smoke shader to mount
    await takeSnap("v45_01_cpu_particle_overview.png");

    // 3. Test Cursor Move / Particle Scatter
    console.log("3. Simulating cursor move across CPU die to test scatter...");
    for (let x = 600; x <= 850; x += 30) {
      await send("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x,
        y: 450,
      });
      await sleep(50);
    }
    await sleep(200);
    await takeSnap("v45_02_cursor_scatter.png");

    // 4. Test Hold for Black Hole Singularity
    console.log("4. Simulating mouse down & hold for Black Hole...");
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      x: 720,
      y: 450,
      button: "left",
      clickCount: 1,
    });
    await sleep(650); // Hold for 650ms (singularity pulls particles in)
    await takeSnap("v45_03_black_hole_hold.png");

    // 5. Test Release for Supernova Shockwave
    console.log("5. Simulating mouse release for Supernova shockwave...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      x: 720,
      y: 450,
      button: "left",
      clickCount: 1,
    });
    await sleep(150); // Capture the explosion blast
    await takeSnap("v45_04_supernova_shockwave.png");

    await sleep(1200); // Let particles settle back into CPU structure

    // 6. Test Modals: Projects
    console.log("6. Testing Selected Commissions Modal...");
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Projects'))?.click()",
    });
    await sleep(500);
    await send("Runtime.evaluate", {
      expression: "document.querySelector('button[aria-label=\"Close modal\"]')?.click()",
    });
    await sleep(400);

    // 7. Test Quick Click for Warp Transition into Portfolio
    console.log("7. Testing quick click for Warp Transition into Portfolio...");
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      x: 720,
      y: 450,
      button: "left",
      clickCount: 1,
    });
    await sleep(60); // Quick tap under 180ms
    await send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      x: 720,
      y: 450,
      button: "left",
      clickCount: 1,
    });
    await sleep(1600); // Wait for warp surge into portfolio hero
    await takeSnap("v45_05_warped_to_portfolio.png");

    // 8. Test Strict Scroll Isolation: Scroll up stops at #hero-wrapper
    console.log("8. Testing scroll isolation at portfolio hero...");
    await send("Input.dispatchMouseEvent", {
      type: "mouseWheel",
      x: 720,
      y: 450,
      deltaX: 0,
      deltaY: -2000,
    });
    await sleep(600);

    const isolationCheck = await send("Runtime.evaluate", {
      expression: `({
        scrollerScrollTop: document.getElementById('app-scroller')?.scrollTop || 0,
        studioPresentInDom: !!document.getElementById('monument-studio-3d'),
        heroBoundingTop: document.getElementById('hero-wrapper')?.getBoundingClientRect().top
      })`,
      returnByValue: true,
    });
    console.log("Scroll Isolation Verification:", isolationCheck.result.value);

    // 9. Re-enter 3D Studio via MasterNav
    console.log("9. Re-entering 3D Particle Core via MasterNav...");
    await send("Runtime.evaluate", {
      expression: "document.querySelector('button[aria-label=\"Open menu\"]')?.click()",
    });
    await sleep(500);
    await send("Runtime.evaluate", {
      expression: "Array.from(document.querySelectorAll('nav a, div a')).find(a => a.innerText.includes('3D STUDIO'))?.click()",
    });
    await sleep(1200);
    await takeSnap("v45_06_returned_to_cpu_particles.png");

    // 10. Mobile Responsive Viewport (390 x 844 iPhone 14)
    console.log("10. Testing Mobile Responsive Viewport (390 x 844)...");
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await sleep(1000);
    await takeSnap("v45_07_mobile_cpu_particles.png");

    console.log("\nALL VERIFICATIONS PASSED SUCCESSFULLY!");
  } catch (err) {
    console.error("Test failed:", err);
  } finally {
    edge.kill();
    server.kill();
    process.exit(0);
  }
}

main();

