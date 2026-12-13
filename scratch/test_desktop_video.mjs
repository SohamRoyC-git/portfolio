import { spawn } from "child_process";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 3118;
const CDP_PORT = 9308;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  let server = null;
  try {
    const res = await fetch(`http://localhost:${PORT}`);
    if (res.ok) console.log("Server running");
  } catch (e) {
    server = spawn("npx", ["next", "start", "-p", String(PORT)], {
      shell: true,
      stdio: "pipe",
    });
    for (let i = 0; i < 30; i++) {
      try {
        const res = await fetch(`http://localhost:${PORT}`);
        if (res.ok) break;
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

  await sleep(3000);

  try {
    const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const targets = await listRes.json();
    const p = targets.find((t) => t.type === "page");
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

    await sleep(2000);

    const videoInfo = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const section = document.querySelector("#monument-hero section");
          const vids = Array.from(document.querySelectorAll("video"));
          const v = document.querySelector("#monument-hero section video");
          const wrapper = v ? v.parentElement : null;
          return {
            windowWidth: window.innerWidth,
            sectionFound: !!section,
            sectionRect: section ? section.getBoundingClientRect() : null,
            totalVideosOnPage: vids.length,
            desktopVideoFound: !!v,
            desktopVideoSrc: v ? v.currentSrc : null,
            desktopVideoPaused: v ? v.paused : null,
            desktopVideoReadyState: v ? v.readyState : null,
            wrapperComputed: wrapper ? {
              display: window.getComputedStyle(wrapper).display,
              opacity: window.getComputedStyle(wrapper).opacity,
              visibility: window.getComputedStyle(wrapper).visibility,
              zIndex: window.getComputedStyle(wrapper).zIndex,
              width: window.getComputedStyle(wrapper).width,
              height: window.getComputedStyle(wrapper).height,
              transform: window.getComputedStyle(wrapper).transform,
              position: window.getComputedStyle(wrapper).position,
            } : null,
            videoComputed: v ? {
              display: window.getComputedStyle(v).display,
              opacity: window.getComputedStyle(v).opacity,
              visibility: window.getComputedStyle(v).visibility,
              width: window.getComputedStyle(v).width,
              height: window.getComputedStyle(v).height,
            } : null
          };
        })()
      `,
      returnByValue: true,
    });

    console.log("Desktop Video Info:", JSON.stringify(videoInfo.result.value, null, 2));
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

