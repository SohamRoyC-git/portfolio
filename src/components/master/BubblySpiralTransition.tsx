"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

interface BubblySpiralTransitionProps {
  /** CSS selector of the incoming section */
  targetSelector: string;
  /** Outgoing section background color so the spacer enters invisibly (zero green bar) */
  fromBg?: string;
  /** Primary portal fill color (e.g. Forest Green #1D4A35) */
  spiralColor?: string;
  /** Secondary bubbly accent curl color */
  accentColor?: string;
  /** Optional short label briefly shown at the sealed midpoint */
  label?: string;
}

/**
 * True Spiraling-Inward & Center-Outward Bubbly 2D Portal Transition.
 *  - Spacer is 100% `fromBg` so NO green bar ever peeks before the spiral coils in.
 *  - Close (u: 0 -> 1): 4 thick, rounded, bubbly spiral arms coil inward from the edges until they seal the center.
 *  - Hold  (u: 1 -> 2): Viewport stays 100% sealed while incoming section travels to top: 0.
 *  - Open  (u: 2 -> 3): 4 thick, rounded, bubbly spiral arms unwind outward from the center to reveal the new section.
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
    let smoothedU = 0;
    let lastDrawnU = -1;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      lastDrawnU = -1;
    };

    /**
     * Draws 4 thick, rounded, bubbly spiral arms coiling between `startR` and `endR`.
     */
    const drawBubblySpiralCoils = (
      cx: number,
      cy: number,
      startR: number,
      endR: number,
      spin: number,
      armWidth: number,
      wobbleAmp: number,
      color: string
    ) => {
      const arms = 4;
      const turns = 1.35;
      const steps = 72;

      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(4, armWidth);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let a = 0; a < arms; a++) {
        const baseAngle = (a * Math.PI * 2) / arms + spin;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const s = i / steps;
          const theta = baseAngle + s * turns * Math.PI * 2;
          const bubble = Math.sin(s * Math.PI * 5 + spin) * wobbleAmp;
          const r = Math.max(0, startR + (endR - startR) * s + bubble);
          const x = cx + Math.cos(theta) * r;
          const y = cy + Math.sin(theta) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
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
      const maxR = Math.hypot(cx, cy) * 1.18;

      if (u < 1) {
        // PHASE 1: 4 bubbly spiral arms coil INWARD from outer edges to seal center
        const p = u;
        const ease = 0.5 - 0.5 * Math.cos(Math.PI * p);

        const startR = maxR * 1.08;
        const endR = maxR * (1 - ease);
        const armWidth = 68 + ease * (maxR * 0.58);
        const spin = ease * Math.PI * 1.45;
        const wobble = Math.sin(ease * Math.PI) * 28;

        // Trailing bubbly accent curl slightly ahead of main Forest Green coils
        drawBubblySpiralCoils(
          cx,
          cy,
          startR,
          Math.max(0, endR - 18),
          spin + 0.18,
          armWidth * 1.08,
          wobble,
          accentColor
        );
        drawBubblySpiralCoils(
          cx,
          cy,
          startR,
          endR,
          spin,
          armWidth,
          wobble,
          spiralColor
        );

        // Gently seal the final center dot at the end of close
        if (ease > 0.72) {
          const dotT = (ease - 0.72) / 0.28;
          ctx.beginPath();
          ctx.arc(cx, cy, maxR * 0.28 * dotT, 0, Math.PI * 2);
          ctx.fillStyle = spiralColor;
          ctx.fill();
        }

        if (labelRef.current) {
          const a = Math.max(0, (p - 0.65) / 0.35);
          labelRef.current.style.opacity = a.toFixed(3);
        }
      } else if (u <= 2) {
        // PHASE 2: 100% sealed
        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);
        if (labelRef.current) {
          labelRef.current.style.opacity = "1";
          labelRef.current.style.transform = "translate(-50%, -50%) scale(1)";
        }
      } else {
        // PHASE 3: 4 bubbly spiral arms unwind OUTWARD from center to reveal new section
        const p = u - 2;
        const ease = 0.5 - 0.5 * Math.cos(Math.PI * p);

        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);

        const openR = maxR * 1.15 * ease;
        const armWidth = 56 + ease * (maxR * 0.65);
        const spin = Math.PI * 1.45 + ease * Math.PI * 1.55;
        const wobble = Math.sin(ease * Math.PI) * 26;

        // Accent spiral rim around the opening center-out spiral
        drawBubblySpiralCoils(
          cx,
          cy,
          0,
          openR + 24,
          spin - 0.16,
          armWidth * 1.14,
          wobble,
          accentColor
        );

        // Carve out the center-out spiraling aperture
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * 0.42 * ease, 0, Math.PI * 2);
        ctx.fill();
        drawBubblySpiralCoils(
          cx,
          cy,
          0,
          openR,
          spin,
          armWidth,
          wobble,
          "#000"
        );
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
      if (spacerTop > vh * 0.25) {
        const p = (vh - spacerTop) / (vh * 0.75);
        return Math.min(1, Math.max(0, p));
      }
      if (targetTop > 0) {
        return 1.5;
      }
      if (targetTop > -(vh * 0.14)) {
        const p = (-targetTop) / (vh * 0.14);
        return 2 + Math.min(1, Math.max(0, p));
      }
      return 3;
    };

    const tick = () => {
      const targetU = computeTargetU();
      if (Math.abs(targetU - smoothedU) > 2.4) {
        smoothedU = targetU;
      } else {
        smoothedU += (targetU - smoothedU) * 0.12;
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
      {/* Seamless 100% fromBg spacer (never shows a green bar before the spiral coils in) */}
      <div
        ref={spacerRef}
        aria-hidden="true"
        className="pointer-events-none relative w-full h-[65svh]"
        style={{ backgroundColor: fromBg }}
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
