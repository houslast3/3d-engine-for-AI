/*! Nexo · biomas: vegetação procedural otimizada (árvores + sub-bosque) gerada pela biblioteca BIOMA.
 *
 *  A BIOMA (vendorizada em ./vendor/bioma/ — só a parte de GERAÇÃO DE DADOS, nunca o adaptador Three.js dela,
 *  que usa sua própria cópia de 'three') devolve tudo como dados puros: typed arrays de posição/normal/uv por
 *  geometria e uma matriz 4×4 por instância (árvore/planta). Este arquivo converte esses dados em
 *  THREE.InstancedMesh (poucos draw calls — 1 por par espécie/parte, nunca 1 por planta) usando os materiais
 *  procedurais da própria Nexo (bark, leafCard, needleCard, fernCard + recortes próprios de copa/flor) em vez de
 *  qualquer material da BIOMA, para ficar visualmente consistente com o resto do jogo e não duplicar shaders.
 *
 *    { "id": "mata", "type": "biome", "position": [0,0,0],
 *      "params": { "preset": "humid", "seed": 7, "size": 120, "density": 1, "trees": 90, "understory": 1200,
 *                  "viewDistance": 180, "nearDistance": 44, "understoryDistance": 65,
 *                  "spread": "even", "spreadUnderstory": true,
 *                  "avoid": [[x,z,raio]], "avoidUnderstory": [[x,z,raio]] } }
 *
 *  presets: humid | autumn | alien | arid  (aliases pt-BR: floresta-umida, bosque-de-outono, jardim-alienigeno, ambiente-arido)
 *  a altura de cada planta é reassentada no terreno de verdade da Nexo (game.physics.groundAt) — o terreno
 *  próprio da BIOMA só serve para gerar a posição/inclinação das plantas durante a geração, não é desenhado.
 *
 *  Desempenho e detalhe:
 *   - árvores até nearDistance (padrão 42 m) usam a malha completa da BIOMA (galhos + cartões de folha detalhados);
 *   - de nearDistance até viewDistance (padrão 150 m, aceita "distance" como apelido) usam um LOD leve: tronco
 *     afunilado + copa em cartões cruzados recortados (silhueta da espécie: frondosa, conífera ou palmeira);
 *   - sub-bosque (samambaias, grama, flores, arbustos, cipós, bambu…) é desenhado até understoryDistance.
 *   - spread:'even' redistribui as árvores por todo o bloco (grade com ruído) e, com spreadUnderstory !== false,
 *     também o sub-bosque — a mata e o chão vegetal cobrem a área inteira, sem "clareiras artificiais".
 *   - avoid: círculos [[x, z, raio]] em coordenadas de MUNDO onde não nascem árvores; avoidUnderstory: idem para
 *     o sub-bosque (padrão = avoid) — permets árvores longe das cabanas mas grama/flores crescendo ao redor.
 */
import { THREE, TSL, warn } from './core.js';
import { instanced } from './geometry.js';
import { material, registerCutout, cutoutTexture } from './materials.js';
import { generateBiome } from './vendor/bioma/lib/index.js';
import { cached as texturaBioma } from './vendor/bioma/src/materials/textureUtils.js';

// A BIOMA desenha ~30 texturas próprias (casca, folhas, solo: ~5 s de CPU e dezenas de MB) que a Nexo nunca usa — aqui só interessa a
// geometria. O cache dela já nasce preenchido com texturas vazias, então nada disso é calculado.
{ const vazia = new THREE.Texture(), jogo = { map: vazia, normalMap: vazia, roughnessMap: vazia };
  for (const k of ['oak', 'willow', 'pine', 'cypress', 'birch', 'palm', 'baobab', 'banana', 'bamboo', 'young']) texturaBioma('bark:' + k, () => jogo);
  for (const k of ['humid', 'autumn', 'alien', 'arid']) texturaBioma('ground:' + k, () => jogo);
  for (const k of ['broadleaf', 'birch', 'willowStrand', 'needle', 'cypress', 'baobab', 'palmFrond', 'bananaLeaf', 'fernFrond', 'shrub', 'vine', 'bambooLeaf', 'alienRibbon', 'cactusSkin', 'succulentSkin', 'particle', ...'flower:8', 'flower:48', 'flower:285']) texturaBioma('leaf:' + k, () => vazia); }

