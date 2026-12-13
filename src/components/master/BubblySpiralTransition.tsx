"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface BubblySpiralTransitionProps {
  /** CSS selector of the incoming section whose top-edge entry drives this transition */
  targetSelector: string;
  /** Primary spiral fill color (e.g. Forest Green #1D4A35) */
  spiralColor?: string;
  /** Secondary bubbly accent curl color */
  accentColor?: string;
  /** Optional short label briefly shown at the sealed midpoint */
  label?: string;
}

/**
 * Scroll-scrubbed bubbly 2D spiral portal transition.
 * Range: `start: "top 100%"`, `end: "top -35%"` (135vh total):
 *  - 0.00 -> 0.26: Bubbly 7-lobe spiral coils inward to seal the viewport before the incoming section enters the center.
 *  - 0.26 -> 0.74: Viewport stays 100% sealed while the incoming section scrolls cleanly to top <= 0.
 *  - 0.74 -> 1.00: Bubbly 7-lobe spiral unwinds outward from the center, revealing ONLY the new section.
 */
export function BubblySpiralTransition({
  targetSelector,
  spiralColor = "#1D4A35",
  accentColor = "#F2462E",
  label,
}: BubblySpiralTransitionProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    const targetEl = document.querySelector(targetSelector);
    const overlayEl = overlayRef.current;
    const canvas = canvasRef.current;
    if (!targetEl || !overlayEl || !canvas) return;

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

    const drawBubblyRing = (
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
      if (rawP <= 0.01 || rawP >= 0.99) {
        overlayEl.style.visibility = "hidden";
        if (labelRef.current) {
          labelRef.current.style.opacity = "0";
        }
        return;
      }

      overlayEl.style.visibility = "visible";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.hypot(cx, cy) * 1.18;

      if (rawP < 0.26) {
        // PHASE 1: Bubbly spiral closes inward from outer perimeter
        const t = Math.min(1, Math.max(0, (rawP - 0.01) / 0.25));
        const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);

        const holeR = maxR * (1 - ease);
        const spin = ease * Math.PI * 2.2;
        const wobble = Math.sin(ease * Math.PI) * Math.min(width, height) * 0.085;

        if (holeR > 8) {
          drawBubblyRing(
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
        drawBubblyRing(cx, cy, holeR, spin, wobble, 7, "#000");
        ctx.globalCompositeOperation = "source-over";
      } else if (rawP <= 0.74) {
        // PHASE 2: Screen stays 100% sealed while incoming section reaches top <= 0
        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);
      } else {
        // PHASE 3: Bubbly spiral unwinds outward from center to reveal ONLY new section
        const t = Math.min(1, Math.max(0, (rawP - 0.74) / 0.25));
        const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);

        const openR = maxR * ease;
        const spin = Math.PI * 2.2 + ease * Math.PI * 2.4;
        const wobble = Math.sin(ease * Math.PI) * Math.min(width, height) * 0.09;

        if (openR < maxR * 0.96) {
          drawBubblyRing(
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
        drawBubblyRing(cx, cy, openR, spin, wobble, 7, "#000");
        ctx.globalCompositeOperation = "source-over";
      }

      if (labelRef.current) {
        const distFromMid = Math.abs(rawP - 0.5);
        const labelAlpha = Math.max(0, 1 - distFromMid / 0.16);
        labelRef.current.style.opacity = labelAlpha.toFixed(3);
        labelRef.current.style.transform = `translate(-50%, -50%) scale(${(0.92 + 0.08 * labelAlpha).toFixed(3)})`;
      }
    };

    resize();
    render(0);

    const scrollerEl = document.getElementById("app-scroller") || window;
    const st = ScrollTrigger.create({
      trigger: targetEl,
      scroller: scrollerEl,
      start: "top 100%",
      end: "top -35%",
      scrub: 0.45,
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
  }, [targetSelector, spiralColor, accentColor]);

  return (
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
  );
}
