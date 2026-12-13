import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3118;
const CDP_PORT = 9308;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Checking Next.js server on port", PORT);
  let server = null;
  try {
    const res = await fetch(`http://localhost:${PORT}`);
    if (res.ok) console.log("Next.js is already running!");
  } catch (e) {
    console.log("Starting Next.js on port", PORT);
    server = spawn("npx", ["next", "start", "-p", String(PORT)], {
      shell: true,
      stdio: "pipe",
    });
    for (let i = 0; i < 30; i++) {
      try {
        const res = await fetch(`http://localhost:${PORT}`);
        if (res.ok) {
          console.log("Next.js is ready!");
          break;
        }
      } catch (err) {}
      await sleep(500);
    }
  }

  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${CDP_PORT}`,
      `--window-size=1440,900`,
      `http://localhost:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  await sleep(3500);

  try {
    const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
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

    // Wait 2.5s for skeleton loader to dismiss and video to play
    await sleep(2500);

    const snap = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/desktop_live_screen.png`, Buffer.from(snap.data, "base64"));
    console.log("Saved desktop_live_screen.png!");

    // Also inspect video state
    const info = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const v = document.querySelector("#monument-hero section video");
          const wrapper = v ? v.parentElement : null;
          return {
            videoFound: !!v,
            currentSrc: v ? v.currentSrc : null,
            paused: v ? v.paused : null,
            readyState: v ? v.readyState : null,
            currentTime: v ? v.currentTime : null,
            videoWidth: v ? v.videoWidth : null,
            videoHeight: v ? v.videoHeight : null,
            wrapperStyle: wrapper ? wrapper.getAttribute("style") : null,
            wrapperComputedMask: wrapper ? window.getComputedStyle(wrapper).webkitMaskImage : null,
          };
        })()
      `,
      returnByValue: true,
    });
    console.log("Video inspection:", info.result.value);

    ws.close();
  } catch (err) {
    console.error("Error:", err);
  } finally {
    edge.kill();
    if (server) server.kill();
    process.exit(0);
  }
}

main();
