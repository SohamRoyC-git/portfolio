import fs from "fs";

// Read JPEG SOF0 to get dimensions
const buf = fs.readFileSync("public/assets/3d_room_workspace.jpg");
let i = 0;
while (i < buf.length - 1) {
  if (buf[i] === 0xff && buf[i + 1] === 0xc0) {
    const h = buf.readUInt16BE(i + 5);
    const w = buf.readUInt16BE(i + 7);
    console.log(`JPEG dimensions: ${w}x${h}`);
    break;
  }
  i++;
}

