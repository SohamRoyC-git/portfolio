import { spawn } from "child_process";
import fs from "fs";

const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const DEBUG_PORT = 9411;

async function main() {
  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${DEBUG_PORT}`,
      "--window-size=1280,800",
      "https://two26.studio/",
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
  if (!targets) {
    edge.kill();
    throw new Error("No Edge target");
  }

  const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));

  let id = 1;
  const send = (method, params = {}) =>
    new Promise((res) => {
      const mid = id++;
      const h = (e) => {
        const d = JSON.parse(e.data);
        if (d.id === mid) {
          ws.removeEventListener("message", h);
          res(d.result);
        }
      };
      ws.addEventListener("message", h);
      ws.send(JSON.stringify({ id: mid, method, params }));
    });

  await new Promise((r) => setTimeout(r, 5000));

  const info = await send("Runtime.evaluate", {
    expression: `(() => ({
      title: document.title,
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
      bg: getComputedStyle(document.body).backgroundColor,
      color: getComputedStyle(document.body).color,
      fonts: Array.from(document.fonts).map(f => f.family).filter((v, i, a) => a.indexOf(v) === i),
      sections: Array.from(document.querySelectorAll('section, [class*="section"]')).slice(0, 12).map(s => ({
        tag: s.tagName,
        cls: (s.className || '').toString().slice(0, 80),
        h: Math.round(s.getBoundingClientRect().height),
        text: (s.innerText || '').trim().slice(0, 90).replace(/\\s+/g, ' ')
      }))
    }))()`,
    returnByValue: true,
  });
  console.log("SITE_INFO:", JSON.stringify(info.result.value, null, 2));

  const maxH = info.result.value.scrollHeight || 4000;
  const steps = [0, 0.25, 0.5, 0.75];
  for (let i = 0; i < steps.length; i++) {
    const y = Math.round(maxH * steps[i]);
    await send("Runtime.evaluate", { expression: `window.scrollTo({ top: ${y}, behavior: 'instant' })` });
    await new Promise((r) => setTimeout(r, 1200));
    const shot = await send("Page.captureScreenshot");
    fs.writeFileSync(`${artifactDir}/two26_step_${i}.png`, Buffer.from(shot.data, "base64"));
    console.log("Saved two26_step_" + i + ".png at y=" + y);
  }
  ws.close();
  edge.kill();
  process.exit(0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
