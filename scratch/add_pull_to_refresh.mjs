import fs from "fs";

let code = fs.readFileSync("src/app/page.tsx", "utf8");

// Import
code = code.replace(
  'import { MasterNav } from "@/components/master/MasterNav";',
  'import { MasterNav } from "@/components/master/MasterNav";\nimport { PullToRefresh } from "@/components/master/PullToRefresh";'
);

// JSX
code = code.replace(
  '<MasterNav onNavigate={handleNavigate} activeId={activeId} />',
  '<MasterNav onNavigate={handleNavigate} activeId={activeId} />\n\n      {/* Tactile In-App Pull-Down Refresh (Leaves browser bottom toolbar locked & stable) */}\n      <PullToRefresh scrollerRef={scrollerRef} />'
);

fs.writeFileSync("src/app/page.tsx", code, "utf8");
console.log("Mounted PullToRefresh in page.tsx successfully!");

