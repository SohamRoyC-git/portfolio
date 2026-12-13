import { spawn, execSync } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3096;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Starting server on port", PORT);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    shell: true,
    stdio: "inherit",
  });

  await sleep(4000);

  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=9297`,
      `--window-size=1440,950`,
      `http://localhost:${PORT}`,
    ],
    { stdio: "ignore" }
  );

  await sleep(3500);

  try {
    const listRes = await fetch("http://127.0.0.1:9297/json/list");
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

    await sleep(2000);

    // Scroll to #monument-exhibition
    await send("Runtime.evaluate", {
      expression: `
        const el = document.getElementById("monument-exhibition");
        if (el) {
          el.scrollIntoView({ behavior: "instant" });
          window.scrollBy(0, 100);
        }
      `,
    });
    await sleep(1500);

    // Shot 1: Project 1
    let shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v8_forge_p1_izieat.png`, Buffer.from(shot.data, "base64"));
    console.log("Saved v8_forge_p1_izieat.png");

    // Scroll to Project 2 (Latvian Cricket)
    await send("Runtime.evaluate", { expression: `window.scrollBy(0, 1300);` });
    await sleep(1500);
    shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v8_forge_p2_lcf.png`, Buffer.from(shot.data, "base64"));
    console.log("Saved v8_forge_p2_lcf.png");

    // Scroll to Project 3 (India Center)
    await send("Runtime.evaluate", { expression: `window.scrollBy(0, 1300);` });
    await sleep(1500);
    shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v8_forge_p3_indiacenter.png`, Buffer.from(shot.data, "base64"));
    console.log("Saved v8_forge_p3_indiacenter.png");

    // Scroll to Project 4 (Varti International) - check for zero bleed-through!
    await send("Runtime.evaluate", { expression: `window.scrollBy(0, 1300);` });
    await sleep(1500);
    shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/v8_forge_p4_varti_final.png`, Buffer.from(shot.data, "base64"));
    console.log("Saved v8_forge_p4_varti_final.png");

    ws.close();
  } finally {
    try {
      execSync("taskkill /F /IM msedge.exe");
    } catch (e) {}
    try {
      server.kill("SIGTERM");
      process.kill(server.pid);
    } catch (e) {}
    try {
      execSync("taskkill /F /IM node.exe /FI \"WINDOWTITLE eq *3096*\"");
    } catch (e) {}
  }

  console.log("All project states captured successfully!");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  try {
    execSync("taskkill /F /IM msedge.exe");
  } catch (e) {}
  process.exit(1);
});
