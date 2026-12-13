async function main() {
  const resp = await fetch("https://apekon.com/assets/script-aGaCdSjC.js");
  const script = await resp.text();
  const idx = script.indexOf("triangle-cover");
  const start = Math.max(0, idx - 400);
  const end = Math.min(script.length, idx + 4000);
  console.log("--- START EXTRACT ---");
  console.log(script.slice(start, end));
  console.log("--- END EXTRACT ---");
}

main().catch(console.error);

