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
 * Interactive Rive-powered hand-drawn surfer character that rides along the
 * Forest Green scroll ribbon (`#F2462E` / `#1D4A35` / `#FAF5EB`).
 *
 * State Machine (`SurferSM` in `/assets/rive-surfer.riv`):
 *  - `IdleLoop` -> `JumpOn` -> `SurfLoop` when scrolling starts
 *  - `SurfLoop` -> `JumpOff` -> `IdleLoop` when scrolling pauses
 *  - `GoodbyeWave` with `"NEXT ->"` badge when clamped at the ribbon end (`89%`)
 */
export const RibbonSurfer = forwardRef<RibbonSurferHandle, RibbonSurferProps>(
  function RibbonSurfer({ orientation = "vertical", className = "" }, ref) {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const riveRef = useRef<Rive | null>(null);
    const isScrollingInputRef = useRef<StateMachineInput | null>(null);
    const atEndInputRef = useRef<StateMachineInput | null>(null);

    const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const modeRef = useRef<SurferMode>("idle");
    const [mode, setMode] = useState<SurferMode>("idle");

    const setSurferMode = (next: SurferMode) => {
      if (modeRef.current !== next) {
        modeRef.current = next;
        setMode(next);
      }

      const isScrollingInput = isScrollingInputRef.current;
      const atEndInput = atEndInputRef.current;
      if (atEndInput) {
        atEndInput.value = next === "goodbye";
      }
      if (isScrollingInput) {
        isScrollingInput.value = next === "surfing";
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
            // Sync initial state in case scroll happened before load completed
            setSurferMode(modeRef.current);
          }
        },
      });

      riveRef.current = instance;

      const handleResize = () => {
        instance.resizeDrawingSurfaceToCanvas();
      };
      window.addEventListener("resize", handleResize);

      return () => {
        disposed = true;
        window.removeEventListener("resize", handleResize);
        if (idleTimerRef.current) {
          clearTimeout(idleTimerRef.current);
        }
        instance.cleanup();
        riveRef.current = null;
      };
    }, []);

    useImperativeHandle(ref, () => ({
      update(progress, velocity, pathEl, svgEl, containerEl) {
        const wrapper = wrapperRef.current;
        if (!wrapper || !pathEl || !svgEl || !containerEl) return;

        const totalLen = pathEl.getTotalLength();
        if (!totalLen) return;

        // Clamp within 6%–89% so the surfer stays visibly on the ribbon
        // before the path exits the section.
        const clamped = Math.min(0.89, Math.max(0.06, progress));
        const dist = clamped * totalLen;
        const pt = pathEl.getPointAtLength(dist);
        const ptAhead = pathEl.getPointAtLength(
          Math.min(totalLen, dist + 6)
        );
        const ptBehind = pathEl.getPointAtLength(Math.max(0, dist - 6));

        // Project SVG viewBox coordinates to container CSS pixels
        const svgRect = svgEl.getBoundingClientRect();
        const containerRect = containerEl.getBoundingClientRect();
        const vb = svgEl.viewBox.baseVal;
        const vbW = vb && vb.width ? vb.width : svgRect.width || 1;
        const vbH = vb && vb.height ? vb.height : svgRect.height || 1;

        const scaleX = svgRect.width / vbW;
        const scaleY = svgRect.height / vbH;

        const px = svgRect.left - containerRect.left + pt.x * scaleX;
        const py = svgRect.top - containerRect.top + pt.y * scaleY;

        // Compute tangent angle in screen space for natural banking
        const dx = (ptAhead.x - ptBehind.x) * scaleX;
        const dy = (ptAhead.y - ptBehind.y) * scaleY;
        let angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
        if (orientation === "vertical") {
          // Keep surfer upright-ish while banking into vertical S-curves
          angleDeg = Math.max(-22, Math.min(22, angleDeg * 0.25));
        } else {
          angleDeg = Math.max(-20, Math.min(20, angleDeg * 0.6));
        }

        const isAtEnd = progress >= 0.865;
        const absVel = Math.abs(velocity);

        if (isAtEnd) {
          if (idleTimerRef.current) {
            clearTimeout(idleTimerRef.current);
            idleTimerRef.current = null;
          }
          setSurferMode("goodbye");
          angleDeg = 0;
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

        const flipX =
          orientation === "horizontal" &&
          modeRef.current === "surfing" &&
          velocity < -35
            ? -1
            : 1;

        wrapper.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -62%) rotate(${angleDeg.toFixed(1)}deg) scaleX(${flipX})`;
      },
    }));

    return (
      <div
        ref={wrapperRef}
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 left-0 z-20 will-change-transform ${className}`}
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
            className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#1D4A35] bg-[#FAF5EB] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#F2462E] shadow-sm"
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
