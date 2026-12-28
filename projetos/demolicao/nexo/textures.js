/*! Nexo · texturas procedurais: cor + normal (da altura) + rugosidade, em mosaico, sob demanda, com cache. */
import { THREE, TAU, fbm, color } from './core.js';
import { GENERATORS, COM_METAL, gerarPixels } from './texgen.js';
export { GENERATORS };

let ANISO = 8, BASE_SIZE = 512, QUALITY = 1;
export const textureQuality = () => QUALITY;
export function setTextureQuality(q) { QUALITY = q; BASE_SIZE = q <= 0 ? 256 : q >= 2 ? 1024 : 512; ANISO = q <= 0 ? 4 : 8; }

export function dataTex(arr, w, h, srgb) {
  const t = new THREE.DataTexture(arr, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = ANISO; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
export function canvasTex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

/**
 * Gera mapas a partir de fn(u, v, o, p): o = [r, g, b, altura, rugosidade, metal] (na hora, na thread principal)
 * ns = força da normal. Retorna { map, normalMap, roughnessMap, metalnessMap? }.
 */
export function makeMaps(size, fn, p = {}, ns = 2) { const r = gerarPixels(size, fn, p, ns); return montar(size, r.C, r.N, r.RG, r.metal); }
function montar(size, C, N, RG, metal) { const rough = dataTex(RG, size, size, false); return { map: dataTex(C, size, size, true), normalMap: dataTex(N, size, size, false), roughnessMap: rough, metalnessMap: metal ? rough : null, size }; }

// ---------- geração em paralelo ----------
// As texturas do catálogo são calculadas em web workers: a engine recebe na hora uma textura neutra e os pixels definitivos chegam
// depois (o carregamento espera em texturasProntas()). Antes eram ~9 s com a tela congelada. Sem worker (file://) calcula na hora.
const NATIVOS = new Map(Object.entries(GENERATORS)); // os do catálogo original: os registrados pelo jogo (registerTexture) não existem no worker
const POOL = { ws: null, livres: [], fila: [], esp: new Map(), id: 0, avisa: [] };
function iniciarPool() {
  if (POOL.ws) return POOL.ws.length > 0; POOL.ws = [];
  try { const n = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 2));
    for (let i = 0; i < n; i++) { const w = new Worker(new URL('./texworker.js', import.meta.url), { type: 'module' }); w.job = null;
      w.onmessage = ({ data: d }) => { if (d.pronto) return; const j = POOL.esp.get(d.id); POOL.esp.delete(d.id); w.job = null; if (j) { if (d.erro) naHora(j); else aplicar(j, d); } POOL.livres.push(w); despachar(); };
      w.onerror = e => { e.preventDefault && e.preventDefault(); POOL.ws = POOL.ws.filter(x => x !== w); POOL.livres = POOL.livres.filter(x => x !== w); w.terminate(); if (w.job) { POOL.esp.delete(w.job.id); naHora(w.job); }
        if (!POOL.ws.length) for (const j of POOL.fila.splice(0)) naHora(j); terminou(); };
      POOL.ws.push(w); POOL.livres.push(w); }
  } catch (e) { POOL.ws = []; POOL.livres = []; }
  return POOL.ws.length > 0;
}
function despachar() { while (POOL.fila.length && POOL.livres.length) { const w = POOL.livres.pop(), j = POOL.fila.shift(); w.job = j; POOL.esp.set(j.id, j); w.postMessage({ id: j.id, nome: j.nome, size: j.size, p: j.p, ns: j.ns }); } terminou(); }
function aplicar(j, d) { for (const [t, px] of [[j.t.map, d.C], [j.t.normalMap, d.N], [j.t.roughnessMap, d.RG]]) { t.image.data.set(px); t.needsUpdate = true; } }
function naHora(j) { aplicar(j, gerarPixels(j.size, NATIVOS.get(j.nome), j.p, j.ns)); }
function terminou() { if (!POOL.fila.length && !POOL.esp.size) for (const f of POOL.avisa.splice(0)) f(); }
/** espera as texturas em geração ficarem prontas (o carregamento chama antes de compilar os shaders) */
export const texturasProntas = () => !POOL.fila.length && !POOL.esp.size ? Promise.resolve() : new Promise(r => POOL.avisa.push(r));
function emParalelo(nome, size, p, ns) {
  const n = size * size, C = new Uint8Array(n * 4), N = new Uint8Array(n * 4), RG = new Uint8Array(n * 4);
  new Uint32Array(C.buffer).fill(0xffbebebe); new Uint32Array(N.buffer).fill(0xffff8080); new Uint32Array(RG.buffer).fill(0xff00b4ff); // neutros: cinza claro, normal reta, rugosidade 0,7
  const t = montar(size, C, N, RG, COM_METAL.has(nome)); POOL.fila.push({ id: ++POOL.id, nome, size, p, ns, t }); queueMicrotask(despachar); return t;
}

