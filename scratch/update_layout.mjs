import fs from "fs";

let code = fs.readFileSync("src/app/layout.tsx", "utf8");
code = code.replace(
  /className=\{`\$\{inter\.variable\}/,
  'className={`h-full w-full overflow-hidden ${inter.variable}'
);
code = code.replace(
  /className="bg-\[#FAFAF9\] text-\[#0F172A\] font-sans antialiased selection:bg-\[#10B981\]\/20 selection:text-\[#059669\] min-h-screen overflow-x-clip"/,
  'className="h-full w-full overflow-hidden bg-[#FAFAF9] text-[#0F172A] font-sans antialiased selection:bg-[#10B981]/20 selection:text-[#059669]"'
);
fs.writeFileSync("src/app/layout.tsx", code, "utf8");
console.log("layout.tsx updated successfully");

