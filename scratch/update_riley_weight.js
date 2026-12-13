const fs = require('fs');
let content = fs.readFileSync('src/app/globals.css', 'utf8');
content = content.replace(
  '  font-family: "BN Riley";\r\n  src: url("/fonts/BNRiley.otf") format("opentype");\r\n  font-weight: normal;',
  '  font-family: "BN Riley";\r\n  src: url("/fonts/BNRiley.otf") format("opentype");\r\n  font-weight: 100 900;'
);
if (!content.includes('font-weight: 100 900;')) {
  // Try with LF if CRLF didn't match
  content = content.replace(
    '  font-family: "BN Riley";\n  src: url("/fonts/BNRiley.otf") format("opentype");\n  font-weight: normal;',
    '  font-family: "BN Riley";\n  src: url("/fonts/BNRiley.otf") format("opentype");\n  font-weight: 100 900;'
  );
}
fs.writeFileSync('src/app/globals.css', content, 'utf8');
console.log('Updated BN Riley font-weight');