/** tamanho do mosaico em metros (para UV em metros / coordenadas de mundo) */
export const TEX_METERS = {
  plaster: 2.4, brick: 1.2, brickWhite: 1.2, concrete: 3, wood: 1, planks: 1.6, parquet: 1.2, tiles: 1.2, terrazzo: 1.2, marble: 2, stone: 2, cobblestone: 2,
  rockWall: 2.5, metal: 0.8, diamondPlate: 1, rust: 1.5, asphalt: 3, grass: 3, dirt: 3, sand: 3, snow: 4, rock: 4, bark: 1, leaves: 1, fabric: 0.5, carpet: 1,
  leather: 0.5, roofTiles: 1.6, roofMetal: 2, ceiling: 1.2, water: 6, skin: 0.3, hair: 0.3, paper: 0.5,
};
const NS = { brick: 3.2, brickWhite: 3.2, cobblestone: 4, rockWall: 4, stone: 2.6, rock: 3.5, bark: 3.5, roofTiles: 4, planks: 2, parquet: 1.6, tiles: 2.5, water: 2, grass: 1.6, dirt: 2.2, diamondPlate: 3, skin: 0.6, hair: 1, plaster: 0.7, concrete: 1.6, asphalt: 2.4, fabric: 1.2, leather: 1.5, ceiling: 1.5, terrazzo: 1.6, marble: 0.4, sand: 1.5, snow: 1, metal: 0.6, rust: 1.2, carpet: 1.4, leaves: 2, roofMetal: 2.5, wood: 1, paper: 0.5 };

const CACHE = new Map();
const WARNED = new Set();
/** Texturas procedurais com cache: texture('brick', { seed, size, rows, cols, count, ... }) */
export function texture(name, p = {}) {
  const gen = GENERATORS[name]; if (!gen) { if (!WARNED.has(name)) { WARNED.add(name); console.warn('[nexo] textura desconhecida: ' + name + ' (disponíveis: ' + Object.keys(GENERATORS).join(', ') + ')'); } return null; }
  const size = p.size || BASE_SIZE, key = name + ':' + size + ':' + JSON.stringify(p);
  let t = CACHE.get(key); if (t) return t;
  t = NATIVOS.get(name) === gen && iniciarPool() ? emParalelo(name, size, p, NS[name] || 2) : makeMaps(size, gen, p, NS[name] || 2); t.name = name; t.meters = TEX_METERS[name] || 1; CACHE.set(key, t); return t;
}
export function registerTexture(name, fn, meters = 1, normalStrength = 2) { GENERATORS[name] = fn; TEX_METERS[name] = meters; NS[name] = normalStrength; }
export const textureNames = () => Object.keys(GENERATORS);

