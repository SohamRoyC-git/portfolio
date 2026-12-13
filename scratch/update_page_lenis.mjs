import fs from "fs";

let code = fs.readFileSync("src/app/page.tsx", "utf8");

const target = `    // Unified Lenis Smooth Scroll (Buttery smooth on desktop, native touch momentum on mobile)
    if (!prefersReducedMotion) {
      const lenis = new Lenis({
        lerp: isTouch ? 0.1 : 0.08,
        duration: isTouch ? 0.8 : 1.1,
        smoothWheel: true,
        wheelMultiplier: 1.0,
        syncTouch: true, // Intercepts touch gestures to keep mobile browser bottom bar fixed & stable
        touchMultiplier: 1.0,
      });
      lenisRef.current = lenis;`;

const replacement = `    // Set default scroller for all ScrollTrigger instances to internal app shell
    if (scrollerRef.current) {
      ScrollTrigger.defaults({
        scroller: scrollerRef.current,
      });
    }

    // Unified Lenis Smooth Scroll targeting internal App Shell
    if (!prefersReducedMotion && scrollerRef.current) {
      const lenis = new Lenis({
        wrapper: scrollerRef.current,
        content: scrollerRef.current.firstElementChild as HTMLElement,
        lerp: isTouch ? 0.09 : 0.08,
        duration: isTouch ? 0.9 : 1.1,
        smoothWheel: true,
        syncTouch: true,
        touchMultiplier: 1.15,
      });
      lenisRef.current = lenis;`;

if (code.includes(target)) {
  code = code.replace(target, replacement);
  fs.writeFileSync("src/app/page.tsx", code, "utf8");
  console.log("Lenis block replaced successfully!");
} else {
  // Try normalising newlines
  const normCode = code.replace(/\r\n/g, "\n");
  const normTarget = target.replace(/\r\n/g, "\n");
  if (normCode.includes(normTarget)) {
    const updated = normCode.replace(normTarget, replacement.replace(/\r\n/g, "\n"));
    fs.writeFileSync("src/app/page.tsx", updated, "utf8");
    console.log("Lenis block replaced with normalized newlines!");
  } else {
    console.log("Target not found!");
  }
}

