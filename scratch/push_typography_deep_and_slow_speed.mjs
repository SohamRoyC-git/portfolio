import fs from "fs";

const filePath = "src/components/master/Studio3DWorkspace.tsx";
let code = fs.readFileSync(filePath, "utf8");
code = code.replace(/\r\n/g, "\n");

// 1. Slow down particle speeds for calm, majestic orbital glide
code = code.replace(
  "particleSpeeds[i] = Math.random() * 10.0 + 12.0;",
  "particleSpeeds[i] = Math.random() * 4.0 + 4.5;"
);

// 2. Adjust camDist for deep background placement (behind all structure particles)
code = code.replace(
  "const camDist = isMobile ? 3.8 : 3.3;",
  "const camDist = isMobile ? 4.5 : 4.0;"
);

// In reset block
code = code.replace(
  "const camDist = isMobile ? 3.8 : 3.3;\n        textMeshRef.current.visible = true;",
  "const camDist = isMobile ? 4.5 : 4.0;\n        textMeshRef.current.visible = true;"
);

// In handleResize
code = code.replace(
  "const camDist = mobile ? 3.8 : 3.3;\n      const newH = 2 * Math.tan(vFovRad / 2) * camDist;",
  "const camDist = mobile ? 4.5 : 4.0;\n      const newH = 2 * Math.tan(vFovRad / 2) * camDist;"
);

