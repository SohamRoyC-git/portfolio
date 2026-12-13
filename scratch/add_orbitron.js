const fs = require('fs');
let content = fs.readFileSync('src/app/layout.tsx', 'utf8');
content = content.replace(
  'import { Inter, Cormorant_Garamond } from "next/font/google";',
  'import { Inter, Cormorant_Garamond, Orbitron } from "next/font/google";'
);
content = content.replace(
  'const inter = Inter({',
  'const orbitron = Orbitron({\n  variable: "--font-orbitron",\n  subsets: ["latin"],\n  weight: ["700", "800", "900"],\n  display: "swap",\n});\n\nconst inter = Inter({'
);
content = content.replace(
  '${inter.variable}',
  '${inter.variable} ${orbitron.variable}'
);
fs.writeFileSync('src/app/layout.tsx', content, 'utf8');
console.log('Updated layout.tsx successfully');

