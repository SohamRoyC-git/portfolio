import fs from "fs";

let content = fs.readFileSync("src/app/page.tsx", "utf-8");

// Add airtight window scroll lock effect
const lockEffectCode = `  // Strict Window & Scroller Lock: Completely prevent any scrolling while in 3D Studio
  useEffect(() => {
    if (!isWorkspaceLocked) return;

    const preventScroll = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const handleKey = (e: KeyboardEvent) => {
      if (
        ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Space", "End", "Home"].includes(e.code)
      ) {
        e.preventDefault();
      }
    };

    window.addEventListener("wheel", preventScroll, { passive: false, capture: true });
    window.addEventListener("touchmove", preventScroll, { passive: false, capture: true });
    window.addEventListener("keydown", handleKey, { capture: true });

    if (lenisRef.current) {
      lenisRef.current.stop();
      lenisRef.current.scrollTo(0, { immediate: true });
    }

    if (scrollerRef.current) {
      scrollerRef.current.scrollTop = 0;
    }

    return () => {
      window.removeEventListener("wheel", preventScroll, { capture: true });
      window.removeEventListener("touchmove", preventScroll, { capture: true });
      window.removeEventListener("keydown", handleKey, { capture: true });
    };
  }, [isWorkspaceLocked]);
`;

// Insert the lock effect right after isWorkspaceLocked state declaration
content = content.replace(
  '  const [isWorkspaceLocked, setIsWorkspaceLocked] = useState(true);',
  `  const [isWorkspaceLocked, setIsWorkspaceLocked] = useState(true);\r\n\r\n${lockEffectCode}`
);

fs.writeFileSync("src/app/page.tsx", content, "utf-8");
console.log("Added airtight window scroll lock to src/app/page.tsx");