// 3. Update renderTypographyCanvas with deep corner placement and generous breathing margin
const oldRender = code.match(/const renderTypographyCanvas = \(\) => \{[\s\S]*?renderTypographyCanvas\(\);/m);

const newRender = `const renderTypographyCanvas = () => {
      if (!tCtx) return;
      tCtx.clearRect(0, 0, 2560, 1440);

      const fontFamily = "'Druk Trial', 'Druk', 'Helvetica Compressed', 'Anton', -apple-system, sans-serif";

      // Solid Warm Ivory Fill (#F5EEDA)
      tCtx.fillStyle = "#F5EEDA";
      tCtx.strokeStyle = "rgba(245, 238, 218, 0.40)";
      tCtx.lineWidth = 1.4;

      if (isMobile) {
        // MOBILE PORTRAIT (Tucked neatly into corners)
        tCtx.textAlign = "left";
        tCtx.textBaseline = "top";
        tCtx.letterSpacing = "0.02em";
        tCtx.font = \`900 190px \${fontFamily}\`;
        tCtx.fillText("WELCOME", 80, 80);
        tCtx.strokeText("WELCOME", 80, 80);
        tCtx.fillText("TO", 80, 280);
        tCtx.strokeText("TO", 80, 280);

        tCtx.textAlign = "right";
        tCtx.textBaseline = "bottom";
        tCtx.font = \`900 190px \${fontFamily}\`;
        tCtx.fillText("MY", 2480, 1220);
        tCtx.strokeText("MY", 2480, 1220);
        tCtx.fillText("PORTFOLIO", 2480, 1400);
        tCtx.strokeText("PORTFOLIO", 2480, 1400);
      } else {
        // DESKTOP: Monumental Druk Diagonal (Tucked deep in corners, center 100% open)
        // Top-Left Corner Block
        tCtx.textAlign = "left";
        tCtx.textBaseline = "top";
        tCtx.letterSpacing = "0.02em";
        const welcomeFontSize = 295;
        tCtx.font = \`900 \${welcomeFontSize}px \${fontFamily}\`;
        tCtx.fillText("WELCOME", 80, 80);
        tCtx.strokeText("WELCOME", 80, 80);

        const toFontSize = 295;
        tCtx.font = \`900 \${toFontSize}px \${fontFamily}\`;
        tCtx.fillText("TO", 80, 390);
        tCtx.strokeText("TO", 80, 390);

        // Bottom-Right Corner Block: Tucked into bottom corner, leaving wide open space for Lorenz wings
        tCtx.textAlign = "right";
        tCtx.textBaseline = "bottom";
        tCtx.letterSpacing = "0.02em";
        const myFontSize = 295;
        tCtx.font = \`900 \${myFontSize}px \${fontFamily}\`;
        tCtx.fillText("MY", 2480, 1070);
        tCtx.strokeText("MY", 2480, 1070);

        const portfolioFontSize = 310;
        tCtx.font = \`900 \${portfolioFontSize}px \${fontFamily}\`;
        tCtx.fillText("PORTFOLIO", 2480, 1370);
        tCtx.strokeText("PORTFOLIO", 2480, 1370);
      }
    };

    renderTypographyCanvas();`;

if (oldRender) {
  code = code.replace(oldRender[0], newRender);
  console.log("Updated renderTypographyCanvas with deep corner positions");
} else {
  console.warn("Could not find oldRender");
}

// 4. Clean, solid Druk typography in textMat (strip out metaball noise, structure in foreground)
const oldTextMat = code.match(/const trailPosVecs[\s\S]*?const textMesh = new THREE\.Mesh\(textGeo, textMat\);/m);

const newTextMat = `const textGeo = new THREE.PlaneGeometry(planeW, planeH, 64, 36);
    const textMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTexture: { value: textTexture },
        uBlackHole: { value: new THREE.Vector2(0, 0) },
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
        uniform float uLensing;
        uniform float uTextAlpha;
        uniform float uFlare;
        uniform float uWarpProgress;
        varying vec2 vUv;

        void main() {
          vec2 uv = vUv;
          vec4 texCol = texture2D(uTexture, uv);
          if (texCol.a < 0.01) discard;

          // Pure Warm Ivory (#F5EEDA) - Clean, Museum-Grade Solid Druk Silhouette
          vec3 solidColor = vec3(0.961, 0.933, 0.855);
          float alpha = texCol.a * uTextAlpha;

          // Smooth gravitational collapse into singularity on black hole hold
          if (uLensing > 0.40) {
            float collapseProg = (uLensing - 0.40) / 0.60;
            alpha *= clamp(1.0 - pow(collapseProg, 1.4) * 1.5, 0.0, 1.0);
          }

          // In hyperspace warp: dissolve text as it rushes past camera frustum
          if (uWarpProgress > 0.01) {
            alpha *= clamp(1.0 - pow(uWarpProgress, 1.2) * 1.65, 0.0, 1.0);
          }

          // Supernova flash luminosity flare on return
          solidColor = mix(solidColor, vec3(1.0, 0.98, 0.92), uFlare * 0.85);

          gl_FragColor = vec4(solidColor, alpha);
        }
      \`,
    });

    const textMesh = new THREE.Mesh(textGeo, textMat);
    textMesh.renderOrder = 0; // Strictly behind 3D Lorenz structure`;

if (oldTextMat) {
  code = code.replace(oldTextMat[0], newTextMat);
  console.log("Updated textMat to clean, solid typography with renderOrder = 0");
} else {
  console.warn("Could not find oldTextMat");
}

// 5. Clean up animation loop uniforms
const oldLoopUniforms = code.match(/\/\/ Update Viscous Metaball Fluid Droplets Trail[\s\S]*?textMat\.uniforms\.uTime\.value = elapsed;\s*\}/m);

const newLoopUniforms = `// Update Typography Shader Uniforms
      if (textMat) {
        const textBhX = (mouseNormRef.current.x * planeWRef.current) * 0.5;
        const textBhY = (mouseNormRef.current.y * planeHRef.current) * 0.5;
        textMat.uniforms.uBlackHole.value.set(textBhX, textBhY);
        textMat.uniforms.uLensing.value = textLensingRef.current;
        textMat.uniforms.uTextAlpha.value = textAlphaRef.current;
        textMat.uniforms.uFlare.value = textFlareRef.current;
        textMat.uniforms.uWarpProgress.value = warpProgressRef.current;
      }`;

if (oldLoopUniforms) {
  code = code.replace(oldLoopUniforms[0], newLoopUniforms);
  console.log("Cleaned animation loop text uniforms");
} else {
  console.warn("Could not find oldLoopUniforms");
}

fs.writeFileSync(filePath, code.replace(/\n/g, "\r\n"), "utf8");
console.log("Successfully saved Studio3DWorkspace.tsx!");

