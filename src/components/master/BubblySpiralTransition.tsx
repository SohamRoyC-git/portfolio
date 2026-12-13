"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface BubblySpiralTransitionProps {
  /** CSS selector of the incoming section whose top-edge entry drives this spiral */
  targetSelector: string;
  /** Primary spiral fill color (e.g. Forest Green #1D4A35) */
  spiralColor?: string;
  /** Secondary bubbly accent curl color */
  accentColor?: string;
  /** Optional short label briefly shown at the sealed midpoint */
  label?: string;
}

/**
 * Scroll-scrubbed, zero-layout-height bubbly 2D spiral portal transition.
 *  - Progress 0.00 -> 0.36: Rounded spiral arms coil inward from the perimeter to seal the screen.
 *  - Progress 0.36 -> 0.64: Screen stays sealed while the incoming section scrolls cleanly to top: 0.
 *  - Progress 0.64 -> 1.00: Spiral arms unwind outward from the center to reveal the new section.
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

    const drawSpiralArms = (
      cx: number,
      cy: number,
      innerR: number,
      outerR: number,
      spin: number,
      armWidth: number,
      color: string
    ) => {
      const arms = 3;
      const turns = 1.65;
      const maxTheta = turns * Math.PI * 2;
      const steps = 64;

      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(2, armWidth);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let a = 0; a < arms; a++) {
        const armOffset = (a * Math.PI * 2) / arms + spin;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const theta = u * maxTheta + armOffset;
          // Bubbly organic undulation along the spiral coil
          const bubble = Math.sin(u * Math.PI * 4 + spin * 1.5) * (armWidth * 0.08);
          const r = Math.max(0, innerR + (outerR - innerR) * u + bubble);
          const x = cx + Math.cos(theta) * r;
          const y = cy + Math.sin(theta) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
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
      const maxR = Math.hypot(cx, cy) * 1.15;

      if (rawP < 0.36) {
        // PHASE 1: Bubbly spiral arms coil INWARD from the perimeter to seal the screen
        const t = Math.min(1, Math.max(0, (rawP - 0.01) / 0.35));
        const ease = 1 - Math.pow(1 - t, 2.6);

        const innerR = maxR * (1 - ease);
        const armWidth = 42 + ease * (maxR * 0.58);
        const spin = ease * Math.PI * 1.9;

        // Trailing accent spiral slightly behind the main Forest Green coil
        drawSpiralArms(
          cx,
          cy,
          Math.max(0, innerR - 14),
          maxR * 1.25,
          spin - 0.25,
          armWidth * 0.92,
          accentColor
        );
        drawSpiralArms(cx, cy, innerR, maxR * 1.25, spin, armWidth, spiralColor);
      } else if (rawP <= 0.64) {
        // PHASE 2: Screen is 100% sealed while incoming section settles into top: 0
        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);
      } else {
        // PHASE 3: Bubbly spiral unwinds OUTWARD from the exact center to reveal new section
        const t = Math.min(1, Math.max(0, (rawP - 0.64) / 0.35));
        const ease = t * t * (3 - 2 * t);

        ctx.fillStyle = spiralColor;
        ctx.fillRect(0, 0, width, height);

        const openR = maxR * ease;
        const armWidth = 36 + ease * (maxR * 0.68);
        const spin = Math.PI * 1.9 + ease * Math.PI * 2.1;

        // Bubbly accent spiral rim just ahead of the opening cutout
        drawSpiralArms(
          cx,
          cy,
          0,
          openR + 22,
          spin + 0.22,
          armWidth * 1.08,
          accentColor
        );

        // Carve out the swirling center-out aperture
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0, openR * 0.45), 0, Math.PI * 2);
        ctx.fill();
        drawSpiralArms(cx, cy, 0, openR, spin, armWidth, "#000");
        ctx.globalCompositeOperation = "source-over";
      }

      if (labelRef.current) {
        const distFromMid = Math.abs(rawP - 0.5);
        const labelAlpha = Math.max(0, 1 - distFromMid / 0.14);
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
      start: "top 98%",
      end: "top 2%",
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
