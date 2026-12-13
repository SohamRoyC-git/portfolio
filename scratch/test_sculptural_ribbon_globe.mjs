import * as THREE from "three";
import { spawn, execSync } from "child_process";
import fs from "fs";

// Create an HTML file that renders the Three.js ribbon globe and captures a screenshot via Edge
const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {
      margin: 0;
      background: #08090C;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100vh;
      overflow: hidden;
    }
    #canvas-container {
      width: 390px;
      height: 480px;
      position: relative;
    }
    canvas {
      width: 100% !important;
      height: 100% !important;
    }
  </style>
  <script type="importmap">
    {
      "imports": {
        "three": "https://unpkg.com/three@0.160.0/build/three.module.js"
      }
    }
  </script>
</head>
<body>
  <div id="canvas-container"></div>
  <script type="module">
    import * as THREE from 'three';

    const container = document.getElementById('canvas-container');
    const width = 390;
    const height = 480;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0, 4.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(2);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Studio Lighting setup for pristine sculptural look
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(4, 5, 4);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x94a3b8, 1.2);
    fillLight.position.set(-4, -2, 2);
    scene.add(fillLight);

    const topRim = new THREE.DirectionalLight(0xffffff, 1.5);
    topRim.position.set(0, 6, -2);
    scene.add(topRim);

    // Group for the sculptural globe
    const globeGroup = new THREE.Group();
    // Tilt slightly to match the reference image orientation (looking slightly from top-front-left)
    globeGroup.rotation.set(0.25, -0.35, 0.2);
    scene.add(globeGroup);

    // Helper to generate a 3D ribbon on a sphere
    // A ribbon is defined on a sphere of radius R
    // Center trajectory: phi(t), theta(t) with width w(t)
    function createRibbonGeometry(pathFn, widthFn, tSteps = 80, R = 1.35, thickness = 0.045) {
      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];

      // Slices along parameter t
      const outerLeft = [];
      const outerRight = [];
      const innerLeft = [];
      const innerRight = [];

      for (let i = 0; i <= tSteps; i++) {
        const t = i / tSteps;
        const pt = pathFn(t); // returns THREE.Vector3 on unit sphere
        const dir = (i < tSteps) ? pathFn(t + 0.005).sub(pt).normalize() : pt.clone().sub(pathFn(t - 0.005)).normalize();
        const normal = pt.clone().normalize();
        const binormal = new THREE.Vector3().crossVectors(dir, normal).normalize();

        const w = widthFn(t);
        const halfW = w * 0.5;

        // Outer surface points
        const pOutL = pt.clone().multiplyScalar(R).add(binormal.clone().multiplyScalar(halfW));
        const pOutR = pt.clone().multiplyScalar(R).sub(binormal.clone().multiplyScalar(halfW));

        // Project onto sphere of radius R
        pOutL.normalize().multiplyScalar(R);
        pOutR.normalize().multiplyScalar(R);

        // Inner surface points
        const pInL = pOutL.clone().normalize().multiplyScalar(R - thickness);
        const pInR = pOutR.clone().normalize().multiplyScalar(R - thickness);

        outerLeft.push(pOutL);
        outerRight.push(pOutR);
        innerLeft.push(pInL);
        innerRight.push(pInR);
      }

      // Build vertices: 4 vertices per slice
      // Index layout for slice i:
      // 4*i + 0: outLeft
      // 4*i + 1: outRight
      // 4*i + 2: inLeft
      // 4*i + 3: inRight
      for (let i = 0; i <= tSteps; i++) {
        const oL = outerLeft[i];
        const oR = outerRight[i];
        const iL = innerLeft[i];
        const iR = innerRight[i];

        positions.push(oL.x, oL.y, oL.z);
        positions.push(oR.x, oR.y, oR.z);
        positions.push(iL.x, iL.y, iL.z);
        positions.push(iR.x, iR.y, iR.z);

        // Normals (will be computed later)
        normals.push(oL.x, oL.y, oL.z);
        normals.push(oR.x, oR.y, oR.z);
        normals.push(-iL.x, -iL.y, -iL.z);
        normals.push(-iR.x, -iR.y, -iR.z);

        const t = i / tSteps;
        uvs.push(0, t, 1, t, 0, t, 1, t);
      }

      for (let i = 0; i < tSteps; i++) {
        const v = i * 4;
        const vNext = (i + 1) * 4;

        // Outer face (Front side, counter-clockwise)
        indices.push(v + 0, vNext + 0, v + 1);
        indices.push(v + 1, vNext + 0, vNext + 1);

        // Inner face (Inverted normals, counter-clockwise from inside)
        indices.push(v + 2, v + 3, vNext + 2);
        indices.push(v + 3, vNext + 3, vNext + 2);

        // Left edge rim
        indices.push(v + 0, v + 2, vNext + 0);
        indices.push(v + 2, vNext + 2, vNext + 0);

        // Right edge rim
        indices.push(v + 1, vNext + 1, v + 3);
        indices.push(v + 3, vNext + 1, vNext + 3);
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }

    // Material 1: Pristine matte silk white for ribbons
    const ribbonMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.08,
      side: THREE.DoubleSide
    });

    // Create 4 sweeping ribbons wrapped on the sphere
    // Let's create ribbons at different latitude bands with spiral wrapping
    // Band 1: Top spiral
    const r1 = createRibbonGeometry(
      (t) => {
        const phi = 0.55 + t * 0.75; // from upper pole down
        const theta = -0.4 + t * 1.85; // spiral wrap
        return new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        );
      },
      (t) => {
        // Taper at ends, broad in center
        return Math.sin(t * Math.PI) * 0.42;
      },
      70
    );
    globeGroup.add(new THREE.Mesh(r1, ribbonMaterial));

    // Band 2: Mid-upper broad ribbon (major visual band)
    const r2 = createRibbonGeometry(
      (t) => {
        const phi = 1.05 + t * 0.9;
        const theta = -1.6 + t * 2.3;
        return new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        );
      },
      (t) => {
        return Math.sin(t * Math.PI) * 0.52;
      },
      90
    );
    globeGroup.add(new THREE.Mesh(r2, ribbonMaterial));

    // Band 3: Equator-lower broad ribbon
    const r3 = createRibbonGeometry(
      (t) => {
        const phi = 1.65 + t * 0.85;
        const theta = -2.7 + t * 2.4;
        return new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        );
      },
      (t) => {
        return Math.sin(t * Math.PI) * 0.48;
      },
      90
    );
    globeGroup.add(new THREE.Mesh(r3, ribbonMaterial));

    // Band 4: Bottom pole curl
    const r4 = createRibbonGeometry(
      (t) => {
        const phi = 2.2 + t * 0.65;
        const theta = -3.5 + t * 1.7;
        return new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        );
      },
      (t) => {
        return Math.sin(t * Math.PI) * 0.36;
      },
      60
    );
    globeGroup.add(new THREE.Mesh(r4, ribbonMaterial));

    renderer.render(scene, camera);
    window.renderComplete = true;
  </script>
