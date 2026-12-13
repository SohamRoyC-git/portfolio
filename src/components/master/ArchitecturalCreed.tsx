"use client";

import React, { memo, useRef, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";
import { motion } from "framer-motion";
import { GraduationCap, Trophy, Cpu, Award } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

interface FoundationPillar {
  num: string;
  tag: string;
  title: string;
  role: string;
  desc: string;
  status: string;
  icon: React.ElementType;
  chips: string[];
}

export const ArchitecturalCreed: React.FC = memo(() => {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const headerLineRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const ribbonSvgRef = useRef<SVGSVGElement | null>(null);
  const ribbonPathRef = useRef<SVGPathElement | null>(null);
  const ribbonMaskPathRef = useRef<SVGPathElement | null>(null);
  const textPathRef = useRef<SVGTextPathElement | null>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion || !sectionRef.current) return;

    gsap.registerPlugin(ScrollTrigger);
    const scrollerEl = document.getElementById("app-scroller") || window;

    const ctx = gsap.context(() => {
      const isDesktop = window.innerWidth >= 768;

      // 1. Continuous Sweeping Thick 2D Trim-Path SVG Ribbon + Masked Text-on-Path Reveal
      [ribbonPathRef.current].forEach((pathEl) => {
        if (!pathEl || !sectionRef.current) return;
        const len = pathEl.getTotalLength();
        const targets = ribbonMaskPathRef.current ? [pathEl, ribbonMaskPathRef.current] : [pathEl];
        gsap.set(targets, {
          strokeDasharray: len,
          strokeDashoffset: len,
        });
        const getDrawVh = () => {
          const h = sectionRef.current?.offsetHeight || 2000;
          const vh = Math.max(1, window.innerHeight);
          return Math.max(0.8, (h - vh * 0.45) / vh);
        };
        const drawDur = getDrawVh();
        const creedTl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            scroller: scrollerEl,
            start: "top top",
            end: () => `+=${Math.round(window.innerHeight * (1.5 + getDrawVh()))}`,
            scrub: 0.2,
            invalidateOnRefresh: true,
          },
        });
        // Wait while Portal 1 (150vh) finishes opening over pinned 0px Creed before drawing ribbon
        creedTl.to({}, { duration: 1.5 }, 0);
        creedTl.to(
          targets,
          {
            strokeDashoffset: 0,
            duration: drawDur,
            ease: "none",
          },
          1.5
        );
        if (textPathRef.current) {
          creedTl.fromTo(
            textPathRef.current,
            { attr: { startOffset: "4%" } },
            {
              attr: { startOffset: "52%" },
              duration: drawDur,
              ease: "none",
            },
            1.5
          );
        }
      });

      // 2. Editorial Header & Trim-Path Hairline Reveal
      if (headerRef.current) {
        gsap.fromTo(
          headerRef.current,
          { y: 36, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: {
              trigger: headerRef.current,
              scroller: scrollerEl,
              start: "top 85%",
              once: true,
            },
          }
        );
      }

      if (headerLineRef.current && headerRef.current) {
        gsap.fromTo(
          headerLineRef.current,
          { scaleX: 0, transformOrigin: "left center" },
          {
            scaleX: 1,
            duration: 1.1,
            ease: "power3.out",
            scrollTrigger: {
              trigger: headerRef.current,
              scroller: scrollerEl,
              start: "top 85%",
              once: true,
            },
          }
        );
      }

      // 3. Editorial Pillars: Hairline Rule Sweep + Masked Line-Up Reveals + Flat Chip Stagger
      const items = gridRef.current?.querySelectorAll(".creed-stream-item");
      items?.forEach((item, idx) => {
        const isEven = idx % 2 === 0;
        const content = item.querySelector(".creed-stream-content");
        const rule = item.querySelector(".creed-rule");
        const maskLines = item.querySelectorAll(".creed-mask-line");
        const pills = item.querySelectorAll(".creed-pill");

        if (rule) {
          gsap.fromTo(
            rule,
            { scaleX: 0, transformOrigin: "left center" },
            {
              scaleX: 1,
              duration: 0.85,
              ease: "power3.out",
              scrollTrigger: {
                trigger: item,
                scroller: scrollerEl,
                start: "top 85%",
                once: true,
              },
            }
          );
        }

        if (content) {
          gsap.fromTo(
            content,
            { y: 28, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.75,
              ease: "power3.out",
              scrollTrigger: {
                trigger: item,
                scroller: scrollerEl,
                start: "top 86%",
                once: true,
              },
            }
          );
        }

        const numeral = item.querySelector(".creed-numeral");
        if (numeral) {
          gsap.fromTo(
            numeral,
            { y: 20, scale: 0.92, opacity: 0 },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.7,
              ease: "power3.out",
              scrollTrigger: {
                trigger: item,
                scroller: scrollerEl,
                start: "top 86%",
                once: true,
              },
            }
          );
        }

        if (maskLines && maskLines.length > 0) {
          gsap.fromTo(
            maskLines,
            { yPercent: 105 },
            {
              yPercent: 0,
              stagger: 0.08,
              duration: 0.75,
              ease: "power3.out",
              scrollTrigger: {
                trigger: item,
                scroller: scrollerEl,
                start: "top 85%",
                once: true,
              },
            }
          );
        }

        if (pills && pills.length > 0) {
          gsap.fromTo(
            pills,
            { y: 12, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              stagger: 0.05,
              duration: 0.5,
              delay: 0.14,
              ease: "power2.out",
              scrollTrigger: {
                trigger: item,
                scroller: scrollerEl,
                start: "top 85%",
                once: true,
              },
            }
          );
        }
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const pillars: FoundationPillar[] = [
    {
      num: "01",
      tag: "ACADEMIC CORE",
      title: "Netaji Subhash Engineering College",
      role: "B.Tech in Artificial Intelligence & Machine Learning (2024–2028)",
      desc: "Specialized in predictive neural architectures, high-throughput systems, computational algebra, and algorithmic optimization.",
      status: "CURRENT CANDIDATE",
      icon: GraduationCap,
      chips: ["NEURAL ARCHITECTURES", "COMPUTATIONAL ALGEBRA", "HIGH-THROUGHPUT"],
    },
    {
      num: "02",
      tag: "EUROPEAN OPS",
      title: "Latvian Cricket Federation",
      role: "National Sports Governing Body Digital Ecosystem",
      desc: "Modernized national sports governing digital infrastructure, automated live tournament telemetry, and EU regulatory compliance systems across Riga & European circuits.",
      status: "PRODUCTION SYSTEM",
      icon: Trophy,
      chips: ["EU COMPLIANCE", "LIVE TELEMETRY", "RIGA CIRCUIT"],
    },
    {
      num: "03",
      tag: "< 5MS ENGINE",
      title: "278-Key In-Memory Localization Engine",
      role: "Zero-API Sub-Millisecond Bilingual Translation",
      desc: "Zero-API in-memory localization dictionary eliminating roundtrip latency for international B2B agricultural commodity trade channels between EU and CIS.",
      status: "PROPRIETARY CORE",
      icon: Cpu,
      chips: ["ZERO-API", "SUB-MILLISECOND", "EU-CIS TRADE"],
    },
    {
      num: "04",
      tag: "DISTINCTION",
      title: "The Heritage School",
      role: "ISC Class XII (82.75%) · ICSE (89.4%)",
      desc: "Distinction in Computer Science & Mathematics. Rigorous foundations in pure algorithmic logic, object-oriented design, and discrete mathematics.",
      status: "ALUMNI DISTINCTION",
      icon: Award,
      chips: ["ALGORITHMIC LOGIC", "DISCRETE MATH", "OOP ARCHITECTURE"],
    },
  ];

  return (
    <div id="monument-creed" className="relative w-full z-25 overflow-x-clip">
      {/* ========================================================================= */}
      {/* UNIFIED MOBILE & DESKTOP: FLOWING 2D RIBBON EDITORIAL STREAM              */}
      {/* Oat Milk Base (#EEE5D4) + Forest Green Ribbon (#1D4A35) + Tomato (#F2462E) */}
      {/* ========================================================================= */}
      <div
        ref={sectionRef}
        className="relative w-full bg-[#EEE5D4] text-[#1D4A35] overflow-hidden"
      >
        {/* Full-Height Two26-Inspired Sweeping Cursive Loop Ribbon with Text-on-Path */}
        <svg
          ref={ribbonSvgRef}
          className="block absolute right-[-90px] sm:right-[-40px] lg:right-auto lg:left-1/2 lg:-translate-x-1/2 inset-y-0 h-full w-[260px] sm:w-[380px] lg:w-[820px] pointer-events-none z-[5] overflow-visible opacity-90 lg:opacity-100"
          viewBox="0 0 820 1600"
          preserveAspectRatio="none"
          fill="none"
        >
          <defs>
            <mask id="creed-ribbon-mask" maskUnits="userSpaceOnUse">
              <path
                ref={ribbonMaskPathRef}
                d="M 760 -30 C 780 180, 560 280, 390 360 C 160 460, 120 260, 320 250 C 560 238, 660 540, 260 720 C 40 820, 60 1050, 410 1120 C 680 1174, 710 960, 510 970 C 310 980, 240 1320, 440 1630"
                stroke="#FFFFFF"
                strokeWidth="36"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </mask>
          </defs>
          <path
            id="creed-ribbon-path"
            ref={ribbonPathRef}
            d="M 760 -30 C 780 180, 560 280, 390 360 C 160 460, 120 260, 320 250 C 560 238, 660 540, 260 720 C 40 820, 60 1050, 410 1120 C 680 1174, 710 960, 510 970 C 310 980, 240 1320, 440 1630"
            stroke="#1D4A35"
            strokeWidth="34"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            mask="url(#creed-ribbon-mask)"
            fill="#FAF5EB"
            fontSize="13"
            fontWeight="700"
            letterSpacing="3.5"
            style={{ fontFamily: "var(--font-space-mono), monospace" }}
            dy="4.5"
          >
            <textPath ref={textPathRef} href="#creed-ribbon-path" startOffset="6%">
              ENGINEERED TO ENDURE  •  BUILT FOR SCALE  •  DESIGNED WITH INTENT  •  CRAFTED IN CODE  •
            </textPath>
          </text>
        </svg>

        <section
          ref={stageRef}
          className="relative z-10 w-full pt-28 pb-20 sm:py-28 lg:py-36 px-5 sm:px-8 md:px-16 lg:px-24"
        >
          <div
            ref={containerRef}
            className="relative w-full max-w-6xl mx-auto"
          >
            {/* Header Block */}
            <div ref={headerRef} className="mb-14 sm:mb-20 lg:mb-28">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] font-sans font-bold uppercase tracking-[0.20em] sm:tracking-[0.26em] text-[#1D4A35]/75 mb-4">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#F2462E]" />
                  ACADEMIC &amp; TECHNICAL FOUNDATIONS
                </span>
                <span className="text-[#F2462E] font-extrabold">04 MONOLITHIC PILLARS</span>
              </div>
              <div
                ref={headerLineRef}
                className="w-full h-[1.5px] bg-[#1D4A35]/20 mb-6 sm:mb-7"
              />
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <h3
                  className="font-sans font-black text-3xl sm:text-4xl lg:text-5xl uppercase tracking-tight text-[#1D4A35] leading-[1.05]"
                  style={{
                    WebkitTextStroke: "6px #EEE5D4",
                    paintOrder: "stroke fill",
                  }}
                >
                  Architectural <span className="text-[#F2462E]">Credentials</span>
                  <br />
                  &amp; Specializations
                </h3>
                <span className="text-[11px] sm:text-xs font-sans font-semibold text-[#1D4A35]/70 uppercase tracking-[0.20em]">
                  VERIFIED ENGINEERING TRACK · 2026
                </span>
              </div>
            </div>

            {/* Alternating Editorial Stream */}
            <div ref={gridRef} className="relative">
              {/* 4 Alternating Editorial Pillars */}
              <div className="relative z-10 flex flex-col gap-24 sm:gap-28 lg:gap-32">
                {pillars.map((item, idx) => {
                  const Icon = item.icon;
                  const isLeft = idx % 2 === 0;
                  return (
                    <div
                      key={idx}
                      className={`creed-stream-item relative flex flex-col lg:flex-row items-start lg:items-center ${
                        isLeft ? "lg:justify-start" : "lg:justify-end"
                      }`}
                    >
                      {/* Borderless Editorial Pillar Content (Swiss Grid Lock) */}
                      <div
                        className={`creed-stream-content group w-full pr-12 sm:pr-16 lg:w-[42%] ${
                          isLeft ? "lg:pr-8 lg:pl-0 text-left" : "lg:pl-8 lg:pr-0 text-left"
                        }`}
                      >
                        {/* Hairline Top Rule Sweep */}
                        <div className="creed-rule w-full h-[1px] bg-[#1D4A35]/20 mb-5" />

                        {/* Top Row: Scrub-Floating Tomato Red Numeral + Inline Monolinear Badge */}
                        <div className="flex items-center gap-3.5 mb-4">
                          <span
                            className="creed-numeral inline-block font-sans font-black tabular-nums tracking-tighter text-5xl sm:text-6xl leading-none text-[#F2462E] select-none will-change-transform"
                          >
                            {item.num}
                          </span>

                          <div className="inline-flex items-center gap-2 h-7 px-3 rounded-md bg-[#1D4A35] text-[#EEE5D4]">
                            <Icon size={13} className="text-[#F2462E] shrink-0" />
                            <span className="text-[10px] font-sans font-bold uppercase tracking-[0.16em] leading-none">
                              {item.tag}
                            </span>
                          </div>
                        </div>

                        {/* Masked Line-Up Reveal: Title & Role */}
                        <div className="overflow-hidden mb-2">
                          <h4
                            className="creed-mask-line font-sans font-black text-2xl lg:text-3xl text-[#1D4A35] leading-tight group-hover:text-[#F2462E] transition-colors"
                            style={{
                              WebkitTextStroke: "8px #EEE5D4",
                              paintOrder: "stroke fill",
                            }}
                          >
                            {item.title}
                          </h4>
                        </div>
                        <div className="overflow-hidden mb-4">
                          <div
                            className="creed-mask-line text-xs lg:text-[13px] font-sans font-semibold text-[#1D4A35]/80 tracking-wide"
                            style={{
                              WebkitTextStroke: "3px #EEE5D4",
                              paintOrder: "stroke fill",
                            }}
                          >
                            {item.role}
                          </div>
                        </div>

                        {/* Narrative */}
                        <p
                          className="font-sans font-medium text-sm lg:text-[15px] text-[#1D4A35]/90 leading-relaxed mb-6"
                          style={{
                            WebkitTextStroke: "3.5px #EEE5D4",
                            paintOrder: "stroke fill",
                          }}
                        >
                          {item.desc}
                        </p>

                        {/* Flat Aligned Grid Chips + Left-to-Right Swipe Hover */}
                        <div className="flex flex-wrap items-center gap-2">
                          {item.chips.map((chip, cIdx) => (
                            <motion.span
                              key={cIdx}
                              whileHover={{ y: -1 }}
                              className="creed-pill relative overflow-hidden inline-flex items-center h-7 px-3 rounded-md text-[10px] font-sans font-bold uppercase tracking-[0.12em] bg-[#FAF5EB] border border-[#1D4A35]/20 text-[#1D4A35] cursor-default group/chip"
                            >
                              <span className="absolute inset-0 bg-[#1D4A35] origin-left scale-x-0 group-hover/chip:scale-x-100 transition-transform duration-300 ease-out" />
                              <span className="relative z-10 group-hover/chip:text-[#EEE5D4] transition-colors duration-200">
                                {chip}
                              </span>
                            </motion.span>
                          ))}
                          <span className="creed-pill inline-flex items-center gap-1.5 h-7 px-3 rounded-md text-[10px] font-sans font-bold uppercase tracking-[0.12em] bg-[#1D4A35] text-[#EEE5D4] cursor-default">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#F2462E] animate-pulse" />
                            {item.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer Telemetry */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] sm:text-[11px] font-sans font-semibold tracking-[0.16em] text-[#1D4A35]/70 mt-16 sm:mt-24 pt-6 border-t border-[#1D4A35]/20">
              <span>DISCIPLINE: ARTIFICIAL INTELLIGENCE · HIGH-THROUGHPUT SYSTEMS</span>
              <span>KOLKATA · LATVIA · GLOBAL EDGE</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
});

ArchitecturalCreed.displayName = "ArchitecturalCreed";
