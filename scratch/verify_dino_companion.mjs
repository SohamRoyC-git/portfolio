import { spawn } from "child_process";
import fs from "fs";

const PORT = 3160;
const DEBUG_PORT = 9398;
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function main() {
  console.log(`Starting Next.js on port ${PORT}...`);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    cwd: "c:/Users/roych/OneDrive/Documents/Portfolio Web",
    shell: true,
    stdio: "ignore",
  });

  await new Promise((r) => setTimeout(r, 6500));

  console.log("Launching Edge in Desktop view (1280x800)...");
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${DEBUG_PORT}`,
      "--window-size=1280,800",
      `http://localhost:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  let targets = null;
  for (let i = 0; i < 15; i++) {
    try {
      await new Promise((r) => setTimeout(r, 1000));
      const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`);
      if (res.ok) {
        targets = await res.json();
        if (targets && targets.length > 0) break;
      }
    } catch (e) {}
  }
  if (!targets) throw new Error("Edge remote debugging not available");

  try {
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

    // Dismiss Preloader
    console.log("Dismissing preloader...");
    await new Promise((r) => setTimeout(r, 5000));
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btn = document.querySelector("[aria-label='Atelier Preloader']");
          if (btn) btn.click();
          const btns = Array.from(document.querySelectorAll("button"));
          const tapBtn = btns.find(b => b.textContent && b.textContent.includes("TAP TO STEP INSIDE"));
          if (tapBtn) tapBtn.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 4000));

    // Enter Portfolio
    console.log("Entering portfolio view...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const navBtn = document.querySelector("button[aria-label='Toggle Navigation Menu']");
          if (navBtn) navBtn.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1000));
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll("button"));
          const stmt = buttons.find(b => b.textContent && b.textContent.includes("STATEMENT"));
          if (stmt) stmt.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 3000));

    // 1. Capture Desktop View with Docked Dino Dancing & Headphone Prompt
    console.log("Capturing desktop view with docked dancing Dino mascot...");
    const shotDesktop = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/organic_dino_docked_desktop.png`, Buffer.from(shotDesktop.data, "base64"));
    console.log("Saved organic_dino_docked_desktop.png");

    // 2. Tap headphones to start music
    console.log("Tapping headphones to start music...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const headphoneBtn = document.querySelector("#headphones") || document.querySelector("button[title*='Dino is hearing']");
          if (headphoneBtn) headphoneBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1000));

    // 3. Click "Want to chat? TALK" to grow into center split-stage
    console.log("Clicking 'Want to chat?' to trigger corner-to-center morph growth...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btn = document.getElementById("btn-open-dino-chat");
          if (btn) btn.click();
          else {
            const dock = document.querySelector("aside[aria-label='Dino Companion & Scroll Tracker'] div[role='button']");
            if (dock) dock.click();
          }
        })()
      `,
    });
    // Wait for the smooth 0.65s growth animation to complete
    await new Promise((r) => setTimeout(r, 2000));

    const shotChatOpen = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/organic_dino_chat_grown.png`, Buffer.from(shotChatOpen.data, "base64"));
    console.log("Saved organic_dino_chat_grown.png");

    // 4. Focus input field & type a question to trigger eye tracking
    console.log("Typing into input field to test Dino eye tracking...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const input = document.querySelector("input[placeholder*='Ask Dino']");
          if (input) {
            input.focus();
            input.value = "Why are you wearing a black hoodie and headphones?";
            input.dispatchEvent(new Event('input', { bubbles: true }));
          }
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1000));

    const shotEyeTracking = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/organic_dino_eye_tracking.png`, Buffer.from(shotEyeTracking.data, "base64"));
    console.log("Saved organic_dino_eye_tracking.png");

    // 5. Submit question to test Dino animated speaking response
    console.log("Submitting question to test Dino response...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const chips = Array.from(document.querySelectorAll("button"));
          const dinoChip = chips.find(b => b.textContent && b.textContent.includes("About Dino")) || chips.find(b => b.textContent && b.textContent.includes("Top Projects"));
          if (dinoChip) dinoChip.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 2200));

    const shotChatAnswer = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/organic_dino_chat_answered.png`, Buffer.from(shotChatAnswer.data, "base64"));
    console.log("Saved organic_dino_chat_answered.png");

    // 6. Close chat modal
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const closeBtn = document.querySelector("button[title='Close chat']");
          if (closeBtn) closeBtn.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1000));

    // 7. Switch to Mobile (390x844) to verify responsive mobile placement
    console.log("Switching to Mobile resolution (390x844)...");
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await new Promise((r) => setTimeout(r, 1500));

    const shotMobile = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/organic_dino_docked_mobile.png`, Buffer.from(shotMobile.data, "base64"));
    console.log("Saved organic_dino_docked_mobile.png");

    ws.close();
    console.log("ORGANIC DINO VERIFICATION COMPLETE!");
  } catch (err) {
    console.error("Verification error:", err);
  } finally {
    edge.kill();
    server.kill();
    process.exit(0);
  }
}

main();
