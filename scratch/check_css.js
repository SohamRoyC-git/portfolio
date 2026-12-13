const fs = require('fs');
const html = fs.readFileSync('.next/server/app/index.html', 'utf8');
const match = html.match(/href="(\/_next\/static\/chunks\/[^"]+\.css)"/);
console.log('CSS Link found in HTML:', match ? match[1] : 'NONE');
if (match) {
  const cssPath = '.next' + match[1].replace('/_next', '');
  console.log('CSS file exists on disk:', fs.existsSync(cssPath), 'Size:', fs.statSync(cssPath).size);
}

