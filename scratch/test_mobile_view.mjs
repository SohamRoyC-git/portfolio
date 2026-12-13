import { spawn, execSync } from "child_process";
import fs from "fs";

const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function main() {
  console.log("Starting Next.js on port 3053...");
  const server = spawn("npx", ["next", "start", "-p", "3053"], {
    cwd: "c:/Users/roych/OneDrive/Documents/Portfolio Web",
    shell: true,
    stdio: "ignore",
  });

  await new Promise((r) => setTimeout(r, 4500));

  console.log("Launching Edge in iPhone 14 Pro emulation (390x844)...");
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      "--remote-debugging-port=9227",
      "--window-size=390,844",
      "http://localhost:3053",
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 3500));

  try {
    const versionRes = await fetch("http://127.0.0.1:9227/json/list");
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

    // Set mobile device metrics
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });

    console.log("Waiting for preloader to reach 100% on mobile...");
    await new Promise((r) => setTimeout(r, 4800));

    console.log("Entering Studio on mobile...");
    const t0 = Date.now();
    await send("Runtime.evaluate", {
      expression: `
        const btn = document.querySelector("[aria-label='Atelier Preloader']");
        if (btn) btn.click();
      `,
    });

    const waitTarget = async (msFromT0) => {
      const remaining = msFromT0 - (Date.now() - t0);
      if (remaining > 0) await new Promise((r) => setTimeout(r, remaining));
    };

    // Frame 1: 1900ms post-click -> Only WELCOME on mobile
    await waitTarget(1900);
    const shot1 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/mobile_seq_01_welcome.png`, Buffer.from(shot1.data, "base64"));
    console.log("Captured mobile_seq_01_welcome.png");

    // Frame 2: 3200ms post-click -> WELCOME + TO
    await waitTarget(3200);
    const shot2 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/mobile_seq_02_to.png`, Buffer.from(shot2.data, "base64"));
    console.log("Captured mobile_seq_02_to.png");

    // Frame 3: 4300ms post-click -> WELCOME + TO + MY
    await waitTarget(4300);
    const shot3 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/mobile_seq_03_my.png`, Buffer.from(shot3.data, "base64"));
    console.log("Captured mobile_seq_03_my.png");

    // Frame 4: 7500ms post-click -> Complete mobile settled equilibrium
    await waitTarget(7500);
    const shot4 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/mobile_03_optimized_settled.png`, Buffer.from(shot4.data, "base64"));
    console.log("Captured mobile_03_optimized_settled.png");

    console.log("All mobile captures completed successfully!");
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
