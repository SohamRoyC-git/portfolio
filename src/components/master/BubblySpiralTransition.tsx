"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

interface BubblySpiralTransitionProps {
  /** CSS selector of the incoming section */
  targetSelector: string;
  /** Unused legacy prop kept optional for call-site compatibility */
  pinOnOpen?: boolean;
  /** Primary portal fill color (e.g. Forest Green #1D4A35) */
  spiralColor?: string;
  /** Secondary bubbly accent curl color */
  accentColor?: string;
  /** Optional short label briefly shown at the sealed midpoint */
  label?: string;
}

// Shared module-level lock so only one portal transition runs at a time
let activeTransitionUntil = 0;

/**
 * Silky 60fps Bubbly Page-to-Page Portal Transition.
 *  - Triggers right before `targetSelector` enters the viewport (no peeking red/cream bars).
 *  - Uses a gentle 5-lobe organic contour at 1x canvas scale for zero-jank 60fps compositing.
 *  - Aligns Lenis cleanly to `top: 0` of `targetSelector` while sealed.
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

  useEffect(() => {
    const targetEl = document.querySelector(targetSelector) as HTMLElement | null;
    const overlayEl = overlayRef.current;
    const canvas = canvasRef.current;
    if (!targetEl || !overlayEl || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let isAnimating = false;
    let prevTop = targetEl.getBoundingClientRect().top;
    let lastScrollTop = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      // 1x backing store for solid-color mask keeps full-viewport destination-out silky 60fps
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
      if (phase === "idle") {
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

    const playPortal = () => {
      if (isAnimating) return;
      const now = performance.now();
      if (now < activeTransitionUntil) return;

      isAnimating = true;
      activeTransitionUntil = now + 1350;
      resize();

      const lenis = (
        window as unknown as {
          lenis?: {
            scrollTo: (t: number, opts?: { immediate?: boolean; force?: boolean }) => void;
            stop: () => void;
            start: () => void;
          };
        }
      ).lenis;

      lenis?.stop();

      const state = { t: 0 };
      const tl = gsap.timeline({
        onComplete: () => {
          isAnimating = false;
          drawPhase("idle", 1);
          lenis?.start();
          prevTop = targetEl.getBoundingClientRect().top;
          lastScrollTop = scrollerEl ? scrollerEl.scrollTop : window.scrollY;
        },
      });

      // 1. Silky 60fps bubbly close
      tl.to(state, {
        t: 1,
        duration: 0.52,
        ease: "power2.inOut",
        onUpdate: () => drawPhase("close", state.t),
      });

      // 2. Sealed hold + exact top: 0 alignment via Lenis (force: true works while stopped)
      tl.call(() => {
        drawPhase("hold", 1);
        if (scrollerEl) {
          const currentTop = targetEl.getBoundingClientRect().top;
          const dest = scrollerEl.scrollTop + currentTop;
          if (lenis) {
            lenis.scrollTo(dest, { immediate: true, force: true });
          }
          scrollerEl.scrollTop = dest;
          scrollerEl.dispatchEvent(new Event("scroll"));
        }
      });

      tl.to({}, { duration: 0.08 });

      // 3. Silky 60fps bubbly center-out open
      tl.set(state, { t: 0 });
      tl.to(state, {
        t: 1,
        duration: 0.62,
        ease: "power2.out",
        onUpdate: () => drawPhase("open", state.t),
      });
    };

    const checkBoundary = () => {
      if (!scrollerEl || isAnimating) return;
      if (scrollerEl.className.includes("overflow-hidden")) {
        prevTop = targetEl.getBoundingClientRect().top;
        lastScrollTop = scrollerEl.scrollTop;
        return;
      }

      const curScrollTop = scrollerEl.scrollTop;
      const curTop = targetEl.getBoundingClientRect().top;
      const vh = window.innerHeight || 1;
      const isScrollingDown = curScrollTop > lastScrollTop;

      // For Hero -> Statement, trigger as soon as user scrolls off Hero (before red bar enters)
      if (targetSelector === "#monument-statement") {
        if (isScrollingDown && curScrollTop >= 6 && curTop > vh * 0.45 && curTop < vh * 0.995) {
          playPortal();
        }
      } else {
        const triggerY = vh * 1.0;
        if (
          isScrollingDown &&
          curScrollTop > 20 &&
          prevTop >= triggerY &&
          curTop < triggerY &&
          curTop > vh * 0.35
        ) {
          playPortal();
        }
      }

      prevTop = curTop;
      lastScrollTop = curScrollTop;
    };

    resize();
    drawPhase("idle", 0);

    const scrollTarget: EventTarget = scrollerEl || window;
    scrollTarget.addEventListener("scroll", checkBoundary, { passive: true });
    window.addEventListener("resize", resize);

    return () => {
      scrollTarget.removeEventListener("scroll", checkBoundary);
      window.removeEventListener("resize", resize);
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
