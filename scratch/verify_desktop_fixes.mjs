import { spawn, execSync } from "child_process";
import fs from "fs";

const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function testViewport(width, height, label, port, cdpPort) {
  console.log(`Testing viewport ${width}x${height} (${label})...`);
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${cdpPort}`,
      `--window-size=${width},${height}`,
      `http://localhost:${port}`,
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 3500));

  try {
    const versionRes = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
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

    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });

    console.log(`Waiting for preloader (${label})...`);
    await new Promise((r) => setTimeout(r, 4800));

    console.log(`Clicking enter (${label})...`);
    await send("Runtime.evaluate", {
      expression: `
        const btn = document.querySelector("[aria-label='Atelier Preloader']");
        if (btn) btn.click();
      `,
    });

    // Wait until animation settles (7.5s)
    await new Promise((r) => setTimeout(r, 7500));
    const shot = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/desktop_fixed_${label}.png`, Buffer.from(shot.data, "base64"));
    console.log(`Captured desktop_fixed_${label}.png`);
  } catch (err) {
    console.error(`Error on ${label}:`, err);
  } finally {
    try {
      execSync("taskkill /F /IM msedge.exe /T", { stdio: "ignore" });
    } catch {}
  }
}

async function main() {
  console.log("Starting Next.js on port 3054...");
  const server = spawn("npx", ["next", "start", "-p", "3054"], {
    cwd: "c:/Users/roych/OneDrive/Documents/Portfolio Web",
    shell: true,
    stdio: "ignore",
  });

  await new Promise((r) => setTimeout(r, 4500));

  try {
    await testViewport(1440, 900, "1440x900_laptop", 3054, 9230);
    await testViewport(1536, 750, "1536x750_wide", 3054, 9231);
    await testViewport(1920, 1080, "1920x1080_fullhd", 3054, 9232);
    console.log("All viewport tests completed!");
  } finally {
    try {
      server.kill();
    } catch {}
    process.exit(0);
  }
}

main();

