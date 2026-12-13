"use client";

import React, {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
  useEffect,
} from "react";
import gsap from "gsap";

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
  /** "vertical" for Creed S-curve, "horizontal" for Tech Stack sideways wave */
  orientation?: "vertical" | "horizontal";
}

export const RibbonSurfer = forwardRef<RibbonSurferHandle, RibbonSurferProps>(
  ({ orientation = "vertical" }, ref) => {
    const [mode, setMode] = useState<SurferMode>("idle");
    const modeRef = useRef<SurferMode>("idle");
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const bodyRigRef = useRef<HTMLDivElement | null>(null);
    const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pathLenCacheRef = useRef<{ el: SVGPathElement | null; len: number }>({
      el: null,
      len: 0,
    });

    const triggerHop = (nextMode: SurferMode) => {
      if (modeRef.current === nextMode) return;
      modeRef.current = nextMode;
      setMode(nextMode);

      if (bodyRigRef.current) {
        gsap.killTweensOf(bodyRigRef.current);
        gsap.fromTo(
          bodyRigRef.current,
          { y: 0, scaleX: 1.08, scaleY: 0.9 },
          {
            y: -14,
            scaleX: 0.94,
            scaleY: 1.1,
            duration: 0.16,
            ease: "power2.out",
            yoyo: true,
            repeat: 1,
            onComplete: () => {
              if (bodyRigRef.current) {
                gsap.set(bodyRigRef.current, { y: 0, scaleX: 1, scaleY: 1 });
              }
            },
          }
        );
      }
    };

    useImperativeHandle(ref, () => ({
      update(progress, velocity, pathEl, svgEl, containerEl) {
        if (!wrapperRef.current || !pathEl || !svgEl || !containerEl) return;

        if (pathLenCacheRef.current.el !== pathEl) {
          pathLenCacheRef.current = { el: pathEl, len: pathEl.getTotalLength() };
        }
        const totalLen = pathLenCacheRef.current.len;
        if (!totalLen) return;

        // Clamp between 6% and 89% so surfer always stays visibly ON the ribbon inside viewport
        const clamped = Math.max(0.06, Math.min(0.89, progress));
        const dist = clamped * totalLen;
        const pt = pathEl.getPointAtLength(dist);
        const ptBehind = pathEl.getPointAtLength(Math.max(0, dist - 6));
        const ptAhead = pathEl.getPointAtLength(Math.min(totalLen, dist + 6));

        const svgRect = svgEl.getBoundingClientRect();
        const containerRect = containerEl.getBoundingClientRect();
        const vb = svgEl.viewBox.baseVal;
        if (!vb || vb.width === 0 || vb.height === 0) return;

        const scaleX = svgRect.width / vb.width;
        const scaleY = svgRect.height / vb.height;

        let px = svgRect.left - containerRect.left + pt.x * scaleX;
        const py = svgRect.top - containerRect.top + pt.y * scaleY;

        // Keep cleanly inside container horizontal bounds on narrow mobile viewports
        px = Math.max(38, Math.min(containerRect.width - 38, px));

        // Compute readable banking angle from visual pixel-space curve tangent
        const dxPx = (ptAhead.x - ptBehind.x) * scaleX;
        const dyPx = (ptAhead.y - ptBehind.y) * scaleY;
        let bankDeg = 0;

        if (modeRef.current === "surfing") {
          if (orientation === "vertical") {
            // Lean gracefully left/right with horizontal S-curve slope
            bankDeg = Math.max(-28, Math.min(28, dxPx * 2.4));
          } else {
            // Bank along sideways wave slope
            const rawDeg = (Math.atan2(dyPx, Math.max(0.001, Math.abs(dxPx))) * 180) / Math.PI;
            bankDeg = Math.max(-30, Math.min(30, rawDeg));
          }
        }

        wrapperRef.current.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -82%) rotate(${bankDeg.toFixed(1)}deg)`;
        wrapperRef.current.style.opacity = progress > 0.01 ? "1" : "0";

        // State Machine: goodbye at ribbon end (>= 0.85), surfing while scrolling, idle on pause
        if (idleTimerRef.current) {
          clearTimeout(idleTimerRef.current);
          idleTimerRef.current = null;
        }

        if (progress >= 0.85) {
          triggerHop("goodbye");
          return;
        }

        if (Math.abs(velocity) > 8) {
          triggerHop("surfing");
        }

        idleTimerRef.current = setTimeout(() => {
          if (progress >= 0.85) {
            triggerHop("goodbye");
          } else if (modeRef.current === "surfing") {
            triggerHop("idle");
          }
        }, 260);
      },
    }));

    useEffect(() => {
      return () => {
        if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      };
    }, []);

    const isSurfing = mode === "surfing";
    const isGoodbye = mode === "goodbye";

    return (
      <div
        ref={wrapperRef}
        className="pointer-events-none absolute top-0 left-0 z-20 opacity-0 transition-opacity duration-300 will-change-transform"
        aria-hidden="true"
      >
        <div ref={bodyRigRef} className="relative flex flex-col items-center">
          {/* Two26-style "NEXT →" Goodbye Spark Bubble */}
          {isGoodbye && (
            <div className="mb-1 flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F2462E] text-[#FAF5EB] text-[9px] font-sans font-black uppercase tracking-[0.14em] shadow-[0_6px_16px_rgba(242,70,46,0.35)] animate-bounce whitespace-nowrap">
              <span>NEXT</span>
              <span>→</span>
            </div>
          )}

          {/* 2D Animated Vector Surfer (Tomato Red + Cream + Forest Green) */}
          <svg
            width="64"
            height="64"
            viewBox="0 0 64 64"
            fill="none"
            className="overflow-visible drop-shadow-[0_6px_12px_rgba(29,74,53,0.22)]"
          >
            {/* Speed-Wake Streaks while Surfing */}
            {isSurfing && (
              <g className="surfer-wake">
                <line
                  x1="2"
                  y1="52"
                  x2="13"
                  y2="52"
                  stroke="#F2462E"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <line
                  x1="5"
                  y1="57"
                  x2="16"
                  y2="57"
                  stroke="#FAF5EB"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Tomato Red Surfboard: Under feet while surfing, tucked upright beside character when idle/goodbye */}
            {isSurfing ? (
              <g>
                <rect
                  x="11"
                  y="49"
                  width="42"
                  height="8"
                  rx="4"
                  fill="#F2462E"
                  stroke="#1D4A35"
                  strokeWidth="2"
                />
                <line
                  x1="19"
                  y1="53"
                  x2="45"
                  y2="53"
                  stroke="#FAF5EB"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </g>
            ) : (
              <g transform="translate(42, 16) rotate(8)">
                <rect
                  x="0"
                  y="0"
                  width="9"
                  height="40"
                  rx="4.5"
                  fill="#F2462E"
                  stroke="#1D4A35"
                  strokeWidth="2"
                />
                <line
                  x1="4.5"
                  y1="7"
                  x2="4.5"
                  y2="33"
                  stroke="#FAF5EB"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Character Group (Crouched Bob when Surfing vs Upright Breathing/Waving when Standing) */}
            <g className={isSurfing ? "surfer-crouch" : "surfer-stand"}>
              {/* Flowing Tomato Red Scarf */}
              <path
                d={
                  isSurfing
                    ? "M 27 25 Q 15 22 9 27 Q 15 30 25 28 Z"
                    : "M 26 26 Q 19 30 16 36 Q 22 36 27 29 Z"
                }
                fill="#F2462E"
                stroke="#1D4A35"
                strokeWidth="1.6"
                strokeLinejoin="round"
                className={isSurfing ? "surfer-scarf-fly" : ""}
              />

              {/* Legs */}
              {isSurfing ? (
                <g stroke="#1D4A35" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M 28 38 L 22 44 L 24 49" />
                  <path d="M 35 38 L 41 44 L 40 49" />
                </g>
              ) : (
                <g stroke="#1D4A35" strokeWidth="3.2" strokeLinecap="round">
                  <line x1="27" y1="39" x2="27" y2="54" />
                  <line x1="35" y1="39" x2="35" y2="54" />
                </g>
              )}

              {/* Torso Tunic (Cream with Forest Green Ink Outline) */}
              <rect
                x="23"
                y="24"
                width="16"
                height="16"
                rx="6"
                fill="#FAF5EB"
                stroke="#1D4A35"
                strokeWidth="2.2"
              />
              {/* Torso Accent Stripe */}
              <circle cx="31" cy="32" r="2.2" fill="#F2462E" />

              {/* Left Arm */}
              {isSurfing ? (
                <path
                  d="M 24 27 Q 16 25 13 30"
                  stroke="#1D4A35"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M 24 28 Q 18 33 21 39"
                  stroke="#1D4A35"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              )}

              {/* Right Arm (Balance Pose when Surfing, Waving Goodbye in Goodbye State!) */}
              {isGoodbye ? (
                <g className="surfer-wave-arm" style={{ transformOrigin: "38px 27px" }}>
                  <path
                    d="M 38 27 Q 46 21 47 13"
                    stroke="#1D4A35"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  <circle cx="47" cy="12" r="2.4" fill="#FAF5EB" stroke="#1D4A35" strokeWidth="1.6" />
                </g>
              ) : isSurfing ? (
                <path
                  d="M 38 27 Q 45 22 49 26"
                  stroke="#1D4A35"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M 38 28 Q 43 32 42 36"
                  stroke="#1D4A35"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              )}

              {/* Head & Visor */}
              <circle
                cx="31"
                cy="15"
                r="8.5"
                fill="#FAF5EB"
                stroke="#1D4A35"
                strokeWidth="2.2"
              />
              {/* Expressive Visor */}
              <rect
                x="26"
                y="12.5"
                width="11"
                height="4.8"
                rx="2.4"
                fill="#1D4A35"
              />
              {/* Visor Glint */}
              <circle cx="29.5" cy="14.5" r="1" fill="#FAF5EB" />
              <circle cx="34" cy="14.5" r="1" fill="#F2462E" />
            </g>
          </svg>
        </div>

        <style jsx>{`
          @keyframes surferCrouchBob {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-2.5px); }
          }
          @keyframes surferStandBreathe {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-1.5px); }
          }
          @keyframes surferScarf {
            0%, 100% { transform: rotate(0deg); }
            50% { transform: rotate(-10deg); }
          }
          @keyframes surferWave {
            0%, 100% { transform: rotate(-14deg); }
            50% { transform: rotate(22deg); }
          }
          @keyframes wakePulse {
            0%, 100% { opacity: 0.95; transform: translateX(0px); }
            50% { opacity: 0.45; transform: translateX(-3px); }
          }
          .surfer-crouch {
            animation: surferCrouchBob 0.55s ease-in-out infinite;
          }
          .surfer-stand {
            animation: surferStandBreathe 1.8s ease-in-out infinite;
          }
          .surfer-scarf-fly {
            transform-origin: 27px 25px;
            animation: surferScarf 0.35s ease-in-out infinite;
          }
          .surfer-wave-arm {
            animation: surferWave 0.48s ease-in-out infinite;
          }
          .surfer-wake {
            animation: wakePulse 0.3s ease-in-out infinite;
          }
        `}</style>
      </div>
    );
  }
);

RibbonSurfer.displayName = "RibbonSurfer";
