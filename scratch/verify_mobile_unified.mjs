import { spawn } from "child_process";
import fs from "fs";
const PORT = 3187;
const DEBUG_PORT = 9427;
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function main() {
  const server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)],
    {
      cwd: "c:/Users/roych/OneDrive/Documents/Portfolio Web",
      stdio: "ignore",
    }
  );

  let ready = false;
  for (let i = 0; i < 20; i++) {
    try {
      const r = await fetch(`http://localhost:${PORT}`);
      if (r.ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  if (!ready) throw new Error("Server failed to listen on " + PORT);

  const edge = spawn(
    edgePath,
    [
      "--headless=new",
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
        if (targets.length) break;
      }
    } catch {}
  }
  if (!targets) throw new Error("Edge target unavailable");

  const consoleErrors = [];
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

    ws.addEventListener("message", (ev) => {
      const data = JSON.parse(ev.data);
      if (data.method === "Runtime.exceptionThrown") {
        const ex = data.params?.exceptionDetails;
        consoleErrors.push(ex?.exception?.description || ex?.text || "Exception");
      }
      if (data.method === "Runtime.consoleAPICalled" && data.params?.type === "error") {
        consoleErrors.push(data.params.args?.map((a) => a.value || a.description).join(" "));
      }
    });

    await send("Page.enable");
    await send("Runtime.enable");
    await new Promise((r) => setTimeout(r, 3800));

    // Enter from Preloader
    await send("Runtime.evaluate", {
      expression: `(() => { const p = document.querySelector("[aria-label='Atelier Preloader']"); if (p) p.click(); return !!p; })()`,
    });
    await new Promise((r) => setTimeout(r, 7200));

    let shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/mobile_globe_welcome.png`, Buffer.from(shot.data, "base64"));
    console.log("Saved mobile_globe_welcome.png");

    // Click Kolkata pin to enter Portfolio Hero
    await send("Runtime.evaluate", {
      expression: `(() => { const btn = Array.from(document.querySelectorAll("button")).find(b => b.getAttribute("aria-label")?.includes("Kolkata")); if (btn) btn.click(); return !!btn; })()`,
    });
    await new Promise((r) => setTimeout(r, 4500));

    // Scroll to #monument-creed (mid-way so ribbon animates & pillars appear)
    await send("Runtime.evaluate", {
      expression: `(() => {
        const scroller = document.getElementById("app-scroller");
        const el = document.getElementById("monument-creed");
        if (scroller && el) scroller.scrollTop = el.offsetTop + 260;
      })()`,
    });
    await new Promise((r) => setTimeout(r, 1200));

    shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/mobile_creed_oat_ribbon.png`, Buffer.from(shot.data, "base64"));
    console.log("Saved mobile_creed_oat_ribbon.png");

    // Scroll to #monument-matrix
    await send("Runtime.evaluate", {
      expression: `(() => {
        const scroller = document.getElementById("app-scroller");
        const el = document.getElementById("monument-matrix");
        if (scroller && el) scroller.scrollTop = el.offsetTop + 120;
      })()`,
    });
    await new Promise((r) => setTimeout(r, 1200));

    shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/mobile_matrix_oat_ribbon.png`, Buffer.from(shot.data, "base64"));
    console.log("Saved mobile_matrix_oat_ribbon.png");
    console.log("Console/Runtime errors:", JSON.stringify(consoleErrors));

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