// =============================================================================================
//  Recortes próprios (canvas): copas de LOD, flores do sub-bosque
// =============================================================================================
const TAU = Math.PI * 2;
/** folha/folíolo: cresce a partir de (x,y) na direção ang (radianos, +x = 0) */
function leafBlob(g, x, y, len, wid, ang, fill) {
  g.save(); g.translate(x, y); g.rotate(ang + Math.PI / 2); g.fillStyle = fill;
  g.beginPath(); g.moveTo(0, 0);
  g.bezierCurveTo(wid, -len * 0.22, wid * 0.82, -len * 0.78, 0, -len);
  g.bezierCurveTo(-wid * 0.82, -len * 0.78, -wid, -len * 0.22, 0, 0); g.fill(); g.restore();
}
// flores silvestres: hastes, folhas e 5–7 flores de cores variadas (multiplicado por branco no material)
registerCutout('biomaFlower', (g, S, r) => {
  g.lineCap = 'round';
  const pal = [['#f6f3e6', '#e8c85a'], ['#f2c84a', '#b87a2a'], ['#ea8fae', '#f7d36a'], ['#a98ade', '#f7e28a'], ['#7fa8e8', '#f5f0d8'], ['#ef8a52', '#f7d36a'], ['#f0f0f4', '#e8c85a']];
  const n = 5 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const bx = S * (0.14 + r() * 0.72), top = S * (0.16 + r() * 0.3), bend = (r() - 0.5) * S * 0.22;
    g.strokeStyle = `rgb(${92 + r() * 30 | 0},${134 + r() * 30 | 0},${58 + r() * 20 | 0})`; g.lineWidth = S * 0.011;
    g.beginPath(); g.moveTo(bx, S * 0.99); g.quadraticCurveTo(bx + bend * 0.2, S * 0.6, bx + bend, top); g.stroke();
    for (let k = 0; k < 3; k++) { const t = 0.2 + k * 0.21 + r() * 0.07, lx = bx + bend * t * t, ly = S * 0.99 - (S * 0.99 - top) * t, sd = k % 2 ? 1 : -1;
      leafBlob(g, lx, ly, S * (0.09 + r() * 0.05), S * 0.03, sd > 0 ? 0.5 + r() * 0.4 : Math.PI - 0.5 - r() * 0.4, `rgb(${92 + r() * 34 | 0},${142 + r() * 34 | 0},${62 + r() * 24 | 0})`); }
    const fx = bx + bend, fy = top, R = S * (0.042 + r() * 0.03), c = pal[Math.floor(r() * pal.length)];
    for (let p = 0; p < 5; p++) { g.save(); g.translate(fx, fy); g.rotate(p / 5 * TAU + r()); g.fillStyle = c[0]; g.beginPath(); g.ellipse(0, -R * 0.95, R * 0.5, R * 0.95, 0, 0, TAU); g.fill(); g.restore(); }
    g.fillStyle = c[1]; g.beginPath(); g.arc(fx, fy, R * 0.42, 0, TAU); g.fill();
  }
});
// copa frondosa (LOD): massa oval de folhas em 3 camadas de profundidade (tons claros: o material tinge de verde)
registerCutout('biomaCanopy', (g, S, r) => {
  const cx = S * 0.5, cy = S * 0.5;
  g.lineCap = 'round'; g.strokeStyle = 'rgba(78,92,60,0.85)';
  for (let i = 0; i < 7; i++) { const a = -Math.PI * 0.5 + (i - 3) * 0.38 + (r() - 0.5) * 0.2, L = S * (0.2 + r() * 0.16); g.lineWidth = S * (0.012 + r() * 0.008);
    g.beginPath(); g.moveTo(cx + (r() - 0.5) * S * 0.08, cy + S * 0.32); g.quadraticCurveTo(cx + Math.cos(a) * L * 0.5, cy + S * 0.16 + Math.sin(a) * L * 0.4, cx + Math.cos(a) * L * 1.3, cy + Math.sin(a) * L * 1.25); g.stroke(); }
  const layers = [{ n: 150, rad: 0.42, k: [0.55, 0.8] }, { n: 170, rad: 0.37, k: [0.72, 0.92] }, { n: 130, rad: 0.3, k: [0.86, 1.05] }];
  for (const L of layers) for (let i = 0; i < L.n; i++) {
    const a = r() * TAU, rr = Math.sqrt(r()) * L.rad * S, x = cx + Math.cos(a) * rr * 1.02, y = cy + Math.sin(a) * rr * 0.94;
    const len = S * (0.055 + r() * 0.055), wid = len * (0.36 + r() * 0.16), k = L.k[0] + r() * (L.k[1] - L.k[0]) + (r() - 0.5) * 0.08;
    leafBlob(g, x, y, len, wid, r() * TAU, `rgb(${Math.min(255, 224 * k + r() * 14) | 0},${Math.min(255, 240 * k + r() * 10) | 0},${Math.min(255, 204 * k + r() * 16) | 0})`);
  }
});
// copa de conífera (LOD): ramos em camadas triangulares com agulhas pendendo para fora
registerCutout('biomaPine', (g, S, r) => {
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(66,72,52,0.9)'; g.lineWidth = S * 0.022; g.beginPath(); g.moveTo(S * 0.5, S * 0.98); g.lineTo(S * 0.5, S * 0.06); g.stroke();
  const tiers = 10;
  for (let t = tiers - 1; t >= 0; t--) {
    const f = t / (tiers - 1), y = S * (0.11 + f * 0.8), hw = S * (0.025 + f * 0.43), n = 5 + Math.round(f * 11);
    for (let i = 0; i < n; i++) {
      const sd = i % 2 ? 1 : -1, u = 0.12 + 0.88 * r(), bx = S * 0.5 + sd * hw * u, by = y + (r() - 0.5) * S * 0.025 + u * f * S * 0.055, k = 0.6 + r() * 0.46;
      g.strokeStyle = `rgb(${Math.min(255, 208 * k + r() * 14) | 0},${Math.min(255, 234 * k + r() * 10) | 0},${Math.min(255, 204 * k + r() * 14) | 0})`;
      for (let j = 0; j < 7; j++) { const L = S * (0.035 + r() * 0.05) * (1.16 - f * 0.36), a = Math.PI / 2 - sd * (0.3 + r() * 0.62) * (1 - u * 0.25) + (r() - 0.5) * 0.3;
        g.lineWidth = S * (0.0055 + r() * 0.004); g.beginPath(); g.moveTo(bx + (r() - 0.5) * S * 0.03, by + (r() - 0.5) * S * 0.025); g.lineTo(bx + Math.cos(a) * L, by + Math.sin(a) * L); g.stroke(); }
    }
  }
  for (let i = 0; i < 30; i++) { const sd = i % 2 ? 1 : -1, a = Math.PI / 2 - sd * (0.25 + r() * 0.55), L = S * (0.04 + r() * 0.045), k = 0.68 + r() * 0.32;
    g.strokeStyle = `rgb(${206 * k | 0},${232 * k | 0},${202 * k | 0})`; g.lineWidth = S * 0.006; g.beginPath(); g.moveTo(S * 0.5, S * 0.1); g.lineTo(S * 0.5 + Math.cos(a) * L, S * 0.1 + Math.sin(a) * L); g.stroke(); }
});
// copa de palmeira/bananeira (LOD): frondes radiais com folíolos
registerCutout('biomaPalm', (g, S, r) => {
  const cx = S * 0.5, cy = S * 0.48, n = 12;
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + (r() - 0.5) * 0.35, len = S * (0.3 + r() * 0.14), droop = S * (0.05 + r() * 0.13);
    const ex = cx + Math.cos(a) * len, ey = cy + Math.sin(a) * len * 0.72 + droop, mx = cx + Math.cos(a) * len * 0.55, my = cy + Math.sin(a) * len * 0.55 - S * 0.03;
    const segs = 15;
    for (let s2 = 1; s2 <= segs; s2++) {
      const t = s2 / segs, u = 1 - t, x = u * u * cx + 2 * u * t * mx + t * t * ex, y = u * u * cy + 2 * u * t * my + t * t * ey;
      const dx = 2 * u * (mx - cx) + 2 * t * (ex - mx), dy = 2 * u * (my - cy) + 2 * t * (ey - my), ang = Math.atan2(dy, dx);
      const k = (0.66 + 0.42 * t) * (0.82 + r() * 0.28), w = S * 0.026 * Math.sin(Math.min(1, t * 1.12 + 0.1) * Math.PI) + S * 0.006;
      for (const sd of [-1, 1]) { const la = ang + sd * (0.92 + 0.28 * r()), ll = w * (1.9 + r() * 0.9); leafBlob(g, x, y, ll, ll * 0.3, la, `rgb(${Math.min(255, 222 * k + r() * 12) | 0},${Math.min(255, 240 * k + r() * 8) | 0},${Math.min(255, 196 * k + r() * 14) | 0})`); }
    }
    g.strokeStyle = 'rgba(154,166,116,0.85)'; g.lineWidth = S * 0.006; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
  }
  g.fillStyle = 'rgb(178,178,124)'; g.beginPath(); g.arc(cx, cy, S * 0.035, 0, TAU); g.fill();
});

