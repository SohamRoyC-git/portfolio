"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

interface BubblySpiralTransitionProps {
  /** CSS selector of the incoming section */
  targetSelector: string;
  /** Primary portal fill color (e.g. Forest Green #1D4A35) */
  spiralColor?: string;
  /** Secondary bubbly accent curl color */
  accentColor?: string;
  /** Optional short label briefly shown at the sealed midpoint */
  label?: string;
}

/**
 * 100% Scroll-Linked Bubbly 5-Lobe Portal Transition.
 *  - Includes a solid `h-[55svh]` bridge spacer in `spiralColor` before `targetSelector`
 *    so the next section never peeks while the portal closes.
 *  - Driven purely by `spacer.getBoundingClientRect().top` and `targetEl.getBoundingClientRect().top`:
 *      1. CLOSE: spacer `top` moves `100vh -> 45vh` (incoming section is still off-screen).
 *      2. HOLD:  spacer `top <= 45vh` while incoming section `top > 0` (100% sealed).
 *      3. OPEN:  incoming section `top` moves `0 -> -18vh` (unwinds from center right at the top of the new section).
 *  - Zero scroll hijacking (`lenis.stop`/`scrollTo`) and zero GSAP `pin-spacer` conflicts.
 */
export function BubblySpiralTransition({
  targetSelector,
  spiralColor = "#1D4A35",
  accentColor = "#F2462E",
  label,
}: BubblySpiralTransitionProps) {
  const spacerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const spacerEl = spacerRef.current;
    const targetEl = document.querySelector(targetSelector) as HTMLElement | null;
    const overlayEl = overlayRef.current;
    const canvas = canvasRef.current;
    if (!spacerEl || !targetEl || !overlayEl || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };

    const drawBubblyRing = (
      cx: number,
      cy: number,
      baseR: number,
      angleOffset: number,
      wobbleAmp: number,
      color: string
    ) => {
      if (baseR <= 1) return;
      ctx.beginPath();
      const lobes = 5;
      const steps = 120;
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        const bubble =
          Math.sin(t * lobes + angleOffset) * wobbleAmp +
          Math.cos(t * (lobes - 2) - angleOffset * 1.2) * (wobbleAmp * 0.4);
        const r = Math.max(0, baseR + bubble);
        const x = cx + Math.cos(t) * r;
        const y = cy + Math.sin(t) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };

    const drawPhase = (phase: "idle" | "close" | "hold" | "open", p: number) => {
      if (phase === "idle" || (phase === "close" && p <= 0.008) || (phase === "open" && p >= 0.992)) {
        overlayEl.style.visibility = "hidden";
        if (labelRef.current) labelRef.current.style.opacity = "0";
        return;
      }

      overlayEl.style.visibility = "visible";
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.hypot(cx, cy) * 1.15;

      if (phase === "close") {
        const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);

        const holeR = maxR * (1 - ease);
        const spin = ease * Math.PI * 0.65;
        const wobble = Math.sin(ease * Math.PI) * Math.min(width, height) * 0.048;

        if (holeR > 6) {
          drawBubblyRing(
            cx,
            cy,
            holeR + Math.max(16, wobble * 0.9),
            spin + 0.35,
            wobble * 1.15,
            accentColor
          );
        }

        ctx.globalCompositeOperation = "destination-out";
        drawBubblyRing(cx, cy, holeR, spin, wobble, "#000");
        ctx.globalCompositeOperation = "source-over";

        if (labelRef.current) {
          const a = Math.max(0, (p - 0.65) / 0.35);
          labelRef.current.style.opacity = a.toFixed(3);
        }
      } else if (phase === "hold") {
        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);
        if (labelRef.current) {
          labelRef.current.style.opacity = "1";
          labelRef.current.style.transform = "translate(-50%, -50%) scale(1)";
        }
      } else if (phase === "open") {
        const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);

        const openR = maxR * ease;
        const spin = Math.PI * 0.65 + ease * Math.PI * 0.75;
        const wobble = Math.sin(ease * Math.PI) * Math.min(width, height) * 0.05;

        if (openR < maxR * 0.96) {
          drawBubblyRing(
            cx,
            cy,
            openR + Math.max(18, wobble * 0.9),
            spin - 0.3,
            wobble * 1.1,
            accentColor
          );
        }

        ctx.globalCompositeOperation = "destination-out";
        drawBubblyRing(cx, cy, openR, spin, wobble, "#000");
        ctx.globalCompositeOperation = "source-over";

        if (labelRef.current) {
          const a = Math.max(0, 1 - p / 0.32);
          labelRef.current.style.opacity = a.toFixed(3);
        }
      }
    };

    const scrollerEl = document.getElementById("app-scroller");

    const evaluate = () => {
      if (!scrollerEl || scrollerEl.scrollTop < 4 || scrollerEl.className.includes("overflow-hidden")) {
        drawPhase("idle", 0);
        return;
      }

      const vh = window.innerHeight || 1;
      const spacerTop = spacerEl.getBoundingClientRect().top;
      const targetTop = targetEl.getBoundingClientRect().top;

      if (spacerTop >= vh) {
        drawPhase("idle", 0);
      } else if (spacerTop > vh * 0.45) {
        const p = (vh - spacerTop) / (vh * 0.55);
        drawPhase("close", Math.min(1, Math.max(0, p)));
      } else if (targetTop > 0) {
        drawPhase("hold", 1);
      } else if (targetTop > -(vh * 0.12)) {
        const p = (-targetTop) / (vh * 0.12);
        drawPhase("open", Math.min(1, Math.max(0, p)));
      } else {
        drawPhase("idle", 1);
      }
    };

    resize();
    evaluate();

    gsap.ticker.add(evaluate);
    const onResize = () => {
      resize();
      evaluate();
    };
    window.addEventListener("resize", onResize);

    return () => {
      gsap.ticker.remove(evaluate);
      window.removeEventListener("resize", onResize);
    };
  }, [targetSelector, spiralColor, accentColor]);

  return (
    <>
      <div
        ref={spacerRef}
        aria-hidden="true"
        className="pointer-events-none relative w-full h-[55svh]"
        style={{ backgroundColor: spiralColor }}
      />
      <div
        ref={overlayRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
        style={{ visibility: "hidden" }}
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
        {label && (
          <div
            ref={labelRef}
            className="absolute top-1/2 left-1/2 opacity-0 select-none text-center"
            style={{ transform: "translate(-50%, -50%)" }}
          >
            <span
              className="inline-block rounded-full border border-[#FAF5EB]/25 bg-[#060709]/25 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.28em] text-[#FAF5EB] backdrop-blur-sm"
              style={{ fontFamily: "var(--font-space-mono), monospace" }}
            >
              {label}
            </span>
          </div>
        )}
      </div>
    </>
  );
}
