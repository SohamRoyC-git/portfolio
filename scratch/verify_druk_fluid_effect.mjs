import { spawn, execSync } from "child_process";
import fs from "fs";

const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function main() {
  console.log("Starting Next.js on port 3052...");
  const server = spawn("npx", ["next", "dev", "-p", "3052"], {
    cwd: "c:/Users/roych/OneDrive/Documents/Portfolio Web",
    shell: true,
    stdio: "ignore",
  });

  await new Promise((r) => setTimeout(r, 6500));

  console.log("Launching Edge with remote debugging on port 9222...");
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      "--remote-debugging-port=9222",
      "--window-size=1440,900",
      "http://localhost:3052",
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 4000));

  try {
    const versionRes = await fetch("http://127.0.0.1:9222/json/list");
    const targets = await versionRes.json();
    const pageTarget = targets.find((t) => t.type === "page");
    if (!pageTarget) throw new Error("No page target found");

    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));

    let msgId = 1;
    function send(method, params = {}) {
      return new Promise((resolve) => {
        const id = msgId++;
        const handler = (event) => {
          const res = JSON.parse(event.data);
          if (res.id === id) {
            ws.removeEventListener("message", handler);
            resolve(res.result);
          }
        };
        ws.addEventListener("message", handler);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    // 1. Wait until Preloader reaches 100% and button appears
    console.log("Waiting for preloader to reach 100%...");
    let ready = false;
    for (let i = 0; i < 40; i++) {
      const res = await send("Runtime.evaluate", {
        expression: `
          (() => {
            const btn = document.querySelector("button");
            return !!btn && btn.innerText.includes("CLICK OR PRESS ENTER");
          })()
        `,
        returnByValue: true,
      });
      if (res?.result?.value) {
        ready = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 500));
    }

    if (!ready) console.warn("Preloader button not ready within timeout");

    // 2. Click to Enter Studio
    console.log("Entering Studio...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btn = Array.from(document.querySelectorAll("button")).find(b => b.innerText.includes("CLICK OR PRESS ENTER"));
          if (btn) btn.click();
          else {
            const p = document.querySelector("[aria-label='Atelier Preloader']");
            if (p) p.click();
          }
        })()
      `,
    });

    await new Promise((r) => setTimeout(r, 2800));

    // 3. Capture Settled State with Druk Typography & 3D Overlap
    const shot1 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/druk_01_settled_overlap.png`, Buffer.from(shot1.data, "base64"));
    console.log("Captured druk_01_settled_overlap.png");

    // 4. Move mouse across "PORTFOLIO" in bottom right (from x: 1280, y: 780 to x: 1050, y: 720) to generate liquid metaball droplets
    console.log("Sweeping mouse over PORTFOLIO to create liquid fluid metaballs...");
    for (let x = 1350; x >= 980; x -= 35) {
      await send("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x: x,
        y: 740,
      });
      await new Promise((r) => setTimeout(r, 35));
    }

    await new Promise((r) => setTimeout(r, 120));
    const shot2 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/druk_02_fluid_metaballs_hover.png`, Buffer.from(shot2.data, "base64"));
    console.log("Captured druk_02_fluid_metaballs_hover.png");

    // 5. Press and hold near center to trigger Black Hole Singularity with Viscous Tendrils
    console.log("Pressing and holding to trigger Viscous Gravitational Tendrils...");
    await send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      button: "left",
      x: 720,
      y: 450,
      clickCount: 1,
    });

    // Wait 2.2s for particles to condense and text to stretch into viscous tendrils
    await new Promise((r) => setTimeout(r, 2200));
    const shot3 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/druk_03_singularity_tendrils.png`, Buffer.from(shot3.data, "base64"));
    console.log("Captured druk_03_singularity_tendrils.png");

    // Release mouse
    await send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      button: "left",
      x: 720,
      y: 450,
      clickCount: 1,
    });

    console.log("All captures completed successfully!");
  } catch (err) {
    console.error("CDP error:", err);
  } finally {
    try {
      execSync("taskkill /F /IM msedge.exe /T", { stdio: "ignore" });
    } catch {}
    try {
      server.kill();
    } catch {}
    process.exit(0);
  }
}

main();

