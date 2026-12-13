import fs from "fs";

let code = fs.readFileSync("src/app/page.tsx", "utf8");

code = code.replace(
  "gsap.registerPlugin(ScrollTrigger);",
  `gsap.registerPlugin(ScrollTrigger);

if (typeof window !== "undefined") {
  ScrollTrigger.defaults({
    scroller: "#app-scroller",
  });
}`
);

fs.writeFileSync("src/app/page.tsx", code, "utf8");
console.log("Updated ScrollTrigger.defaults at module scope");

