const zlib = require('zlib'), fs = require('fs');
function crc(buf) { let c, crc = -1; for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; crc = (crc >>> 8) ^ c; } return (crc ^ -1) >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); }
function png(size) {
 const raw = Buffer.alloc((size * 4 + 1) * size);
 const cx = size / 2;
 for (let y = 0; y < size; y++) {
 raw[y * (size * 4 + 1)] = 0;
 for (let x = 0; x < size; x++) {
 const o = y * (size * 4 + 1) + 1 + x * 4;
 let r = 15, g = 118, b = 110;
 const dx = x - cx, dy = y - cx, d = Math.hypot(dx, dy);
 if (d < size * 0.3 && d > size * 0.22) { r = g = b = 255; }
 const bar = (x > size * 0.46 && x < size * 0.54 && y > size * 0.18 && y < size * 0.82);
 if (bar) { r = g = b = 255; }
 raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = 255;
 }
 }
 const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
 return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
fs.writeFileSync(__dirname + '/../icon-192.png', png(192));
fs.writeFileSync(__dirname + '/../icon-512.png', png(512));