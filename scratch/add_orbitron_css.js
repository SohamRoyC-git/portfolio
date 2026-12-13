const fs = require('fs');
let content = fs.readFileSync('src/app/globals.css', 'utf8');
content = content.replace(
  '  --font-helvetica: var(--font-helvetica), "Helvetica Compressed", sans-serif;',
  '  --font-helvetica: var(--font-helvetica), "Helvetica Compressed", sans-serif;\n  --font-orbitron: var(--font-orbitron), "Orbitron", "Michroma", -apple-system, sans-serif;'
);
fs.writeFileSync('src/app/globals.css', content, 'utf8');
console.log('Updated globals.css successfully');

