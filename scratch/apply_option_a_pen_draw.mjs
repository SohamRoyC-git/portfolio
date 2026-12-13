import fs from "fs";

const filePath = "src/components/master/Studio3DWorkspace.tsx";
let code = fs.readFileSync(filePath, "utf8");
code = code.replace(/\r\n/g, "\n");

// 1. Add entranceAnimRef and renderTypographyRef at top of component
if (!code.includes("const renderTypographyRef = useRef")) {
  code = code.replace(
    "const mouseUvRef = useRef(new THREE.Vector2(0.5, 0.5));",
    `const mouseUvRef = useRef(new THREE.Vector2(0.5, 0.5));
  const entranceAnimRef = useRef(999.0);
  const renderTypographyRef = useRef<((time: number) => void) | null>(null);`
  );
}

// 2. Implement drawLetterString & Option A in renderTypographyCanvas
const oldRenderBlock = code.match(/const renderTypographyCanvas = \(\) => \{[\s\S]*?renderTypographyCanvas\(\);/m);

const newRenderBlock = `// Option A: Architectural Technical Pen Draw + Ink Fill Bloom
    const drawLetterString = (
      ctx: CanvasRenderingContext2D,
      text: string,
      startX: number,
      y: number,
      fontSize: number,
      fontFamily: string,
      align: "left" | "right",
      baseline: "top" | "bottom",
      isWireframeOnly: boolean,
      wordStartTime: number,
      animTime: number
    ) => {
      ctx.save();
      ctx.font = \`900 \${fontSize}px \${fontFamily}\`;
      ctx.textBaseline = baseline;
      ctx.letterSpacing = "0.02em";

      const chars = Array.from(text);
      const charWidths: number[] = [];
      let totalWidth = 0;
      for (let i = 0; i < chars.length; i++) {
        const wNext = ctx.measureText(text.slice(0, i + 1)).width;
        const wCur = ctx.measureText(text.slice(0, i)).width;
        charWidths.push(wNext - wCur);
        totalWidth = wNext;
      }

      let curX = align === "left" ? startX : startX - totalWidth;

      for (let i = 0; i < chars.length; i++) {
        const char = chars[i];
        const charW = charWidths[i];
        const charStartTime = wordStartTime + i * 0.085;
        const charDuration = 0.38;
        // Progress for this letter (0.0 to 1.0)
        const p = Math.max(0, Math.min(1.0, (animTime - charStartTime) / charDuration));

        if (p > 0.001) {
          ctx.save();

          // 1. Technical Pen Outline Draw (1px razor-sharp architectural wireframe)
          const strokeAlpha = Math.min(1.0, p * 2.2);
          ctx.strokeStyle = \`rgba(245, 238, 218, \${0.85 * strokeAlpha})\`;
          ctx.lineWidth = 1.3;

          // Vertical chisel / drafting pen stroke reveal
          if (p < 0.99) {
            const letterH = fontSize * 1.15;
            const topY = baseline === "top" ? y : y - fontSize;
            ctx.beginPath();
            ctx.rect(curX - 4, topY - 6, charW + 8, letterH * Math.min(1.0, p * 1.5) + 10);
            ctx.clip();
          }

          ctx.strokeText(char, curX, y);

          // 2. Solid Ivory Ink Fill Bloom (ONLY for WELCOME & PORTFOLIO)
          if (!isWireframeOnly && p > 0.40) {
            const fillProgress = (p - 0.40) / 0.60;
            // Smooth, luxurious ink absorption bloom
            const fillAlpha = fillProgress * fillProgress;
            ctx.fillStyle = \`rgba(245, 238, 218, \${fillAlpha})\`;
            ctx.fillText(char, curX, y);
          }

          ctx.restore();
        }

        curX += charW;
      }

      ctx.restore();
    };

    const renderTypographyCanvas = (animTime: number = 999.0) => {
      if (!tCtx) return;
      tCtx.clearRect(0, 0, 2560, 1440);

      const fontFamily = "'Druk Trial', 'Druk', 'Helvetica Compressed', 'Anton', -apple-system, sans-serif";

      if (isMobile) {
        // MOBILE PORTRAIT (Tucked deep into corners)
        const mobFontSize = 190;
        // Top-Left: WELCOME (solid bloom) + TO (wireframe outline only)
        drawLetterString(tCtx, "WELCOME", 80, 80, mobFontSize, fontFamily, "left", "top", false, 0.0, animTime);
        drawLetterString(tCtx, "TO", 80, 280, mobFontSize, fontFamily, "left", "top", true, 0.55, animTime);

        // Bottom-Right: MY (wireframe outline only) + PORTFOLIO (solid bloom)
        drawLetterString(tCtx, "MY", 2480, 1220, mobFontSize, fontFamily, "right", "bottom", true, 0.35, animTime);
        drawLetterString(tCtx, "PORTFOLIO", 2480, 1400, mobFontSize, fontFamily, "right", "bottom", false, 0.55, animTime);
      } else {
        // DESKTOP: Monumental Druk Diagonal (Solid Ivory vs. 1px Razor-Sharp Wireframe)
        const welcomeFontSize = 295;
        const portfolioFontSize = 310;

        // Top-Left Corner Block
        // WELCOME in solid warm ivory (#F5EEDA)
        drawLetterString(tCtx, "WELCOME", 80, 80, welcomeFontSize, fontFamily, "left", "top", false, 0.0, animTime);
        // TO in ultra-fine, razor-sharp 1px wireframe outline
        drawLetterString(tCtx, "TO", 80, 390, welcomeFontSize, fontFamily, "left", "top", true, 0.62, animTime);

        // Bottom-Right Corner Block
        // MY in ultra-fine, razor-sharp 1px wireframe outline
        drawLetterString(tCtx, "MY", 2480, 1070, welcomeFontSize, fontFamily, "right", "bottom", true, 0.38, animTime);
        // PORTFOLIO in solid warm ivory (#F5EEDA)
        drawLetterString(tCtx, "PORTFOLIO", 2480, 1370, portfolioFontSize, fontFamily, "right", "bottom", false, 0.60, animTime);
      }
    };

    renderTypographyRef.current = (t: number) => {
      renderTypographyCanvas(t);
      textTexture.needsUpdate = true;
    };

    renderTypographyCanvas(999.0);`;

if (oldRenderBlock) {
  code = code.replace(oldRenderBlock[0], newRenderBlock);
  console.log("Updated renderTypographyCanvas with Option A");
} else {
  console.warn("Could not find oldRenderBlock");
}

// 3. Connect triggerCinematicEntrance to animate entranceAnimRef
const oldEntranceTrigger = code.match(/\/\/ 3\. Champagne flare on the grand typography as it arrives[\s\S]*?ease: "power2\.inOut",\s*\}\);/m);

