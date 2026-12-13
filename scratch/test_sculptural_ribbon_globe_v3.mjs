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
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0, 5.0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(2);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // Studio lighting matching the high-contrast sculptural reference
    // Key Light from front-right-top
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
    keyLight.position.set(3.5, 4.5, 4.0);
    scene.add(keyLight);

    // Soft Fill Light from left
    const fillLight = new THREE.DirectionalLight(0xa0aec0, 0.8);
    fillLight.position.set(-4.0, -1.0, 2.0);
    scene.add(fillLight);

    // Ambient light - gives the inner back ribbons the exact medium slate grey tone from the user's reference
    const ambientLight = new THREE.AmbientLight(0x4a5568, 0.95);
    scene.add(ambientLight);

    // Subtle top rim light
    const rimLight = new THREE.DirectionalLight(0xffffff, 1.8);
    rimLight.position.set(0, 6, -1);
    scene.add(rimLight);

    const globeGroup = new THREE.Group();
    // Tilt to align with the diagonal flow of the user reference image:
    // ribbons flow from top-right down to bottom-left
    globeGroup.rotation.set(0.12, -0.42, 0.28);
    scene.add(globeGroup);

    // Helper to generate a 3D ribbon with separate outer (white) and inner (grey) materials
    function createRibbonMesh(phiSpan, thetaSpan, widthProfile, R = 1.18, thickness = 0.045, segments = 140) {
      const outerPositions = [];
      const outerNormals = [];
      const outerIndices = [];

      const innerPositions = [];
      const innerNormals = [];
      const innerIndices = [];

      const rimPositions = [];
      const rimNormals = [];
      const rimIndices = [];

      const outerL = [];
      const outerR = [];
      const innerL = [];
      const innerR = [];

      for (let i = 0; i <= segments; i++) {
        const u = i / segments;
        const phi = phiSpan[0] + u * (phiSpan[1] - phiSpan[0]);
        const theta = thetaSpan[0] + u * (thetaSpan[1] - thetaSpan[0]);

        const pt = new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        );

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
        const binormal = new THREE.Vector3().crossVectors(tangent, sphereNorm).normalize();

        const w = widthProfile(u);
        const halfW = w * 0.5;

        const pOutL = pt.clone().multiplyScalar(R).add(binormal.clone().multiplyScalar(halfW)).normalize().multiplyScalar(R);
        const pOutR = pt.clone().multiplyScalar(R).sub(binormal.clone().multiplyScalar(halfW)).normalize().multiplyScalar(R);

        const pInL = pOutL.clone().normalize().multiplyScalar(R - thickness);
        const pInR = pOutR.clone().normalize().multiplyScalar(R - thickness);

        outerL.push(pOutL);
        outerR.push(pOutR);
        innerL.push(pInL);
        innerR.push(pInR);
      }

      // 1. Build Outer Face (Bright Pure Silk White)
      for (let i = 0; i <= segments; i++) {
        outerPositions.push(outerL[i].x, outerL[i].y, outerL[i].z);
        outerPositions.push(outerR[i].x, outerR[i].y, outerR[i].z);
      }
      for (let i = 0; i < segments; i++) {
        const v = i * 2;
        const vNext = (i + 1) * 2;
        outerIndices.push(v + 0, vNext + 0, v + 1);
        outerIndices.push(v + 1, vNext + 0, vNext + 1);
      }
      const outerGeo = new THREE.BufferGeometry();
      outerGeo.setAttribute('position', new THREE.Float32BufferAttribute(outerPositions, 3));
      outerGeo.setIndex(outerIndices);
      outerGeo.computeVertexNormals();

      // 2. Build Inner Face (Deep Sculptural Slate Grey)
      for (let i = 0; i <= segments; i++) {
        innerPositions.push(innerL[i].x, innerL[i].y, innerL[i].z);
        innerPositions.push(innerR[i].x, innerR[i].y, innerR[i].z);
      }
      for (let i = 0; i < segments; i++) {
        const v = i * 2;
        const vNext = (i + 1) * 2;
        // Inward facing normals
        innerIndices.push(v + 0, v + 1, vNext + 0);
        innerIndices.push(v + 1, vNext + 1, vNext + 0);
      }
      const innerGeo = new THREE.BufferGeometry();
      innerGeo.setAttribute('position', new THREE.Float32BufferAttribute(innerPositions, 3));
      innerGeo.setIndex(innerIndices);
      innerGeo.computeVertexNormals();

      // 3. Build Rim Edges & End Caps
      for (let i = 0; i <= segments; i++) {
        rimPositions.push(outerL[i].x, outerL[i].y, outerL[i].z);
        rimPositions.push(innerL[i].x, innerL[i].y, innerL[i].z);
        rimPositions.push(outerR[i].x, outerR[i].y, outerR[i].z);
        rimPositions.push(innerR[i].x, innerR[i].y, innerR[i].z);
      }
      for (let i = 0; i < segments; i++) {
        const v = i * 4;
        const vNext = (i + 1) * 4;
        // Left rim
        rimIndices.push(v + 0, v + 1, vNext + 0);
        rimIndices.push(v + 1, vNext + 1, vNext + 0);
        // Right rim
        rimIndices.push(v + 2, vNext + 2, v + 3);
        rimIndices.push(v + 3, vNext + 2, vNext + 3);
      }
      // Start & End caps
      rimIndices.push(0, 2, 1);
      rimIndices.push(1, 2, 3);
      const last = segments * 4;
      rimIndices.push(last + 0, last + 1, last + 2);
      rimIndices.push(last + 1, last + 3, last + 2);

      const rimGeo = new THREE.BufferGeometry();
      rimGeo.setAttribute('position', new THREE.Float32BufferAttribute(rimPositions, 3));
      rimGeo.setIndex(rimIndices);
      rimGeo.computeVertexNormals();

      const ribbonGroup = new THREE.Group();
      ribbonGroup.add(new THREE.Mesh(outerGeo, outerMaterial));
      ribbonGroup.add(new THREE.Mesh(innerGeo, innerMaterial));
      ribbonGroup.add(new THREE.Mesh(rimGeo, rimMaterial));

      return ribbonGroup;
    }

    // Outer surface: pristine matte silk white
    const outerMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.18,
      metalness: 0.04,
      side: THREE.FrontSide
    });

    // Inner surface: rich sculpted slate/charcoal matching the user's reference shadow
    const innerMaterial = new THREE.MeshStandardMaterial({
      color: 0x8a95a5,
      roughness: 0.35,
      metalness: 0.05,
      side: THREE.FrontSide
    });

    // Rim edges: subtle hairline tone
    const rimMaterial = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.25,
      metalness: 0.05,
      side: THREE.DoubleSide
    });

    // Elegant swooping calligraphy/wave-crest taper profile
    function crestTaper(u, maxW, tipIn = 0.16, tipOut = 0.16) {
      let f = 1;
      if (u < tipIn) {
        // Smooth sine power curve for calligraphy point
        f = Math.pow(Math.sin((u / tipIn) * (Math.PI / 2)), 1.4);
      } else if (u > (1 - tipOut)) {
        f = Math.pow(Math.sin(((1 - u) / tipOut) * (Math.PI / 2)), 1.4);
      }
      return f * maxW;
    }

    // 5 Master Sculptural Helical Ribbons perfectly defining the spherical silhouette:
    // Ribbon 1: Top Pole Curl & Wave Crest
    const b1 = createRibbonMesh(
      [0.24, 1.25],
      [-0.15, 3.45],
      (u) => crestTaper(u, 0.38, 0.18, 0.12),
      1.18, 0.042, 110
    );
    globeGroup.add(b1);

    // Ribbon 2: Upper Hemisphere Diagonal Band
    const b2 = createRibbonMesh(
      [0.68, 1.78],
      [-1.35, 2.75],
      (u) => crestTaper(u, 0.44, 0.14, 0.14),
      1.18, 0.042, 130
    );
    globeGroup.add(b2);

    // Ribbon 3: Central Major Equator Band
    const b3 = createRibbonMesh(
      [1.18, 2.24],
      [-2.45, 1.95],
      (u) => crestTaper(u, 0.46, 0.12, 0.12),
      1.18, 0.042, 140
    );
    globeGroup.add(b3);

    // Ribbon 4: Lower-Mid Hemisphere Band
    const b4 = createRibbonMesh(
      [1.65, 2.62],
      [-3.55, 1.15],
      (u) => crestTaper(u, 0.42, 0.14, 0.14),
      1.18, 0.042, 130
    );
    globeGroup.add(b4);

    // Ribbon 5: Bottom Pole Curl
    const b5 = createRibbonMesh(
      [2.12, 2.92],
      [-4.65, 0.25],
      (u) => crestTaper(u, 0.34, 0.12, 0.18),
      1.18, 0.042, 100
    );
    globeGroup.add(b5);

    renderer.render(scene, camera);
  </script>
</body>
</html>
`;

fs.writeFileSync("scratch/test_ribbon_render_v3.html", htmlContent);

async function capture() {
  const edge = spawn(
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    [
      "--headless",
      "--disable-gpu",
      "--remote-debugging-port=9268",
      "--window-size=420,480",
      "file:///" + process.cwd().replace(/\\\\/g, "/") + "/scratch/test_ribbon_render_v3.html"
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 3500));

  try {
    const res = await fetch("http://127.0.0.1:9268/json/list");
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
    fs.writeFileSync("scratch/ribbon_globe_v3.png", Buffer.from(shot.data, "base64"));
    console.log("Captured scratch/ribbon_globe_v3.png");
    ws.close();
  } catch (err) {
    console.error(err);
  } finally {
    try { execSync("taskkill /F /IM msedge.exe /T", { stdio: "ignore" }); } catch {}
  }
}

capture();