// ---------- texturas de canvas: partícula, texto, placas ----------
let _soft = null;
export function softSprite() {
  if (_soft) return _soft; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  _soft = canvasTex(c, false); return _soft;
}
export const FONTS = { serif: 'Georgia, "Times New Roman", serif', sans: '"Helvetica Neue", Arial, sans-serif', hand: '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive', mono: 'Consolas, Menlo, monospace' };
function fitFont(g, text, maxW, size, font, weight = '') { do { g.font = `${weight} ${size}px ${font}`; size -= 1; } while (g.measureText(text).width > maxW && size > 6); return size; }
/**
 * Textura com texto: placa, cartaz, bilhete. o = { text, sub, lines[], bg, fg, font, w, h, border, align, paper }
 */
export function textTexture(o = {}) {
  const W = o.w || 512, H = o.h || 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  if (o.paper) { const d = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = fbm(x / W * 4, y / H * 4, 4, 4, 4, 251), j = (y * W + x) * 4; d.data[j] = (0.94 - a * 0.08) * 255; d.data[j + 1] = (0.91 - a * 0.1) * 255; d.data[j + 2] = (0.83 - a * 0.14) * 255; d.data[j + 3] = 255; } g.putImageData(d, 0, 0); }
  else { g.fillStyle = o.bg || '#1c2f4a'; g.fillRect(0, 0, W, H); }
  if (o.border !== false && !o.paper) { g.strokeStyle = o.fg || '#f1ede0'; g.globalAlpha = 0.5; g.lineWidth = Math.max(2, H * 0.025); g.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1); g.globalAlpha = 1; }
  g.fillStyle = o.fg || (o.paper ? '#2a2620' : '#f1ede0'); g.textAlign = o.align || 'center'; g.textBaseline = 'middle';
  const font = FONTS[o.font] || o.font || (o.paper ? FONTS.hand : FONTS.sans), x = g.textAlign === 'left' ? W * 0.08 : W / 2;
  if (o.lines && o.lines.length) {
    let y = H * 0.12; if (o.text) { fitFont(g, o.text, W * 0.86, Math.min(H * 0.16, 64), font, 'bold'); g.fillText(o.text, x, y + H * 0.06); y += H * 0.2; }
    const ls = Math.min(H * 0.09, (H * 0.8 - y + H * 0.1) / o.lines.length * 0.8); for (const l of o.lines) { fitFont(g, l, W * 0.86, ls, font); g.fillText(l, x, y + ls * 0.6); y += ls * 1.35; }
  } else {
    fitFont(g, o.text || '', W * 0.86, o.sub ? H * 0.42 : H * 0.55, font, o.weight || 'bold'); g.fillText(o.text || '', x, o.sub ? H * 0.4 : H * 0.52);
    if (o.sub) { g.globalAlpha = 0.8; fitFont(g, o.sub, W * 0.8, H * 0.18, font); g.fillText(o.sub, x, H * 0.72); g.globalAlpha = 1; }
  }
  const t = canvasTex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
/** gradiente vertical (céu de fundo de menus, degradês) */
export function gradientTexture(stops = [[0, '#000'], [1, '#fff']], w = 4, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, h);
  for (const [o, col] of stops) gr.addColorStop(o, col); g.fillStyle = gr; g.fillRect(0, 0, w, h); return canvasTex(c);
}
/** textura de íris (olhos dos personagens) */
export function irisTexture(hex = '#5a3a1e') {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), col = color(hex);
  g.fillStyle = '#f2efe9'; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 34); gr.addColorStop(0, '#000'); gr.addColorStop(0.32, '#000'); gr.addColorStop(0.36, `rgb(${col.r * 200 | 0},${col.g * 200 | 0},${col.b * 200 | 0})`); gr.addColorStop(0.85, `rgb(${col.r * 255 | 0},${col.g * 255 | 0},${col.b * 255 | 0})`); gr.addColorStop(1, '#1a1410');
  g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 34, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; g.beginPath(); g.moveTo(64 + Math.cos(a) * 13, 64 + Math.sin(a) * 13); g.lineTo(64 + Math.cos(a) * 32, 64 + Math.sin(a) * 32); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(54, 54, 5, 0, TAU); g.fill();
  const t = canvasTex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
