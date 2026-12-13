import { spawn, execSync } from "child_process";
import fs from "fs";

const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function main() {
  console.log("Starting Next.js on port 3056...");
  const server = spawn("npx", ["next", "start", "-p", "3056"], {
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
      "--remote-debugging-port=9236",
      "--window-size=390,844",
      "http://localhost:3056",
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 3500));

  try {
    const versionRes = await fetch("http://127.0.0.1:9236/json/list");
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

    console.log("Waiting for preloader to reach 100% on mobile...");
    await new Promise((r) => setTimeout(r, 4800));

    // Dismiss preloader
    await send("Runtime.evaluate", {
      expression: `
        const btn = document.querySelector("[aria-label='Atelier Preloader']");
        if (btn) btn.click();
      `,
    });

    await new Promise((r) => setTimeout(r, 1200));

    // Open NAVIGATE drawer
    console.log("Opening navigation drawer...");
    await send("Runtime.evaluate", {
      expression: `
        const navBtn = document.querySelector("button[aria-label='Toggle Navigation Menu']");
        if (navBtn) navBtn.click();
      `,
    });

    await new Promise((r) => setTimeout(r, 1200));

    // Click STATEMENT
    console.log("Clicking STATEMENT link...");
    await send("Runtime.evaluate", {
      expression: `
        const buttons = Array.from(document.querySelectorAll("button"));
        const stmt = buttons.find(b => b.textContent && b.textContent.includes("STATEMENT"));
        if (stmt) stmt.click();
      `,
    });

    await new Promise((r) => setTimeout(r, 2500));

    // Capture 01: The Quotes Section on Mobile
    const shotStmt = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/mobile_audit_01_statement.png`, Buffer.from(shotStmt.data, "base64"));
    console.log("Captured mobile_audit_01_statement.png");

    // Scroll down 750px: First transition into what is after Quotes
    await send("Runtime.evaluate", {
      expression: `
        const scroller = document.getElementById("app-scroller");
        if (scroller) scroller.scrollBy({ top: 750, behavior: 'instant' });
      `,
    });

    await new Promise((r) => setTimeout(r, 1200));
    const shotAfter1 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/mobile_audit_02_after_quotes_creed.png`, Buffer.from(shotAfter1.data, "base64"));
    console.log("Captured mobile_audit_02_after_quotes_creed.png");

    // Scroll down another 750px: Further into Creed / Foundations
    await send("Runtime.evaluate", {
      expression: `
        const scroller = document.getElementById("app-scroller");
        if (scroller) scroller.scrollBy({ top: 750, behavior: 'instant' });
      `,
    });

    await new Promise((r) => setTimeout(r, 1200));
    const shotAfter2 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/mobile_audit_03_creed_cards.png`, Buffer.from(shotAfter2.data, "base64"));
    console.log("Captured mobile_audit_03_creed_cards.png");

    // Scroll down another 750px: Into next section
    await send("Runtime.evaluate", {
      expression: `
        const scroller = document.getElementById("app-scroller");
        if (scroller) scroller.scrollBy({ top: 750, behavior: 'instant' });
      `,
    });

    await new Promise((r) => setTimeout(r, 1200));
    const shotAfter3 = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/mobile_audit_04_further_down.png`, Buffer.from(shotAfter3.data, "base64"));
    console.log("Captured mobile_audit_04_further_down.png");

    console.log("Audit screenshots captured successfully!");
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
