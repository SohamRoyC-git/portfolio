import { spawn, execSync } from "child_process";
import fs from "fs";

const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function main() {
  console.log("Starting Next.js on port 3048...");
  const server = spawn("npx", ["next", "start", "-p", "3048"], {
    cwd: "c:/Users/roych/OneDrive/Documents/Portfolio Web",
    shell: true,
    stdio: "ignore",
  });

  await new Promise((r) => setTimeout(r, 4500));

  console.log("Launching Edge with remote debugging on port 9222...");
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      "--remote-debugging-port=9222",
      "--window-size=1440,900",
      "http://localhost:3048",
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 3500));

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

    console.log("Waiting for preloader...");
    await new Promise((r) => setTimeout(r, 4800));

    console.log("Entering Studio...");
    await send("Runtime.evaluate", {
      expression: `
        const btn = document.querySelector("[aria-label='Atelier Preloader']");
        if (btn) btn.click();
      `,
    });

    // Frame 1: 1.4s after click - Preloader curtain cleared, first letters sketching in!
    await new Promise((r) => setTimeout(r, 1400));
    const shot1 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/slow_draw_01_sketching.png`, Buffer.from(shot1.data, "base64"));
    console.log("Captured slow_draw_01_sketching.png");

    // Frame 2: 2.6s after click - WELCOME solid, TO and MY wireframes drawing, PORTFOLIO beginning!
    await new Promise((r) => setTimeout(r, 1200));
    const shot2 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/slow_draw_02_mid_draw.png`, Buffer.from(shot2.data, "base64"));
    console.log("Captured slow_draw_02_mid_draw.png");

    // Frame 3: 4.5s after click - All letters fully settled into equilibrium!
    await new Promise((r) => setTimeout(r, 1900));
    const shot3 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/slow_draw_03_settled.png`, Buffer.from(shot3.data, "base64"));
    console.log("Captured slow_draw_03_settled.png");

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

