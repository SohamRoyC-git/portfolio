import { spawn, execSync } from "child_process";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function main() {
  console.log("Starting Next.js on port 3064...");
  const server = spawn("npx", ["next", "start", "-p", "3064"], {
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
      "--remote-debugging-port=9244",
      "--window-size=390,844",
      "http://localhost:3064",
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 3500));

  try {
    const versionRes = await fetch("http://127.0.0.1:9244/json/list");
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

    console.log("Waiting for preloader...");
    await new Promise((r) => setTimeout(r, 5000));

    // Check preloader and lenis state
    const eval1 = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btn = document.querySelector("[aria-label='Atelier Preloader']");
          if (btn) btn.click();
          return {
            hasLenis: !!window.lenis,
            lenisStopped: window.lenis ? window.lenis.isStopped : null,
            preloaderExists: !!btn
          };
        })()
      `,
      returnByValue: true,
    });
    console.log("State after click:", eval1.result.value);

    await new Promise((r) => setTimeout(r, 1500));

    // Test clicking navigation menu to STATEMENT
    console.log("Opening navigation...");
    await send("Runtime.evaluate", {
      expression: `
        const navBtn = document.querySelector("button[aria-label='Toggle Navigation Menu']");
        if (navBtn) navBtn.click();
      `,
    });
    await new Promise((r) => setTimeout(r, 1000));

    console.log("Clicking STATEMENT...");
    const navClick = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll("button"));
          const stmt = buttons.find(b => b.textContent && b.textContent.includes("STATEMENT"));
          if (stmt) {
            stmt.click();
            return "Clicked STATEMENT";
          }
          return "STATEMENT not found, buttons: " + buttons.map(b => b.textContent?.trim()).join(", ");
        })()
      `,
      returnByValue: true,
    });
    console.log("Nav click result:", navClick.result.value);

    await new Promise((r) => setTimeout(r, 2000));

    const scrollCheck = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const scroller = document.getElementById("app-scroller");
          return {
            windowScrollY: window.scrollY,
            scrollerScrollTop: scroller ? scroller.scrollTop : null,
            lenisScroll: window.lenis ? window.lenis.scroll : null,
            lenisIsStopped: window.lenis ? window.lenis.isStopped : null
          };
        })()
      `,
      returnByValue: true,
    });
    console.log("Scroll state after nav click:", scrollCheck.result.value);

  } catch (err) {
    console.error("Test error:", err);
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

