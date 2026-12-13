import * as THREE from "three";
import { spawn, execSync } from "child_process";
import fs from "fs";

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
      width: 420px;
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
    const width = 420;
    const height = 480;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0, 4.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(2);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    // Studio Lighting setup for clean sculpture
    // Key light from top-right-front: illuminates foreground white ribbons brightly
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.6);
    keyLight.position.set(3, 4, 4);
    scene.add(keyLight);

    // Soft fill from left: gentle grey tones on curves
    const fillLight = new THREE.DirectionalLight(0xb0b8c4, 0.9);
    fillLight.position.set(-4, 1, 2);
    scene.add(fillLight);

    // Back ambient: keeps interior/far-side ribbons at a defined elegant charcoal tone (not pitch black)
    const ambientLight = new THREE.AmbientLight(0x404552, 0.85);
    scene.add(ambientLight);

    // Top rim light
    const rimLight = new THREE.DirectionalLight(0xffffff, 1.4);
    rimLight.position.set(0, 5, -2);
    scene.add(rimLight);

    const globeGroup = new THREE.Group();
    // Tilt angle to match the reference:
    // Reference image has bands sloping from upper-right down toward left
    globeGroup.rotation.set(0.18, -0.45, 0.22);
    scene.add(globeGroup);

    // Function to generate a physical 3D ribbon with thickness and separate inner/outer normals
    function createSculpturalRibbon(tSpan, phiSpan, thetaSpan, widthProfile, R = 1.32, thickness = 0.05, segments = 120) {
      const positions = [];
      const normals = [];
      const indices = [];

      const outerL = [];
      const outerR = [];
      const innerL = [];
      const innerR = [];

      // Calculate path points on sphere
      for (let i = 0; i <= segments; i++) {
        const u = i / segments; // 0 to 1
        const phi = phiSpan[0] + u * (phiSpan[1] - phiSpan[0]);
        const theta = thetaSpan[0] + u * (thetaSpan[1] - thetaSpan[0]);

        // Point on unit sphere
        const pt = new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        );

        // Approximate tangent along path
        const nextU = Math.min(1, u + 0.005);
        const nextPhi = phiSpan[0] + nextU * (phiSpan[1] - phiSpan[0]);
        const nextTheta = thetaSpan[0] + nextU * (thetaSpan[1] - thetaSpan[0]);
        const nextPt = new THREE.Vector3(
          Math.sin(nextPhi) * Math.cos(nextTheta),
          Math.cos(nextPhi),
          Math.sin(nextPhi) * Math.sin(nextTheta)
        );
        const tangent = nextPt.sub(pt).normalize();
        const sphereNorm = pt.clone().normalize();
        // Binormal along the spherical surface perpendicular to path
        const binormal = new THREE.Vector3().crossVectors(tangent, sphereNorm).normalize();

        const w = widthProfile(u);
        const halfW = w * 0.5;

        // Outer surface vertices
        const pOutL = pt.clone().multiplyScalar(R).add(binormal.clone().multiplyScalar(halfW)).normalize().multiplyScalar(R);
        const pOutR = pt.clone().multiplyScalar(R).sub(binormal.clone().multiplyScalar(halfW)).normalize().multiplyScalar(R);

        // Inner surface vertices
        const pInL = pOutL.clone().normalize().multiplyScalar(R - thickness);
        const pInR = pOutR.clone().normalize().multiplyScalar(R - thickness);

        outerL.push(pOutL);
        outerR.push(pOutR);
        innerL.push(pInL);
        innerR.push(pInR);
      }

      // Add vertices:
      // Slice layout: 4 vertices per slice
      for (let i = 0; i <= segments; i++) {
        positions.push(outerL[i].x, outerL[i].y, outerL[i].z);
        positions.push(outerR[i].x, outerR[i].y, outerR[i].z);
        positions.push(innerL[i].x, innerL[i].y, innerL[i].z);
        positions.push(innerR[i].x, innerR[i].y, innerR[i].z);
      }

      for (let i = 0; i < segments; i++) {
        const v = i * 4;
        const vNext = (i + 1) * 4;

        // 1. Outer Face
        indices.push(v + 0, vNext + 0, v + 1);
        indices.push(v + 1, vNext + 0, vNext + 1);

        // 2. Inner Face (counter-clockwise from inside)
        indices.push(v + 2, v + 3, vNext + 2);
        indices.push(v + 3, vNext + 3, vNext + 2);

        // 3. Left Rim Edge
        indices.push(v + 0, v + 2, vNext + 0);
        indices.push(v + 2, vNext + 2, vNext + 0);

        // 4. Right Rim Edge
        indices.push(v + 1, vNext + 1, v + 3);
        indices.push(v + 3, vNext + 1, vNext + 3);
      }

      // Caps at ends (start & end)
      // Start cap:
      indices.push(0, 1, 2);
      indices.push(1, 3, 2);
      // End cap:
      const last = segments * 4;
      indices.push(last + 0, last + 2, last + 1);
      indices.push(last + 1, last + 2, last + 3);

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.22,
      metalness: 0.05,
      side: THREE.DoubleSide
    });

    // Helper for smooth width with tapering at tips
    function smoothTaper(u, maxW, taperIn = 0.15, taperOut = 0.15) {
      let f = 1;
      if (u < taperIn) {
        f = Math.sin((u / taperIn) * (Math.PI / 2));
      } else if (u > (1 - taperOut)) {
        f = Math.sin(((1 - u) / taperOut) * (Math.PI / 2));
      }
      return f * maxW;
    }

    // 4 Intertwined Helical Ribbons covering ~280° - 340° each
    // Ribbon 1: Top curl and sweep
    const g1 = createSculpturalRibbon(
      [0, 1],
      [0.35, 1.35], // phi from near north pole to upper hemisphere
      [-0.2, 3.8],  // theta wrapping around ~230°
      (u) => smoothTaper(u, 0.42, 0.18, 0.14),
      1.32, 0.052, 100
    );
    globeGroup.add(new THREE.Mesh(g1, mat));

    // Ribbon 2: Upper-middle sweeping diagonal band
    const g2 = createSculpturalRibbon(
      [0, 1],
      [0.85, 1.95],
      [-1.4, 2.9],
      (u) => smoothTaper(u, 0.48, 0.14, 0.14),
      1.32, 0.052, 120
    );
    globeGroup.add(new THREE.Mesh(g2, mat));

    // Ribbon 3: Lower-middle sweeping diagonal band
    const g3 = createSculpturalRibbon(
      [0, 1],
      [1.40, 2.45],
      [-2.6, 2.0],
      (u) => smoothTaper(u, 0.48, 0.14, 0.14),
      1.32, 0.052, 120
    );
    globeGroup.add(new THREE.Mesh(g3, mat));

    // Ribbon 4: Bottom curl and south pole sweep
    const g4 = createSculpturalRibbon(
      [0, 1],
      [1.95, 2.85],
      [-3.8, 0.8],
      (u) => smoothTaper(u, 0.38, 0.14, 0.18),
      1.32, 0.052, 100
    );
    globeGroup.add(new THREE.Mesh(g4, mat));

    renderer.render(scene, camera);
  </script>
</body>
</html>
`;

fs.writeFileSync("scratch/test_ribbon_render_v2.html", htmlContent);

async function capture() {
  const edge = spawn(
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    [
      "--headless",
      "--disable-gpu",
      "--remote-debugging-port=9267",
      "--window-size=420,480",
      "file:///" + process.cwd().replace(/\\\\/g, "/") + "/scratch/test_ribbon_render_v2.html"
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 3500));

  try {
    const res = await fetch("http://127.0.0.1:9267/json/list");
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

    await new Promise((r) => setTimeout(r, 2000));
    const shot = await send("Page.captureScreenshot");
    fs.writeFileSync("scratch/ribbon_globe_v2.png", Buffer.from(shot.data, "base64"));
    console.log("Captured scratch/ribbon_globe_v2.png");
    ws.close();
  } catch (err) {
    console.error(err);
  } finally {
    try { execSync("taskkill /F /IM msedge.exe /T", { stdio: "ignore" }); } catch {}
  }
}

capture();

