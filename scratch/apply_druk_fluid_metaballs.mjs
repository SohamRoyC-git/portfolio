import fs from "fs";

const filePath = "src/components/master/Studio3DWorkspace.tsx";
let code = fs.readFileSync(filePath, "utf8");
code = code.replace(/\r\n/g, "\n");

// 1. Add mouseUvRef
if (!code.includes("const mouseUvRef = useRef")) {
  code = code.replace(
    "const mouseNormRef = useRef({ x: 0, y: 0 });",
    "const mouseNormRef = useRef({ x: 0, y: 0 });\n  const mouseUvRef = useRef(new THREE.Vector2(0.5, 0.5));"
  );
}

// 2. Update renderTypographyCanvas with Druk proportions and overlap layout
const oldRenderTypography = code.match(/const renderTypographyCanvas = \(\) => \{[\s\S]*?renderTypographyCanvas\(\);/m);

const newRenderTypography = `const renderTypographyCanvas = () => {
      if (!tCtx) return;
      tCtx.clearRect(0, 0, 2560, 1440);

      const fontFamily = "'Druk Trial', 'Druk', 'Helvetica Compressed', 'Anton', -apple-system, sans-serif";

      // Solid Warm Ivory Fill (#F5EEDA)
      tCtx.fillStyle = "#F5EEDA";
      tCtx.strokeStyle = "rgba(245, 238, 218, 0.45)";
      tCtx.lineWidth = 1.6;

      if (isMobile) {
        // MOBILE PORTRAIT (Large commanding architectural scale)
        tCtx.textAlign = "left";
        tCtx.textBaseline = "top";
        tCtx.letterSpacing = "0.02em";
        tCtx.font = \`900 220px \${fontFamily}\`;
        tCtx.fillText("WELCOME", 80, 80);
        tCtx.strokeText("WELCOME", 80, 80);
        tCtx.fillText("TO", 80, 310);
        tCtx.strokeText("TO", 80, 310);

        tCtx.textAlign = "right";
        tCtx.textBaseline = "bottom";
        tCtx.font = \`900 220px \${fontFamily}\`;
        tCtx.fillText("MY", 2480, 1180);
        tCtx.strokeText("MY", 2480, 1180);
        tCtx.fillText("PORTFOLIO", 2480, 1400);
        tCtx.strokeText("PORTFOLIO", 2480, 1400);
      } else {
        // DESKTOP: Giant Monumental Druk Diagonal (Overlapping Lorenz Manifold)
        // Top-Left Anchor: "WELCOME" on line 1, "TO" on line 2
        tCtx.textAlign = "left";
        tCtx.textBaseline = "top";
        tCtx.letterSpacing = "0.02em";
        const welcomeFontSize = 390;
        tCtx.font = \`900 \${welcomeFontSize}px \${fontFamily}\`;
        tCtx.fillText("WELCOME", 80, 70);
        tCtx.strokeText("WELCOME", 80, 70);

        const toFontSize = 390;
        tCtx.font = \`900 \${toFontSize}px \${fontFamily}\`;
        tCtx.fillText("TO", 80, 470);
        tCtx.strokeText("TO", 80, 470);

        // Bottom-Right Counterbalance: "MY" on line 1, "PORTFOLIO" on line 2
        // Lorenz lower lobe physically overlaps the top of PORTFOLIO!
        tCtx.textAlign = "right";
        tCtx.textBaseline = "top";
        tCtx.letterSpacing = "0.02em";
        const myFontSize = 390;
        tCtx.font = \`900 \${myFontSize}px \${fontFamily}\`;
        tCtx.fillText("MY", 2480, 470);
        tCtx.strokeText("MY", 2480, 470);

        const portfolioFontSize = 425;
        tCtx.font = \`900 \${portfolioFontSize}px \${fontFamily}\`;
        tCtx.fillText("PORTFOLIO", 2480, 900);
        tCtx.strokeText("PORTFOLIO", 2480, 900);
      }
    };

    renderTypographyCanvas();`;

if (oldRenderTypography) {
  code = code.replace(oldRenderTypography[0], newRenderTypography);
  console.log("Updated renderTypographyCanvas");
} else {
  console.warn("Could not find oldRenderTypography");
}

// 3. Update fonts readiness hook
const oldFontsReady = code.match(/\/\/ Font readiness hook[\s\S]*?textTexture\.needsUpdate = true;\s*\}\);\s*\}/m);
const newFontsReady = `// Font readiness hook to redraw once Druk / Helvetica Compressed is ready
    if (typeof document !== "undefined" && document.fonts) {
      document.fonts.load("390px 'Druk Trial'").then(() => {
        renderTypographyCanvas();
        textTexture.needsUpdate = true;
      });
      document.fonts.load("390px 'Helvetica Compressed'").then(() => {
        renderTypographyCanvas();
        textTexture.needsUpdate = true;
      });
      document.fonts.ready.then(() => {
        renderTypographyCanvas();
        textTexture.needsUpdate = true;
      });
    }`;

