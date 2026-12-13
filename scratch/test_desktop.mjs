import { spawn } from "child_process";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 3118;
const CDP_PORT = 9308;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Checking if Next.js on port", PORT, "is running...");
  let server = null;
  try {
    const res = await fetch(`http://localhost:${PORT}`);
    if (res.ok) console.log("Server already running.");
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

    await sleep(2000);

    const info = await send("Runtime.evaluate", {
      expression: `
        (() => {
          const creed = document.getElementById("monument-creed");
          const desktopSection = creed ? creed.querySelector(".md\\\\:block") : null;
          const cards = desktopSection ? desktopSection.querySelectorAll(".creed-card") : [];
          return {
            title: document.title,
            creedFound: !!creed,
            desktopSectionFound: !!desktopSection,
            desktopCardCount: cards.length,
            desktopDisplay: desktopSection ? window.getComputedStyle(desktopSection).display : null,
          };
        })()
      `,
      returnByValue: true,
    });

    console.log("Desktop check (1440x900):", info.result.value);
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
