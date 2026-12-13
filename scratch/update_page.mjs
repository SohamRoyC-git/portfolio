import fs from "fs";

let content = fs.readFileSync("src/app/page.tsx", "utf-8");

// 1. Add import
content = content.replace(
  'import { TerraceBreezePreloader } from "@/components/master/TerraceBreezePreloader";',
  'import { TerraceBreezePreloader } from "@/components/master/TerraceBreezePreloader";\r\nimport { Studio3DWorkspace } from "@/components/master/Studio3DWorkspace";'
);

// 2. Set default activeId
content = content.replace(
  'const [activeId, setActiveId] = useState("monument-hero");',
  'const [activeId, setActiveId] = useState("monument-studio-3d");'
);

// 3. Add to sectionIds
content = content.replace(
  '    const sectionIds = [\r\n      "monument-hero",',
  '    const sectionIds = [\r\n      "monument-studio-3d",\r\n      "monument-hero",'
);

// 4. Add Studio3DWorkspace before hero-wrapper
content = content.replace(
  '        <main className="relative z-10">\r\n        {/* Movement 00: Monumental Hero',
  `        <main className="relative z-10">
        {/* Movement 00: Interactive 3D Studio Workspace (Spatial Desk & Portals) */}
        <div id="monument-studio-3d" className="relative w-full h-[100svh] z-20">
          <Studio3DWorkspace
            onEnterPortfolio={() => handleNavigate("monument-hero")}
            onNavigateToSection={handleNavigate}
          />
        </div>

        {/* Movement 01: Monumental Hero`
);

fs.writeFileSync("src/app/page.tsx", content, "utf-8");
console.log("Successfully updated src/app/page.tsx");