if (oldFontsReady) {
  code = code.replace(oldFontsReady[0], newFontsReady);
  console.log("Updated fonts ready hook");
} else {
  console.warn("Could not find oldFontsReady");
}

// 4. Update textMat declaration with trailPosVecs, metaball shader, and tendrils
const oldTextMat = code.match(/const textGeo = new THREE\.PlaneGeometry[\s\S]*?const textMesh = new THREE\.Mesh\(textGeo, textMat\);/m);

const newTextMat = `const trailPosVecs: THREE.Vector2[] = Array.from(
      { length: 12 },
      () => new THREE.Vector2(0.5, 0.5)
    );
    const trailRadiiArray = new Float32Array(12);
    const trailAgesArray = new Float32Array(12).fill(100.0);

    const textGeo = new THREE.PlaneGeometry(planeW, planeH, 64, 36);
    const textMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTexture: { value: textTexture },
        uTrailPos: { value: trailPosVecs },
        uTrailRadii: { value: trailRadiiArray },
        uTrailAges: { value: trailAgesArray },
        uTime: { value: 0 },
        uAspect: { value: width / height },
        uBlackHole: { value: new THREE.Vector2(0, 0) },
        uBlackHoleUv: { value: new THREE.Vector2(0.5, 0.5) },
        uLensing: { value: 0.0 },
        uTextAlpha: { value: 1.0 },
        uFlare: { value: 0.0 },
        uWarpProgress: { value: 0.0 },
      },
      vertexShader: \`
        uniform vec2 uBlackHole;
        uniform float uLensing;
        varying vec2 vUv;

        void main() {
          vUv = uv;
          vec3 pos = position;

          if (uLensing > 0.0001) {
            vec2 toBh = uBlackHole - pos.xy;
            float dist = length(toBh);

            // Gravitational Einstein warp pulling fixed screen text into the singularity
            float pull = pow(uLensing, 1.4);
            pos.xy += toBh * min(1.0, pull * (0.85 + 0.35 / (dist + 0.2)));
            pos.z -= pull * exp(-dist * 1.8) * 0.45;
          }

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      \`,
      fragmentShader: \`
        uniform sampler2D uTexture;
        uniform vec2 uTrailPos[12];
        uniform float uTrailRadii[12];
        uniform float uTrailAges[12];
        uniform float uTime;
        uniform float uAspect;
        uniform vec2 uBlackHoleUv;
        uniform float uLensing;
        uniform float uTextAlpha;
        uniform float uFlare;
        uniform float uWarpProgress;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(234.34, 435.345));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }

        void main() {
          vec2 uv = vUv;

          // VISCOUS GRAVITATIONAL TENDRILS (During Black Hole Singularity hold)
          if (uLensing > 0.02) {
            float tendrilPhase = smoothstep(0.15, 1.0, uLensing);
            if (tendrilPhase > 0.0) {
              vec2 toBh = uBlackHoleUv - uv;
              toBh.x *= uAspect;
              float distToBh = length(toBh);
              vec2 dir = normalize(toBh);
              dir.x /= uAspect;

              // Viscous stretching tendrils modulated by angular noise
              float angle = atan(toBh.y, toBh.x);
              float tendrilNoise = sin(angle * 12.0 + uTime * 3.5) * 0.5 + 0.5;
              float stretch = pow(tendrilPhase, 2.0) * (0.35 + 0.65 * tendrilNoise) / (distToBh + 0.12);
              uv += dir * min(0.65, stretch * 0.42);
            }
          }

          vec4 texCol = texture2D(uTexture, uv);
          if (texCol.a < 0.01) discard;

          // 1. VISCOUS METABALL FLUID MASK (High Surface Tension Droplets - Lando Norris Effect)
          vec2 aspectUv = uv;
          aspectUv.x *= uAspect;

          float fluidField = 0.0;
          for (int i = 0; i < 12; i++) {
            vec2 pos = uTrailPos[i];
            pos.x *= uAspect;
            float r = max(0.001, uTrailRadii[i]);
            float age = uTrailAges[i];
            float w = exp(-age * 1.8);
            float d = length(aspectUv - pos);
            fluidField += (w * r * r) / (d * d + 0.0006);
          }

          // High surface tension threshold with smoothstep creates organic, viscous droplets
          float fluidMask = smoothstep(0.82, 1.18, fluidField);

          // 2. SWIRLING STARDUST EMBERS LAYER (Revealed inside the fluid droplet)
          vec2 dustGrid = uv * vec2(380.0 * uAspect, 380.0);
          vec2 dustCell = floor(dustGrid);
          vec2 dustUv = fract(dustGrid) - 0.5;
          float dustSeed = hash21(dustCell);
          float dustSparkle = sin(uTime * 7.0 + dustSeed * 6.28) * 0.5 + 0.5;
          float emberDist = length(dustUv);
          float emberCore = smoothstep(0.38, 0.06, emberDist) * step(0.30, dustSeed);

          vec3 stardustColor = mix(vec3(0.96, 0.92, 0.82), vec3(1.0, 0.98, 0.94), dustSparkle);
          float stardustAlpha = texCol.a * (0.35 + 0.65 * emberCore);

          // 3. RESTING STATE: LUMINOUS CELESTIAL SAND
          // Crisp, solid ivory fill (#F5EEDA) with living micro-shimmer along letter contours
          float edgeShimmer = sin(uv.x * 280.0 + uv.y * 280.0 + uTime * 3.0) * 0.5 + 0.5;
          float isEdge = smoothstep(0.12, 0.90, texCol.a) * (1.0 - smoothstep(0.90, 0.99, texCol.a));
          vec3 solidColor = vec3(0.961, 0.933, 0.855); // #F5EEDA
          solidColor += vec3(0.10, 0.08, 0.04) * isEdge * edgeShimmer;

          // 4. VISCOUS LIQUID MENISCUS (Glowing Mercury/Champagne Rim)
          float rim = smoothstep(0.15, 0.55, fluidMask) * (1.0 - smoothstep(0.55, 0.98, fluidMask));
          vec3 meniscusGlow = vec3(1.0, 0.96, 0.88) * rim * 1.5;

          // Blend resting solid text into swirling stardust embers through the fluid mask
          vec3 finalRgb = mix(solidColor, stardustColor, fluidMask) + meniscusGlow;
          float finalAlpha = mix(texCol.a, stardustAlpha, fluidMask * 0.70);

          // Gravitational spaghettification collapse: dissolve into event horizon
          if (uLensing > 0.45) {
            float collapseProg = (uLensing - 0.45) / 0.55;
            finalAlpha *= clamp(1.0 - pow(collapseProg, 1.4) * 1.5, 0.0, 1.0);
          }

          // In hyperspace warp: dissolve text as it rushes past camera frustum
          if (uWarpProgress > 0.01) {
            finalAlpha *= clamp(1.0 - pow(uWarpProgress, 1.2) * 1.65, 0.0, 1.0);
          }

          // Supernova flash luminosity flare on return
          finalRgb = mix(finalRgb, vec3(1.0, 0.98, 0.92), uFlare * 0.85);

          gl_FragColor = vec4(finalRgb, finalAlpha * uTextAlpha);
        }
      \`,
    });

    const textMesh = new THREE.Mesh(textGeo, textMat);`;

