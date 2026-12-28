// Membuat ikon PNG aplikasi (192, 512, maskable 512, apple-touch 180) tanpa dependensi luar.
// Jalankan: node scripts/make-icons.mjs
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, '..', 'public', 'icons');
mkdirSync(outDir, { recursive: true });

const C1 = [20, 184, 166]; // #14b8a6
const C2 = [15, 118, 110]; // #0f766e

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function roundedRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.min(Math.max(x, x0 + r), x1 - r);
  const cy = Math.min(Math.max(y, y0 + r), y1 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

function inIcon(nx, ny) {
  // nx, ny: koordinat 0..1 (ruang 512). Kembalikan [r,g,b,a] atau null.
  const x = nx * 512;
  const y = ny * 512;

  // Latar gradient diagonal
  const g = mix(C1, C2, Math.min(1, Math.max(0, (nx + ny) / 2)));
  const dark = mix(g, [8, 70, 66], 0.75);

  // Ornamen bulan sabit kecil di puncak (lingkaran putih)
  const finial = (x - 256) ** 2 + (y - 176) ** 2 <= 13 ** 2;
  const finialStem = Math.abs(x - 256) <= 5 && y >= 186 && y <= 204;

  // Kubah: lingkaran tengah (256, 300) radius 100, bagian atas y <= 336
  const domeTop = (x - 256) ** 2 + (y - 300) ** 2 <= 100 ** 2 && y <= 336;

  // Badan bangunan
  const base = roundedRect(x, y, 112, 330, 400, 422, 20);

  const white = finial || finialStem || domeTop || base;
  if (!white) return [...g, 255];

  // Pintu lengkung: potong badan jadi warna gelap
  const doorRect = x >= 232 && x <= 280 && y >= 378 && y <= 422;
  const doorArch = (x - 256) ** 2 + (y - 378) ** 2 <= 24 ** 2 && y < 378;
  if ((doorRect || doorArch) && base) return [...dark, 255];

  // Dua koin kecil di kiri-kanan pintu
  const coinL = (x - 160) ** 2 + (y - 374) ** 2 <= 11 ** 2;
  const coinR = (x - 352) ** 2 + (y - 374) ** 2 <= 11 ** 2;
  if (coinL || coinR) return [...mix([255, 255, 255], g, 0.3), 255];

  return [255, 255, 255, 255];
}

function crc32(buf) {
  let c;
  const table = crc32.table || (crc32.table = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })());
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function renderPng(size, { rounded = true, scale = 1 } = {}) {
  const SS = 3; // supersampling untuk tepi halus
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let py = 0; py < size; py++) {
    const rowStart = py * (size * 4 + 1);
    raw[rowStart] = 0;
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          let u = (px + (sx + 0.5) / SS) / size;
          let v = (py + (sy + 0.5) / SS) / size;
          // Area sudut membulat untuk ikon biasa
          if (rounded) {
            const x = u * 512, y = v * 512;
            if (!roundedRect(x, y, 0, 0, 512, 512, 116)) continue;
          }
          // Konten di tengah dengan skala (untuk maskable)
          const nx = 0.5 + (u - 0.5) / scale;
          const ny = 0.5 + (v - 0.5) / scale;
          if (nx < 0 || nx > 1 || ny < 0 || ny > 1) {
            // maskable: tetap isi latar gradient di luar konten
            const t = Math.min(1, Math.max(0, (u + v) / 2));
            const gg = mix(C1, C2, t);
            r += gg[0]; g += gg[1]; b += gg[2]; a += 255;
            continue;
          }
          const px4 = inIcon(nx, ny);
          r += px4[0]; g += px4[1]; b += px4[2]; a += px4[3];
        }
      }
      const n = SS * SS;
      const off = rowStart + 1 + px * 4;
      raw[off] = Math.round(r / n);
      raw[off + 1] = Math.round(g / n);
      raw[off + 2] = Math.round(b / n);
      raw[off + 3] = Math.round(a / n);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function write(name, buf) {
  const path = join(outDir, name);
  writeFileSync(path, buf);
  console.log('dibuat:', path, buf.length, 'bytes');
}

write('icon-192.png', renderPng(192));
write('icon-512.png', renderPng(512));
write('icon-maskable-512.png', renderPng(512, { rounded: false, scale: 0.78 }));
write('apple-touch-icon.png', renderPng(180, { rounded: false, scale: 0.9 }));
