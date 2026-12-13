import { spawn, execSync } from "child_process";
import fs from "fs";

const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function main() {
  console.log("Starting Next.js on port 3050...");
  const server = spawn("npx", ["next", "start", "-p", "3050"], {
    cwd: "c:/Users/roych/OneDrive/Documents/Portfolio Web",
    shell: true,
    stdio: "ignore",
  });

  await new Promise((r) => setTimeout(r, 4500));

  console.log("Launching Edge with remote debugging on port 9224...");
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      "--remote-debugging-port=9224",
      "--window-size=1440,900",
      "http://localhost:3050",
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 3500));

  try {
    const versionRes = await fetch("http://127.0.0.1:9224/json/list");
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

    console.log("Waiting for preloader to reach 100%...");
    await new Promise((r) => setTimeout(r, 4800));

    console.log("Clicking Enter Studio button...");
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

    // Frame 1: 1900ms post-click (~1.0s into anim) -> ONLY WELCOME is drawing! TO, MY, PORTFOLIO are absent.
    await waitTarget(1900);
    console.log(`Taking Shot 1 at ${Date.now() - t0}ms post-click...`);
    const shot1 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/seq_01_only_welcome.png`, Buffer.from(shot1.data, "base64"));
    console.log("Captured seq_01_only_welcome.png");

    // Frame 2: 3200ms post-click (~2.3s into anim) -> WELCOME finished, ONLY TO is sketching! MY & PORTFOLIO absent.
    await waitTarget(3200);
    console.log(`Taking Shot 2 at ${Date.now() - t0}ms post-click...`);
    const shot2 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/seq_02_only_to.png`, Buffer.from(shot2.data, "base64"));
    console.log("Captured seq_02_only_to.png");

    // Frame 3: 4300ms post-click (~3.4s into anim) -> WELCOME + TO finished, ONLY MY is sketching! PORTFOLIO absent.
    await waitTarget(4300);
    console.log(`Taking Shot 3 at ${Date.now() - t0}ms post-click...`);
    const shot3 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/seq_03_only_my.png`, Buffer.from(shot3.data, "base64"));
    console.log("Captured seq_03_only_my.png");

    // Frame 4: 5500ms post-click (~4.6s into anim) -> WELCOME + TO + MY finished, ONLY PORTFOLIO is drawing!
    await waitTarget(5500);
    console.log(`Taking Shot 4 at ${Date.now() - t0}ms post-click...`);
    const shot4 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/seq_04_only_portfolio.png`, Buffer.from(shot4.data, "base64"));
    console.log("Captured seq_04_only_portfolio.png");

    // Frame 5: 7500ms post-click -> Full settled equilibrium!
    await waitTarget(7500);
    console.log(`Taking Shot 5 at ${Date.now() - t0}ms post-click...`);
    const shot5 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/seq_05_all_settled.png`, Buffer.from(shot5.data, "base64"));
    console.log("Captured seq_05_all_settled.png");

    console.log("All 5 sequence captures completed successfully!");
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
