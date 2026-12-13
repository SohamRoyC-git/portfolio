import * as THREE from "three";
import fs from "fs";

// Create headless Three.js scene to verify instanced needle rendering
const width = 1440;
const height = 900;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
camera.position.set(0, 0, 3.2);

const COUNT = 1600;
const needleGeo = new THREE.PlaneGeometry(0.016, 0.45);
needleGeo.translate(0, -0.225, 0); // Anchor at tip so tail trails behind

const needleMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: `
    attribute float aAngle;
    attribute float aStretch;
    attribute float aAlpha;
    varying float vAlpha;
    varying vec2 vUv;

    void main() {
      vUv = uv;
      vAlpha = aAlpha;

      // Rotate local plane by radial angle around Z
      float c = cos(aAngle - 1.5707963); // Align Y along radial vector
      float s = sin(aAngle - 1.5707963);
      mat2 rot = mat2(c, -s, s, c);

      vec3 pos = position;
      pos.xy = rot * pos.xy;
      pos.y *= aStretch;

      vec4 worldPos = modelMatrix * instanceMatrix * vec4(pos, 1.0);
      gl_Position = projectionMatrix * viewMatrix * worldPos;
    }
  `,
  fragmentShader: `
    varying float vAlpha;
    varying vec2 vUv;

    void main() {
      // Tapered needle streak: wide at tip (vUv.y = 1.0), pointed at tail (vUv.y = 0.0)
      float xDist = abs(vUv.x - 0.5) * 2.0;
      float widthProfile = smoothstep(0.0, 0.25, vUv.y);
      if (xDist > widthProfile) discard;

      float intensity = (1.0 - xDist) * smoothstep(0.0, 0.3, vUv.y);
      vec3 coreColor = vec3(1.0, 1.0, 1.0);
      vec3 glowColor = vec3(1.0, 0.95, 0.85); // Warm champagne rim
      vec3 col = mix(glowColor, coreColor, intensity * 0.7);

      gl_FragColor = vec4(col, intensity * vAlpha);
    }
  `
});

const needleMesh = new THREE.InstancedMesh(needleGeo, needleMat, COUNT);
const dummy = new THREE.Object3D();

const angles = new Float32Array(COUNT);
const stretches = new Float32Array(COUNT);
const alphas = new Float32Array(COUNT);

for (let i = 0; i < COUNT; i++) {
  const theta = Math.random() * Math.PI * 2;
  const r = Math.pow(Math.random(), 0.6) * 3.5 + 0.15;
  const z = -Math.random() * 14.0 + 1.0;

  dummy.position.set(Math.cos(theta) * r, Math.sin(theta) * r, z);
  dummy.updateMatrix();
  needleMesh.setMatrixAt(i, dummy.matrix);

  angles[i] = theta;
  stretches[i] = Math.random() * 2.0 + 1.5;
  alphas[i] = Math.random() * 0.4 + 0.6;
}

needleGeo.setAttribute("aAngle", new THREE.InstancedBufferAttribute(angles, 1));
needleGeo.setAttribute("aStretch", new THREE.InstancedBufferAttribute(stretches, 1));
needleGeo.setAttribute("aAlpha", new THREE.InstancedBufferAttribute(alphas, 1));

console.log("Hyperspace instanced needle mesh initialized successfully with count:", COUNT);

