import { spawn } from "child_process";
import fs from "fs";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const svgData = fs.readFileSync("src/app/icon.svg", "utf8");
  const html = `<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:transparent;overflow:hidden;width:256px;height:256px;">
  ${svgData}
</body>
</html>`;
  fs.writeFileSync("scratch/render_icon.html", html);

  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      "--remote-debugging-port=9292",
      "--window-size=256,256",
      "--default-background-color=00000000",
      `file://${process.cwd().replace(/\\/g, "/")}/scratch/render_icon.html`
    ],
    { stdio: "ignore" }
  );

  await sleep(2500);

  try {
    const listRes = await fetch("http://127.0.0.1:9292/json/list");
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

    await send("Emulation.setDeviceMetricsOverride", {
      width: 256,
      height: 256,
      deviceScaleFactor: 1,
      mobile: false,
    });

    await sleep(500);

    const snap = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
    const buffer = Buffer.from(snap.data, "base64");
    fs.writeFileSync("src/app/apple-icon.png", buffer);
    fs.writeFileSync("src/app/icon.png", buffer);
    fs.writeFileSync("public/favicon.ico", buffer);
    fs.writeFileSync("public/apple-touch-icon.png", buffer);
    console.log("Successfully generated apple-icon.png, icon.png, and favicon.ico!");
    ws.close();
  } catch (err) {
    console.error("Conversion error:", err);
  } finally {
    try {
      edge.kill();
    } catch (e) {}
    process.exit(0);
  }
}

main();