if (oldTextMat) {
  code = code.replace(oldTextMat[0], newTextMat);
  console.log("Updated textMat");
} else {
  console.warn("Could not find oldTextMat");
}

// 5. Update updateMousePos to record mouseUvRef
const oldUpdateMousePos = code.match(/mouseVector\.y = ny;\s*mouseNormRef\.current = \{ x: nx, y: ny \};/m);
if (oldUpdateMousePos) {
  code = code.replace(
    oldUpdateMousePos[0],
    `mouseVector.y = ny;
      mouseNormRef.current = { x: nx, y: ny };
      mouseUvRef.current.set((nx + 1.0) * 0.5, (ny + 1.0) * 0.5);`
  );
  console.log("Updated updateMousePos with mouseUvRef");
} else {
  console.warn("Could not find oldUpdateMousePos");
}

// 6. Update particle flight with Critically Damped Fluid Drift
const oldParticleFlight = code.match(/\/\/ ACTIVE LORENZ ATTRACTOR FLIGHT[\s\S]*?pz \+= vz;/m);

const newParticleFlight = `// ACTIVE LORENZ ATTRACTOR FLIGHT (CRITICALLY DAMPED FLUID DRIFT)
          let pIdx = particleIndices[i] + particleSpeeds[i] * delta;
          if (pIdx >= LORENZ_STEPS) pIdx -= LORENZ_STEPS;
          particleIndices[i] = pIdx;

          // Interpolate between discrete trajectory points for silky smooth flight
          const idxA = Math.floor(pIdx) % LORENZ_STEPS;
          const idxB = (idxA + 1) % LORENZ_STEPS;
          const frac = pIdx - Math.floor(pIdx);

          const idxA3 = idxA * 3;
          const idxB3 = idxB * 3;
          const bx = lorenzPath[idxA3] + (lorenzPath[idxB3] - lorenzPath[idxA3]) * frac;
          const by = lorenzPath[idxA3 + 1] + (lorenzPath[idxB3 + 1] - lorenzPath[idxA3 + 1]) * frac;
          const bz = lorenzPath[idxA3 + 2] + (lorenzPath[idxB3 + 2] - lorenzPath[idxA3 + 2]) * frac;

          // Ribbon cross-section
          const r = particleRadii[i];
          const theta = particleAngles[i];
          const tx = bx + Math.cos(theta) * r;
          const ty = by + Math.sin(theta) * r;
          const tz = bz;

          targetArr[i3] = tx;
          targetArr[i3 + 1] = ty;
          targetArr[i3 + 2] = tz;

          // CRITICALLY DAMPED FLUID TRACKING: Smooth return without jelly wobble or elastic bounce!
          const dispX = tx - px;
          const dispY = ty - py;
          const dispZ = tz - pz;
          const springK = 3.6;
          vx += dispX * springK * delta;
          vy += dispY * springK * delta;
          vz += dispZ * springK * delta;

          if (scl < 1.0) {
            scl = Math.min(1.0, scl + delta * 2.0);
          }

          // 3D MANIFOLD SURFACE RAYCASTING & FLUID INERTIA BRUSH (Edge-Mapped Reach)
          particlePosVec.set(px, py, pz);
          const distToCursorRay = localCursorRay.distanceToPoint(particlePosVec);

          if (distToCursorRay < brushRadius) {
            const w = Math.cos((distToCursorRay / brushRadius) * (Math.PI * 0.5));
            // Smooth fluid parting without unlimited velocity buildup
            const partSpeed = 0.32 * w;
            localCursorRay.closestPointToPoint(particlePosVec, closestRayPoint);
            const mdx = px - closestRayPoint.x;
            const mdy = py - closestRayPoint.y;
            const mdz = pz - closestRayPoint.z;
            const pushDist = Math.sqrt(mdx * mdx + mdy * mdy + mdz * mdz) + 0.001;
            vx += (mdx / pushDist) * partSpeed * delta;
            vy += (mdy / pushDist) * partSpeed * delta;
            vz += (mdz / pushDist) * partSpeed * delta * 0.5;

            // Subtle viscous drag in cursor direction (clamped)
            vx += Math.sign(mVel.x) * Math.min(Math.abs(mVel.x) * 0.20, 0.40) * w;
            vy += Math.sign(mVel.y) * Math.min(Math.abs(mVel.y) * 0.20, 0.40) * w;
          }

          // Critically damped decay (0.84): eliminates oscillation instantly while preserving silky glide
          vx *= 0.84;
          vy *= 0.84;
          vz *= 0.84;

          px += vx;
          py += vy;
          pz += vz;`;