// =============================================================================================
//  Cores e materiais (a BIOMA gera tudo em branco; o verde/outono/alien vem daqui + cores de instância)
// =============================================================================================
const DEFAULT_LEAF = '#4e8036';
const LEAF_COLORS = {
  'leaf.broadleaf': '#4e8036', 'leaf.birch': '#7ba842', 'leaf.willow': '#79a347',
  'leaf.needle': '#3f623d', 'leaf.cypress': '#46683f', 'leaf.baobab': '#6a903c',
  'leaf.palmFrond': '#6f9c3e', 'leaf.banana': '#7da945', 'leaf.fern': '#4b7f36',
  'leaf.shrub': '#487434', 'leaf.vine': '#578838', 'leaf.bamboo': '#6c9c3e', 'leaf.alien': '#6c9c3e',
};
const BARK_COLORS = { 'bark.birch': '#e6dfd2', 'bark.palm': '#a89478', 'bark.bamboo': '#b4a462' };
const matCache = new Map();
/** material Nexo para uma chave de material da BIOMA ('bark.oak', 'leaf.broadleaf', 'leaf.fern', 'grass', 'stem'…) */
function matFor(key) {
  const k = key || '';
  let m = matCache.get(k); if (m) return m;
  if (!k) m = material('leafCard', { color: DEFAULT_LEAF, vc: true, side: 'double' });
  else if (k.startsWith('bark.')) m = material('bark', { color: BARK_COLORS[k] || '#ffffff', vc: true });
  else if (k === 'grass') m = material('default', { color: '#ffffff', roughness: 0.86, side: 'double' }); // cores por vértice da BIOMA
  else if (k === 'stem' || k === 'stemGreen') m = material('default', { color: '#557f3a', roughness: 0.8, side: 'double', vc: true });
  else if (k === 'stemBrown') m = material('default', { color: '#67543d', roughness: 0.85, side: 'double', vc: true });
  else if (k === 'cactus' || k === 'succulent') m = material('default', { color: k === 'cactus' ? '#5a8445' : '#7b9a58', roughness: 0.72, side: 'double', vc: true });
  else if (k.startsWith('leaf.flower')) m = material('leafCard', { cutout: 'biomaFlower', color: '#ffffff', roughness: 0.82, side: 'double', vc: true });
  else if (k === 'leaf.fern') m = material('fernCard', { color: LEAF_COLORS[k], side: 'double', vc: true });
  else if (k === 'leaf.needle' || k === 'leaf.cypress') m = material('needleCard', { color: LEAF_COLORS[k] || '#3f623d', side: 'double', vc: true });
  else if (k.startsWith('leaf.')) m = material('leafCard', { color: LEAF_COLORS[k] || DEFAULT_LEAF, side: 'double', vc: true });
  else m = material('leafCard', { color: DEFAULT_LEAF, side: 'double', vc: true });
  matCache.set(k, m); return m;
}

