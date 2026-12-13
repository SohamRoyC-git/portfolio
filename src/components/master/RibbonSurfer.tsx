"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Rive, Layout, Fit, Alignment, StateMachineInput } from "@rive-app/canvas";

export type SurferMode = "surfing" | "idle" | "goodbye";

export interface RibbonSurferHandle {
  update: (
    progress: number,
    velocity: number,
    pathEl: SVGPathElement | null,
    svgEl: SVGSVGElement | null,
    containerEl: HTMLElement | null
  ) => void;
}

interface RibbonSurferProps {
  orientation?: "vertical" | "horizontal";
  className?: string;
}

/**
 * Interactive Rive-powered hand-drawn surfer that rides *flush on* the Forest Green
 * ribbon (zero air gap) and visibly orbits around it like a pole/rail as you scroll
 * (passing in front at z-20 and ducking behind the z-[5] ribbon at z-[4] with subtle
 * depth scaling).
 */
export const RibbonSurfer = forwardRef<RibbonSurferHandle, RibbonSurferProps>(
  function RibbonSurfer({ orientation = "vertical", className = "" }, ref) {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const riveRef = useRef<Rive | null>(null);

    const isScrollingInputRef = useRef<StateMachineInput | null>(null);
    const atEndInputRef = useRef<StateMachineInput | null>(null);
    const trickInputRef = useRef<StateMachineInput | null>(null);
    const speedTuckInputRef = useRef<StateMachineInput | null>(null);
    const lookXInputRef = useRef<StateMachineInput | null>(null);

    const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const modeRef = useRef<SurferMode>("idle");
    const smoothedTuckRef = useRef<number>(0);
    const smoothedOrbitRef = useRef<number>(0);
    const [mode, setMode] = useState<SurferMode>("idle");

    const setSurferMode = (next: SurferMode) => {
      if (modeRef.current !== next) {
        modeRef.current = next;
        setMode(next);
      }
      if (atEndInputRef.current) {
        atEndInputRef.current.value = next === "goodbye";
      }
      if (isScrollingInputRef.current) {
        isScrollingInputRef.current.value = next === "surfing";
      }
    };

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      let disposed = false;
      const instance = new Rive({
        src: "/assets/rive-surfer.riv",
        canvas,
        artboard: "SurferArtboard",
        stateMachines: "SurferSM",
        autoplay: true,
        layout: new Layout({
          fit: Fit.Contain,
          alignment: Alignment.Center,
        }),
        onLoad: () => {
          if (disposed) return;
          instance.resizeDrawingSurfaceToCanvas();
          const inputs = instance.stateMachineInputs("SurferSM");
          if (inputs) {
            isScrollingInputRef.current =
              inputs.find((i) => i.name === "isScrolling") ?? null;
            atEndInputRef.current =
              inputs.find((i) => i.name === "atEnd") ?? null;
            trickInputRef.current =
              inputs.find((i) => i.name === "trick") ?? null;
            speedTuckInputRef.current =
              inputs.find((i) => i.name === "speedTuck") ?? null;
            lookXInputRef.current =
              inputs.find((i) => i.name === "lookX") ?? null;
            setSurferMode(modeRef.current);
          }
        },
      });

      riveRef.current = instance;

      const handleResize = () => {
        instance.resizeDrawingSurfaceToCanvas();
      };

      const handlePointerMove = (e: PointerEvent) => {
        const wrapper = wrapperRef.current;
        const lookInput = lookXInputRef.current;
        if (!wrapper || !lookInput) return;
        const rect = wrapper.getBoundingClientRect();
        if (rect.width === 0) return;
        const centerX = rect.left + rect.width * 0.5;
        const norm = Math.max(-1, Math.min(1, (e.clientX - centerX) / 260));
        lookInput.value = norm;
      };

      window.addEventListener("resize", handleResize);
      window.addEventListener("pointermove", handlePointerMove, { passive: true });

      return () => {
        disposed = true;
        window.removeEventListener("resize", handleResize);
        window.removeEventListener("pointermove", handlePointerMove);
        if (idleTimerRef.current) {
          clearTimeout(idleTimerRef.current);
        }
        instance.cleanup();
        riveRef.current = null;
      };
    }, []);

    const handleTrickClick = () => {
      if (modeRef.current === "goodbye") return;
      trickInputRef.current?.fire();
    };

    useImperativeHandle(ref, () => ({
      update(progress, velocity, pathEl, svgEl, containerEl) {
        const wrapper = wrapperRef.current;
        if (!wrapper || !pathEl || !svgEl || !containerEl) return;

        const totalLen = pathEl.getTotalLength();
        if (!totalLen) return;

        // Clamp within 6%–89% so the surfer stays visibly on the ribbon
        const clamped = Math.min(0.89, Math.max(0.06, progress));
        const dist = clamped * totalLen;
        const pt = pathEl.getPointAtLength(dist);
        const ptAhead = pathEl.getPointAtLength(Math.min(totalLen, dist + 10));
        const ptBehind = pathEl.getPointAtLength(Math.max(0, dist - 10));

        // Project SVG viewBox coordinates to container CSS pixels
        const svgRect = svgEl.getBoundingClientRect();
        const containerRect = containerEl.getBoundingClientRect();
        const vb = svgEl.viewBox.baseVal;
        const vbW = vb && vb.width ? vb.width : svgRect.width || 1;
        const vbH = vb && vb.height ? vb.height : svgRect.height || 1;

        const scaleX = svgRect.width / vbW;
        const scaleY = svgRect.height / vbH;

        const baseX = svgRect.left - containerRect.left + pt.x * scaleX;
        const baseY = svgRect.top - containerRect.top + pt.y * scaleY;

        // Screen-space tangent & unit normal
        const dx = (ptAhead.x - ptBehind.x) * scaleX;
        const dy = (ptAhead.y - ptBehind.y) * scaleY;
        const len = Math.hypot(dx, dy) || 1;
        const tx = dx / len;
        const ty = dy / len;

        let nx = -ty;
        let ny = tx;
        if (orientation === "horizontal" && ny > 0) {
          nx = -nx;
          ny = -ny;
        }

        const isAtEnd = progress >= 0.865;
        const absVel = Math.abs(velocity);

        if (isAtEnd) {
          if (idleTimerRef.current) {
            clearTimeout(idleTimerRef.current);
            idleTimerRef.current = null;
          }
          setSurferMode("goodbye");
        } else if (absVel > 35) {
          setSurferMode("surfing");
          if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
          idleTimerRef.current = setTimeout(() => {
            if (modeRef.current !== "goodbye") {
              setSurferMode("idle");
            }
          }, 220);
        } else if (modeRef.current === "goodbye") {
          setSurferMode("idle");
        }

        // Measure actual rendered half-stroke of the ribbon in CSS pixels
        const strokeAttr = parseFloat(pathEl.getAttribute("stroke-width") || "26");
        const renderedHalfStroke = Math.max(
          5,
          Math.min(16, strokeAttr * ((scaleX + scaleY) * 0.5) * 0.48)
        );

        // Smooth deterministic orbit around the ribbon pole as you scroll (1.5 turns)
        // When idle/goodbye, settle cleanly in front (orbitAngle -> 0 mod 2π)
        const targetOrbit =
          modeRef.current === "surfing" ? clamped * Math.PI * 3.0 : 0;
        smoothedOrbitRef.current +=
          (targetOrbit - smoothedOrbitRef.current) *
          (modeRef.current === "surfing" ? 0.35 : 0.14);

        const orbitSin =
          modeRef.current === "surfing" ? Math.sin(smoothedOrbitRef.current) : 0.65;
        const orbitCos =
          modeRef.current === "surfing" ? Math.cos(smoothedOrbitRef.current) : 1;

        // Depth layering: duck behind the z-[5] ribbon on back half of orbit
        const isBehindRibbon = modeRef.current === "surfing" && orbitCos < -0.08;
        wrapper.style.zIndex = isBehindRibbon ? "4" : "20";
        const depthScale =
          modeRef.current === "surfing" ? 1 + orbitCos * 0.08 : 1;

        // Speed-reactive tuck (0 = relaxed, 1 = deep crouch)
        const targetTuck =
          modeRef.current === "surfing" ? Math.min(1, absVel / 1800) : 0;
        smoothedTuckRef.current += (targetTuck - smoothedTuckRef.current) * 0.18;
        if (speedTuckInputRef.current) {
          speedTuckInputRef.current.value = smoothedTuckRef.current;
        }

        // Zero-gap contact: offset by renderedHalfStroke * orbitSin along normal,
        // anchored at (-50%, -74%) which is the exact bottom edge of the surfboard/pelvis.
        const railOffset = renderedHalfStroke * orbitSin;
        const px = baseX + nx * railOffset;
        const py = baseY + ny * railOffset;

        let angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
        if (orientation === "vertical") {
          // Steeper carving angle on vertical S-curves so the board hugs the line
          angleDeg = Math.max(-48, Math.min(48, angleDeg * 0.52));
        } else {
          angleDeg = Math.max(-28, Math.min(28, angleDeg * 0.78));
        }
        if (modeRef.current !== "surfing") {
          angleDeg = 0;
        }

        const flipX =
          orientation === "horizontal" &&
          modeRef.current === "surfing" &&
          velocity < -35
            ? -1
            : 1;

        wrapper.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -74%) rotate(${angleDeg.toFixed(1)}deg) scale(${(depthScale * flipX).toFixed(3)}, ${depthScale.toFixed(3)})`;
      },
    }));

    return (
      <div
        ref={wrapperRef}
        onClick={handleTrickClick}
        title="Click for an ollie!"
        aria-hidden="true"
        className={`pointer-events-auto cursor-pointer absolute top-0 left-0 z-20 will-change-transform select-none ${className}`}
        style={{
          width: "96px",
          height: "96px",
          transform: "translate3d(-200px, -200px, 0)",
        }}
      >
        <canvas
          ref={canvasRef}
          width={192}
          height={192}
          className="h-full w-full block"
        />

        {mode === "goodbye" && (
          <div
            className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#1D4A35] bg-[#FAF5EB] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#F2462E] shadow-sm"
            style={{ fontFamily: "var(--font-space-mono), monospace" }}
          >
            NEXT →
          </div>
        )}
      </div>
    );
  }
);

export default RibbonSurfer;
