/*! Nexo · ruído procedural puro (sem three.js): usado pela engine e pelos workers que geram texturas em paralelo. */
export const PI = Math.PI, TAU = Math.PI * 2;
export const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// ---------- ruído ----------
export function hash2i(x, y, s = 0) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function hash3i(x, y, z, s = 0) { return hash2i(x + Math.imul(z, 1013904223), y ^ Math.imul(z, 1664525), s); }
/** Ruído de valor 2D periódico (px, py = período em células) → [0,1] */
export function vnoise(x, y, px = 65536, py = 65536, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px, y0 = ((yi % py) + py) % py, y1 = (y0 + 1) % py;
  const a = hash2i(x0, y0, s), b = hash2i(x1, y0, s), c = hash2i(x0, y1, s), d = hash2i(x1, y1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// Perlin (gradiente) 2D periódico → aprox. [-1,1]
const GR = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [-0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, -0.7071]];
export function pnoise(x, y, px = 65536, py = 65536, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px, y0 = ((yi % py) + py) % py, y1 = (y0 + 1) % py;
  const g = (ix, iy, dx, dy) => { const q = GR[(hash2i(ix, iy, s) * 8) | 0]; return q[0] * dx + q[1] * dy; };
  const n00 = g(x0, y0, xf, yf), n10 = g(x1, y0, xf - 1, yf), n01 = g(x0, y1, xf, yf - 1), n11 = g(x1, y1, xf - 1, yf - 1);
  return lerp(lerp(n00, n10, u), lerp(n01, n11, u), v) * 1.414;
}
/** fBm periódico de ruído de valor → [0,1] */
export function fbm(x, y, px = 65536, py = 65536, oct = 4, s = 0, lac = 2, gain = 0.5) {
  let a = 0.5, f = 1, sum = 0, n = 0;
  for (let i = 0; i < oct; i++) { sum += a * vnoise(x * f, y * f, px * f, py * f, s + i * 17); n += a; a *= gain; f *= lac; }
  return sum / n;
}
/** ruído "cristas" (montanhas, rachaduras) → [0,1] */
export function ridged(x, y, px = 65536, py = 65536, oct = 4, s = 0) {
  let a = 0.5, f = 1, sum = 0, n = 0, w = 1;
  for (let i = 0; i < oct; i++) { let v = 1 - Math.abs(pnoise(x * f, y * f, px * f, py * f, s + i * 31)); v *= v * w; w = clamp01(v * 2); sum += a * v; n += a; a *= 0.5; f *= 2; }
  return sum / n;
}
/** Worley/células: { d1, d2, id } com período */
export function worley(x, y, px = 65536, py = 65536, s = 0, jitter = 1) {
  const xi = Math.floor(x), yi = Math.floor(y); let d1 = 9, d2 = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = xi + i, cy = yi + j, wx = ((cx % px) + px) % px, wy = ((cy % py) + py) % py;
    const fx = cx + 0.5 + (hash2i(wx, wy, s) - 0.5) * jitter, fy = cy + 0.5 + (hash2i(wx, wy, s + 7) - 0.5) * jitter;
    const d = Math.hypot(x - fx, y - fy);
    if (d < d1) { d2 = d1; d1 = d; id = hash2i(wx, wy, s + 13); } else if (d < d2) d2 = d;
  }
  return { d1, d2, id };
}
