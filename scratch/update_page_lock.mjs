import fs from "fs";

let content = fs.readFileSync("src/app/page.tsx", "utf-8");

// Add isWorkspaceLocked state
content = content.replace(
  'const [activeId, setActiveId] = useState("monument-studio-3d");',
  `const [activeId, setActiveId] = useState("monument-studio-3d");\r\n  const [isWorkspaceLocked, setIsWorkspaceLocked] = useState(true);`
);

// Initially stop lenis if workspace is locked
content = content.replace(
  '      lenisRef.current = lenis;\r\n      (window as any).lenis = lenis;',
  `      lenisRef.current = lenis;\r\n      (window as any).lenis = lenis;\r\n      lenis.stop(); // Strictly lock scrolling until laptop is clicked`
);

// Handle Enter Portfolio function
content = content.replace(
  '  const handleNavigate = useCallback((id: string) => {',
  `  const handleEnterPortfolio = useCallback(() => {
    setIsWorkspaceLocked(false);
    if (lenisRef.current) {
      lenisRef.current.start();
      const el = document.getElementById("hero-wrapper");
      if (el) {
        lenisRef.current.scrollTo(el, { duration: 1.2 });
      }
    } else {
      const el = document.getElementById("hero-wrapper");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  const handleNavigate = useCallback((id: string) => {
    if (id === "monument-studio-3d") {
      setIsWorkspaceLocked(true);
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { duration: 1.0 });
        setTimeout(() => {
          if (lenisRef.current) lenisRef.current.stop();
        }, 1100);
      }
      return;
    }

    setIsWorkspaceLocked(false);
    if (lenisRef.current) lenisRef.current.start();`
);

// Update #app-scroller className
content = content.replace(
  '        id="app-scroller"\r\n        ref={scrollerRef}\r\n        className="relative h-full w-full overflow-y-auto overflow-x-hidden overscroll-none"',
  `        id="app-scroller"
        ref={scrollerRef}
        className={\`relative h-full w-full \${
          isWorkspaceLocked ? "overflow-hidden touch-none" : "overflow-y-auto"
        } overflow-x-hidden overscroll-none\`}`
);

// Update Studio3DWorkspace props
content = content.replace(
  '            onEnterPortfolio={() => handleNavigate("monument-hero")}\r\n            onNavigateToSection={handleNavigate}',
  `            onEnterPortfolio={handleEnterPortfolio}
            onNavigateToSection={(sectionId) => {
              setIsWorkspaceLocked(false);
              if (lenisRef.current) lenisRef.current.start();
              handleNavigate(sectionId);
            }}
            isLocked={isWorkspaceLocked}`
);

fs.writeFileSync("src/app/page.tsx", content, "utf-8");
console.log("Updated src/app/page.tsx with strict scroll lock!");

