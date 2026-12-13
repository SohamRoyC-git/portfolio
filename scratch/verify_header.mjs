import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3098;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Starting Next.js production server on port", PORT);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    shell: true,
    stdio: "pipe",
  });

  server.stdout.on("data", (d) => console.log(`[Next]: ${d}`));
  server.stderr.on("data", (d) => console.error(`[Next ERR]: ${d}`));

  await sleep(4000);

  console.log("Launching Headless Edge...");
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=9291`,
      `--window-size=1440,950`,
      `http://localhost:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  await sleep(4000);

  try {
    const listRes = await fetch("http://127.0.0.1:9291/json/list");
    const targets = await listRes.json();
    const p = targets.find((t) => t.type === "page");
    if (!p) throw new Error("No page found");

    const ws = new WebSocket(p.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener("open", r, { once: true }));

    let id = 1;
    const send = (method, params = {}) =>
      new Promise((resolve) => {
        const curId = id++;
        const handler = (e) => {
          const d = JSON.parse(e.data);
          if (d.id === curId) {
            ws.removeEventListener("message", handler);
            resolve(d.result);
          }
        };
        ws.addEventListener("message", handler);
        ws.send(JSON.stringify({ id: curId, method, params }));
      });

    await sleep(2500);

    // 1. Capture Transparent Header Resting
    console.log("Capturing v13_transparent_header.png...");
    const snap1 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v13_transparent_header.png`, Buffer.from(snap1.data, "base64"));

    // 2. Click NAVIGATE button to open animated drawer
    console.log("Opening NAVIGATE drawer with Framer Motion...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const btn = document.querySelector('button[aria-label="Toggle Navigation Menu"]');
          if (btn) btn.click();
        })()
      `,
    });

    await sleep(900); // Allow curtain and staggered links to animate in

    console.log("Capturing v13_animated_nav_drawer.png...");
    const snap2 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v13_animated_nav_drawer.png`, Buffer.from(snap2.data, "base64"));

    // 3. Close drawer
    console.log("Closing drawer...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          const closeBtn = document.querySelector('button:has(svg.lucide-x)');
          if (closeBtn) closeBtn.click();
        })()
      `,
    });
    await sleep(600);

    // 4. Scroll to SiteFooter at bottom of page
    console.log("Scrolling to SiteFooter...");
    await send("Runtime.evaluate", {
      expression: `
        (() => {
          window.scrollTo(0, document.body.scrollHeight);
        })()
      `,
    });
    await sleep(1500);

    console.log("Capturing v13_site_footer_sitemap.png...");
    const snap3 = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v13_site_footer_sitemap.png`, Buffer.from(snap3.data, "base64"));

    console.log("All v13 screenshots captured successfully!");
    ws.close();
  } catch (err) {
    console.error("CDP error:", err);
  } finally {
    try {
      edge.kill();
      server.kill();
    } catch (e) {}
    process.exit(0);
  }
}

main();
