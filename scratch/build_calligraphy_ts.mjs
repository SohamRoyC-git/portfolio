import fs from "fs";

const data = JSON.parse(fs.readFileSync("scratch/individual_letters.json"));

const letterDurations = {
  "L": 0.42,
  "e": 0.22,
  "t": 0.24,
  "'": 0.15,
  "s": 0.24,
  "B": 0.46,
  "u": 0.22,
  "i": 0.20,
  "l": 0.25,
  "d": 0.30
};

const lettersWithMeta = data.letters.map((l, idx) => ({
  id: l.id,
  char: l.char,
  word: idx <= 4 ? "lets" : "build",
  duration: letterDurations[l.char] || 0.24,
  d: l.d
}));

const tsContent = `// Sequential luxury vector calligraphy letter paths for "Let's Build" directly from CitadelScriptStd.otf
// Each letter is an individual vector glyph path with its exact typographical coordinate,
// allowing sequential stroke-drawing and per-letter ink bloom.

export interface CalligraphyLetter {
  id: string;
  char: string;
  word: "lets" | "build";
  duration: number;
  d: string;
}

export const CALLIGRAPHY_VIEWBOX = "${data.viewBox}";

export const CALLIGRAPHY_LETTERS: CalligraphyLetter[] = ${JSON.stringify(lettersWithMeta, null, 2)};
`;

fs.writeFileSync("src/components/master/CalligraphyPaths.ts", tsContent);
console.log("Successfully generated src/components/master/CalligraphyPaths.ts!");