if (oldParticleFlight) {
  code = code.replace(oldParticleFlight[0], newParticleFlight);
  console.log("Updated particle flight physics");
} else {
  console.warn("Could not find oldParticleFlight");
}

// 7. Update animation loop to update metaball trail and textMat uniforms
const oldTextUniforms = code.match(/\/\/ Update Typography Shader Uniforms[\s\S]*?textMat\.uniforms\.uWarpProgress\.value = warpProgressRef\.current;\s*\}/m);

const newTextUniforms = `// Update Viscous Metaball Fluid Droplets Trail
      const mVelMag = Math.sqrt(mVel.x * mVel.x + mVel.y * mVel.y);
      const curUv = mouseUvRef.current;

      for (let k = 11; k > 0; k--) {
        trailPosVecs[k].copy(trailPosVecs[k - 1]);
        trailRadiiArray[k] = trailRadiiArray[k - 1] * 0.94;
        trailAgesArray[k] = trailAgesArray[k - 1] + delta * 2.6;
      }
      trailPosVecs[0].copy(curUv);
      trailRadiiArray[0] = Math.min(0.24, 0.09 + mVelMag * 0.10);
      trailAgesArray[0] = 0.0;

      // Update Typography Shader Uniforms
      if (textMat) {
        const textBhX = (mouseNormRef.current.x * planeWRef.current) * 0.5;
        const textBhY = (mouseNormRef.current.y * planeHRef.current) * 0.5;
        textMat.uniforms.uBlackHole.value.set(textBhX, textBhY);
        const bhScreenX = (mouseNormRef.current.x + 1.0) * 0.5;
        const bhScreenY = (mouseNormRef.current.y + 1.0) * 0.5;
        textMat.uniforms.uBlackHoleUv.value.set(bhScreenX, bhScreenY);
        textMat.uniforms.uLensing.value = textLensingRef.current;
        textMat.uniforms.uTextAlpha.value = textAlphaRef.current;
        textMat.uniforms.uFlare.value = textFlareRef.current;
        textMat.uniforms.uWarpProgress.value = warpProgressRef.current;
        textMat.uniforms.uTime.value = time;
      }`;

if (oldTextUniforms) {
  code = code.replace(oldTextUniforms[0], newTextUniforms);
  console.log("Updated textMat animation loop uniforms & metaball trail");
} else {
  console.warn("Could not find oldTextUniforms");
}

fs.writeFileSync(filePath, code.replace(/\n/g, "\r\n"), "utf8");
console.log("Saved Studio3DWorkspace.tsx successfully!");

