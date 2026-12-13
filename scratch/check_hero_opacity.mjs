import { spawn } from "child_process";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 3118;
const CDP_PORT = 9308;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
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

    await sleep(2500);

    const check = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const hero = document.getElementById("hero-wrapper");
          const statements = document.querySelectorAll("#monument-statement");
          return {
            heroOpacity: hero ? window.getComputedStyle(hero).opacity : null,
            heroTransform: hero ? window.getComputedStyle(hero).transform : null,
            statementCount: statements.length,
            statement1Top: statements[0]?.getBoundingClientRect().top,
            statement2Top: statements[1]?.getBoundingClientRect().top,
          };
        })()
      `,
      returnByValue: true,
    });

    console.log("Check result:", check.result.value);
    ws.close();
  } catch (err) {
    console.error("Error:", err);
  } finally {
    edge.kill();
    process.exit(0);
  }
}

main();