</body>
</html>
`;

fs.writeFileSync("scratch/test_ribbon_render.html", htmlContent);

async function capture() {
  const edge = spawn(
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    [
      "--headless",
      "--disable-gpu",
      "--remote-debugging-port=9266",
      "--window-size=390,480",
      "file:///" + process.cwd().replace(/\\\\/g, "/") + "/scratch/test_ribbon_render.html"
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 3500));

  try {
    const res = await fetch("http://127.0.0.1:9266/json/list");
    const targets = await res.json();
    const page = targets.find((t) => t.type === "page");
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));

    let id = 1;
    function send(method, params = {}) {
      return new Promise((resolve) => {
        const curId = id++;
        const handler = (event) => {
          const d = JSON.parse(event.data);
          if (d.id === curId) {
            ws.removeEventListener("message", handler);
            resolve(d.result);
          }
        };
        ws.addEventListener("message", handler);
        ws.send(JSON.stringify({ id: curId, method, params }));
      });
    }

    // Wait until renderComplete
    await new Promise((r) => setTimeout(r, 2000));
    const shot = await send("Page.captureScreenshot");
    fs.writeFileSync("scratch/ribbon_globe_v1.png", Buffer.from(shot.data, "base64"));
    console.log("Captured scratch/ribbon_globe_v1.png");
    ws.close();
  } catch (err) {
    console.error(err);
  } finally {
    try { execSync("taskkill /F /IM msedge.exe /T", { stdio: "ignore" }); } catch {}
  }
}

capture();

