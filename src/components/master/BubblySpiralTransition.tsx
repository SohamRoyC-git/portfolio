"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface BubblySpiralTransitionProps {
  /** Primary spiral fill color (e.g. Forest Green #1D4A35 or Tomato Red #F2462E) */
  spiralColor?: string;
  /** Secondary bubbly accent curl color */
  accentColor?: string;
  /** Optional short label briefly shown at the sealed midpoint */
  label?: string;
  /** Height of the scroll runway (e.g. "120svh") */
  runwayClassName?: string;
}

/**
 * Scroll-scrubbed, silky-smooth bubbly 2D spiral portal transition.
 *  - Progress 0.0 -> 0.5: Bubbly spiral arms coil inward from the edges to seal the viewport.
 *  - Progress 0.5 -> 1.0: A swirling bubbly aperture unwinds outward from the center to reveal the next section.
 */
export function BubblySpiralTransition({
  spiralColor = "#1D4A35",
  accentColor = "#F2462E",
  label,
  runwayClassName = "h-[115svh] -my-[35svh]",
}: BubblySpiralTransitionProps) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    const triggerEl = triggerRef.current;
    const canvas = canvasRef.current;
    if (!triggerEl || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    const drawBubblySpiralRing = (
      cx: number,
      cy: number,
      baseR: number,
      angleOffset: number,
      wobbleAmp: number,
      lobes: number,
      color: string
    ) => {
      if (baseR <= 1) return;
      ctx.beginPath();
      const steps = 96;
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        // Organic bubbly petal undulation
        const bubble =
          Math.sin(t * lobes + angleOffset) * wobbleAmp +
          Math.cos(t * (lobes - 2) - angleOffset * 1.4) * (wobbleAmp * 0.45);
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

    const render = (rawP: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Nothing to draw at rest before/after transition
      if (rawP <= 0.015 || rawP >= 0.985) {
        if (labelRef.current) {
          labelRef.current.style.opacity = "0";
        }
        return;
      }

      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.hypot(cx, cy) * 1.18;

      if (rawP <= 0.5) {
        // PHASE 1: Spiraling INWARD from perimeter to seal the screen
        const t = Math.min(1, Math.max(0, (rawP - 0.015) / 0.485));
        // Smooth cubic-in-out feel
        const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        // Fill outer frame first, then carve an inward-shrinking bubbly spiral hole
        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);

        // Secondary bubbly spiral ribbon trailing the closing edge
        const holeR = maxR * (1 - ease);
        const spin = ease * Math.PI * 2.2;
        const wobble = Math.sin(ease * Math.PI) * Math.min(width, height) * 0.085;

        // Draw accent curl around the closing hole before carving it out
        if (holeR > 8) {
          drawBubblySpiralRing(
            cx,
            cy,
            holeR + Math.max(18, wobble * 0.9),
            spin + 0.6,
            wobble * 1.15,
            7,
            accentColor
          );
        }

        ctx.globalCompositeOperation = "destination-out";
        drawBubblySpiralRing(cx, cy, holeR, spin, wobble, 7, "#000");
        ctx.globalCompositeOperation = "source-over";
      } else {
        // PHASE 2: Spiraling OUTWARD from the exact center to reveal the next section
        const t = Math.min(1, Math.max(0, (rawP - 0.5) / 0.485));
        const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);

        const openR = maxR * ease;
        const spin = Math.PI * 2.2 + ease * Math.PI * 2.4;
        const wobble = Math.sin(ease * Math.PI) * Math.min(width, height) * 0.09;

        // Bubbly accent halo expanding just ahead of the opening spiral
        if (openR < maxR * 0.96) {
          drawBubblySpiralRing(
            cx,
            cy,
            openR + Math.max(20, wobble * 0.85),
            spin - 0.5,
            wobble * 1.1,
            7,
            accentColor
          );
        }

        ctx.globalCompositeOperation = "destination-out";
        drawBubblySpiralRing(cx, cy, openR, spin, wobble, 7, "#000");
        ctx.globalCompositeOperation = "source-over";
      }

      // Brief midpoint label fade at the sealed peak (0.42 -> 0.58)
      if (labelRef.current) {
        const distFromMid = Math.abs(rawP - 0.5);
        const labelAlpha = Math.max(0, 1 - distFromMid / 0.11);
        labelRef.current.style.opacity = labelAlpha.toFixed(3);
        labelRef.current.style.transform = `translate(-50%, -50%) scale(${(0.92 + 0.08 * labelAlpha).toFixed(3)})`;
      }
    };

    resize();
    render(0);

    const scrollerEl = document.getElementById("app-scroller") || window;
    const st = ScrollTrigger.create({
      trigger: triggerEl,
      scroller: scrollerEl,
      start: "top bottom",
      end: "bottom top",
      scrub: 0.55,
      onUpdate: (self) => {
        progressRef.current = self.progress;
        render(self.progress);
      },
    });

    const handleResize = () => {
      resize();
      render(progressRef.current);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      st.kill();
    };
  }, [spiralColor, accentColor]);

  return (
    <div
      ref={triggerRef}
      aria-hidden="true"
      className={`pointer-events-none relative w-full z-40 ${runwayClassName}`}
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        <canvas ref={canvasRef} className="block h-full w-full" />
        {label && (
          <div
            ref={labelRef}
            className="absolute top-1/2 left-1/2 opacity-0 select-none text-center"
            style={{ transform: "translate(-50%, -50%)" }}
          >
            <span
              className="inline-block rounded-full border border-[#FAF5EB]/25 bg-[#060709]/20 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.28em] text-[#FAF5EB] backdrop-blur-sm"
              style={{ fontFamily: "var(--font-space-mono), monospace" }}
            >
              {label}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
