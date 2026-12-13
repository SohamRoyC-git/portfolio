"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

interface BubblySpiralTransitionProps {
  /** CSS selector of the incoming section */
  targetSelector: string;
  /** Outgoing section background color so the bridge spacer is 100% invisible */
  fromBg?: string;
  /** Primary marker ribbon color (Forest Green #1D4A35) */
  spiralColor?: string;
  /** Leading brush-tip / accent edge color */
  accentColor?: string;
  /** Optional short label briefly shown at the sealed midpoint */
  label?: string;
}

/**
 * Hand-Drawn Marker Spiral Portal Transition:
 *  - Close (u: 0 -> 1): A single ~220px-wide rounded Forest Green ribbon coils 2.5 turns
 *    inward from the outer perimeter until it fills the viewport at the center.
 *  - Hold  (u: 1 -> 2): Viewport stays sealed while the incoming section reaches top: 0.
 *  - Open  (u: 2 -> 3): Uncoils outward from the center along the same 2.5-turn spiral.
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
     * Traces a single continuous 2.5-turn Archimedean spiral between sStart and sEnd
     * (s = 0 is outer corner, s = 1 is center).
     */
    const strokeMarkerSpiral = (
      cx: number,
      cy: number,
      maxR: number,
      sStart: number,
      sEnd: number,
      spin: number,
      lineWidth: number,
      color: string
    ) => {
      if (Math.abs(sEnd - sStart) < 0.002) return;
      const turns = 2.5;
      const steps = 160;
      const lo = Math.min(sStart, sEnd);
      const hi = Math.max(sStart, sEnd);

      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const s = lo + (hi - lo) * (i / steps);
        const theta = spin + s * turns * Math.PI * 2;
        const wobble = Math.sin(s * Math.PI * 9 + spin * 0.5) * 14;
        const r = Math.max(0, maxR * (1 - s) + wobble * (1 - s));
        const x = cx + Math.cos(theta) * r;
        const y = cy + Math.sin(theta) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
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
      const maxR = Math.hypot(cx, cy) * 1.12;
      const baseRibbonWidth = Math.max(190, Math.min(270, Math.min(width, height) * 0.28));

      if (u < 1) {
        // PHASE 1: Single thick marker ribbon spirals 2.5 turns INWARD from edge to center
        const p = u;
        const ease = 0.5 - 0.5 * Math.cos(Math.PI * p);
        const spin = -Math.PI * 0.35 + ease * 0.45;
        const markerW = baseRibbonWidth * (0.95 + ease * 0.45);

        // Leading Tomato Red / Cream brush tip slightly ahead of the Forest Green ribbon
        strokeMarkerSpiral(
          cx,
          cy,
          maxR,
          0,
          Math.min(1, ease + 0.04),
          spin,
          markerW * 1.06,
          accentColor
        );
        strokeMarkerSpiral(cx, cy, maxR, 0, ease, spin, markerW, spiralColor);

        if (ease > 0.86) {
          const fillT = (ease - 0.86) / 0.14;
          ctx.globalAlpha = fillT;
          ctx.fillStyle = spiralColor;
          ctx.fillRect(0, 0, width, height);
          ctx.globalAlpha = 1;
        }

        if (labelRef.current) {
          const a = Math.max(0, (p - 0.72) / 0.28);
          labelRef.current.style.opacity = a.toFixed(3);
        }
      } else if (u <= 2) {
        // PHASE 2: Sealed
        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);
        if (labelRef.current) {
          labelRef.current.style.opacity = "1";
          labelRef.current.style.transform = "translate(-50%, -50%) scale(1)";
        }
      } else {
        // PHASE 3: Uncoils OUTWARD from the center along the 2.5-turn spiral
        const p = u - 2;
        const ease = 0.5 - 0.5 * Math.cos(Math.PI * p);
        const spin = -Math.PI * 0.35 + 0.45 + ease * 0.45;
        const markerW = baseRibbonWidth * (1.05 + ease * 0.55);

        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);

        // Accent spiral rim around the unwinding cutout
        strokeMarkerSpiral(
          cx,
          cy,
          maxR,
          Math.max(0, 1 - ease - 0.045),
          1,
          spin,
          markerW * 1.12,
          accentColor
        );

        // Carve out from center (s=1) outward toward perimeter (s=0)
        ctx.globalCompositeOperation = "destination-out";
        strokeMarkerSpiral(
          cx,
          cy,
          maxR,
          Math.max(0, 1 - ease),
          1,
          spin,
          markerW,
          "#000"
        );
        if (ease > 0.86) {
          ctx.globalAlpha = (ease - 0.86) / 0.14;
          ctx.fillStyle = "#000";
          ctx.fillRect(0, 0, width, height);
          ctx.globalAlpha = 1;
        }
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

      // Symmetric ~75vh close (spacerTop: 100vh -> 25vh)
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
      // Smooth ~42vh open as incoming section enters top: 0
      if (targetTop > -(vh * 0.42)) {
        const p = (-targetTop) / (vh * 0.42);
        return 2 + Math.min(1, Math.max(0, p));
      }
      return 3;
    };

    const tick = () => {
      const targetU = computeTargetU();
      if (Math.abs(targetU - smoothedU) > 2.4) {
        smoothedU = targetU;
      } else {
        smoothedU += (targetU - smoothedU) * 0.085;
      }

      if (Math.abs(smoothedU - lastDrawnU) > 0.0006) {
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
      {/* Seamless 100% fromBg spacer (~75svh) */}
      <div
        ref={spacerRef}
        aria-hidden="true"
        className="pointer-events-none relative w-full h-[75svh]"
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
