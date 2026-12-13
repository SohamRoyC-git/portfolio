"use client";

import React, { memo, useState, useRef, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  ExternalLink,
  Code2,
  Cpu,
  Layers,
  Globe,
  Search,
} from "lucide-react";
import { TechIcons } from "./TechIcons";
import { Magnetic } from "./Magnetic";

interface TechItem {
  id: string;
  name: string;
  category: "frontend" | "languages" | "aiml" | "performance" | "systems";
  categoryLabel: string;
  icon: keyof typeof TechIcons;
  level: "Architectural" | "Production Ready" | "Core Competency" | "Foundational";
  role: string;
  description: string;
  projectHighlight: string;
  metrics: string;
}

const TECH_ITEMS: TechItem[] = [
  // Column 1 Stack
  {
    id: "nextjs",
    name: "Next.js 16",
    category: "frontend",
    categoryLabel: "Frontend Architecture",
    icon: "nextjs",
    level: "Architectural",
    role: "App Router Full-Stack Framework",
    description: "Server/Client component orchestration, hybrid rendering, static prerendering, and edge deployment.",
    projectHighlight: "Spatial Developer Portfolio & Next-Gen Web Portals",
    metrics: "Turbopack / Webpack build optimization",
  },
  {
    id: "typescript",
    name: "TypeScript",
    category: "languages",
    categoryLabel: "Core Languages",
    icon: "typescript",
    level: "Production Ready",
    role: "Type-Safe System Contracts",
    description: "Strict compile-time verification, utility types, and generic interfaces across application modules.",
    projectHighlight: "End-to-End Type Safety in React Architectures",
    metrics: "100% strict type checking with zero runtime overhead",
  },
  {
    id: "python",
    name: "Python",
    category: "languages",
    categoryLabel: "AI & Scripting",
    icon: "python",
    level: "Core Competency",
    role: "AI/ML Pipelines & Automation",
    description: "Data preprocessing, algorithm foundations, neural network modeling, and automation scripts.",
    projectHighlight: "Academic AI/ML Systems & Scripting Automation",
    metrics: "Algorithmic data pipelines",
  },
  {
    id: "tailwind",
    name: "Tailwind CSS v4",
    category: "frontend",
    categoryLabel: "Design Tokens",
    icon: "tailwind",
    level: "Architectural",
    role: "Utility & Design Token Engine",
    description: "High-performance CSS compilation, fluid typography scales, and custom Italian Sand theme tokens.",
    projectHighlight: "Custom Editorial & Obsidian Design Systems",
    metrics: "Sub-10kb critical CSS footprint",
  },
  {
    id: "docker",
    name: "Docker",
    category: "systems",
    categoryLabel: "DevOps & Containers",
    icon: "docker",
    level: "Core Competency",
    role: "Containerized Workflows",
    description: "Isolated environments, repeatable image builds, and multi-stage container pipelines.",
    projectHighlight: "Modern Development Containerisation",
    metrics: "Consistent reproducible environments",
  },

  // Column 2 Stack
  {
    id: "react",
    name: "React 19",
    category: "frontend",
    categoryLabel: "Frontend Architecture",
    icon: "react",
    level: "Architectural",
    role: "Concurrent UI Runtime",
    description: "Fine-grained reactive state hooks (useCallback, useRef), concurrent rendering, and memoized trees.",
    projectHighlight: "Client-Side Multilingual Engine & Spatial UI",
    metrics: "Zero unnecessary re-renders",
  },
  {
    id: "javascript",
    name: "JavaScript (ES6+)",
    category: "languages",
    categoryLabel: "Core Languages",
    icon: "javascript",
    level: "Architectural",
    role: "Asynchronous Web Runtime",
    description: "Event-driven asynchronous DOM manipulation, custom event buses, and client-side dictionary stores.",
    projectHighlight: "IziEat Custom Localisation Engine (200+ keys)",
    metrics: "Zero-dependency client execution",
  },
  {
    id: "gsap",
    name: "GSAP 3.15",
    category: "frontend",
    categoryLabel: "Kinetic Animation",
    icon: "gsap",
    level: "Architectural",
    role: "Kinetic ScrollTrigger Engine",
    description: "Pinned stages, scrubbed timelines, curtain reveals, and responsive matchMedia animations.",
    projectHighlight: "Forge Automotive Spatial Storytelling & Domes",
    metrics: "60fps buttery GPU acceleration",
  },
  {
    id: "aws",
    name: "AWS Cloud",
    category: "systems",
    categoryLabel: "Cloud Infrastructure",
    icon: "aws",
    level: "Foundational",
    role: "Cloud Services & Storage",
    description: "S3 storage buckets, edge distribution, cloud hosting, and serverless compute primitives.",
    projectHighlight: "Cloud Asset Hosting & Deployment",
    metrics: "High availability & edge delivery",
  },
  {
    id: "i18n",
    name: "Client i18n",
    category: "systems",
    categoryLabel: "Systems & Operations",
    icon: "i18n",
    level: "Architectural",
    role: "Zero-Dependency Localisation",
    description: "Custom dictionary with 200+ structured translation keys across languages without external API lag.",
    projectHighlight: "IziEat Agricultural Export Business",
    metrics: "200+ structured keys, 0 external API lag",
  },

  // Column 3 Stack
  {
    id: "framer",
    name: "Framer Motion",
    category: "frontend",
    categoryLabel: "Frontend Architecture",
    icon: "framer",
    level: "Production Ready",
    role: "Spring Physics & Modals",
    description: "Curtain unmasking reveals, spring physics animations, layout transitions, and staggered kinetic typography.",
    projectHighlight: "Forge Navigation Drawer & 3D Card Physics",
    metrics: "Physical spring easing transitions",
  },
  {
    id: "cpp",
    name: "C++",
    category: "languages",
    categoryLabel: "Core Languages",
    icon: "cpp",
    level: "Foundational",
    role: "Data Structures & OOP",
    description: "Core algorithms, data structures, object-oriented concepts, and computational foundations.",
    projectHighlight: "NSEC Computer Science Fundamentals",
    metrics: "Low-level computational efficiency",
  },
  {
    id: "threejs",
    name: "Three.js",
    category: "frontend",
    categoryLabel: "3D Spatial Web",
    icon: "threejs",
    level: "Core Competency",
    role: "WebGL 3D Scenes",
    description: "WebGL 3D rendering, camera perspective control, procedural meshes, and lighting effects for spatial depth.",
    projectHighlight: "Interactive 3D Viewport Experiences",
    metrics: "Direct WebGL rendering pipeline",
  },
  {
    id: "git",
    name: "Git & GitHub",
    category: "systems",
    categoryLabel: "Systems & Operations",
    icon: "git",
    level: "Production Ready",
    role: "Version Control & CI/CD",
    description: "Branching strategies, CI/CD automated deployments, release tagging, and collaborative workflow management.",
    projectHighlight: "Multi-branch deployment pipelines & GitHub Actions",
    metrics: "Zero merge conflicts in production",
  },
  {
    id: "aiml",
    name: "Machine Learning",
    category: "aiml",
    categoryLabel: "AI / ML Foundations",
    icon: "aiml",
    level: "Core Competency",
    role: "Predictive Models & Neural Nets",
    description: "Supervised and unsupervised learning, regression, classification, clustering, and neural concepts.",
    projectHighlight: "B.Tech CSE (AI & ML) Curriculum",
    metrics: "Mathematical foundations & model validation",
  },

  // Column 4 Stack
  {
    id: "html5",
    name: "HTML5",
    category: "languages",
    categoryLabel: "Core Languages",
    icon: "html5",
    level: "Architectural",
    role: "Semantic Web Structure",
    description: "Accessible ARIA markup, semantic layout architecture, and DOM hierarchy integrity.",
    projectHighlight: "Client Portals & Responsive Mobile Experiences",
    metrics: "100% WCAG semantic compliance",
  },
  {
    id: "css3",
    name: "CSS3 / Modern CSS",
    category: "languages",
    categoryLabel: "Core Languages",
    icon: "css3",
    level: "Architectural",
    role: "Cascading Style Sheets",
    description: "CSS custom properties, modern flexbox/grid layout engines, and hardware-accelerated animations.",
    projectHighlight: "Cross-browser fluid layouts",
    metrics: "High-performance CSS rendering",
  },
  {
    id: "node",
    name: "Node.js",
    category: "systems",
    categoryLabel: "Backend & Tooling",
    icon: "node",
    level: "Production Ready",
    role: "JavaScript Server Runtime",
    description: "Server-side scripts, build orchestration, PostCSS transforms, and tooling automation.",
    projectHighlight: "Full-Stack Web Deployments & CLI Tooling",
    metrics: "Asynchronous non-blocking I/O",
  },
  {
    id: "seo",
    name: "Technical SEO",
    category: "performance",
    categoryLabel: "Performance & SEO",
    icon: "seo",
    level: "Production Ready",
    role: "Organic Crawl & Discovery",
    description: "Automated XML sitemaps, robots.txt directives, OpenGraph meta tags, and Google Search Console indexing.",
    projectHighlight: "International Client Discoverability",
    metrics: "Zero crawl errors in Search Console",
  },
];

