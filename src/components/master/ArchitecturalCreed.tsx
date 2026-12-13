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
  const ribbonPathRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion || !sectionRef.current) return;

    gsap.registerPlugin(ScrollTrigger);
    const scrollerEl = document.getElementById("app-scroller") || window;

    const ctx = gsap.context(() => {
      const isDesktop = window.innerWidth >= 768;

      // 1. Continuous Sweeping Thick 2D Trim-Path SVG Ribbon (All viewports: mobile + desktop)
      [ribbonPathRef.current].forEach((pathEl) => {
        if (!pathEl || !sectionRef.current) return;
        const len = pathEl.getTotalLength();
        gsap.set(pathEl, {
          strokeDasharray: len,
          strokeDashoffset: len,
        });
        gsap.to(pathEl, {
          strokeDashoffset: 0,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            scroller: scrollerEl,
            start: "top 90%",
            end: "bottom 92%",
            scrub: 0.35,
          },
        });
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

      // 3. Editorial Pillars + Springy Tilted Floating Pills
      const items = gridRef.current?.querySelectorAll(".creed-stream-item");
      items?.forEach((item, idx) => {
        const isEven = idx % 2 === 0;
        const content = item.querySelector(".creed-stream-content");
        const pills = item.querySelectorAll(".creed-pill");
        const nodeDot = item.querySelector(".creed-node-dot");

        if (content) {
          gsap.fromTo(
            content,
            { y: 36, x: isDesktop ? (isEven ? -24 : 24) : 0, opacity: 0 },
            {
              y: 0,
              x: 0,
              opacity: 1,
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

        if (pills && pills.length > 0) {
          gsap.fromTo(
            pills,
            { scale: 0.78, y: 18, opacity: 0 },
            {
              scale: 1,
              y: 0,
              opacity: 1,
              stagger: 0.07,
              duration: 0.65,
              delay: 0.12,
              ease: "back.out(1.6)",
              scrollTrigger: {
                trigger: item,
                scroller: scrollerEl,
                start: "top 85%",
                once: true,
              },
            }
          );
        }

        if (nodeDot) {
          gsap.fromTo(
            nodeDot,
            { scale: 0, opacity: 0 },
            {
              scale: 1,
              opacity: 1,
              duration: 0.5,
              ease: "back.out(2)",
              scrollTrigger: {
                trigger: item,
                scroller: scrollerEl,
                start: "top 75%",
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
    <div id="monument-creed" className="relative w-full z-25 overflow-visible">
      {/* ========================================================================= */}
      {/* UNIFIED MOBILE & DESKTOP: FLOWING 2D RIBBON EDITORIAL STREAM              */}
      {/* Oat Milk Base (#EEE5D4) + Forest Green Ribbon (#1D4A35) + Tomato (#F2462E) */}
      {/* ========================================================================= */}
      <div
        ref={sectionRef}
        className="relative w-full bg-[#EEE5D4] text-[#1D4A35] border-t border-[#1D4A35]/15 overflow-hidden"
      >
        {/* Full-Height Sweeping 2D Ribbon (Mobile: right-margin track so copy stays 100% readable; Desktop: centered S-curve) */}
        <svg
          className="block absolute right-[-80px] sm:right-[-40px] lg:right-auto lg:left-1/2 lg:-translate-x-1/2 inset-y-0 h-full w-[220px] sm:w-[320px] lg:w-[640px] pointer-events-none z-0 overflow-visible opacity-90 lg:opacity-100"
          viewBox="0 0 640 1600"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            ref={ribbonPathRef}
            d="M 610 -20 C 630 160, 560 330, 320 500 C 120 650, 120 860, 320 1010 C 520 1160, 480 1380, 320 1620"
            stroke="#1D4A35"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <section
          ref={stageRef}
          className="relative z-10 w-full py-24 sm:py-28 lg:py-36 px-5 sm:px-8 md:px-16 lg:px-24"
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
                <span className="text-[11px] sm:text-xs font-mono font-semibold text-[#1D4A35]/70 uppercase tracking-widest">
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
                  const pillAngles = ["-rotate-2", "rotate-2", "-rotate-1", "rotate-1"];

                  return (
                    <div
                      key={idx}
                      className={`creed-stream-item relative flex flex-col lg:flex-row items-start lg:items-center ${
                        isLeft ? "lg:justify-start" : "lg:justify-end"
                      }`}
                    >
                      {/* Borderless Editorial Pillar Content */}
                      <div
                        className={`creed-stream-content group w-full pr-12 sm:pr-16 lg:w-[42%] ${
                          isLeft ? "lg:pr-8 lg:pl-0 text-left" : "lg:pl-8 lg:pr-0 text-left"
                        }`}
                      >
                        {/* Top Tag + Oversized Tomato Red Numeral */}
                        <div className="flex items-baseline justify-between gap-4 mb-4">
                          <span
                            className="font-helvetica font-bold text-6xl lg:text-7xl leading-none text-[#F2462E] transition-transform duration-500 select-none group-hover:scale-105"
                          >
                            {item.num}
                          </span>

                          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1D4A35] text-[#EEE5D4]">
                            <Icon size={13} className="text-[#F2462E]" />
                            <span className="text-[10px] font-sans font-extrabold uppercase tracking-[0.18em]">
                              {item.tag}
                            </span>
                          </div>
                        </div>

                        {/* Title & Role */}
                        <h4
                          className="font-sans font-black text-2xl lg:text-3xl text-[#1D4A35] mb-2 leading-tight group-hover:text-[#F2462E] transition-colors"
                          style={{
                            WebkitTextStroke: "8px #EEE5D4",
                            paintOrder: "stroke fill",
                          }}
                        >
                          {item.title}
                        </h4>
                        <div
                          className="text-xs lg:text-[13px] font-mono font-bold text-[#1D4A35]/85 mb-4 tracking-wide"
                          style={{
                            WebkitTextStroke: "3px #EEE5D4",
                            paintOrder: "stroke fill",
                          }}
                        >
                          {item.role}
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

                        {/* Two26-Inspired Tilted Floating Pills + Status */}
                        <div className="flex flex-wrap items-center gap-2.5">
                          {item.chips.map((chip, cIdx) => (
                            <motion.span
                              key={cIdx}
                              whileHover={{ scale: 1.07, rotate: 0 }}
                              className={`creed-pill inline-block px-3.5 py-1.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-[#FAF5EB] border border-[#1D4A35]/20 text-[#1D4A35] shadow-[0_6px_16px_rgba(29,74,53,0.10)] cursor-default transition-colors hover:bg-[#1D4A35] hover:text-[#EEE5D4] ${
                                pillAngles[(idx + cIdx) % pillAngles.length]
                              }`}
                            >
                              {chip}
                            </motion.span>
                          ))}
                          <motion.span
                            whileHover={{ scale: 1.07, rotate: 0 }}
                            className="creed-pill inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-[#1D4A35] text-[#EEE5D4] rotate-1 cursor-default shadow-[0_6px_16px_rgba(29,74,53,0.20)]"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-[#F2462E]" />
                            {item.status}
                          </motion.span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer Telemetry */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono font-semibold text-[#1D4A35]/70 mt-16 sm:mt-24 pt-6 border-t border-[#1D4A35]/20">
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
