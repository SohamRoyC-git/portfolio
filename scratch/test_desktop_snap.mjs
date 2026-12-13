import { spawn } from "child_process";
import http from "http";
import fs from "fs";
import path from "path";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const PORT = 3893;
const CDP_PORT = 9893;

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <style>body { margin: 0; background: #07080A; overflow: hidden; }</style>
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
    scene.background = new THREE.Color(0x0a0d14);

    const camera = new THREE.PerspectiveCamera(45, 1280 / 720, 0.05, 50);
    camera.position.set(0, 0.5, 2.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(1280, 720);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    document.body.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 1.4));
    const dl = new THREE.DirectionalLight(0xffedd5, 2.2);
    dl.position.set(2, 4, 3);
    scene.add(dl);

    const loader = new GLTFLoader();
    loader.load('/models/gaming_desktop.glb', (gltf) => {
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const center = new THREE.Vector3();
      box.getCenter(center);
      model.position.sub(center);

      const maxDim = Math.max(size.x, size.y, size.z);
      model.scale.setScalar(2.0 / maxDim);
      scene.add(model);
      window.__READY = true;
    });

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

    await sleep(600);
    let snap = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/test_gaming_desktop_snap.png`, Buffer.from(snap.data, "base64"));
    console.log("Desktop model snap saved!");
    ws.close();
  } catch (err) {
    console.error(err);
  } finally {
    edge.kill();
    server.close();
    process.exit(0);
  }
});

