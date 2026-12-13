import { spawn } from "child_process";
import fs from "fs";

const PORT = 3116;
const DEBUG_PORT = 9356;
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

  console.log("Launching Edge in iPhone 14 Pro emulation (390x844)...");
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${DEBUG_PORT}`,
      "--window-size=390,844",
      `http://localhost:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 4500));

  try {
    const versionRes = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`);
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
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });

    console.log("Dismissing preloader...");
    await new Promise((r) => setTimeout(r, 4500));
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btns = Array.from(document.querySelectorAll("button"));
          const tapBtn = btns.find(b => b.textContent && b.textContent.includes("TAP TO STEP INSIDE"));
          if (tapBtn) tapBtn.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 1500));

    // Open NAVIGATE and click COMMISSIONS / PROJECTS
    console.log("Clicking COMMISSIONS / PROJECTS...");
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
          const projBtn = buttons.find(b => b.textContent && (b.textContent.includes("COMMISSIONS") || b.textContent.includes("PROJECTS") || b.textContent.includes("EXHIBITION")));
          if (projBtn) projBtn.click();
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 2000));

    // Capture Projects stage
    const shot = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/verify_projects_section_direct.png`, Buffer.from(shot.data, "base64"));
    console.log("Captured verify_projects_section_direct.png");

    ws.close();
  } catch (err) {
    console.error("Verification error:", err);
  } finally {
    edge.kill();
    server.kill();
    process.exit(0);
  }
}

main();
