import { spawn } from "child_process";
import fs from "fs";

const PORT = 3181;
const DEBUG_PORT = 9421;
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function main() {
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    cwd: "c:/Users/roych/OneDrive/Documents/Portfolio Web",
    shell: true,
    stdio: "ignore",
  });

  await new Promise((r) => setTimeout(r, 6000));

  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${DEBUG_PORT}`,
      "--window-size=1280,800",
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
        if (targets.length) break;
      }
    } catch {}
  }
  if (!targets) throw new Error("Edge target unavailable");

  try {
    const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
    await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));

    let msgId = 1;
    const send = (method, params = {}) =>
      new Promise((resolve) => {
        const id = msgId++;
        const onMsg = (ev) => {
          const data = JSON.parse(ev.data);
          if (data.id === id) {
            ws.removeEventListener("message", onMsg);
            resolve(data.result);
          }
        };
        ws.addEventListener("message", onMsg);
        ws.send(JSON.stringify({ id, method, params }));
      });

    await send("Page.enable");
    await send("Runtime.enable");
    await new Promise((r) => setTimeout(r, 3800));

    // Enter from Preloader
    await send("Runtime.evaluate", {
      expression: `(() => { const p = document.querySelector("[aria-label='Atelier Preloader']"); if (p) p.click(); return !!p; })()`,
    });
    await new Promise((r) => setTimeout(r, 3200));

    // 1. Capture initial 3D Dotted Globe with India/Dubai/Russia/Latvia pins
    let shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/globe_initial_pins.png`, Buffer.from(shot.data, "base64"));
    console.log("Saved globe_initial_pins.png");

    // 2. Hold for Black Hole (900ms), then release and wait 3000ms for unspooling
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 640, y: 400, button: "left", clickCount: 1 });
    await new Promise((r) => setTimeout(r, 900));
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 640, y: 400, button: "left", clickCount: 1 });
    await new Promise((r) => setTimeout(r, 3100));

    const pinsAfterBh = await send("Runtime.evaluate", {
      expression: `(() => {
        const kol = Array.from(document.querySelectorAll("button")).find(b => b.getAttribute("aria-label")?.includes("Kolkata"));
        const overlay = kol?.parentElement;
        return { overlayOpacity: overlay?.style.opacity, overlayPointerEvents: getComputedStyle(overlay).pointerEvents, kolTransformBefore: kol?.style.transform };
      })()`,
    });
    console.log("After Black Hole:", JSON.stringify(pinsAfterBh.result?.value));

    // 3. Drag globe AFTER black hole to verify dragging still works
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 640, y: 400, button: "left", clickCount: 1 });
    for (let step = 1; step <= 8; step++) {
      await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 640 + step * 25, y: 400 + step * 6, button: "left" });
      await new Promise((r) => setTimeout(r, 25));
    }
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 840, y: 448, button: "left", clickCount: 1 });
    await new Promise((r) => setTimeout(r, 300));

    const pinsAfterDrag = await send("Runtime.evaluate", {
      expression: `(() => {
        const kol = Array.from(document.querySelectorAll("button")).find(b => b.getAttribute("aria-label")?.includes("Kolkata"));
        return { kolTransformAfter: kol?.style.transform };
      })()`,
    });
    console.log("After Drag Post-BH:", JSON.stringify(pinsAfterDrag.result?.value));

    shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/globe_after_drag.png`, Buffer.from(shot.data, "base64"));
    console.log("Saved globe_after_drag.png");

    // 3. Click a Client Pin (Dubai) to trigger Hyperspace Warp -> Projects section
    const clickedPin = await send("Runtime.evaluate", {
      expression: `(() => {
        const btn = Array.from(document.querySelectorAll("button")).find(b => b.getAttribute("aria-label")?.includes("Dubai"));
        if (btn) { btn.click(); return btn.getAttribute("aria-label"); }
        return null;
      })()`,
    });
    console.log("Clicked pin:", clickedPin.result?.value);

    await new Promise((r) => setTimeout(r, 4500));
    shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/globe_pin_to_projects.png`, Buffer.from(shot.data, "base64"));
    console.log("Saved globe_pin_to_projects.png");

    const landedInfo = await send("Runtime.evaluate", {
      expression: `(() => {
        const ex = document.getElementById("monument-exhibition");
        const r = ex ? ex.getBoundingClientRect() : null;
        return { studioHidden: document.getElementById("monument-studio-3d")?.className.includes("opacity-0"), exTop: r ? Math.round(r.top) : null };
      })()`,
    });
    console.log("Landed info:", JSON.stringify(landedInfo.result?.value));

    ws.close();
  } finally {
    edge.kill();
    server.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
