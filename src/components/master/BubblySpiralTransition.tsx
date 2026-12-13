"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface BubblySpiralTransitionProps {
  /** CSS selector of the incoming section */
  targetSelector: string;
  /** Pin the incoming section at top: 0 while the portal opens (true for normal flow sections, false for already-sticky sections) */
  pinOnOpen?: boolean;
  /** Primary portal fill color (e.g. Forest Green #1D4A35) */
  spiralColor?: string;
  /** Secondary bubbly accent curl color */
  accentColor?: string;
  /** Optional short label briefly shown at the sealed midpoint */
  label?: string;
}

/**
 * 3-Phase Scroll-Scrubbed Bubbly Portal Transition:
 *  1. CLOSE (`top 135%` -> `top 100%`): Closes inward over the outgoing section BEFORE the incoming section enters the viewport.
 *  2. HOLD (`top 100%` -> `top 0%`): Viewport stays 100% sealed while the incoming section scrolls unseen to `top: 0`.
 *  3. OPEN (`top 0%` -> `+=35%`): Incoming section is pinned/held at `top: 0` while the bubbly portal unwinds outward from the center.
 */
export function BubblySpiralTransition({
  targetSelector,
  pinOnOpen = false,
  spiralColor = "#1D4A35",
  accentColor = "#F2462E",
  label,
}: BubblySpiralTransitionProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<{ phase: "idle" | "close" | "hold" | "open"; p: number }>({
    phase: "idle",
    p: 0,
  });

  useEffect(() => {
    const targetEl = document.querySelector(targetSelector) as HTMLElement | null;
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

    const render = () => {
      const { phase, p } = stateRef.current;

      if (phase === "idle" || (phase === "close" && p <= 0.01) || (phase === "open" && p >= 0.99)) {
        overlayEl.style.visibility = "hidden";
        if (labelRef.current) labelRef.current.style.opacity = "0";
        return;
      }

      overlayEl.style.visibility = "visible";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.hypot(cx, cy) * 1.18;

      if (phase === "close") {
        const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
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

        if (labelRef.current) {
          const a = Math.max(0, (p - 0.7) / 0.3);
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

        if (labelRef.current) {
          const a = Math.max(0, 1 - p / 0.3);
          labelRef.current.style.opacity = a.toFixed(3);
        }
      }
    };

    resize();
    render();

    const scrollerEl = document.getElementById("app-scroller") || window;

    // Phase 1: Close BEFORE targetEl enters the viewport
    const closeST = ScrollTrigger.create({
      trigger: targetEl,
      scroller: scrollerEl,
      start: "top 135%",
      end: "top 100%",
      scrub: 0.35,
      onUpdate: (self) => {
        if (self.progress > 0 && self.progress < 1) {
          stateRef.current = { phase: "close", p: self.progress };
          render();
        } else if (self.progress <= 0) {
          stateRef.current = { phase: "idle", p: 0 };
          render();
        }
      },
      onLeave: () => {
        stateRef.current = { phase: "hold", p: 1 };
        render();
      },
      onEnterBack: () => {
        stateRef.current = { phase: "close", p: 1 };
        render();
      },
      onLeaveBack: () => {
        stateRef.current = { phase: "idle", p: 0 };
        render();
      },
    });

    // Phase 2: Hold 100% sealed while targetEl travels from bottom to top: 0
    const holdST = ScrollTrigger.create({
      trigger: targetEl,
      scroller: scrollerEl,
      start: "top 100%",
      end: "top top",
      onEnter: () => {
        stateRef.current = { phase: "hold", p: 1 };
        render();
      },
      onEnterBack: () => {
        stateRef.current = { phase: "hold", p: 1 };
        render();
      },
    });

    // Phase 3: Open from center while targetEl is at top: 0
    const openST = ScrollTrigger.create({
      trigger: targetEl,
      scroller: scrollerEl,
      start: "top top",
      end: "+=35%",
      pin: pinOnOpen,
      pinSpacing: pinOnOpen,
      scrub: 0.35,
      onUpdate: (self) => {
        if (self.progress > 0 && self.progress < 1) {
          stateRef.current = { phase: "open", p: self.progress };
          render();
        } else if (self.progress >= 1) {
          stateRef.current = { phase: "idle", p: 1 };
          render();
        }
      },
      onLeave: () => {
        stateRef.current = { phase: "idle", p: 1 };
        render();
      },
      onLeaveBack: () => {
        stateRef.current = { phase: "hold", p: 1 };
        render();
      },
    });

    const handleResize = () => {
      resize();
      render();
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      closeST.kill();
      holdST.kill();
      openST.kill();
    };
  }, [targetSelector, pinOnOpen, spiralColor, accentColor]);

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
