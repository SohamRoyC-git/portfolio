import fs from "fs";
const content = fs.readFileSync("src/app/page.tsx", "utf-8");
console.log("Has CRLF:", content.includes("\r\n"));
console.log("Lines 17-25:", JSON.stringify(content.split("\n").slice(16, 25)));

