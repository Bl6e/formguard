import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function createShieldPng(size) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const radius = size * 0.22;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter: None
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      const nx = x / (size - 1);
      const ny = y / (size - 1);

      // Rounded square mask
      const dx = Math.max(radius - x, 0, x - (size - 1 - radius));
      const dy = Math.max(radius - y, 0, y - (size - 1 - radius));
      const inside = dx * dx + dy * dy <= radius * radius;

      if (!inside) {
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
        continue;
      }

      // Deep slate-to-emerald gradient background
      let r = Math.round(15 + nx * 8);
      let g = Math.round(23 + ny * 22);
      let b = Math.round(42 + ny * 18);

      // Emerald shield silhouette in center
      const sx = Math.abs(nx - 0.5);
      const inShield =
        ny >= 0.16 &&
        ny <= 0.84 &&
        (ny < 0.56 ? sx <= 0.30 : sx <= 0.30 * (1 - (ny - 0.56) / 0.30));

      if (inShield) {
        r = 16;
        g = 185;
        b = 129;
      }

      // Crisp white "F" / checkmark glyph inside shield
      const inCheck1 =
        nx >= 0.34 &&
        nx <= 0.47 &&
        Math.abs(ny - (0.50 + (nx - 0.34) * 1.15)) <= 0.055;
      const inCheck2 =
        nx >= 0.45 &&
        nx <= 0.67 &&
        Math.abs(ny - (0.64 - (nx - 0.45) * 1.15)) <= 0.055;

      if (inShield && (inCheck1 || inCheck2)) {
        r = 255;
        g = 255;
        b = 255;
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", idat),
    makeChunk("IEND", Buffer.alloc(0))
  ]);
}

const outDir = path.resolve("extension/icons");
fs.mkdirSync(outDir, { recursive: true });
for (const size of [16, 48, 128]) {
  const filePath = path.join(outDir, `icon${size}.png`);
  fs.writeFileSync(filePath, createShieldPng(size));
  console.log(`Generated ${filePath}`);
}