const newEntranceTrigger = `// 3. Sequential Architectural Technical Pen Draw + Ink Fill Bloom (Option A)
    entranceAnimRef.current = 0.0;
    if (renderTypographyRef.current) {
      renderTypographyRef.current(0.0);
    }
    gsap.killTweensOf(entranceAnimRef);
    gsap.to(entranceAnimRef, {
      current: 2.2,
      duration: 1.85,
      ease: "power1.inOut",
      onUpdate: () => {
        if (renderTypographyRef.current) {
          renderTypographyRef.current(entranceAnimRef.current);
        }
      },
      onComplete: () => {
        if (renderTypographyRef.current) {
          renderTypographyRef.current(999.0);
        }
      },
    });

    // 4. Champagne flare on the grand typography as it arrives
    textAlphaRef.current = 0.0;
    textFlareRef.current = 0.85;
    gsap.killTweensOf(textAlphaRef);
    gsap.killTweensOf(textFlareRef);
    gsap.to(textAlphaRef, {
      current: 1.0,
      duration: 1.4,
      delay: 0.15,
      ease: "power2.out",
    });
    gsap.to(textFlareRef, {
      current: 0.0,
      duration: 1.8,
      delay: 0.25,
      ease: "power2.inOut",
    });`;

if (oldEntranceTrigger) {
  code = code.replace(oldEntranceTrigger[0], newEntranceTrigger);
  console.log("Updated triggerCinematicEntrance with Option A sequential pen draw");
} else {
  console.warn("Could not find oldEntranceTrigger");
}

fs.writeFileSync(filePath, code.replace(/\n/g, "\r\n"), "utf8");
console.log("Successfully saved Studio3DWorkspace.tsx!");

