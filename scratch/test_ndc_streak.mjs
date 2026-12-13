import * as THREE from "three";
import fs from "fs";

// Quick test to verify ShaderMaterial compiles with Three.js
const width = 1440, height = 900;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);

const quadGeo = new THREE.PlaneGeometry(1, 1);
quadGeo.translate(0, -0.5, 0);

const needleMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uResolution: { value: new THREE.Vector2(width, height) },
    uWarpProgress: { value: 1.0 },
  },
  vertexShader: `
    attribute float aStretch;
    attribute float aAlpha;
    attribute float aWidth;
    uniform float uWarpProgress;
    uniform vec2 uResolution;
    varying float vAlpha;
    varying vec2 vUv;

    void main() {
      vUv = uv;
      vAlpha = aAlpha * smoothstep(0.0, 0.12, uWarpProgress);

      vec4 originClip = projectionMatrix * viewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      vec2 ndc = originClip.xy / originClip.w;

      float aspect = uResolution.x / uResolution.y;
      vec2 aspectNdc = vec2(ndc.x * aspect, ndc.y);
      float len = length(aspectNdc);
      vec2 u = len > 0.001 ? normalize(vec2(aspectNdc.x / aspect, aspectNdc.y)) : vec2(0.0, 1.0);
      vec2 v = vec2(-u.y, u.x);

      float pxWidth = (aWidth / uResolution.y) * 2.0;
      float streakLen = (0.05 + len * 0.22) * aStretch * (0.8 + uWarpProgress * 2.5);

      vec2 offsetNdc = v * (position.x * pxWidth) + u * (position.y * streakLen);

      vec4 finalClip = originClip;
      finalClip.xy += offsetNdc * originClip.w;
      gl_Position = finalClip;
    }
  `,
  fragmentShader: `
    varying float vAlpha;
    varying vec2 vUv;

    void main() {
      float xDist = abs(vUv.x - 0.5) * 2.0;
      float widthProfile = smoothstep(0.0, 0.35, vUv.y);
      if (xDist > widthProfile) discard;

      float intensity = (1.0 - xDist) * smoothstep(0.0, 0.15, vUv.y);
      vec3 coreWhite = vec3(1.0, 1.0, 1.0);
      vec3 champagneGlow = vec3(1.0, 0.96, 0.88);
      vec3 col = mix(champagneGlow, coreWhite, intensity * 0.9);

      gl_FragColor = vec4(col, intensity * vAlpha);
    }
  `
});

const mesh = new THREE.InstancedMesh(quadGeo, needleMat, 100);
console.log("NDC Needle Shader compiled successfully with Three.js!");

