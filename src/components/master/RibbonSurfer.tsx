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
            y: -16,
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
        px = Math.max(46, Math.min(containerRect.width - 46, px));

        // Compute readable banking angle from visual pixel-space curve tangent
        const dxPx = (ptAhead.x - ptBehind.x) * scaleX;
        const dyPx = (ptAhead.y - ptBehind.y) * scaleY;
        let bankDeg = 0;

        if (modeRef.current === "surfing") {
          if (orientation === "vertical") {
            bankDeg = Math.max(-24, Math.min(24, dxPx * 2.2));
          } else {
            const rawDeg = (Math.atan2(dyPx, Math.max(0.001, Math.abs(dxPx))) * 180) / Math.PI;
            bankDeg = Math.max(-28, Math.min(28, rawDeg));
          }
        }

        wrapperRef.current.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -84%) rotate(${bankDeg.toFixed(1)}deg)`;
        wrapperRef.current.style.opacity = progress > 0.01 ? "1" : "0";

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
          {/* Hand-Drawn Goodbye Spark Bubble */}
          {isGoodbye && (
            <div className="mb-0.5 flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F2462E] text-[#FAF5EB] border-[1.5px] border-[#1D4A35] text-[9px] md:text-[10px] font-sans font-black uppercase tracking-[0.14em] shadow-[0_6px_14px_rgba(29,74,53,0.22)] animate-bounce whitespace-nowrap">
              <span>NEXT</span>
              <span>→</span>
            </div>
          )}

          {/* Hand-Drawn Editorial Ink Surfer (Tomato Red #F2462E + Forest Green #1D4A35 + Cream #FAF5EB) */}
          <svg
            viewBox="0 0 120 110"
            fill="none"
            className="w-[78px] h-[72px] md:w-[106px] md:h-[98px] overflow-visible drop-shadow-[0_6px_10px_rgba(29,74,53,0.18)]"
          >
            {/* Hand-Drawn Splash Foam & Spray Behind Board when Surfing */}
            {isSurfing && (
              <g className="surfer-foam">
                <path
                  d="M 10 88 C 6 80, 12 72, 18 75 C 16 66, 25 63, 29 70 C 33 65, 40 70, 36 78"
                  fill="#FAF5EB"
                  stroke="#1D4A35"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="14" cy="64" r="2.2" fill="#FAF5EB" stroke="#1D4A35" strokeWidth="1.5" />
                <circle cx="8" cy="72" r="1.6" fill="#F2462E" />
                <path
                  d="M 14 96 Q 28 91 42 97"
                  stroke="#1D4A35"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Tomato Red Surfboard: Angled under feet while surfing, planted upright beside surfer when standing */}
            {isSurfing ? (
              <g transform="rotate(-11 60 86)">
                <path
                  d="M 16 86 C 34 78, 86 76, 108 82 C 92 92, 36 94, 16 86 Z"
                  fill="#F2462E"
                  stroke="#1D4A35"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                {/* Center hand-drawn stringer line */}
                <path
                  d="M 24 86 Q 62 82 100 82.5"
                  stroke="#1D4A35"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </g>
            ) : (
              <g transform="translate(81, 30) rotate(9)">
                <path
                  d="M 8 0 C 15 14, 16 52, 8 68 C 0 52, 1 14, 8 0 Z"
                  fill="#F2462E"
                  stroke="#1D4A35"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <path
                  d="M 8 8 Q 8.5 34 8 60"
                  stroke="#1D4A35"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Character Rig */}
            <g className={isSurfing ? "surfer-crouch" : "surfer-stand"}>
              {isSurfing ? (
                /* ===================== SURFING STANCE (MATCHING REFERENCE) ===================== */
                <g>
                  {/* Back (Left) Outstretched Balancing Arm */}
                  <path
                    d="M 46 37 C 35 33, 24 27, 17 20 C 15 18, 12 19, 13 22 C 14 25, 19 29, 25 33 C 32 38, 39 41, 45 43"
                    fill="#FAF5EB"
                    stroke="#1D4A35"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Back & Front Bent Legs */}
                  <path
                    d="M 52 63 C 47 71, 41 78, 38 84 L 44 85 C 48 79, 54 72, 58 65"
                    fill="#FAF5EB"
                    stroke="#1D4A35"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 65 62 C 72 67, 74 75, 70 82 L 76 82 C 80 73, 78 63, 69 57"
                    fill="#FAF5EB"
                    stroke="#1D4A35"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Deep Forest Green Boardshorts */}
                  <path
                    d="M 46 53 L 68 52 C 71 58, 70 64, 64 65 L 59 61 L 55 66 C 48 66, 44 60, 46 53 Z"
                    fill="#1D4A35"
                    stroke="#1D4A35"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path d="M 55 55 Q 58 58 63 57" stroke="#FAF5EB" strokeWidth="1.2" strokeLinecap="round" />

                  {/* Tomato Red Hand-Drawn T-Shirt */}
                  <path
                    d="M 44 35 L 53 33 C 58 33, 62 34, 67 37 L 75 41 L 72 48 L 66 46 L 67 55 C 59 56, 51 56, 46 54 L 46 43 L 40 42 Z"
                    fill="#F2462E"
                    stroke="#1D4A35"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  {/* Shirt ink crease */}
                  <path d="M 50 47 Q 55 49 62 48" stroke="#1D4A35" strokeWidth="1.4" strokeLinecap="round" />

                  {/* Front (Right) Outstretched Balancing Arm */}
                  <path
                    d="M 73 42 C 82 44, 91 45, 98 46 C 101 46, 102 49, 98 50 C 92 50, 81 49, 71 47"
                    fill="#FAF5EB"
                    stroke="#1D4A35"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Neck & Friendly Hand-Drawn Head with Curly Forest Green Hair */}
                  <path
                    d="M 55 29 L 55 34 L 61 34 L 61 29"
                    fill="#FAF5EB"
                    stroke="#1D4A35"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx="59"
                    cy="22"
                    r="7.5"
                    fill="#FAF5EB"
                    stroke="#1D4A35"
                    strokeWidth="2.2"
                  />
                  {/* Curly Hair Silhouette */}
                  <path
                    d="M 51 23 C 49 18, 52 13, 57 13 C 60 11, 65 13, 66 17 C 63 17, 60 17, 57 19 C 55 20, 54 23, 53 25 Z"
                    fill="#1D4A35"
                    stroke="#1D4A35"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                  {/* Eyes & Warm Smile */}
                  <circle cx="60.5" cy="21.5" r="1" fill="#1D4A35" />
                  <circle cx="64" cy="21.5" r="1" fill="#1D4A35" />
                  <path d="M 60 25 Q 62 27 64.5 25" stroke="#1D4A35" strokeWidth="1.5" strokeLinecap="round" />
                </g>
              ) : (
                /* ===================== STANDING IDLE / GOODBYE WAVE ===================== */
                <g>
                  {/* Standing Legs */}
                  <path
                    d="M 51 67 L 50 92 L 46 93"
                    stroke="#1D4A35"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 62 67 L 63 92 L 67 93"
                    stroke="#1D4A35"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Forest Green Boardshorts */}
                  <path
                    d="M 47 56 L 66 56 L 67 69 L 59 69 L 57 64 L 55 69 L 47 69 Z"
                    fill="#1D4A35"
                    stroke="#1D4A35"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />

                  {/* Left Arm (Resting cleanly by side or holding surfboard side) */}
                  <path
                    d="M 46 39 C 41 46, 40 54, 42 60"
                    stroke="#1D4A35"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />

                  {/* Right Arm: Raised & Waving in Goodbye State, Relaxed in Idle */}
                  {isGoodbye ? (
                    <g className="surfer-wave-arm" style={{ transformOrigin: "67px 39px" }}>
                      <path
                        d="M 67 39 C 74 30, 77 21, 76 14"
                        stroke="#1D4A35"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                      />
                      <circle
                        cx="76"
                        cy="13"
                        r="3"
                        fill="#FAF5EB"
                        stroke="#1D4A35"
                        strokeWidth="1.8"
                      />
                    </g>
                  ) : (
                    <path
                      d="M 67 39 C 72 46, 74 52, 76 58"
                      stroke="#1D4A35"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                  )}

                  {/* Tomato Red T-Shirt */}
                  <path
                    d="M 46 35 L 67 35 L 71 44 L 66 46 L 66 57 L 47 57 L 47 46 L 42 44 Z"
                    fill="#F2462E"
                    stroke="#1D4A35"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  <path d="M 51 48 Q 56 50 62 49" stroke="#1D4A35" strokeWidth="1.4" strokeLinecap="round" />

                  {/* Head & Curly Hair */}
                  <circle
                    cx="56.5"
                    cy="24"
                    r="7.8"
                    fill="#FAF5EB"
                    stroke="#1D4A35"
                    strokeWidth="2.2"
                  />
                  <path
                    d="M 48.5 24 C 47 18, 51 13, 57 13 C 62 13, 65 17, 64 21 C 61 19, 57 19, 53 21 C 51 22, 50 24, 48.5 24 Z"
                    fill="#1D4A35"
                    stroke="#1D4A35"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                  <circle cx="54.5" cy="24" r="1" fill="#1D4A35" />
                  <circle cx="59" cy="24" r="1" fill="#1D4A35" />
                  <path d="M 54.5 27.5 Q 57 29.5 59.5 27.5" stroke="#1D4A35" strokeWidth="1.5" strokeLinecap="round" />
                </g>
              )}
            </g>
          </svg>
        </div>

        <style jsx>{`
          @keyframes surferCrouchBob {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-3px); }
          }
          @keyframes surferStandBreathe {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-1.8px); }
          }
          @keyframes surferWave {
            0%, 100% { transform: rotate(-16deg); }
            50% { transform: rotate(22deg); }
          }
          @keyframes foamPulse {
            0%, 100% { opacity: 0.95; transform: translateX(0px) scale(1); }
            50% { opacity: 0.65; transform: translateX(-2px) scale(0.96); }
          }
          .surfer-crouch {
            animation: surferCrouchBob 0.55s ease-in-out infinite;
          }
          .surfer-stand {
            animation: surferStandBreathe 1.8s ease-in-out infinite;
          }
          .surfer-wave-arm {
            animation: surferWave 0.45s ease-in-out infinite;
          }
          .surfer-foam {
            transform-origin: 24px 86px;
            animation: foamPulse 0.35s ease-in-out infinite;
          }
        `}</style>
      </div>
    );
  }
);

RibbonSurfer.displayName = "RibbonSurfer";
