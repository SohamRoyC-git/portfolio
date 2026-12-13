import { spawn } from "child_process";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9340;

async function main() {
  const edge = spawn(edgePath, [
    "--headless",
    "--disable-gpu",
    `--remote-debugging-port=${PORT}`,
    "--window-size=390,844",
    "https://apekon.com/",
  ]);

  await new Promise((r) => setTimeout(r, 6000));

  try {
    const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
    const tabs = await res.json();
    const tab = tabs.find((t) => t.url && t.url.includes("apekon")) || tabs.find((t) => t.type === "page");
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener("open", r, { once: true }));

    let id = 1;
    function send(method, params = {}) {
      return new Promise((resolve) => {
        const msgId = id++;
        const h = (e) => {
          const d = JSON.parse(e.data);
          if (d.id === msgId) {
            ws.removeEventListener("message", h);
            resolve(d.result);
          }
        };
        ws.addEventListener("message", h);
        ws.send(JSON.stringify({ id: msgId, method, params }));
      });
    }

    await new Promise((r) => setTimeout(r, 3000));

    // Let's inspect the triangle-cover canvas and search for triangleCover in scripts
    const info = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const tc = document.querySelector('.triangle-cover');
          const sl = document.querySelector('.surface-layer');
          const webgl = document.querySelector('.webgl');
          return {
            tcWidth: tc ? tc.width : null,
            tcHeight: tc ? tc.height : null,
            tcStyle: tc ? tc.getAttribute('style') : null,
            slStyle: sl ? sl.getAttribute('style') : null,
          };
        })()
      `,
      returnByValue: true,
    });
    console.log("Canvas details:", info.result.value);

    // Let's search inside the script for triangle, disintegrate, transition, shader
    const scriptUrl = "https://apekon.com/assets/script-aGaCdSjC.js";
    const scriptResp = await fetch(scriptUrl);
    const scriptText = await scriptResp.text();
    console.log("Script length:", scriptText.length);

    // Search for fragment shaders or triangle-cover
    const matches = [];
    let idx = 0;
    while ((idx = scriptText.indexOf("triangle-cover", idx)) !== -1) {
      matches.push(scriptText.substring(Math.max(0, idx - 150), Math.min(scriptText.length, idx + 250)));
      idx += 14;
    }
    console.log("Found triangle-cover matches:", matches.length);
    matches.slice(0, 3).forEach((m, i) => console.log(`Match ${i}:\n${m}\n---`));

    // Also look for shader strings with uniform or void main
    const shaderMatches = [];
    const glslRegex = /(uniform\s+float\s+[^;]+;[^}]+void\s+main\s*\([^)]*\)\s*\{[^}]+\})/g;
    let match;
    let count = 0;
    while ((match = glslRegex.exec(scriptText)) !== null && count < 5) {
      shaderMatches.push(match[1]);
      count++;
    }
    console.log("GLSL shader matches count:", shaderMatches.length);
    shaderMatches.forEach((s, i) => console.log(`Shader ${i}:\n${s.slice(0, 300)}...\n---`));

    ws.close();
  } catch (e) {
    console.error("Error:", e);
  } finally {
    edge.kill();
    process.exit(0);
  }
}

main();
