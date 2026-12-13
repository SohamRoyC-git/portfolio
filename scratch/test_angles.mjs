import { spawn } from "child_process";
import http from "http";
import fs from "fs";
import path from "path";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3889;
const CDP_PORT = 9889;

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <style>body { margin: 0; background: #0c0e14; overflow: hidden; }</style>
  <script type="importmap">
    { "imports": { "three": "https://unpkg.com/three@0.160.0/build/three.module.js", "three/addons/": "https://unpkg.com/three@0.160.0/examples/jsm/" } }
  </script>
</head>
<body>
  <div id="c"></div>
  <script type="module">
    import * as THREE from 'three';
    import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1280 / 720, 0.05, 50);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(1280, 720);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    document.body.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 1.4));
    const dl = new THREE.DirectionalLight(0xfff5e6, 2.0);
    dl.position.set(3, 5, 4);
    scene.add(dl);
    const dl2 = new THREE.DirectionalLight(0xaaccff, 1.0);
    dl2.position.set(-3, 3, -2);
    scene.add(dl2);

    let model = null;
    const loader = new GLTFLoader();
    loader.load('/models/soham_real_desk.glb', (gltf) => {
      model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const center = box.getCenter(new THREE.Vector3());
      model.position.sub(center);
      scene.add(model);
      window.__READY = true;
    });

    window.__SET_CAM = (rx, ry, rz, cx, cy, cz) => {
      if (model) {
        model.rotation.set(rx, ry, rz);
      }
      camera.position.set(cx, cy, cz);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };

    function anim() {
      requestAnimationFrame(anim);
      renderer.render(scene, camera);
    }
    anim();
  </script>
</body>
</html>`;

const server = http.createServer((req, res) => {
  if (req.url === "/" || req.url === "/index.html") {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(htmlContent);
  } else if (req.url.startsWith("/models/")) {
    const file = path.join("public", req.url);
    res.writeHead(200, { "Content-Type": "model/gltf-binary" });
    res.end(fs.readFileSync(file));
  }
});

server.listen(PORT, async () => {
  const edge = spawn(
    edgePath,
    ["--headless", "--disable-gpu", `--remote-debugging-port=${CDP_PORT}`, `--window-size=1280,720`, `http://localhost:${PORT}`],
    { stdio: "ignore" }
  );

  await sleep(1500);

  try {
    const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const tabs = await listRes.json();
    const p = tabs?.find((t) => t.type === "page");
    const ws = new WebSocket(p.webSocketDebuggerUrl);
    await new Promise((res) => ws.addEventListener("open", res, { once: true }));

    let msgId = 1;
    function send(method, params = {}) {
      return new Promise((resolve) => {
        const id = msgId++;
        const handler = (e) => {
          const resp = JSON.parse(e.data);
          if (resp.id === id) {
            ws.removeEventListener("message", handler);
            resolve(resp.result);
          }
        };
        ws.addEventListener("message", handler);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    for (let i = 0; i < 30; i++) {
      const ready = await send("Runtime.evaluate", { expression: "window.__READY === true", returnByValue: true });
      if (ready.result?.value) break;
      await sleep(300);
    }

    // View 1: Default
    await send("Runtime.evaluate", { expression: "window.__SET_CAM(0, 0, 0, 0, 0.4, 1.4)" });
    await sleep(400);
    let snap = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/polycam_angle_0.png`, Buffer.from(snap.data, "base64"));

    // View 2: Rotate X by -90 deg (common for scans that come in Y-up vs Z-up)
    await send("Runtime.evaluate", { expression: "window.__SET_CAM(-Math.PI/2, 0, 0, 0, 0.4, 1.4)" });
    await sleep(400);
    snap = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/polycam_angle_rotX.png`, Buffer.from(snap.data, "base64"));

    // View 3: Top-down
    await send("Runtime.evaluate", { expression: "window.__SET_CAM(0, 0, 0, 0, 1.6, 0.1)" });
    await sleep(400);
    snap = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/polycam_angle_top.png`, Buffer.from(snap.data, "base64"));

    console.log("All angles rendered successfully!");
    ws.close();
  } catch (err) {
    console.error(err);
  } finally {
    edge.kill();
    server.close();
    process.exit(0);
  }
});

