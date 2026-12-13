"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface BubblySpiralTransitionProps {
  /** Selector for the incoming section that reveals underneath as the spiral opens */
  targetSelector: string;
  /** Background color of the outgoing section (seamless spacer base) */
  fromBg: string;
  /** Primary thick hand-drawn spiral ribbon color (defaults to Forest Green) */
  spiralColor?: string;
  /** Secondary bubbly accent outline color (defaults to Tomato Red) */
  accentColor?: string;
  /** Subtle large editorial label shown briefly during the sealed beat */
  label?: string;
  /** Pin the incoming section at top:0 while the spiral opens so it starts at 0% scrolled */
  pinOnOpen?: boolean;
  /** Extra vh to keep targetEl pinned after the spiral finishes opening (e.g. for Tech Stack ribbon) */
  holdAfterOpenVh?: number;
}

const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

export const BubblySpiralTransition: React.FC<BubblySpiralTransitionProps> = ({
  targetSelector,
  fromBg,
  spiralColor = "#1D4A35",
  accentColor = "#F2462E",
  label,
  pinOnOpen = true,
  holdAfterOpenVh = 0,
}) => {
  const triggerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const triggerEl = triggerRef.current;
    const overlayEl = overlayRef.current;
    const canvas = canvasRef.current;
    if (!triggerEl || !overlayEl || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const scrollerEl =
      (document.getElementById("app-scroller") as HTMLElement | null) ||
      (document.querySelector('[data-scroll-container="true"]') as HTMLElement | null) ||
      undefined;

    // Deterministic per-portal hand-drawn seed so each transition feels organic & unique
    let seed = 1.7;
    const seedSrc = label || targetSelector;
    for (let i = 0; i < seedSrc.length; i++) {
      seed += seedSrc.charCodeAt(i) * 0.137;
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();

    /**
     * Trace a hand-drawn paper spiral following the viewport's wide aspect ratio
     * from outer margin (u = 0) inward to the center (u = 1).
     */
    const traceHandDrawnPaperSpiral = (
      uEnd: number,
      lineWidth: number,
      color: string,
      wobbleScale = 1,
      angleShift = 0
    ) => {
      if (uEnd <= 0.001) return;

      const cx = width * 0.5;
      const cy = height * 0.5;

      // Wide elliptical/paper-following radii so the outer coil enters immediately and seals all 4 corners
      const rxMax = width * 0.65;
      const ryMax = height * 0.65;
      const turns = 2.75;
      const totalAngle = turns * Math.PI * 2;
      const steps = Math.max(64, Math.floor(320 * uEnd));

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;

      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const s = (i / steps) * uEnd;
        const baseTheta = s * totalAngle + angleShift;

        // Taper organic hand-wobble toward the center so the core seals cleanly
        const edgeFade = 1 - Math.pow(s, 1.5);
        const handWobble =
          (Math.sin(s * 14.3 + seed) * 26 +
            Math.cos(s * 23.7 + seed * 1.4) * 14 +
            Math.sin(s * 7.1 - seed * 0.6) * 18) *
          wobbleScale *
          edgeFade;

        // Slight off-center drift like a real hand spiraling on paper
        const driftX = Math.sin(s * 5.2 + seed) * 22 * edgeFade;
        const driftY = Math.cos(s * 4.7 + seed * 0.8) * 16 * edgeFade;

        const rScale = Math.max(0, 1 - s);
        const rx = Math.max(0, rxMax * rScale + handWobble);
        const ry = Math.max(0, ryMax * rScale + handWobble * (height / Math.max(width, 1)));

        const x = cx + driftX + rx * Math.cos(baseTheta);
        const y = cy + driftY + ry * Math.sin(baseTheta);

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    const renderFrame = (progress: number) => {
      ctx.clearRect(0, 0, width, height);

      if (progress <= 0.002 || progress >= 0.998) {
        overlayEl.style.visibility = "hidden";
        if (labelRef.current) labelRef.current.style.opacity = "0";
        return;
      }

      overlayEl.style.visibility = "visible";

      // Ensure adjacent coils overlap completely at uEnd = 1 with ZERO fade-cheating
      const baseStroke = Math.max(250, Math.hypot(width, height) * 0.28);

      let uEnd = 0;
      let labelOpacity = 0;
      let labelScale = 0.96;

      if (progress < 0.4138) {
        // Phase 1 (0 -> 0.4138, 240vh): Hand-drawn spiral coils inward slowly over outgoing section
        uEnd = 0.03 + 0.97 * easeInOutSine(progress / 0.4138);
      } else if (progress <= 0.5862) {
        // Phase 2 (0.4138 -> 0.5862, 100vh): 100% physically sealed by overlapping Forest Green coils
        uEnd = 1;
        if (progress >= 0.44 && progress <= 0.56) {
          const midT = (progress - 0.44) / 0.12;
          labelOpacity = Math.sin(midT * Math.PI);
          labelScale = 0.96 + 0.04 * Math.sin(midT * Math.PI);
        }
      } else {
        // Phase 3 (0.5862 -> 1.00, 240vh): Spiral unwinds smoothly from center revealing pinned page at 0px
        const openEase = easeInOutSine((progress - 0.5862) / 0.4138);
        uEnd = 1 - openEase;
      }

      // Layer 1: Bubbly accent rim hugging the outer edge & tip of the hand-drawn stroke
      traceHandDrawnPaperSpiral(
        Math.min(1, uEnd * 1.025),
        baseStroke + 22,
        accentColor,
        1.06,
        0.04
      );

      // Layer 2: Thick Forest Green hand-drawn coil sealing 100% of the viewport naturally
      traceHandDrawnPaperSpiral(uEnd, baseStroke, spiralColor, 1.0, 0);

      if (labelRef.current) {
        labelRef.current.style.opacity = labelOpacity.toFixed(3);
        labelRef.current.style.transform = `scale(${labelScale.toFixed(3)})`;
      }
    };

    let pinTrigger: ScrollTrigger | null = null;
    const targetEl = document.querySelector(targetSelector) as HTMLElement | null;

    if (pinOnOpen && targetEl) {
      const totalPinFactor = 2.4 + holdAfterOpenVh / 100;
      pinTrigger = ScrollTrigger.create({
        trigger: targetEl,
        scroller: scrollerEl,
        start: "top top",
        end: () => `+=${Math.round(window.innerHeight * totalPinFactor)}`,
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      });
    }

    const portalTrigger = ScrollTrigger.create({
      trigger: triggerEl,
      scroller: scrollerEl,
      start: "top bottom",
      end: () => `+=${Math.round(window.innerHeight * 5.8)}`,
      scrub: 1.8,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        renderFrame(self.progress);
      },
      onLeave: () => renderFrame(1),
      onLeaveBack: () => renderFrame(0),
    });

    const onResize = () => {
      resizeCanvas();
      renderFrame(portalTrigger.progress);
    };
    window.addEventListener("resize", onResize);

    // Refresh downstream ScrollTriggers after pin-spacer is inserted
    const rafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      portalTrigger.kill();
      if (pinTrigger) pinTrigger.kill();
    };
  }, [targetSelector, spiralColor, accentColor, label, pinOnOpen, holdAfterOpenVh]);

  return (
    <>
      {/* 240svh seamless spacer matching outgoing section bottom (240vh close + 100vh sealed + 240vh open = 580vh) */}
      <div
        ref={triggerRef}
        aria-hidden="true"
        className="relative w-full h-[240svh] pointer-events-none select-none z-10"
        style={{ backgroundColor: fromBg }}
      />

      {/* Fixed viewport canvas rendering the hand-drawn spiral */}
      <div
        ref={overlayRef}
        aria-hidden="true"
        className="fixed inset-0 z-[90] pointer-events-none select-none flex items-center justify-center"
        style={{ visibility: "hidden" }}
      >
        <canvas ref={canvasRef} className="block w-full h-full" />
        {label && (
          <div
            ref={labelRef}
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
            style={{ opacity: 0 }}
          >
            <span className="font-sans font-black text-base sm:text-xl md:text-2xl uppercase tracking-[0.28em] text-[#EEE5D4] drop-shadow-sm">
              {label}
            </span>
          </div>
        )}
      </div>
    </>
  );
};
