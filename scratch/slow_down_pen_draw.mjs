import fs from "fs";

const filePath = "src/components/master/Studio3DWorkspace.tsx";
let code = fs.readFileSync(filePath, "utf8");
code = code.replace(/\r\n/g, "\n");

// 1. Update drawLetterString timing for unhurried, clearly visible 0.75s per-letter life
code = code.replace(
  "const charStartTime = wordStartTime + i * 0.085;\n        const charDuration = 0.38;",
  "const charStartTime = wordStartTime + i * 0.20;\n        const charDuration = 0.75;"
);

// 2. Update word start times in renderTypographyCanvas for desktop and mobile
const oldCanvasWords = `        // Top-Left Corner Block
        // WELCOME in solid warm ivory (#F5EEDA)
        drawLetterString(tCtx, "WELCOME", 80, 80, welcomeFontSize, fontFamily, "left", "top", false, 0.0, animTime);
        // TO in ultra-fine, razor-sharp 1px wireframe outline
        drawLetterString(tCtx, "TO", 80, 390, welcomeFontSize, fontFamily, "left", "top", true, 0.62, animTime);

        // Bottom-Right Corner Block
        // MY in ultra-fine, razor-sharp 1px wireframe outline
        drawLetterString(tCtx, "MY", 2480, 1070, welcomeFontSize, fontFamily, "right", "bottom", true, 0.38, animTime);
        // PORTFOLIO in solid warm ivory (#F5EEDA)
        drawLetterString(tCtx, "PORTFOLIO", 2480, 1370, portfolioFontSize, fontFamily, "right", "bottom", false, 0.60, animTime);`;

const newCanvasWords = `        // Top-Left Corner Block
        // WELCOME: Starts at 0.0s (7 letters, finishes ~1.95s)
        drawLetterString(tCtx, "WELCOME", 80, 80, welcomeFontSize, fontFamily, "left", "top", false, 0.0, animTime);
        // TO: Wireframe outline only, starts at 1.45s (finishes ~2.40s)
        drawLetterString(tCtx, "TO", 80, 390, welcomeFontSize, fontFamily, "left", "top", true, 1.45, animTime);

        // Bottom-Right Corner Block
        // MY: Wireframe outline only, starts at 0.70s (finishes ~1.65s)
        drawLetterString(tCtx, "MY", 2480, 1070, welcomeFontSize, fontFamily, "right", "bottom", true, 0.70, animTime);
        // PORTFOLIO: Starts at 1.35s (9 letters, finishes ~3.70s)
        drawLetterString(tCtx, "PORTFOLIO", 2480, 1370, portfolioFontSize, fontFamily, "right", "bottom", false, 1.35, animTime);`;

if (code.includes(oldCanvasWords)) {
  code = code.replace(oldCanvasWords, newCanvasWords);
  console.log("Updated desktop word start times");
} else {
  console.warn("Could not find oldCanvasWords");
}

// 3. Update triggerCinematicEntrance with delay: 0.65s and duration: 4.2s
const oldTrigger = `// 3. Sequential Architectural Technical Pen Draw + Ink Fill Bloom (Option A)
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
    });`;

const newTrigger = `// 3. Sequential Architectural Technical Pen Draw + Ink Fill Bloom (Option A - Deliberate, Unhurried 4.2s Pace)
    entranceAnimRef.current = 0.0;
    if (renderTypographyRef.current) {
      renderTypographyRef.current(0.0);
    }
    gsap.killTweensOf(entranceAnimRef);
    gsap.to(entranceAnimRef, {
      current: 4.0,
      duration: 4.2,
      delay: 0.65, // Let preloader curtain fully dissolve so the user catches every single stroke!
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
    });`;

if (code.includes(oldTrigger)) {
  code = code.replace(oldTrigger, newTrigger);
  console.log("Updated triggerCinematicEntrance with slow, deliberate pace and preloader delay");
} else {
  console.warn("Could not find oldTrigger");
}

fs.writeFileSync(filePath, code.replace(/\n/g, "\r\n"), "utf8");
console.log("Saved Studio3DWorkspace.tsx successfully!");

