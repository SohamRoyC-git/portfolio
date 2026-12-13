"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

interface BubblySpiralTransitionProps {
  /** CSS selector of the incoming section */
  targetSelector: string;
  /** Outgoing section background color so the spacer enters invisibly */
  fromBg?: string;
  /** Primary portal fill color (e.g. Forest Green #1D4A35) */
  spiralColor?: string;
  /** Secondary bubbly accent curl color */
  accentColor?: string;
  /** Optional short label briefly shown at the sealed midpoint */
  label?: string;
}

/**
 * Silky, Spring-Smoothed Bubbly 5-Lobe Scroll-Linked Portal Transition.
 *  - Uses `fromBg` on the top of the `h-[65svh]` bridge spacer so no green bar peeks before closing.
 *  - Lerps progress (`smoothedP += (targetP - smoothedP) * 0.12`) with `sine.inOut` easing
 *    so wheel-notches feel liquid, slow, and bubbly rather than jittery.
 */
export function BubblySpiralTransition({
  targetSelector,
  fromBg = "#060709",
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
    // Unified normalized timeline across the portal:
    // 0.0 -> 1.0 (close), 1.0 -> 2.0 (sealed hold), 2.0 -> 3.0 (center-out open)
    let smoothedU = 0;
    let lastDrawnU = -1;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      lastDrawnU = -1;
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
      const steps = 128;
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        const bubble =
          Math.sin(t * lobes + angleOffset) * wobbleAmp +
          Math.cos(t * (lobes - 2) - angleOffset * 1.15) * (wobbleAmp * 0.38);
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

    const renderU = (u: number) => {
      if (u <= 0.004 || u >= 2.996) {
        overlayEl.style.visibility = "hidden";
        if (labelRef.current) labelRef.current.style.opacity = "0";
        return;
      }

      overlayEl.style.visibility = "visible";
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.hypot(cx, cy) * 1.16;

      if (u < 1) {
        const p = u;
        const ease = 0.5 - 0.5 * Math.cos(Math.PI * p);
        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);

        const holeR = maxR * (1 - ease);
        const spin = ease * Math.PI * 0.55;
        const wobble = Math.sin(ease * Math.PI) * Math.min(width, height) * 0.052;

        if (holeR > 6) {
          drawBubblyRing(
            cx,
            cy,
            holeR + Math.max(18, wobble * 0.95),
            spin + 0.35,
            wobble * 1.15,
            accentColor
          );
        }

        ctx.globalCompositeOperation = "destination-out";
        drawBubblyRing(cx, cy, holeR, spin, wobble, "#000");
        ctx.globalCompositeOperation = "source-over";

        if (labelRef.current) {
          const a = Math.max(0, (p - 0.62) / 0.38);
          labelRef.current.style.opacity = a.toFixed(3);
        }
      } else if (u <= 2) {
        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);
        if (labelRef.current) {
          labelRef.current.style.opacity = "1";
          labelRef.current.style.transform = "translate(-50%, -50%) scale(1)";
        }
      } else {
        const p = u - 2;
        const ease = 0.5 - 0.5 * Math.cos(Math.PI * p);
        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);

        const openR = maxR * ease;
        const spin = Math.PI * 0.55 + ease * Math.PI * 0.65;
        const wobble = Math.sin(ease * Math.PI) * Math.min(width, height) * 0.054;

        if (openR < maxR * 0.96) {
          drawBubblyRing(
            cx,
            cy,
            openR + Math.max(18, wobble * 0.95),
            spin - 0.3,
            wobble * 1.1,
            accentColor
          );
        }

        ctx.globalCompositeOperation = "destination-out";
        drawBubblyRing(cx, cy, openR, spin, wobble, "#000");
        ctx.globalCompositeOperation = "source-over";

        if (labelRef.current) {
          const a = Math.max(0, 1 - p / 0.35);
          labelRef.current.style.opacity = a.toFixed(3);
        }
      }
    };

    const scrollerEl = document.getElementById("app-scroller");

    const computeTargetU = () => {
      if (!scrollerEl || scrollerEl.scrollTop < 4 || scrollerEl.className.includes("overflow-hidden")) {
        return 0;
      }
      const vh = window.innerHeight || 1;
      const spacerTop = spacerEl.getBoundingClientRect().top;
      const targetTop = targetEl.getBoundingClientRect().top;

      if (spacerTop >= vh) {
        return 0;
      }
      if (spacerTop > vh * 0.28) {
        const p = (vh - spacerTop) / (vh * 0.72);
        return Math.min(1, Math.max(0, p));
      }
      if (targetTop > 0) {
        return 1.5;
      }
      if (targetTop > -(vh * 0.22)) {
        const p = (-targetTop) / (vh * 0.22);
        return 2 + Math.min(1, Math.max(0, p));
      }
      return 3;
    };

    const tick = () => {
      const targetU = computeTargetU();
      // Jump cleanly across 0/3 rest boundaries when far away, lerp smoothly when active
      if (Math.abs(targetU - smoothedU) > 2.4) {
        smoothedU = targetU;
      } else {
        smoothedU += (targetU - smoothedU) * 0.13;
      }

      if (Math.abs(smoothedU - lastDrawnU) > 0.0008) {
        lastDrawnU = smoothedU;
        renderU(smoothedU);
      }
    };

    resize();
    smoothedU = computeTargetU();
    renderU(smoothedU);

    gsap.ticker.add(tick);
    window.addEventListener("resize", resize);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", resize);
    };
  }, [targetSelector, spiralColor, accentColor]);

  return (
    <>
      <div
        ref={spacerRef}
        aria-hidden="true"
        className="pointer-events-none relative w-full h-[65svh]"
        style={{
          background: `linear-gradient(180deg, ${fromBg} 0%, ${fromBg} 55%, ${spiralColor} 100%)`,
        }}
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