// =============================================================================================
//  LOD distante: derivado da própria geometria da BIOMA (caixa da copa + tronco simples)
// =============================================================================================
function aabb(pos) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1], z = pos[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  return { x0, x1, y0, y1, z0, z1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, h: y1 - y0, d: z1 - z0 };
}
/** parâmetros do tronco LOD a partir da casca real da espécie: centro, base, raio e altura */
function trunkXform(barkPos) {
  const B = aabb(barkPos), yb = Math.max(0, B.y0), h = Math.max(1.2, B.y1 - yb), yCut = yb + Math.min(1.4, Math.max(0.5, h * 0.28));
  let rSum = 0, rN = 0;
  for (let i = 0; i < barkPos.length; i += 3) if (barkPos[i + 1] <= yCut) { rSum += Math.hypot(barkPos[i] - B.cx, barkPos[i + 2] - B.cz); rN++; }
  const r0 = Math.min(0.9, Math.max(0.07, rN ? (rSum / rN) * 0.85 : 0.16)), yTop = yb + h * 0.74;
  return { cx: B.cx, yb, cz: B.cz, r0, ht: yTop - yb };
}
/** tronco LOD unitário (raio 1 na base, altura 1): 1 malha por bioma para todas as espécies, escalada por instância */
const UNIT_TRUNK = (() => { const sides = 6, pos = [], uv = [], idx = [], rings = [[0, 1.2], [0.42, 0.86], [1, 0.42]];
  rings.forEach(([y, rad], ri) => { for (let k = 0; k <= sides; k++) { const a = k / sides * TAU; pos.push(Math.cos(a) * rad, y, Math.sin(a) * rad); uv.push(k / sides, ri / 2); } });
  for (let ri = 0; ri < rings.length - 1; ri++) for (let k = 0; k < sides; k++) { const a = ri * (sides + 1) + k, b = a + 1, c = a + sides + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  return { position: new Float32Array(pos), normal: null, uv: new Float32Array(uv), index: new Uint16Array(idx) }; })();
// =============================================================================================
//  FOTOS DE ÁRVORES À DISTÂNCIA (como as fotos de partículas)
//  Cada espécie vira um cartão vertical voltado para a câmera com a FOTO da árvore (tronco + copa)
//  já iluminada e com a sombra certa para CADA HORA DO DIA (o sol muda de lado, de cor e a sombra
//  de tamanho; à noite fica azul-escura). Perto = malha real; de nearDistance até photoDistance
//  (muito além da névoa) só a foto: a floresta aparece inteira de longe e nada surge do nada.
// =============================================================================================
const PHOTO_CW = 128, PHOTO_CH = 160, PHOTO_COLS = 16, PHOTO_ROWS = 8;
const PHOTO_TMP = { cv: null };
function photoTmp() { if (!PHOTO_TMP.cv) { const c = PHOTO_TMP.cv = document.createElement('canvas'); c.width = PHOTO_CW; c.height = PHOTO_CH; } return PHOTO_TMP.cv; }
const hexRgb = h => { const c = new THREE.Color(h); return [c.r * 255, c.g * 255, c.b * 255]; };
const shadeHex = (h, k) => { const [r, g, b] = hexRgb(h), c = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${c(r)},${c(g)},${c(b)})`; };
/** sol de uma hora do dia: direção, força (dia/noite), calor do nascer/pôr, tamanho da sombra */
function photoLight(game, hour) {
  const env = game && game.env; let sd;
  if (env && typeof env.sunDirection === 'function') sd = env.sunDirection(hour, new THREE.Vector3());
  else { const ha = (hour - 12) / 12 * Math.PI, lat = 25 * Math.PI / 180; sd = new THREE.Vector3(Math.sin(-ha), Math.sin(lat) * Math.cos(ha) + 0.25, -Math.cos(ha)).normalize(); }
  const el = Math.asin(Math.max(-1, Math.min(1, sd.y))), elev = el * 180 / Math.PI;
  const day = Math.max(0, Math.min(1, (elev + 2) / 14));
  const warm = day * Math.max(0, Math.min(1, (12 - elev) / 12));
  // luz total da hora (sol + céu), relativa ao meio-dia: o quanto a foto escurece e o quanto fica quente/azulada
  const sunK = day * (0.55 + 0.45 * Math.max(0, Math.min(1, elev / 40))), ambK = 0.3 + 0.45 * day;
  const sr = 1.1 - 0.1 * (1 - warm), sg = 0.95 - 0.3 * warm, sb = 0.88 - 0.52 * warm;
  const ar = 0.42 + 0.4 * day, ag = 0.52 + 0.38 * day, ab = 0.85 + 0.15 * day;
  const lr = ambK * ar + sunK * sr, lg = ambK * ag + sunK * sg, lb = ambK * ab + sunK * sb, mx = Math.max(lr, lg, lb) / 1.65; // 1,65 ≈ meio-dia
  const darkA = Math.max(0, Math.min(0.9, 1 - Math.max(lr, lg, lb) / 1.65));
  const nightK = Math.max(0, 1 - day);
  return { sd, elev, day, warm, shadowA: 0.05 + 0.33 * day, lenK: Math.max(0.18, Math.min(1.35, 0.55 / Math.max(0.18, Math.tan(Math.max(el, 0.1))))),
    darkA, warmA: 0.28 * warm, nightA: 0.55 * nightK };
}
/** dados da foto de uma espécie: caixas reais de tronco/copa → enquadramento no cartão */
/** cor média das instâncias (tint da espécie/preset, ex.: violeta no jardim alienígena) aplicada sobre a cor base */
function avgTint(colors, n, hex) {
  const c0 = new THREE.Color(hex); if (!colors || !colors.length || !n) return '#' + c0.getHexString();
  let r = 0, g = 0, b = 0; for (let i = 0; i < n; i++) { r += colors[i * 3] ?? 1; g += colors[i * 3 + 1] ?? 1; b += colors[i * 3 + 2] ?? 1; }
  const c = new THREE.Color(Math.min(1, c0.r * r / n), Math.min(1, c0.g * g / n), Math.min(1, c0.b * b / n)); return '#' + c.getHexString();
}
function makePhotoLook(rec, cut, leafKey, barkKey) {
  const B = aabb(rec.bark.geometry.position), T = trunkXform(rec.bark.geometry.position), n = rec.instances && rec.instances.count;
  const L = rec.leaf && rec.leaf.geometry && rec.leaf.geometry.position ? aabb(rec.leaf.geometry.position) : null;
  const top = Math.max(1.2, B.y1, L ? L.y1 : 0);
  const xr = Math.max(0.35, Math.abs(B.x0), Math.abs(B.x1), L ? Math.max(Math.abs(L.x0), Math.abs(L.x1)) : 0) * 1.03;
  const kpx = Math.min((PHOTO_CW - 8) / (xr * 2), (PHOTO_CH - 8) / top);
  const leafHex = avgTint(rec.instances && rec.instances.leafColors, n, LEAF_COLORS[leafKey] || DEFAULT_LEAF);
  const barkBase = BARK_COLORS[barkKey] || '#9a8168', barkHex = barkKey && !BARK_COLORS[barkKey] ? avgTint(rec.instances && rec.instances.barkColors, n, barkBase) : barkBase;
  return { cut, leafHex, barkHex, B, L, top, kpx, trunkR: T.r0, trunkTop: Math.max(1.1, T.yb + T.ht), worldW: PHOTO_CW / kpx, worldH: PHOTO_CH / kpx };
}
/** desenha a foto de uma árvore na célula do atlas (x0..x0+128, 0..160) para uma hora do dia */
function drawTreePhoto(g, x0, look, L) {
  const W = PHOTO_CW, H = PHOTO_CH, k = look.kpx, cx = x0 + W / 2, base = H - 3, tmp = photoTmp(), tg = tmp.getContext('2d');
  g.save(); g.clearRect(x0, 0, W, H); g.beginPath(); g.rect(x0, 0, W, H); g.clip();
  // sombra da árvore no chão (comprida com sol baixo, some à noite), projetada para o lado oposto ao sol
  const shLen = Math.min(W * 0.46, look.top * k * 0.55 * L.lenK);
  if (shLen > 2) { g.save(); g.translate(cx - shLen * 0.5, base); g.scale(shLen, Math.max(3, look.top * k * 0.085));
    const rg = g.createRadialGradient(0, 0, 0.05, 0, 0, 1); rg.addColorStop(0, `rgba(8,14,10,${L.shadowA})`); rg.addColorStop(0.62, `rgba(8,14,10,${L.shadowA * 0.5})`); rg.addColorStop(1, 'rgba(8,14,10,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); }
  // tronco (afunila para cima; lado esquerdo na sombra, direito no sol)
  const tw = Math.min(0.85, Math.max(0.05, look.trunkR)) * k, yb = base, yt = base - look.trunkTop * k, tp = 0.55;
  tg.clearRect(0, 0, W, H); tg.globalCompositeOperation = 'source-over';
  const xc = cx - x0, dk = 0.6 - 0.14 * L.day, lt = 0.88 + 0.14 * L.day;
  const gr = g.createLinearGradient(cx - tw, 0, cx + tw, 0); gr.addColorStop(0, shadeHex(look.barkHex, dk)); gr.addColorStop(0.55, look.barkHex); gr.addColorStop(1, shadeHex(look.barkHex, lt));
  g.fillStyle = gr; g.beginPath(); g.moveTo(cx - tw, yb); g.lineTo(cx + tw, yb); g.lineTo(cx + tw * tp, yt); g.lineTo(cx - tw * tp, yt); g.closePath(); g.fill();
  // copa: recorte da espécie, tingido com a cor das folhas e sombreado (lado do sol claro, oposto escuro, base da copa mais escura)
  if (look.L) { const Lb = look.L, cut = cutoutTexture(look.cut, 256).image, dw = Math.max(4, (Lb.x1 - Lb.x0) * k), dh = Math.max(4, (Lb.y1 - Lb.y0) * k), dx = xc + (Lb.x0 + Lb.x1) / 2 * k - dw / 2, dy = base - Lb.y1 * k;
    tg.drawImage(cut, dx, dy, dw, dh); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = look.leafHex; tg.fillRect(0, 0, W, H); tg.globalCompositeOperation = 'source-atop';
    const dk2 = 0.26 + 0.16 * L.day, lt2 = 0.04 + 0.17 * L.day;
    const lg = tg.createLinearGradient(dx, 0, dx + dw, 0); lg.addColorStop(0, `rgba(6,12,22,${dk2})`); lg.addColorStop(0.55, 'rgba(0,0,0,0)'); lg.addColorStop(1, `rgba(255,240,205,${lt2})`);
    tg.fillStyle = lg; tg.fillRect(0, 0, W, H);
    const vg = tg.createLinearGradient(0, dy, 0, dy + dh); vg.addColorStop(0, 'rgba(255,250,230,0.08)'); vg.addColorStop(0.45, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,10,14,0.34)');
    tg.fillStyle = vg; tg.fillRect(0, 0, W, H);
    // manchas de luz/sombra na copa: quebra o tom liso e dá volume (mais realista à distância)
    { let sd = ((look.top * 97 + look.trunkR * 1000 + look.kpx * 31) | 0) || 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 80; i++) { const rx = dx + (0.06 + 0.88 * rnd()) * dw, ry = dy + (0.05 + 0.9 * rnd()) * dh, rr = (0.025 + 0.07 * rnd()) * dw, sunSide = (rx - dx) / dw;
        tg.fillStyle = sunSide > 0.45 ? `rgba(255,246,205,${0.03 + 0.08 * L.day})` : `rgba(2,10,18,${0.04 + 0.09 * (1 - L.day)})`;
        tg.beginPath(); tg.ellipse(rx, ry, rr, rr * 0.75, 0, 0, TAU); tg.fill(); } }
    tg.globalCompositeOperation = 'source-over';
    g.drawImage(tmp, x0, 0); }
  // luz da hora: escurece como o ambiente, fica quente no nascer/pôr do sol e azul-escura à noite
  if (L.darkA > 0.005 || L.warmA > 0.005 || L.nightA > 0.005) { g.globalCompositeOperation = 'source-atop';
    if (L.darkA > 0.005) { const nk = L.nightA / 0.55; g.fillStyle = `rgba(${8 + 2 * nk | 0},${14 + 6 * nk | 0},${30 + 12 * nk | 0},${L.darkA})`; g.fillRect(x0, 0, W, H); }
    if (L.warmA > 0.005) { g.fillStyle = `rgba(255,132,54,${L.warmA})`; g.fillRect(x0, 0, W, H); }
    g.globalCompositeOperation = 'source-over'; }
  g.restore();
}
/** atlas ÚNICO de fotos de árvores (compartilhado por todos os biomas): uma célula por espécie (mesma espécie em biomas
 *  diferentes repete a célula), refeito inteiro para a hora do dia atual. Material único = um shader só para todos os biomas. */
class TreePhotoAtlas {
  constructor() {
    const cv = this.cv = document.createElement('canvas'); cv.width = PHOTO_CW * PHOTO_COLS; cv.height = PHOTO_CH * PHOTO_ROWS;
    this.g = cv.getContext('2d'); this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.map = new Map(); this.cells = []; this.hour = -1; this.mat = null; this.warned = false;
  }
  /** índice da célula (coluna,linha) para uma espécie; cria na primeira vez */
  cell(look) {
    // chave quantizada: a mesma espécie em biomas diferentes (mesmo preset, outro seed) cai na mesma célula
    const hx = h => { const c = hexRgb(h); return c.map(v => Math.round(v / 24)).join(','); };
    const key = [look.cut, hx(look.leafHex), hx(look.barkHex), Math.round(look.top / 2), Math.round(look.kpx * 2), Math.round(look.trunkR * 10), Math.round(look.trunkTop * 2)].join('|');
    let i = this.map.get(key); if (i !== undefined) return i;
    if (this.cells.length >= PHOTO_COLS * PHOTO_ROWS) { const j = this.cells.findIndex(l => l && l.cut === look.cut); i = j >= 0 ? j : 0; this.map.set(key, i); return i; }
    i = this.cells.length; this.cells[i] = look; this.map.set(key, i); return i;
  }
  /** refaz todas as fotos para a hora do dia atual (sol + sombra daquela hora) */
  ensure(game, hour) {
    if (this.hour === hour) return; const L = photoLight(game, hour), g = this.g;
    for (let i = 0; i < this.cells.length; i++) { const look = this.cells[i]; if (!look) continue; g.save(); g.translate((i % PHOTO_COLS) * PHOTO_CW, Math.floor(i / PHOTO_COLS) * PHOTO_CH); drawTreePhoto(g, 0, look, L); g.restore(); }
    this.hour = hour; this.tex.needsUpdate = true;
  }
  material() {
    if (this.mat) return this.mat; const { texture, uv } = TSL, m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
    const t = texture(this.tex, uv()); m.colorNode = t.rgb; m.opacityNode = t.a.mul(TSL.attribute('alpha', 'float')); m.alphaTest = 0.45; m.fog = true;
    m.userData.noGBuffer = true; this.mat = m; return m;
  }
}
const TREE_FOTOS = new TreePhotoAtlas();

/** redistribui as instâncias de todas as espécies numa grade com ruído cobrindo [-150,150]² (bloco inteiro) */
function spreadEven(recs, seed) {
  const N = recs.reduce((a, r) => a + ((r.instances && r.instances.count) || 0), 0); if (!N) return;
  let sd = ((seed * 9301 + 49297) >>> 0) || 1; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const c = Math.ceil(Math.sqrt(N)), cell = 300 / c, slots = [];
  for (let i = 0; i < c; i++) for (let j = 0; j < c; j++) slots.push([-150 + (i + 0.15 + rnd() * 0.7) * cell, -150 + (j + 0.15 + rnd() * 0.7) * cell]);
  for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
  let k = 0; for (const r of recs) { const n = r.instances && r.instances.count; if (!n) continue; const m = r.instances.matrices;
    for (let i = 0; i < n; i++, k++) { m[i * 16 + 12] = slots[k][0]; m[i * 16 + 14] = slots[k][1]; } }
}

/** chamado por nexo.js (import dinâmico) para preencher o grupo vazio que já está na cena */
export function fillBiome(game, s, group) {
  const p = s.params || {};
  const biome = generateBiome({ preset: p.preset ?? p.bioma, seed: p.seed, trees: p.trees, understory: p.understory ?? p.subBosque, density: p.density ?? 1 });
  // reassenta cada planta no terreno de verdade da Nexo (a mesma conta que CX.scatter usa em scene.js: soma a
  // posição do objeto, pergunta ao terreno real e tira a posição de volta — aqui já ficamos direto em mundo).
  const off = s.position || [0, 0, 0];
  const groundY = (x, z) => { if (!game.physics.ground) return null; const h = game.physics.groundAt(x + off[0], z + off[2]); return h === null ? null : h - off[1]; };
  // a BIOMA sempre gera num terreno fixo de 300×300 m (TERRAIN_SIZE); `size` só reamostra o espaçamento das
  // plantas nessa área para caber no `size` pedido — não redimensiona a planta em si, só a distribuição no chão.
  const K = Math.max(0.1, (p.size ?? 300) / 300);
  const meshes = [];
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  // clareiras: nada nasce dentro de avoid / avoidUnderstory: [[x,z,raio]] em coordenadas de mundo
  const avoid = p.avoid || [], avoidU = p.avoidUnderstory || avoid;
  const keepMask = (matrices, count, list) => { const k = new Uint8Array(count); if (!list.length) { k.fill(1); return k; }
    for (let i = 0; i < count; i++) { const x = matrices[i * 16 + 12] * K + off[0], z = matrices[i * 16 + 14] * K + off[2]; k[i] = list.some(([ax, az, r]) => (x - ax) * (x - ax) + (z - az) * (z - az) < r * r) ? 0 : 1; }
    return k; };
  /** liga um InstancedMesh ao recorte por distância. Com WebAssembly as matrizes/cores originais ficam na memória linear
   *  do WASM e o filtro grava as instâncias visíveis direto no atributo que vai para a GPU (sem loop em JS, sem lixo por quadro,
   *  e só o trecho usado é enviado — update range). Sem WASM: cópia em arrays JS e o recorte no caminho antigo. */
  const wireLod = (im, xz, o = {}) => {
    const n = xz.length / 2, wasm = game._cullWasm && game._cullWasm.ok ? game._cullWasm : null, hasC = !!im.instanceColor;
    let W = null;
    if (wasm) {
      const pxz = wasm.alloc(n * 2), pm = wasm.alloc(n * 16), pc = hasC ? wasm.alloc(n * 3) : -1, om = wasm.alloc(n * 16), oc = hasC ? wasm.alloc(n * 3) : -1;
      if (pxz >= 0 && pm >= 0 && om >= 0 && (!hasC || (pc >= 0 && oc >= 0))) {
        new Float32Array(wasm.buffer, pxz, n * 2).set(xz);
        new Float32Array(wasm.buffer, pm, n * 16).set(im.instanceMatrix.array);
        if (hasC) new Float32Array(wasm.buffer, pc, n * 3).set(im.instanceColor.array);
        // saída na memória do WASM; o atributo da GPU continua com array próprio (tamanho exato) para o envio parcial funcionar
        W = { xz: pxz, m: pm, c: pc, om, oc, hasC, outM: new Float32Array(wasm.buffer, om, n * 16), outC: hasC ? new Float32Array(wasm.buffer, oc, n * 3) : null };
      }
    }
    Object.assign(im.userData, { tree: !!o.tree, lod: o.lod || null, n, xz, wasm: W, allM: W ? null : im.instanceMatrix.array.slice(), allC: W ? null : (hasC ? im.instanceColor.array.slice() : null) });
  };
  const geoFrom = geoData => { const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(geoData.position, 3));
    if (geoData.normal) geo.setAttribute('normal', new THREE.Float32BufferAttribute(geoData.normal, 3)); else geo.computeVertexNormals();
    if (geoData.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(geoData.uv, 2));
    if (geoData.color) geo.setAttribute('color', new THREE.Float32BufferAttribute(geoData.color, 3));
    if (geoData.index) geo.setIndex(new THREE.BufferAttribute(geoData.index, 1)); return geo; };
  /** monta 1 InstancedMesh a partir de uma geometria extraída/gerada + matrizes + cores por instância opcionais */
  function addInstanced(geoData, count, matrices, colors, mat, keep, o = {}) {
    if (!geoData || !count || !geoData.position || !geoData.position.length) return null;
    const geo = geoFrom(geoData);
    const items = [];
    for (let i = 0; i < count; i++) {
      if (keep && !keep[i]) continue;
      _m.fromArray(matrices, i * 16); _m.decompose(_p, _q, _s); _p.x *= K; _p.z *= K;
      const gy = groundY(_p.x, _p.z); if (gy !== null) _p.y = gy;
      _e.setFromQuaternion(_q, 'YXZ');
      const it = { position: [_p.x, _p.y, _p.z], rotation: [_e.x, _e.y, _e.z], scale: [_s.x, _s.y, _s.z] };
      if (colors) it.color = new THREE.Color(colors[i * 3] ?? 1, colors[i * 3 + 1] ?? 1, colors[i * 3 + 2] ?? 1);
      items.push(it);
    }
    if (!items.length) return null;
    const im = instanced(geo, mat, items, { cast: o.cast !== false });
    im.receiveShadow = true; im.userData.noCollide = true; im.name = o.name || mat.name || 'biome';
    const xz = new Float32Array(items.length * 2); items.forEach((it, i) => { xz[i * 2] = it.position[0] + off[0]; xz[i * 2 + 1] = it.position[2] + off[2]; });
    wireLod(im, xz, { tree: !!o.tree, lod: o.lod || null });
    group.add(im); meshes.push(im); return items;
  }
  /** LOD distante fundido: 1 InstancedMesh por tipo de copa/tronco para o bioma inteiro (antes: 1–2 por espécie → dezenas de draw calls) */
  function addFarMerged(list, geoData, mat, name) {
    if (!list.length) return 0;
    const geo = geoFrom(geoData), n = list.length, im = new THREE.InstancedMesh(geo, mat, n), xz = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const it = list[i]; im.setMatrixAt(i, it.m); if (it.color) im.setColorAt(i, it.color); xz[i * 2] = it.x; xz[i * 2 + 1] = it.z; }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = false; im.receiveShadow = true; im.userData.noCollide = true; im.name = name; im.computeBoundingSphere();
    wireLod(im, xz, { tree: true, lod: 'far' });
    group.add(im); meshes.push(im); return n;
  }
  // troncos sólidos (solid:true, padrão): 1 caixa estática por árvore, do tamanho do tronco — jogador, inimigos e robô não atravessam
  const solid = p.solid !== false, trunk = p.trunk ?? 0.5, colliders = [];
  const addTrunks = items => { if (!solid || !items) return; const M = new THREE.Matrix4();
    for (const it of items) { const sc = Math.max(0.3, it.scale[1]); M.makeTranslation(it.position[0] + off[0], it.position[1] + off[1] + 2 * sc, it.position[2] + off[2]); colliders.push(game.physics.addBox(M, [trunk * sc, 4 * sc, trunk * sc], null)); } };

  // spread:'even' → mata fechada cobrindo o bloco inteiro (árvores e, por padrão, também o sub-bosque)
  if (p.spread === 'even') { const sd = p.seed ?? 1; spreadEven(biome.trees, sd); if (p.spreadUnderstory !== false) spreadEven(biome.understory, (sd * 7 + 7919) >>> 0); }

  const lodOn = p.lod !== false, nearT = p.nearDistance ?? 52;
  let arvores = 0, lodCount = 0;
  const photoItems = []; let photoLookCount = 0;
  /** guarda posição e tamanho de cada árvore para o cartão com foto do LOD distante */
  const collectPhotos = (rec, keep, n, cell, look) => {
    const matrices = rec.instances.matrices;
    for (let i = 0; i < n; i++) {
      if (keep && !keep[i]) continue;
      _m.fromArray(matrices, i * 16); _m.decompose(_p, _q, _s); _p.x *= K; _p.z *= K;
      const gy = groundY(_p.x, _p.z); if (gy !== null) _p.y = gy;
      const sxz = Math.max(0.5, (Math.abs(_s.x) + Math.abs(_s.z)) * 0.5), sy = Math.max(0.5, Math.abs(_s.y));
      photoItems.push({ x: _p.x, y: _p.y, z: _p.z, wx: _p.x + off[0], wz: _p.z + off[2], w: look.worldW * sxz, h: look.worldH * sy, cell });
    }
  };
  for (const rec of biome.trees) {
    const n = rec.instances.count; if (!n) continue; const keep = keepMask(rec.instances.matrices, n, avoid);
    const barkKey = rec.bark && rec.bark.material, leafKey = rec.leaf && rec.leaf.material;
    const placed = rec.bark ? addInstanced(rec.bark.geometry, n, rec.instances.matrices, rec.instances.barkColors, matFor(barkKey), keep, { tree: true, lod: 'near', cast: true, name: 'bark' }) : null;
    if (rec.leaf) addInstanced(rec.leaf.geometry, n, rec.instances.matrices, rec.instances.leafColors, matFor(leafKey), keep, { tree: true, lod: 'near', cast: true, name: /needle|cypress/i.test(leafKey || '') ? 'needleCard' : 'leafCard' });
    addTrunks(placed); arvores += placed ? placed.length : 0;
    if (lodOn && rec.leaf && rec.leaf.geometry && rec.leaf.geometry.position && rec.bark && rec.bark.geometry && rec.bark.geometry.position) {
      const cut = /needle|cypress/i.test(leafKey || '') ? 'biomaPine' : /palmFrond|banana/i.test(leafKey || '') ? 'biomaPalm' : 'biomaCanopy';
      const look = makePhotoLook(rec, cut, leafKey, barkKey), cell = TREE_FOTOS.cell(look);
      collectPhotos(rec, keep, n, cell, look); photoLookCount++;
      lodCount++;
    }
  }
  // malha dos cartões com foto (1 draw call por bioma, material/atlas compartilhados entre todos os biomas)
  let photoMesh = null, photoPos = null, photoUv = null, photoA = null;
  if (lodOn && photoLookCount && photoItems.length) {
    TREE_FOTOS.ensure(game, 12);
    const nQ = photoItems.length, geo = new THREE.BufferGeometry();
    photoPos = new THREE.BufferAttribute(new Float32Array(nQ * 12), 3); photoPos.setUsage(THREE.DynamicDrawUsage);
    photoUv = new THREE.BufferAttribute(new Float32Array(nQ * 8), 2); photoUv.setUsage(THREE.DynamicDrawUsage);
    photoA = new THREE.BufferAttribute(new Float32Array(nQ * 4).fill(1), 1); photoA.setUsage(THREE.DynamicDrawUsage);
    const idx = new Uint32Array(nQ * 6); for (let i = 0; i < nQ; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
    const nrm = new Float32Array(nQ * 12); for (let i = 0; i < nQ * 4; i++) nrm[i * 3 + 1] = 1;
    geo.setAttribute('position', photoPos); geo.setAttribute('uv', photoUv); geo.setAttribute('alpha', photoA); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.setDrawRange(0, 6);
    photoMesh = new THREE.Mesh(geo, TREE_FOTOS.material()); photoMesh.frustumCulled = false; photoMesh.name = 'lodFotos'; photoMesh.castShadow = false; photoMesh.receiveShadow = false; photoMesh.userData.noCollide = true;
    group.add(photoMesh);
  }
  for (const rec of biome.understory) {
    const n = rec.instances.count; if (!n) continue; const keep = keepMask(rec.instances.matrices, n, avoidU);
    for (const part of rec.parts) { const key = part.material || ''; addInstanced(part.geometry, n, rec.instances.matrices, rec.instances.colors, matFor(key), keep, { cast: !!rec.shadow, name: key || 'under' }); }
  }
  // recorte POR PLANTA (não por bloco): a cada ~10 quadros, se a câmera andou, cada InstancedMesh passa a desenhar só as
  // instâncias perto dela — árvores: malha completa até nearDistance e LOD até viewDistance; sub-bosque até understoryDistance.
  // Mesmos draw calls, uma fração dos triângulos.
  // distância do LOD por qualidade (baixa 140 · média 230 · alta 330 m) — os cartões de copa distantes custam ~34 triângulos por
  // árvore, então a floresta inteira aparece até longe sem custo: nada mais surge do nada no horizonte.
  const q = (game.settings && game.settings.quality) ?? 1;
  const wasm = game._cullWasm && game._cullWasm.ok ? game._cullWasm : null;
  const viewT = p.viewDistance ?? p.distance ?? ([140, 230, 330][q] ?? 150), viewU = p.understoryDistance ?? Math.min(viewT, [46, 62, 85][q] ?? 62);
  // as fotos das árvores vão MUITO além do LOD: visíveis até sumirem na névoa (nada aparece do nada no horizonte)
  const photoT = p.photoDistance ?? ([380, 620, 850][q] ?? 620);
  // game._arvK (Opções → "Árvores detalhadas": perto 0,55 · médio 1 · longe 1,45) escala a distância da malha completa; o LOD de
  // cartões cobre o resto até viewDistance (que só cresce com "longe"). Mudou a opção → refaz na hora.
  let near2 = 0, photo2 = 0, viewU2 = 0, kAtual = -1; const last = new THREE.Vector3(1e9, 0, 0);
  const dist = () => { const K = game._arvK ?? 1; kAtual = K; near2 = Math.min(nearT * K, photoT) ** 2; const pK = K > 1 ? photoT * Math.min(K, 1.25) : photoT; photo2 = pK * pK; const u = viewU * Math.min(1, K * 1.1); viewU2 = u * u; last.set(1e9, 0, 0); };
  dist();
  // recorte: cada InstancedMesh passa a desenhar só as instâncias na faixa de distância certa (malha completa perto, fotos longe).
  const _cr = new THREE.Vector3(), _sdv = new THREE.Vector3();
  const recut = () => {
    const cam = game.camera.position, cx = cam.x, cz = cam.z;
    for (const m of meshes) {
      const U = m.userData, far = U.tree && U.lod === 'far'; let k = 0;
      // o LOD de cartões cruzados foi aposentado: perto = malha completa; longe = foto (billboard) com transição suave
      if (far) { m.count = 0; m.visible = false; continue; }
      const min2 = U.tree ? -1 : -1, max2 = U.tree ? near2 : viewU2;
      if (U.wasm) {
        // WASM: filtra na memória linear e devolve as visíveis compactadas; copia só o trecho usado e sobe só ele (update range)
        const W = U.wasm; k = wasm.select(W.xz, W.m, W.c, W.om, W.oc, U.n, cx, cz, min2, max2, W.hasC ? 1 : 0);
        m.count = k; m.visible = k > 0;
        const at = m.instanceMatrix; at.clearUpdateRanges(); if (k) { at.array.set(W.outM.subarray(0, k * 16)); at.addUpdateRange(0, k * 16); at.needsUpdate = true; }
        const ct = m.instanceColor; if (ct) { ct.clearUpdateRanges(); if (k) { ct.array.set(W.outC.subarray(0, k * 3)); ct.addUpdateRange(0, k * 3); ct.needsUpdate = true; } else ct.needsUpdate = true; }
      } else {
        const A = m.instanceMatrix.array, C = m.instanceColor && U.allC ? m.instanceColor.array : null;
        for (let i = 0; i < U.n; i++) {
          const dx = U.xz[i * 2] - cx, dz = U.xz[i * 2 + 1] - cz, d2 = dx * dx + dz * dz;
          if (U.tree) { if (far ? !(d2 > near2 && d2 <= photo2) : !(d2 <= near2)) continue; } else if (d2 > viewU2) continue;
          A.set(U.allM.subarray(i * 16, i * 16 + 16), k * 16); if (C) C.set(U.allC.subarray(i * 3, i * 3 + 3), k * 3); k++;
        }
        m.count = k; m.visible = k > 0; m.instanceMatrix.needsUpdate = true; if (C) m.instanceColor.needsUpdate = true;
      }
    }
    // fotos das árvores: cartões verticais virados para a câmera, com a foto da hora do dia (sol + sombra) certa.
    // A foto é refeita quando a hora arredondada muda (cada hora do dia tem a sua foto); o lado iluminado acompanha o sol.
    if (photoMesh) {
      const env = game.env, rawH = env && typeof env.time === 'number' ? env.time : 12, hour = ((Math.round(rawH) % 24) + 24) % 24;
      TREE_FOTOS.ensure(game, hour);
      _cr.setFromMatrixColumn(game.camera.matrixWorld, 0); _cr.y = 0; if (_cr.lengthSq() < 1e-6) _cr.set(1, 0, 0); _cr.normalize();
      const sd = env && typeof env.sunDirection === 'function' ? env.sunDirection(hour, _sdv) : _sdv.set(0.4, 0.8, 0.2);
      const flip = _cr.x * sd.x + _cr.z * sd.z < 0, P = photoPos.array, U = photoUv.array, A = photoA.array, AW = TREE_FOTOS.cv.width, AH = TREE_FOTOS.cv.height, upad = 1.5 / AW, vpad = 1.5 / AH;
      const nT = Math.sqrt(near2), fadeT = Math.max(1, nT - 10), fade2 = fadeT * fadeT;
      let k = 0;
      for (const it of photoItems) {
        const dx = it.wx - cx, dz = it.wz - cz, d2 = dx * dx + dz * dz; if (d2 <= fade2 || d2 > photo2) continue;
        const dAt = Math.sqrt(d2), al = Math.max(0, Math.min(1, (dAt - fadeT) / Math.max(0.001, nT - fadeT)));
        const hw = it.w * 0.5, rx = _cr.x * hw, rz = _cr.z * hw, x = it.x, y = it.y, z = it.z, o = k * 12, u = k * 8, top = y + it.h;
        P[o] = x - rx; P[o + 1] = y; P[o + 2] = z - rz; P[o + 3] = x + rx; P[o + 4] = y; P[o + 5] = z + rz;
        P[o + 6] = x + rx; P[o + 7] = top; P[o + 8] = z + rz; P[o + 9] = x - rx; P[o + 10] = top; P[o + 11] = z - rz;
        const col = it.cell % PHOTO_COLS, row = Math.floor(it.cell / PHOTO_COLS), x0 = col * PHOTO_CW, y1 = (row + 1) * PHOTO_CH;
        let u0 = x0 / AW + upad, u1 = (x0 + PHOTO_CW) / AW - upad; if (flip) { const t0 = u0; u0 = u1; u1 = t0; }
        const v0 = 1 - y1 / AH + vpad, v1 = 1 - (y1 - PHOTO_CH) / AH - vpad;
        U[u] = u0; U[u + 1] = v0; U[u + 2] = u1; U[u + 3] = v0; U[u + 4] = u1; U[u + 5] = v1; U[u + 6] = u0; U[u + 7] = v1;
        A[k * 4] = al; A[k * 4 + 1] = al; A[k * 4 + 2] = al; A[k * 4 + 3] = al;
        k++;
      }
      photoMesh.visible = k > 0; photoMesh.geometry.setDrawRange(0, k * 6);
      if (k) { photoPos.needsUpdate = true; photoUv.needsUpdate = true; photoA.needsUpdate = true; }
    }
  };
  recut(); let n = 0;
  // com WASM o recorte é barato: roda a cada 3 quadros e a cada 0,5 m andados (antes: 10 quadros e 2 m) → LOD acompanha a câmera sem saltos
  const every = wasm ? 3 : 10, move2 = wasm ? 0.25 : 4;
  game.updaters.push(() => {
    if ((game._arvK ?? 1) !== kAtual) dist();
    if (++n % every !== 1) return; const cam = game.camera.position; if (cam.distanceToSquared(last) < move2) return; last.copy(cam); recut();
  });
  group.userData.bioma = { preset: biome.preset.id, seed: biome.seed, arvores, troncos: colliders.length, lod: lodCount, subBosque: biome.stats.understory, triangulos: biome.stats.triangles };
  return group;
}

