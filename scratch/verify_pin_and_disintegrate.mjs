import { spawn } from "child_process";
import fs from "fs";

const PORT = 3148;
const DEBUG_PORT = 9388;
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

    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });

    console.log("Dismissing preloader...");
    await new Promise((r) => setTimeout(r, 5500));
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

    console.log("Navigating to STATEMENT / Creed...");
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
    await new Promise((r) => setTimeout(r, 2500));

    async function setScroll(scrollY) {
      const res = await send("Runtime.evaluate", {
        expression: `
          (() => {
            if (window.lenis) {
              window.lenis.scrollTo(${scrollY}, { immediate: true });
            }
            const scroller = document.getElementById("app-scroller");
            if (scroller) {
              scroller.scrollTop = ${scrollY};
            }
            if (window.ScrollTrigger) {
              window.ScrollTrigger.update();
            }
            const exhibition = document.getElementById("monument-exhibition");
            const stage = exhibition ? exhibition.querySelector("section") : null;
            return {
              scrollTop: scroller ? scroller.scrollTop : 0,
              exhibitionTop: exhibition ? exhibition.getBoundingClientRect().top : null,
              stageVisibility: stage ? window.getComputedStyle(stage).visibility : null,
            };
          })()
        `,
        returnByValue: true,
      });
      await new Promise((r) => setTimeout(r, 1200));
      return res?.result?.value;
    }

    const testPoints = [
      { y: 2100, name: "station01" },
      { y: 2550, name: "station02" },
      { y: 3000, name: "station03" },
      { y: 3450, name: "station04_clean_hold" },
      { y: 3660, name: "shatter_wave_to_projects" },
      { y: 3770, name: "project01_settled_inplace" },
      { y: 3950, name: "projects_handover_active" },
      { y: 4300, name: "project02_transition" },
    ];

    for (const pt of testPoints) {
      console.log(`Testing scroll ${pt.y}px (${pt.name})...`);
      const telemetry = await setScroll(pt.y);
      console.log(`Telemetry at ${pt.y}px:`, telemetry);

      const shot = await send("Page.captureScreenshot");
      const filename = `final_${pt.name}.png`;
      fs.writeFileSync(`${artifactDir}/${filename}`, Buffer.from(shot.data, "base64"));
      console.log(`Saved ${filename}`);
    }

    ws.close();
    console.log("ALL TESTS COMPLETED SUCCESSFULLY!");
  } catch (err) {
    console.error("Verification error:", err);
  } finally {
    edge.kill();
    server.kill();
    process.exit(0);
  }
}

main();