// Split into 4 columns for the alternating vertical marquee
const COLUMN_1 = [TECH_ITEMS[0], TECH_ITEMS[1], TECH_ITEMS[2], TECH_ITEMS[3], TECH_ITEMS[4]];
const COLUMN_2 = [TECH_ITEMS[5], TECH_ITEMS[6], TECH_ITEMS[7], TECH_ITEMS[8], TECH_ITEMS[9]];
const COLUMN_3 = [TECH_ITEMS[10], TECH_ITEMS[11], TECH_ITEMS[12], TECH_ITEMS[13], TECH_ITEMS[14]];
const COLUMN_4 = [TECH_ITEMS[15], TECH_ITEMS[16], TECH_ITEMS[17], TECH_ITEMS[18], TECH_ITEMS[0]];

export const ArchitecturalMatrix: React.FC = memo(() => {
  const [isExplorationMode, setIsExplorationMode] = useState(false);
  const [selectedTech, setSelectedTech] = useState<TechItem>(TECH_ITEMS[0]);
  const [activeMarqueeId, setActiveMarqueeId] = useState<string | null>(null);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>("all");
  const [searchFilter, setSearchFilter] = useState<string>("");

  const sectionRef = useRef<HTMLElement | null>(null);
  const ribbonSvgRef = useRef<SVGSVGElement | null>(null);
  const sidewaysRibbonRef = useRef<SVGPathElement | null>(null);
  const sidewaysMaskPathRef = useRef<SVGPathElement | null>(null);
  const textPathRef = useRef<SVGTextPathElement | null>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion || !sectionRef.current || !sidewaysRibbonRef.current) return;

    gsap.registerPlugin(ScrollTrigger);
    const scrollerEl = document.getElementById("app-scroller") || window;
    const ctx = gsap.context(() => {
      const pathEl = sidewaysRibbonRef.current;
      if (!pathEl || !sectionRef.current) return;
      const len = pathEl.getTotalLength();
      const targets = sidewaysMaskPathRef.current ? [pathEl, sidewaysMaskPathRef.current] : [pathEl];
      gsap.set(targets, {
        strokeDasharray: len,
        strokeDashoffset: len,
      });
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          scroller: scrollerEl,
          start: "top top",
          end: () => `+=${Math.round(window.innerHeight * 2.6)}`,
          scrub: 0.9,
          invalidateOnRefresh: true,
        },
      });
      // 0 -> 1.5 (150vh): Wait while Portal 3 spiral finishes opening over pinned 0px Tech Stack
      tl.to({}, { duration: 1.5 }, 0);
      // 1.5 -> 2.6 (110vh): Draw ribbon 0% -> 100% while Tech Stack stays pinned before Portal 4 starts
      tl.to(
        targets,
        {
          strokeDashoffset: 0,
          duration: 1.1,
          ease: "none",
        },
        1.5
      );
      if (textPathRef.current) {
        tl.fromTo(
          textPathRef.current,
          { attr: { startOffset: "4%" } },
          {
            attr: { startOffset: "48%" },
            duration: 1.1,
            ease: "none",
          },
          1.5
        );
      }

      const matrixRule = sectionRef.current.querySelector(".matrix-rule");
      if (matrixRule) {
        gsap.fromTo(
          matrixRule,
          { scaleX: 0, transformOrigin: "left center" },
          {
            scaleX: 1,
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: {
              trigger: sectionRef.current,
              scroller: scrollerEl,
              start: "top 82%",
              once: true,
            },
          }
        );
      }

      const matrixMask = sectionRef.current.querySelector(".matrix-mask-line");
      if (matrixMask) {
        gsap.fromTo(
          matrixMask,
          { yPercent: 105 },
          {
            yPercent: 0,
            duration: 0.85,
            ease: "power3.out",
            scrollTrigger: {
              trigger: sectionRef.current,
              scroller: scrollerEl,
              start: "top 82%",
              once: true,
            },
          }
        );
      }

      const marqueeStage = sectionRef.current.querySelector(".matrix-marquee-stage");
      if (marqueeStage) {
        gsap.fromTo(
          marqueeStage,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: "power3.out",
            scrollTrigger: {
              trigger: sectionRef.current,
              scroller: scrollerEl,
              start: "top 82%",
              once: true,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const handleMarqueeSelect = (item: TechItem) => {
    setActiveMarqueeId((prev) => (prev === item.id ? null : item.id));
    setSelectedTech(item);
  };

  const categories = [
    { id: "all", label: "ALL TECHNOLOGIES" },
    { id: "frontend", label: "FRONTEND & 3D" },
    { id: "languages", label: "LANGUAGES" },
    { id: "aiml", label: "AI / ML" },
    { id: "systems", label: "SYSTEMS & CLOUD" },
    { id: "performance", label: "PERFORMANCE & SEO" },
  ];

  const filteredExploreItems = TECH_ITEMS.filter((item) => {
    const matchesCategory = activeCategoryFilter === "all" || item.category === activeCategoryFilter;
    const matchesSearch =
      item.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      item.role.toLowerCase().includes(searchFilter.toLowerCase()) ||
      item.description.toLowerCase().includes(searchFilter.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <section
      id="monument-matrix"
      ref={sectionRef}
      className="relative w-full z-30 min-h-[100svh] flex flex-col justify-center pt-28 pb-20 sm:py-28 md:py-32 px-5 sm:px-8 md:px-12 lg:px-16 bg-[#EEE5D4] text-[#1D4A35] select-none overflow-hidden"
    >
      {/* Background Architectural Mesh */}
      <div className="absolute inset-0 bg-[radial-gradient(#1D4A35_1px,transparent_1px)] [background-size:28px_28px] opacity-[0.07] pointer-events-none" />

      {/* Two26-Inspired Sideways Sweeping Loop Ribbon with Text-on-Path */}
      <svg
        ref={ribbonSvgRef}
        className="block absolute inset-x-0 top-[35%] h-[240px] lg:inset-0 lg:h-full w-full pointer-events-none z-[5] overflow-visible"
        viewBox="0 0 1440 800"
        preserveAspectRatio="none"
        fill="none"
      >
        <defs>
          <mask id="matrix-ribbon-mask" maskUnits="userSpaceOnUse">
            <path
              ref={sidewaysMaskPathRef}
              d="M -50 240 C 200 70, 420 460, 680 310 C 890 190, 740 40, 640 160 C 540 280, 860 560, 1140 430 C 1320 345, 1380 480, 1490 410"
              stroke="#FFFFFF"
              strokeWidth="36"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </mask>
        </defs>
        <path
          id="matrix-ribbon-path"
          ref={sidewaysRibbonRef}
          d="M -50 240 C 200 70, 420 460, 680 310 C 890 190, 740 40, 640 160 C 540 280, 860 560, 1140 430 C 1320 345, 1380 480, 1490 410"
          stroke="#1D4A35"
          strokeWidth="34"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          className="hidden md:block"
          mask="url(#matrix-ribbon-mask)"
          fill="#FAF5EB"
          fontSize="13"
          fontWeight="700"
          letterSpacing="3.5"
          style={{ fontFamily: "var(--font-space-mono), monospace" }}
          dy="4.5"
        >
          <textPath ref={textPathRef} href="#matrix-ribbon-path" startOffset="4%">
            SYSTEMS  •  ARCHITECTURE  •  INTERACTION  •  CRAFT  •  PERFORMANCE  •
          </textPath>
        </text>
      </svg>

      <div className="relative z-10 max-w-7xl mx-auto flex flex-col justify-between flex-1 gap-12 sm:gap-16">
        
        {/* ========================================================================= */}
        {/* TWO-COLUMN LAYOUT MIRRORING YOUR REFERENCE VIDEO                          */}
        {/* Left: Editorial Header & Trigger | Right: 4-Column Floating Marquee / Grid*/}
        {/* ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-24 sm:gap-20 lg:gap-16 items-center">
          
          {/* ----------------------------------------------------------------------- */}
          {/* LEFT COLUMN: EDITORIAL NARRATIVE & EXPLORE ACTION                       */}
          {/* ----------------------------------------------------------------------- */}
          <div className="lg:col-span-5 flex flex-col items-start">
            {/* Hairline Rule Sweep */}
            <div className="matrix-rule w-full h-[1px] bg-[#1D4A35]/20 mb-5" />

            {/* Pill Eyebrow matching reference video "* Our Tech Stack" */}
            <div className="inline-flex items-center gap-2 h-7 text-[10px] font-sans font-bold uppercase tracking-[0.20em] text-[#EEE5D4] mb-5 px-3 rounded-md border border-[#1D4A35] bg-[#1D4A35]">
              <span className="text-xs text-[#F2462E]">✱</span>
              <span>OUR TECH STACK</span>
            </div>

            {/* Main Headline with Masked Line-Up Reveal */}
            <div className="overflow-hidden mb-5">
              <h2 className="matrix-mask-line oat-knockout-lg font-sans font-black text-3xl xs:text-4xl sm:text-5xl lg:text-6xl text-[#1D4A35] tracking-tight leading-[1.05]">
                Key Technologies &amp; <br />
                <span className="text-[#F2462E]">Platforms</span>
              </h2>
            </div>

            {/* Descriptive Body Narrative matching reference */}
            <p
              className="font-sans font-medium text-sm sm:text-base text-[#1D4A35]/90 leading-relaxed max-w-md mb-8"
              style={{
                WebkitTextStroke: "3.5px #EEE5D4",
                paintOrder: "stroke fill",
              }}
            >
              We work with leading platforms, modern runtimes, and engineering frameworks that empower digital transformation, accelerate delivery, and drive measurable real-world outcomes.
            </p>

            {/* Action Pill with Magnetic Pull + Tomato Red Left-to-Right Swipe Hover */}
            <Magnetic>
              <button
                onClick={() => setIsExplorationMode(!isExplorationMode)}
                className="group/btn relative overflow-hidden inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#1D4A35] text-[#EEE5D4] font-sans font-bold text-xs uppercase tracking-wider transition-transform duration-300 cursor-pointer shadow-xl hover:scale-[1.03] active:scale-95"
              >
                <span className="absolute inset-0 bg-[#F2462E] origin-left scale-x-0 group-hover/btn:scale-x-100 transition-transform duration-300 ease-out" />
                <span className="relative z-10 flex items-center gap-2.5 group-hover/btn:text-[#FFFDF8] transition-colors duration-200">
                  <span>{isExplorationMode ? "Back to Kinetic Flow" : "Explore Tech Stack"}</span>
                  {isExplorationMode ? (
                    <RotateCcw size={13} className="rotate-180" />
                  ) : (
                    <ArrowRight size={13} className="group-hover/btn:translate-x-0.5 transition-transform" />
                  )}
                </span>
              </button>
            </Magnetic>

            {/* Active Mode Notice & Lit Logo Preview */}
            <div className="mt-5 flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-[10px] font-sans font-semibold tracking-[0.14em] text-[#1D4A35]/70">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F2462E] animate-pulse" />
                <span>
                  {isExplorationMode
                    ? "GRID EXPLORATION ACTIVE · CLICK ANY LOGO TO INSPECT EXAMPLES"
                    : "CONTINUOUS 4-COLUMN VERTICAL KINETIC FLOW · TAP ANY LOGO TO LIGHT UP"}
                </span>
              </div>

              {activeMarqueeId && !isExplorationMode && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1D4A35] text-[#EEE5D4] text-xs font-sans font-bold shadow-lg animate-fade-in self-start border border-[#1D4A35]">
                  <Sparkles size={12} className="text-[#F2462E]" />
                  <span>{selectedTech.name} · {selectedTech.role}</span>
                </div>
              )}
            </div>
          </div>

          {/* ----------------------------------------------------------------------- */}
          {/* RIGHT COLUMN: 4-COLUMN VERTICAL MARQUEE / FULL ROW-WISE EXPLORATION VIEW*/}
          {/* ----------------------------------------------------------------------- */}
          <div className="matrix-marquee-stage lg:col-span-7 w-full flex justify-center will-change-transform">
            
            <AnimatePresence mode="wait">
              {!isExplorationMode ? (
                /* ================================================================= */
                /* MODE 1: 4-COLUMN ALTERNATING VERTICAL MARQUEE (EXACT VIDEO MATCH) */
                /* ================================================================= */
                <motion.div
                  key="kinetic-marquee-view"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.4 }}
                  className="relative w-full max-w-xl h-[420px] xs:h-[460px] sm:h-[500px] rounded-3xl border border-[#1D4A35]/20 bg-[#E2D6C0]/90 backdrop-blur-2xl overflow-hidden p-3 xs:p-4 sm:p-6 shadow-[0_25px_60px_-15px_rgba(29,74,53,0.20)]"
                >
                  {/* Top and Bottom Gradient Fade Masks (for smooth entry and exit) */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-16 sm:h-20 bg-gradient-to-b from-[#E2D6C0] via-[#E2D6C0]/85 to-transparent z-10" />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 sm:h-20 bg-gradient-to-t from-[#E2D6C0] via-[#E2D6C0]/85 to-transparent z-10" />

                  {/* 4 Alternating Vertical Columns Container */}
                  <div className="grid grid-cols-4 gap-2 xs:gap-3 sm:gap-4 h-full">
                    
                    {/* COLUMN 1: FLOATS UPWARD */}
                    <div className="flex flex-col gap-2 xs:gap-3 sm:gap-4 animate-marquee-up hover:[animation-play-state:paused]">
                      {[...COLUMN_1, ...COLUMN_1, ...COLUMN_1].map((item, idx) => {
                        const IconComponent = TechIcons[item.icon];
                        const isLit = activeMarqueeId === item.id;
                        return (
                          <button
                            key={`col1-${item.id}-${idx}`}
                            type="button"
                            onClick={() => handleMarqueeSelect(item)}
                            className={`w-full aspect-square rounded-xl sm:rounded-2xl border transition-all duration-300 cursor-pointer flex items-center justify-center p-2 xs:p-2.5 sm:p-3 shadow-sm active:scale-95 ${
                              isLit
                                ? "bg-[#1D4A35] text-[#EEE5D4] border-[#F2462E] scale-105 shadow-[0_10px_25px_rgba(242,70,46,0.30)] z-20 ring-2 ring-[#F2462E]/40"
                                : "bg-[#FAF5EB] text-[#1D4A35] border-[#1D4A35]/15 hover:bg-[#1D4A35] hover:text-[#EEE5D4] hover:border-[#1D4A35] hover:scale-105"
                            }`}
                          >
                            <IconComponent size={24} className="transition-transform group-hover:scale-110" />
                          </button>
                        );
                      })}
                    </div>

                    {/* COLUMN 2: FLOATS DOWNWARD */}
                    <div className="flex flex-col gap-2 xs:gap-3 sm:gap-4 animate-marquee-down hover:[animation-play-state:paused]">
                      {[...COLUMN_2, ...COLUMN_2, ...COLUMN_2].map((item, idx) => {
                        const IconComponent = TechIcons[item.icon];
                        const isLit = activeMarqueeId === item.id;
                        return (
                          <button
                            key={`col2-${item.id}-${idx}`}
                            type="button"
                            onClick={() => handleMarqueeSelect(item)}
                            className={`w-full aspect-square rounded-xl sm:rounded-2xl border transition-all duration-300 cursor-pointer flex items-center justify-center p-2 xs:p-2.5 sm:p-3 shadow-sm active:scale-95 ${
                              isLit
                                ? "bg-[#1D4A35] text-[#EEE5D4] border-[#F2462E] scale-105 shadow-[0_10px_25px_rgba(242,70,46,0.30)] z-20 ring-2 ring-[#F2462E]/40"
                                : "bg-[#FAF5EB] text-[#1D4A35] border-[#1D4A35]/15 hover:bg-[#1D4A35] hover:text-[#EEE5D4] hover:border-[#1D4A35] hover:scale-105"
                            }`}
                          >
                            <IconComponent size={24} className="transition-transform group-hover:scale-110" />
                          </button>
                        );
                      })}
                    </div>

                    {/* COLUMN 3: FLOATS UPWARD */}
                    <div className="flex flex-col gap-2 xs:gap-3 sm:gap-4 animate-marquee-up hover:[animation-play-state:paused]">
                      {[...COLUMN_3, ...COLUMN_3, ...COLUMN_3].map((item, idx) => {
                        const IconComponent = TechIcons[item.icon];
                        const isLit = activeMarqueeId === item.id;
                        return (
                          <button
                            key={`col3-${item.id}-${idx}`}
                            type="button"
                            onClick={() => handleMarqueeSelect(item)}
                            className={`w-full aspect-square rounded-xl sm:rounded-2xl border transition-all duration-300 cursor-pointer flex items-center justify-center p-2 xs:p-2.5 sm:p-3 shadow-sm active:scale-95 ${
                              isLit
                                ? "bg-[#1D4A35] text-[#EEE5D4] border-[#F2462E] scale-105 shadow-[0_10px_25px_rgba(242,70,46,0.30)] z-20 ring-2 ring-[#F2462E]/40"
                                : "bg-[#FAF5EB] text-[#1D4A35] border-[#1D4A35]/15 hover:bg-[#1D4A35] hover:text-[#EEE5D4] hover:border-[#1D4A35] hover:scale-105"
                            }`}
                          >
                            <IconComponent size={24} className="transition-transform group-hover:scale-110" />
                          </button>
                        );
                      })}
                    </div>

                    {/* COLUMN 4: FLOATS DOWNWARD */}
                    <div className="flex flex-col gap-2 xs:gap-3 sm:gap-4 animate-marquee-down hover:[animation-play-state:paused]">
                      {[...COLUMN_4, ...COLUMN_4, ...COLUMN_4].map((item, idx) => {
                        const IconComponent = TechIcons[item.icon];
                        const isLit = activeMarqueeId === item.id;
                        return (
                          <button
                            key={`col4-${item.id}-${idx}`}
                            type="button"
                            onClick={() => handleMarqueeSelect(item)}
                            className={`w-full aspect-square rounded-xl sm:rounded-2xl border transition-all duration-300 cursor-pointer flex items-center justify-center p-2 xs:p-2.5 sm:p-3 shadow-sm active:scale-95 ${
                              isLit
                                ? "bg-[#1D4A35] text-[#EEE5D4] border-[#F2462E] scale-105 shadow-[0_10px_25px_rgba(242,70,46,0.30)] z-20 ring-2 ring-[#F2462E]/40"
                                : "bg-[#FAF5EB] text-[#1D4A35] border-[#1D4A35]/15 hover:bg-[#1D4A35] hover:text-[#EEE5D4] hover:border-[#1D4A35] hover:scale-105"
                            }`}
                          >
                            <IconComponent size={24} className="transition-transform group-hover:scale-110" />
                          </button>
                        );
                      })}
                    </div>

                  </div>
                </motion.div>
              ) : (
                /* ================================================================= */
                /* MODE 2: ROW-WISE EXPLORATION VIEW WITH CLICKABLE EXAMPLES         */
                /* ================================================================= */
                <motion.div
                  key="row-wise-explore-view"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.4 }}
                  className="w-full flex flex-col gap-4 sm:gap-5 bg-[#FAF5EB]/95 border border-[#1D4A35]/20 rounded-3xl p-4 xs:p-5 sm:p-7 backdrop-blur-2xl shadow-2xl"
                >
                  {/* Category Filter Pills & Search */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 border-b border-[#1D4A35]/15 pb-3 sm:pb-4">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 sm:pb-0 scrollbar-none sm:flex-wrap">
                      {categories.map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => setActiveCategoryFilter(cat.id)}
                          className={`whitespace-nowrap px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider transition-all cursor-pointer ${
                            activeCategoryFilter === cat.id
                              ? "bg-[#1D4A35] text-[#EEE5D4] font-bold shadow-sm"
                              : "bg-[#EEE5D4]/70 border border-[#1D4A35]/15 text-[#1D4A35]/80 hover:text-[#1D4A35]"
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    <div className="relative w-full sm:w-auto">
                      <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#1D4A35]/50" />
                      <input
                        type="text"
                        value={searchFilter}
                        onChange={(e) => setSearchFilter(e.target.value)}
                        placeholder="Filter stack..."
                        className="w-full sm:w-auto pl-7 pr-3 py-1 rounded-full bg-white/80 border border-[#1D4A35]/20 text-[11px] text-[#1D4A35] placeholder:text-[#1D4A35]/50 focus:outline-none focus:border-[#1D4A35]"
                      />
                    </div>
                  </div>

                  {/* Full Row-Wise Grid of Tech Logos */}
                  <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2 sm:gap-2.5 max-h-[220px] overflow-y-auto pr-1">
                    {filteredExploreItems.map((item) => {
                      const IconComponent = TechIcons[item.icon];
                      const isSelected = selectedTech.id === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => setSelectedTech(item)}
                          className={`aspect-square rounded-xl sm:rounded-2xl flex flex-col items-center justify-center p-2 sm:p-2.5 transition-all duration-200 cursor-pointer border ${
                            isSelected
                              ? "bg-[#1D4A35] text-[#EEE5D4] border-[#F2462E] shadow-lg scale-105"
                              : "bg-white/80 text-[#1D4A35] border-[#1D4A35]/15 hover:bg-[#1D4A35] hover:text-[#EEE5D4] hover:border-[#1D4A35]"
                          }`}
                        >
                          <IconComponent size={22} />
                          <span className="text-[8.5px] sm:text-[9px] font-sans font-bold tracking-tight truncate max-w-full mt-1">
                            {item.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Tech Detail Drawer with Real-World Production Examples */}
                  <div className="p-3.5 sm:p-5 rounded-2xl bg-[#EEE5D4]/65 border border-[#1D4A35]/20 flex flex-col gap-2.5 sm:gap-3">
                    <div className="flex items-start justify-between border-b border-[#1D4A35]/15 pb-2.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-sans font-black text-base sm:text-lg text-[#1D4A35]">
                            {selectedTech.name}
                          </h4>
                          <span className="text-[8.5px] sm:text-[9px] font-mono px-2 py-0.5 rounded-full border border-[#1D4A35]/30 text-[#1D4A35] bg-[#1D4A35]/10">
                            {selectedTech.level}
                          </span>
                        </div>
                        <div className="text-[10px] sm:text-[11px] font-mono text-[#F2462E] font-bold uppercase mt-0.5">
                          {selectedTech.role}
                        </div>
                      </div>

                      <span className="text-[9px] sm:text-[10px] font-mono text-[#1D4A35]/60 uppercase">
                        {selectedTech.categoryLabel}
                      </span>
                    </div>

                    <p className="font-sans text-xs text-[#1D4A35]/85 leading-relaxed">
                      {selectedTech.description}
                    </p>

                    {/* Production Example Highlight */}
                    <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5 sm:gap-2 border-t border-[#1D4A35]/15 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5 text-[#1D4A35]">
                        <CheckCircle2 size={13} className="text-[#F2462E] shrink-0" />
                        <span className="font-bold text-[10.5px] sm:text-[11px]">Production:</span>
                        <span className="text-[10.5px] sm:text-[11px] text-[#1D4A35]/80">{selectedTech.projectHighlight}</span>
                      </div>

                      <div className="font-mono text-[9.5px] sm:text-[10px] text-[#1D4A35] font-bold">
                        {selectedTech.metrics}
                      </div>
                    </div>
                  </div>

                </motion.div>
              )}
            </AnimatePresence>

          </div>

        </div>

      </div>

      {/* Global CSS Animation Keyframes for the Alternating Vertical Marquee */}
      <style jsx>{`
        @keyframes marqueeUp {
          0% {
            transform: translateY(0);
          }
          100% {
            transform: translateY(-50%);
          }
        }
        @keyframes marqueeDown {
          0% {
            transform: translateY(-50%);
          }
          100% {
            transform: translateY(0);
          }
        }
        .animate-marquee-up {
          animation: marqueeUp 24s linear infinite;
        }
        .animate-marquee-down {
          animation: marqueeDown 24s linear infinite;
        }
        .oat-knockout-lg {
          -webkit-text-stroke: 6px #EEE5D4;
          paint-order: stroke fill;
        }
        @media (min-width: 768px) {
          .oat-knockout-lg {
            -webkit-text-stroke: 10px #EEE5D4;
          }
        }
      `}</style>
    </section>
  );
});

ArchitecturalMatrix.displayName = "ArchitecturalMatrix";
