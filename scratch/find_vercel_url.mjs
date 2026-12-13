import fs from "fs";
import readline from "readline";

const logPath = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e/.system_generated/logs/transcript.jsonl";
if (fs.existsSync(logPath)) {
  const stream = fs.createReadStream(logPath);
  const rl = readline.createInterface({ input: stream });
  const urls = new Set();
  rl.on("line", (line) => {
    const matches = line.match(/https?:\/\/[^\s"'<>]+vercel\.app[^\s"'<>]*/g);
    if (matches) {
      matches.forEach((u) => urls.add(u));
    }
  });
  rl.on("close", () => {
    console.log("Found Vercel URLs:", Array.from(urls));
  });
} else {
  console.log("No transcript.jsonl");
}

