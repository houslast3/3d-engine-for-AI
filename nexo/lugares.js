/*! Nexo · lugares e objetos procedurais prontos (engine): casas com cômodos/escada/móveis, loja/mercadinho, shopping
 *  (com escada rolante e elevador), hospital, escola, navio, avião comercial (por dentro e por fora), tanque, elevador
 *  avulso, esgoto; e prefabs de rua, mercado e praia (semáforo, bueiro, prateleira, barraca, guarda-sol, prancha, console…).
 *
 *  Uso na cena JSON:
 *    { "type": "house", "params": { "w": 9, "d": 7, "floors": 2, "seed": 3 } }
 *    { "type": "store", "params": { "tipo": "mercadinho", "seed": 5 } }
 *    { "type": "mall", "params": { "seed": 21 } }
 *    { "type": "hospital" } · { "type": "school" } · { "type": "ship" } · { "type": "tank" } · { "type": "plane" }
 *    { "type": "elevator", "params": { "floors": 3, "floorHeight": 3.2 } } · { "type": "sewer", "params": { "length": 12 } }
 *  Prefabs (type:"prefab", params:{prefab}): trafficLight manhole storeShelf marketStall beachUmbrella beachTowel
 *    surfboard cooler hydrant busStop dumpster vendingMachine escalator console planeSeat acUnit
 *  As salas dos prédios usam FURNISH (complex.js): store, foodcourt, market, control (novos) além das antigas.
 */
import { THREE, PI, TAU, rng } from './core.js';
import { walls, slab, stairs, roof, building, room } from './builder.js';
import { facility, put, FURNISH, mobiliar } from './complex.js';
import { PREFABS, registerPrefab } from './props.js';
import { registerObjectType } from './scene.js';
import { Kit } from './geometry.js';
import { decorarSala, decorarNavio, decorarFachada, _colocarPrefab as pt } from './decoracao.js';

// =============================================================================================
//  PREFABS novos (rua, mercado, praia, shopping, transporte)
// =============================================================================================
registerPrefab('trafficLight', (k, p) => {
  const h = p.h ?? 4.2, col = p.color ?? 0x2c3238, st = p.state ?? 'red';
  k.cyl('metal', 0.09, 0.14, h, 0, h / 2, 0, { color: col, seg: 12 }); k.solid(0.26, h, 0.26, 0, h / 2, 0);
  k.box('metal', 0.12, 0.12, 2.0, 0, h - 0.12, 0.95, { color: col });
  k.box('plastic', 0.36, 1.05, 0.28, 0, h - 0.75, 1.86, { color: 0x1a1c1e, bevel: 0.04 });
  const lamps = [['red', h - 0.42, 0xff2a20], ['yellow', h - 0.75, 0xffc830], ['green', h - 1.08, 0x30ff60]];
  for (const [nm, y, hex] of lamps) {
    if (st === nm) k.glow(0.17, 0.17, 0.05, 0, y, 2.01, hex, 1.8);
    else k.sphere('plastic', 0.1, 0, y, 2.0, { color: hex, r: 0.5 });
  }
}, { h: 4.2, color: 0x2c3238, state: 'red' });

registerPrefab('manhole', (k, p) => {
  const R = p.r ?? 0.42, open = !!p.open;
  k.cyl('concrete', R + 0.14, R + 0.16, 0.06, 0, 0.03, 0, { color: 0x6a6c68, seg: 20 });
  if (open) {
    k.cyl('asphalt', R, R, 0.055, 0, 0.036, 0, { color: 0x080b0e, seg: 20 });
    k.cyl('metal', R, R * 0.96, 0.025, 0.35, 0.075, 0.22, { color: 0x45484a, seg: 20 });
  } else {
    k.cyl('metal', R, R, 0.045, 0, 0.062, 0, { color: 0x42464a, seg: 20 });
    for (let i = 0; i < 5; i++) k.box('metal', R * 1.5, 0.02, 0.05, 0, 0.088, -R * 0.55 + i * R * 0.275, { color: 0x2c3034 });
    k.torus('metal', R * 0.62, 0.025, 0, 0.085, 0, { rx: PI / 2, color: 0x2c3034 });
  }
}, { r: 0.42, open: false });

registerPrefab('storeShelf', (k, p) => {
  const w = p.w ?? 1.8, d = p.d ?? 0.5, h = p.h ?? 1.8, c = p.color ?? 0xe8e8e4, r = rng(p.seed ?? 1);
  k.box('metal', w, 0.06, d, 0, 0.12, 0, { color: c });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('metal', 0.05, h, 0.05, sx * (w / 2 - 0.04), h / 2, sz * (d / 2 - 0.04), { color: 0x8a8e92 });
  for (let lv = 0; lv < 3; lv++) {
    const y = 0.45 + lv * 0.55;
    k.box('metal', w - 0.08, 0.04, d - 0.06, 0, y - 0.14, 0, { color: c });
    for (let x = -w / 2 + 0.16; x < w / 2 - 0.12; x += 0.24) {
      const col = new THREE.Color().setHSL((r() * 0.9 + 0.02) % 1, 0.55, 0.48);
      k.box('plastic', 0.17, 0.24 + r() * 0.08, 0.22, x, y + 0.02, 0, { color: col, r: 0.75 });
    }
  }
  k.solid(w, h, d, 0, h / 2, 0);
}, { w: 1.8, d: 0.5, h: 1.8, color: 0xe8e8e4, seed: 1 });

registerPrefab('marketStall', (k, p) => {
  const w = p.w ?? 2.4, d = p.d ?? 1.1, h = p.h ?? 2.1, c1 = p.color ?? 0xc23a2a, c2 = p.color2 ?? 0xf0e8d8;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('wood', 0.08, h, 0.08, sx * (w / 2 - 0.08), h / 2, sz * (d / 2 - 0.08), { color: 0x7a5a3a });
  k.box('wood', w, 0.07, d, 0, 0.9, 0, { color: 0x9a7a4a });
  k.box('fabric', w + 0.2, 0.05, d + 0.2, 0, 0.83, 0, { color: 0x8a6a44 });
  for (let i = 0; i < 6; i++) k.box('fabric', w / 6, 0.04, d + 0.5, -w / 2 + (i + 0.5) * w / 6, h + 0.05, 0, { color: i % 2 ? c1 : c2, rx: -0.2 });
  const r = rng(p.seed ?? 3);
  for (let i = 0; i < 5; i++) {
    const x = -w / 2 + 0.3 + i * (w - 0.5) / 4, col = new THREE.Color().setHSL(r() * 0.9, 0.65, 0.5);
    k.cyl('wood', 0.18, 0.14, 0.18, x, 1.02, (r() - 0.5) * 0.4, { color: 0x9a7a4a, seg: 12 });
    k.sphere('plastic', 0.09, x, 1.14, (r() - 0.5) * 0.4, { color: col, seg: 10 });
  }
  k.solid(w, 0.9, d, 0, 0.45, 0);
}, { w: 2.4, d: 1.1, h: 2.1, color: 0xc23a2a, color2: 0xf0e8d8, seed: 3 });

registerPrefab('beachUmbrella', (k, p) => {
  const c1 = p.color ?? 0xe85a3a, c2 = p.color2 ?? 0xf4f0e6;
  k.cyl('steel', 0.03, 0.035, 2.3, 0, 1.15, 0, { color: 0xdadada, seg: 8 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.box('fabric', 2.3, 0.035, 0.34, Math.cos(a) * 0.62, 2.32 - 0.18, Math.sin(a) * 0.62, { color: i % 2 ? c1 : c2, ry: -a + PI / 2, rx: 0.3 }); }
  k.sphere('plastic', 0.06, 0, 2.46, 0, { color: c1, seg: 8 });
  k.solid(0.12, 2.3, 0.12, 0, 1.15, 0);
}, { color: 0xe85a3a, color2: 0xf4f0e6 });

registerPrefab('beachTowel', (k, p) => {
  const c1 = p.color ?? 0x3a8ab8, c2 = p.color2 ?? 0xf4f0e6, w = p.w ?? 0.95, l = p.l ?? 1.9;
  for (let i = 0; i < 6; i++) k.box('fabric', w, 0.02, l / 6, 0, 0.012, -l / 2 + (i + 0.5) * l / 6, { color: i % 2 ? c1 : c2, r: 0.95 });
}, { color: 0x3a8ab8, color2: 0xf4f0e6, w: 0.95, l: 1.9 });

registerPrefab('surfboard', (k, p) => {
  const c = p.color ?? 0x4ab8c8;
  k.capsule('paint', 0.26, 1.75, 0, 0.22, 0, { rz: PI / 2, color: c, seg: 16 });
  k.box('paint', 0.12, 0.02, 1.9, 0, 0.47, 0, { color: 0xf4f0e4 });
  k.solid(1.9, 0.42, 0.5, 0, 0.2, 0);
}, { color: 0x4ab8c8 });

registerPrefab('cooler', (k, p) => {
  const c = p.color ?? 0x2a6aa8;
  k.box('plastic', 0.72, 0.42, 0.42, 0, 0.22, 0, { color: c, bevel: 0.04 });
  k.box('plastic', 0.74, 0.08, 0.44, 0, 0.47, 0, { color: 0xc8c8c8, bevel: 0.03 });
  k.box('plastic', 0.4, 0.05, 0.06, 0, 0.55, 0, { color: 0x222222 });
  k.solid(0.74, 0.52, 0.44, 0, 0.26, 0);
}, { color: 0x2a6aa8 });

registerPrefab('hydrant', (k, p) => {
  const c = p.color ?? 0xc02a20;
  k.cyl('paint', 0.13, 0.16, 0.62, 0, 0.31, 0, { color: c, seg: 12 });
  k.sphere('paint', 0.14, 0, 0.66, 0, { color: c, seg: 10 });
  k.cyl('paint', 0.07, 0.07, 0.42, 0, 0.42, 0, { rz: PI / 2, color: c, seg: 8 });
  k.cyl('paint', 0.09, 0.09, 0.18, 0, 0.02, 0, { color: 0x8a8a8a, seg: 12 });
  k.solid(0.34, 0.7, 0.34, 0, 0.35, 0);
}, { color: 0xc02a20 });

registerPrefab('busStop', (k, p) => {
  const w = p.w ?? 3.2, c = p.color ?? 0x3a6a8a;
  k.box('metal', w, 0.1, 1.4, 0, 2.45, 0, { color: 0x8a9098 });
  for (const sx of [-1, 1]) k.cyl('steel', 0.05, 0.05, 2.4, sx * (w / 2 - 0.1), 1.2, -0.55, { color: 0x6a7078, seg: 10 });
  k.box('glass', w - 0.3, 1.9, 0.04, 0, 1.2, -0.62, { color: 0x9ac0d0 });
  k.box('wood', w - 0.6, 0.07, 0.42, 0, 0.48, -0.35, { color: 0x8a6a4a });
  k.box('paint', 0.5, 0.72, 0.06, w / 2 + 0.3, 2.1, 0.2, { color: c });
  k.solid(w - 0.4, 2.4, 0.2, 0, 1.2, -0.55);
}, { w: 3.2, color: 0x3a6a8a });

registerPrefab('dumpster', (k, p) => {
  const c = p.color ?? 0x2f6a3a;
  k.box('metal', 1.9, 1.05, 1.1, 0, 0.6, 0, { color: c, bevel: 0.06 });
  k.box('metal', 1.95, 0.08, 1.14, 0, 1.17, -0.2, { color: 0x24502e, bevel: 0.03, rx: -0.12 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl('rubber', 0.11, 0.11, 0.08, sx * 0.75, 0.1, sz * 0.42, { rz: PI / 2, color: 0x1a1a1a, seg: 10 });
  k.solid(1.9, 1.15, 1.1, 0, 0.58, 0);
}, { color: 0x2f6a3a });

registerPrefab('vendingMachine', (k, p) => {
  const c = p.color ?? 0xb02a2a;
  k.box('metal', 0.95, 1.95, 0.75, 0, 0.98, 0, { color: c, bevel: 0.05 });
  k.box('glass', 0.78, 1.15, 0.03, 0, 1.25, 0.38, { color: 0x203848 });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) k.box('plastic', 0.12, 0.16, 0.03, -0.26 + j * 0.17, 1.68 - i * 0.28, 0.4, { color: new THREE.Color().setHSL((i * 0.27 + j * 0.13) % 1, 0.6, 0.5) });
  k.glow(0.5, 0.1, 0.03, 0, 0.45, 0.39, 0x9ad8ff, 1.2);
  k.solid(0.95, 1.95, 0.75, 0, 0.98, 0);
}, { color: 0xb02a2a });

registerPrefab('acUnit', (k, p) => {
  k.box('metal', 0.9, 0.6, 0.7, 0, 0.32, 0, { color: 0xd8d8d2, bevel: 0.04 });
  k.cyl('metal', 0.22, 0.22, 0.04, 0, 0.63, 0, { color: 0x4a4e52, seg: 16 });
  for (let i = 0; i < 4; i++) k.box('metal', 0.42, 0.02, 0.03, 0, 0.65, -0.1 + i * 0.07, { color: 0x2a2e32 });
  k.solid(0.9, 0.62, 0.7, 0, 0.31, 0);
}, {});

registerPrefab('console', (k, p) => {
  const w = p.w ?? 1.6, c = p.color ?? 0x3a4048;
  k.box('metal', w, 0.75, 0.6, 0, 0.4, 0, { color: c, bevel: 0.04 });
  k.box('metal', w, 0.06, 0.55, 0, 0.86, -0.12, { color: 0x2a3038, bevel: 0.02, rx: -0.5 });
  const n = Math.max(2, Math.round(w / 0.55));
  for (let i = 0; i < n; i++) k.glow(0.34, 0.24, 0.03, -w / 2 + (i + 0.5) * w / n, 1.05, 0.02, p.glow ?? 0x5ad8ff, 1.5, { rx: -0.35 });
  for (let i = 0; i < 6; i++) k.box('plastic', 0.05, 0.03, 0.05, -w / 2 + 0.18 + i * 0.14, 0.92, 0.14, { color: i % 3 === 0 ? 0xff4030 : 0x30ff80 });
  k.solid(w, 0.9, 0.6, 0, 0.45, 0);
}, { w: 1.6, color: 0x3a4048, glow: 0x5ad8ff });

registerPrefab('planeSeat', (k, p) => {
  const c = p.color ?? 0x2a3a5a;
  k.box('fabric', 0.48, 0.12, 0.46, 0, 0.46, 0, { color: c, bevel: 0.04 });
  k.box('fabric', 0.46, 0.62, 0.1, 0, 0.82, 0.22, { color: c, bevel: 0.04, rx: 0.12 });
  for (const sx of [-1, 1]) k.box('plastic', 0.06, 0.08, 0.4, sx * 0.27, 0.56, 0, { color: 0x8a8e92 });
  k.cyl('steel', 0.03, 0.03, 0.4, 0, 0.22, 0, { color: 0x6a6e72, seg: 8 });
  k.solid(0.54, 1.0, 0.5, 0, 0.5, 0);
}, { color: 0x2a3a5a });

registerPrefab('escalator', (k, p) => {
  const rise = p.rise ?? 3.2, run = p.run ?? 4.4, w = p.width ?? 1.1, steps = Math.max(6, Math.round(rise / 0.16)), sd = run / steps;
  const mat = p.material || 'steel', col = p.color ?? 0x9aa0a6;
  for (let i = 0; i < steps; i++) {
    const y1 = (i + 1) * rise / steps, z0 = i * sd;
    k.box(mat, w, 0.05, sd * 0.92, 0, y1, z0 + sd / 2, { color: i % 2 ? col : 0x7a8086 });
    k.box('rubber', w, 0.02, 0.05, 0, y1 + 0.03, z0 + 0.05, { color: 0x2a2c2e });
    const hs = Math.min(y1, 0.45); k.solid(w, hs, sd, 0, y1 - hs / 2, z0 + sd / 2); // só a espessura: maciça até o piso, tampava a chegada do lance de baixo
  }
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.04);
    k.box('glass', 0.05, 1.05, run, x, rise / 2 + 0.5, run / 2, { color: 0x9ac0d0, rx: -Math.atan2(rise, run), opacity: 0.45 });
    k.rod('rubber', [x, 1.02, 0.1], [x, rise + 1.02, run - 0.1], 0.045, { color: 0x1a1c1e });
  }
  k.box('steel', w + 0.3, 0.12, 0.35, 0, 0.05, 0, { color: col });
  k.box('steel', w + 0.3, 0.12, 0.35, 0, rise + 0.05, run, { color: col });
}, { rise: 3.2, run: 4.4, width: 1.1, material: 'steel', color: 0x9aa0a6 });

// =============================================================================================
//  CASA procedural: cômodos + móveis + escada funcional (2+ andares)
// =============================================================================================
function buildHouse(k, p = {}) {
  const W = p.w ?? 9, D = p.d ?? 7, floors = Math.max(1, p.floors ?? 1), FH = p.floorHeight ?? 3, t = p.thickness ?? 0.25, r = rng(p.seed ?? 1);
  const pal = [['brick', '#9a6a54'], ['plaster', '#d8cdb8'], ['plaster', '#c8b898'], ['wood', '#9a7a58'], ['stone', '#a8a092'], ['concrete', '#a8a6a0']];
  const pick = pal[Math.floor(r() * pal.length)];
  const mat = p.material || pick[0], col = p.color || pick[1];
  const roofT = p.roof || (floors > 1 ? 'flat' : (r() < 0.6 ? 'gable' : 'hip'));
  building(k, { w: W, d: D, floors, floorHeight: FH, thickness: t, material: mat, color: col, inside: p.inside || 'plaster', insideColor: p.insideColor || '#ddd4c2', floor: p.floor || (r() < 0.5 ? 'floorWood' : 'parquet'), roof: roofT, roofColor: p.roofColor || '#5a4438', stairs: floors > 1, lights: p.lights !== false, windows: p.windows || { every: 2.6, width: 1.2, height: 1.35, sill: 0.95 }, door: p.door === false ? false : { side: 'south', at: p.doorAt ?? 0.5, width: 1.4 } });
  if (p.furnish === false) return;
  // área útil: o lado leste fica reservado para a escada em casas de 2+ andares
  const x0 = t + 0.05, z0 = t + 0.05, x1 = W - (floors > 1 ? t + 1.75 : t + 0.05), z1 = D - t - 0.05;
  const splitZ = z0 + (z1 - z0) * 0.56, splitX = x0 + (x1 - x0) * 0.55;
  for (let f = 0; f < floors; f++) {
    const y = f * FH;
    walls(k, { path: [[x0, splitZ], [x1, splitZ]], y, height: FH, thickness: 0.12, material: 'plaster', color: 0xe2dac8, openings: [[{ type: 'door', at: (x1 - x0) * 0.45, width: 0.9, inward: false, color: 0x7a5a3c }]], skirting: true });
    walls(k, { path: [[splitX, z0], [splitX, splitZ]], y, height: FH, thickness: 0.12, material: 'plaster', color: 0xe2dac8, openings: [[{ type: 'door', at: (splitZ - z0) * 0.55, width: 0.9, inward: false, color: 0x7a5a3c }]], skirting: true });
    const tipos = f === 0 ? ['living', 'kitchen', 'bedroom'] : (r() < 0.5 ? ['bedroom', 'bathroom', 'office'] : ['living', 'kitchen', 'bedroom']);
    const c0w = Math.max(2, x1 - x0), c0d = Math.max(1.6, z1 - splitZ), c1w = Math.max(2, splitX - x0), c1d = Math.max(1.6, splitZ - z0 - 0.06), c2w = Math.max(2, x1 - splitX - 0.12), c2d = Math.max(1.6, splitZ - z0 - 0.06);
    const zj = (splitZ - z0) * 0.55, zCasa1 = [[0.45 * c1w - 0.85, c1d - 1.2, 0.45 * c1w + 0.85, c1d + 0.3], [c1w - 1.15, zj - 0.85, c1w + 0.3, zj + 0.85]];
    const zCasa0 = [[0.45 * c0w - 0.85, -0.4, 0.45 * c0w + 0.85, 1.2]], zCasa2 = [[-0.3, zj - 0.85, 1.15, zj + 0.85]];
    const vao = z => z.map(q => [q[0] + 0.35, q[1] + 0.35, q[2] - 0.35, q[3] - 0.35]), rua = W * (p.doorAt ?? 0.5) - x0; // passagens que nenhum móvel pode fechar
    k.push(x0, y + 0.03, splitZ + 0.06, 0); mobiliar(k, tipos[0], c0w, c0d, r, { zonas: zCasa0, portas: [...vao(zCasa0), ...(f === 0 && p.door !== false ? [[rua - 0.6, c0d - 0.95, rua + 0.6, c0d + 0.1]] : [])] }); k.pop();
    k.push(x0, y + 0.03, z0, 0); mobiliar(k, tipos[1], c1w, c1d, r, { zonas: zCasa1, portas: vao(zCasa1) }); k.pop();
    k.push(splitX + 0.06, y + 0.03, z0, 0); mobiliar(k, tipos[2], c2w, c2d, r, { zonas: zCasa2, portas: vao(zCasa2) }); k.pop();
  }
}

// =============================================================================================
//  LOJA / MERCADINHO
// =============================================================================================
function buildStore(k, p = {}) {
  const mercado = p.tipo === 'mercadinho', W = p.w ?? (mercado ? 10 : 13), D = p.d ?? 8, FH = 3.3, t = 0.25, r = rng(p.seed ?? 4);
  const nome = p.nome || (mercado ? 'MERCADINHO' : 'LOJA');
  const cor = p.color || (mercado ? '#c8b060' : '#c06a4a');
  building(k, { w: W, d: D, floors: 1, floorHeight: FH, thickness: t, material: p.material || 'concrete', color: cor, inside: 'plaster', insideColor: '#ece6d8', floor: 'tiles', floorColor: 0xe8e4da, roof: 'flat', roofColor: '#66665f', stairs: false, lights: true, windows: { every: 2.2, width: 2.0, height: 2.0, sill: 0.6 }, door: { side: 'south', at: 0.5, width: 2.2, height: 2.4 } });
  const x0 = t + 0.15, z0 = t + 0.15, x1 = W - t - 0.15, z1 = D - t - 0.15;
  k.push(x0, 0.05, z0, 0); mobiliar(k, mercado ? 'market' : 'store', x1 - x0, z1 - z0, r, { porta: W / 2 - x0, vao: 1.6 }); k.pop();
  pt(k, 'sandwichBoard', W / 2 - 2.4, D + 1.4, 0.3, { color: 0x8a5a3a, color2: mercado ? 0x2f7a3a : 0xc84a2a }, r);
  pt(k, 'shoppingCart', W / 2 + 2.2, D + 1.5, 0.4, {}, r);
  pt(k, 'planterBox', W / 2 - 3.3, D + 0.95, 0, { w: 1.2 }, r);
  pt(k, 'planterBox', W / 2 + 3.3, D + 0.95, 0, { w: 1.2 }, r);
  if (mercado) for (let i = 0; i < 3; i++) pt(k, 'produceCrate', W / 2 - 3.6 + i * 0.66, D + 1.65, r.range(-0.2, 0.2), { color: 0xb89464, fruta: [0xc83a2a, 0xe8641e, 0x8ab83a][i] }, r);
  if (!mercado) pt(k, 'mannequin', W / 2 + 3.0, D + 1.9, -0.4, { color: 0xe8e4dc, roupa: 0xc84a3a }, r);
  try { const P = PREFABS.sign; k.push(W / 2, 3.04, D + t / 2 + 0.05, 0); P.build(k, { ...P.params, text: nome, post: false, w: Math.min(4.2, W * 0.45), h: 0.4, bg: mercado ? '#2f6a3a' : '#7a2a2a' }, r); k.pop(); } catch (e) { }
  // toldo sobre a porta
  k.box('fabric', 3.2, 0.08, 1.1, W / 2, 2.55, D + 0.45, { color: mercado ? 0x2f7a3a : 0xb83a2a, rx: -0.35 });
}

// =============================================================================================
//  SHOPPING (3 andares, escada rolante + elevador), HOSPITAL, ESCOLA
// =============================================================================================
function buildMall(k, p = {}) {
  return facility(k, {
    bay: 8, roomDepth: 7, corridor: 4, floors: 3, floorHeight: 3.6, material: 'glass', color: '#a8b8c4', inside: 'plaster', insideColor: '#e8e4d8',
    corridorFloor: 'terrazzo', corridorLights: 'on', seed: p.seed ?? 21, sign: p.sign || 'SHOPPING', elevator: true, escalator: true, tema: 'shopping',
    rooms: [{ type: 'lobby', span: 3 }, { type: 'store', span: 2 }, { type: 'foodcourt' }],
    back: [{ type: 'store', span: 2 }, { type: 'store', span: 2 }, 'bathroom', 'storage'],
    floorsRooms: [
      { rooms: [{ type: 'lobby', span: 3 }, { type: 'store', span: 2 }, { type: 'foodcourt' }], back: [{ type: 'store', span: 2 }, { type: 'store', span: 2 }, 'bathroom', 'storage'] },
      { rooms: [{ type: 'store', span: 2 }, { type: 'store', span: 2 }, { type: 'store', span: 2 }], back: [{ type: 'store', span: 2 }, { type: 'foodcourt' }, 'bathroom', 'storage'] },
      { rooms: [{ type: 'store', span: 2 }, { type: 'foodcourt', span: 2 }, { type: 'store' }], back: [{ type: 'store', span: 2 }, { type: 'store', span: 2 }, 'bathroom', 'office'] },
    ],
  });
}
function buildHospital(k, p = {}) {
  return facility(k, {
    sign: p.sign || 'HOSPITAL', material: 'concrete', color: '#d4d2c8', bay: 6, roomDepth: 6, corridor: 3, floors: 2, corridorLights: 'flicker', seed: p.seed ?? 11, elevator: p.elevator !== false, tema: 'hospital',
    rooms: [{ type: 'lobby', span: 2 }, { type: 'reception', span: 2 }, 'emergency'], back: ['ward', 'lab', 'ward', 'storage'],
    floorsRooms: [{ rooms: [{ type: 'lobby', span: 2 }, { type: 'reception', span: 2 }, 'emergency'], back: ['ward', 'lab', 'ward', 'storage'] }, { rooms: ['ward', 'ward', 'office', 'ward'], back: ['lab', 'storage', 'ward', 'meeting'] }],
  });
}
function buildSchool(k, p = {}) {
  return facility(k, {
    sign: p.sign || 'ESCOLA', material: 'brick', color: '#b06a4a', bay: 6, roomDepth: 6, corridor: 3, floors: 2, corridorLights: 'flicker', seed: p.seed ?? 13, tema: 'escola',
    rooms: [{ type: 'lobby', span: 2 }, 'classroom', 'classroom', 'classroom'], back: ['classroom', 'library', 'lab', 'bathroom', 'storage'],
    floorsRooms: [{ rooms: [{ type: 'lobby', span: 2 }, 'classroom', 'classroom', 'classroom'], back: ['classroom', 'library', 'lab', 'bathroom', 'storage'] }, { rooms: ['classroom', 'classroom', 'classroom', 'office', 'meeting'], back: ['classroom', 'classroom', 'library', 'bathroom', 'storage'] }],
  });
}

// =============================================================================================
//  NAVIO: casco, convés, ponte de comando, cabines, casa de máquinas
// =============================================================================================
function buildShip(kForge, p = {}) {
  const L = p.length ?? 22, W = p.width ?? 6, color = p.color || '#e8e4dc', hullC = p.hullColor || '#8a2a24';
  // casco (fundo vermelho + costado branco) e convés
  kForge.box('metal', W, 1.25, L * 0.86, 0, 0.62, 0, { color: hullC, bevel: 0.25 });
  kForge.box('metal', W + 0.12, 1.35, L * 0.86, 0, 1.92, 0, { color, bevel: 0.2 });
  kForge.cyl('metal', W / 2, 0.12, L * 0.18, 0, 1.9, -L * 0.52, { rx: -PI / 2, color, seg: 18 });
  kForge.box('wood', W - 0.5, 0.12, L * 0.84, 0, 2.63, 0, { color: 0x9a7a52 });
  // guarda-corpo
  for (const s of [-1, 1]) {
    for (let z = -L * 0.4; z <= L * 0.4; z += 1.6) kForge.rod('steel', [s * (W / 2 - 0.08), 2.65, z], [s * (W / 2 - 0.08), 3.55, z], 0.035, { color: 0xd8dade });
    kForge.rod('steel', [s * (W / 2 - 0.08), 3.55, -L * 0.4], [s * (W / 2 - 0.08), 3.55, L * 0.4], 0.04, { color: 0xd8dade });
    kForge.rod('steel', [s * (W / 2 - 0.08), 3.1, -L * 0.4], [s * (W / 2 - 0.08), 3.1, L * 0.4], 0.025, { color: 0xd8dade });
  }
  // superestrutura: ponte de comando (sala com controles) na proa
  const bx = -W / 2 + 0.9, bz = -L * 0.28, bw = W - 1.8, bd = 4.2;
  room(kForge, { x: bx, y: 2.76, z: bz, w: bw, d: bd, height: 2.5, thickness: 0.16, wall: 'metal', color: color, outside: { material: 'metal', color }, floor: 'wood', floorColor: 0x9a7a52, doors: [{ side: 'south', at: 0.5, width: 1.0 }], windows: [{ side: 'north', at: 0.5, width: 2.2, height: 1.0, sill: 1.0 }, { side: 'west', at: 0.5, width: 1.4, height: 0.9, sill: 1.05 }, { side: 'east', at: 0.5, width: 1.4, height: 0.9, sill: 1.05 }], light: true });
  kForge.push(bx + 0.2, 2.79, bz + 0.2, 0); mobiliar(kForge, 'control', bw - 0.4, bd - 0.4, rng(p.seed ?? 3), { porta: (bw - 0.4) / 2 }); kForge.pop();
  // cabines e refeitório no bloco central
  room(kForge, { x: -W / 2 + 1.2, y: 2.76, z: 0.6, w: 3.4, d: 3.2, height: 2.3, thickness: 0.14, wall: 'plaster', color: '#ddd4c2', floor: 'floorWood', doors: [{ side: 'east', at: 0.5, width: 0.9 }], windows: [{ side: 'west', at: 0.5, width: 1.0, height: 0.9, sill: 1.0 }], light: true });
  kForge.push(-W / 2 + 1.35, 2.79, 0.72, 0); mobiliar(kForge, 'bedroom', 3.1, 2.9, rng((p.seed ?? 3) + 1), { portas: [[2.2, 0.98, 3.2, 1.98]] }); kForge.pop();
  room(kForge, { x: 0.3, y: 2.76, z: 0.6, w: 3.6, d: 3.2, height: 2.3, thickness: 0.14, wall: 'plaster', color: '#e6dcc8', floor: 'tiles', doors: [{ side: 'west', at: 0.5, width: 0.9 }], windows: [{ side: 'east', at: 0.5, width: 1.2, height: 0.9, sill: 1.0 }], light: true });
  kForge.push(0.42, 2.79, 0.72, 0); mobiliar(kForge, 'cafeteria', 3.3, 2.9, rng((p.seed ?? 3) + 2), { portas: [[-0.1, 0.98, 0.9, 1.98]] }); kForge.pop();
  try { decorarNavio(kForge, W, L, rng((p.seed ?? 3) + 7)); } catch (e) { }
  // proa afilada (cunha) e vigias iluminadas no costado
  for (const s of [-1, 1]) { kForge.box('metal', 0.34, 2.55, L * 0.2, s * (W / 2 - 0.55), 1.32, -L * 0.48, { color: hullC, bevel: 0.1, ry: s * 0.32 }); kForge.box('metal', 0.34, 1.35, L * 0.2, s * (W / 2 - 0.55), 1.92, -L * 0.48, { color, bevel: 0.1, ry: s * 0.32 }); }
  for (const s of [-1, 1]) for (let z = -L * 0.32; z <= L * 0.32; z += 2.2) { kForge.cyl('steel', 0.2, 0.2, 0.08, s * (W / 2 + 0.02), 2.15, z, { rz: PI / 2, color: 0x2a3a4a, seg: 14 }); kForge.glow(0.05, 0.13, 0.13, s * (W / 2 + 0.07), 2.15, z, 0xffe0a0, 1.3); }
  kForge.box('paint', 0.04, 0.5, L * 0.5, W / 2 + 0.01, 1.0, 0, { color: 0x1e2a36, opacity: 0.5 }); kForge.box('paint', 0.04, 0.5, L * 0.5, -W / 2 - 0.01, 1.0, 0, { color: 0x1e2a36, opacity: 0.5 });
  // chaminé, mastro, botes, contêineres
  kForge.cyl('metal', 0.55, 0.75, 2.6, 0.6, 5.6, 2.2, { color: 0x3a4048, seg: 16 });
  kForge.cyl('metal', 0.62, 0.62, 0.3, 0.6, 7.0, 2.2, { color: 0x22262a, seg: 16 });
  kForge.cyl('steel', 0.06, 0.08, 5.2, -0.6, 5.2, -L * 0.42, { color: 0xcfd2d6, seg: 8 });
  for (const s of [-1, 1]) kForge.box('paint', 0.7, 0.25, 1.4, s * (W / 2 + 0.25), 3.9, 1.8, { color: 0xe86a2a, bevel: 0.1 });
  for (let i = 0; i < 3; i++) kForge.box('metal', 1.9, 2.0, 4.0, -1.2 + i * 1.3, 3.7, L * 0.28 + (i % 2) * 0.6, { color: [0xb84a2a, 0x2a6a8a, 0x3a7a4a][i], bevel: 0.06 });
  // colisores: casco/conves e paredes das salas (as salas já têm)
  kForge.solid(W, 0.3, L * 0.86, 0, 2.6, 0); kForge.solid(W, 2.6, L * 0.86, 0, 1.3, 0);
}

// =============================================================================================
//  AVIÃO COMERCIAL: exterior (fuselagem, asas, motores) + cabine por dentro
// =============================================================================================
function buildPlane(k, p = {}) {
  const L = p.length ?? 26, R = 2.15, color = p.color || '#f0f0ec', stripe = p.stripe || '#2a5aa8';
  // cabine (piso na altura 0 para o jogador andar dentro)
  const cabW = 3.4, cabD = L * 0.36, cabH = 2.35, cz = 1.2;
  room(k, { x: -cabW / 2, y: 0.1, z: cz - cabD / 2, w: cabW, d: cabD, height: cabH, thickness: 0.14, wall: 'plaster', color: '#ece8dc', floor: 'carpet', floorColor: 0x3a4a6a, ceiling: false, doors: [{ side: 'west', at: 0.82, width: 1.0, height: 1.95 }], light: true, skirting: false });
  // casca: cilindro oco (visto por fora; por dentro as faces são descartadas)
  k.cyl('paint', R, R, cabD + 0.6, 0, 1.2, cz, { rx: PI / 2, color, seg: 22 });
  k.cyl('paint', 0.35, R, L * 0.13, 0, 1.2, cz - cabD / 2 - 0.3 - L * 0.065, { rx: -PI / 2, color, seg: 22 });
  k.cyl('paint', R, 0.4, L * 0.1, 0, 1.9, cz + cabD / 2 + 0.3 + L * 0.05, { rx: PI / 2, color, seg: 22 });
  k.cyl('paint', R * 0.82, 0.15, L * 0.15, 0, 2.5, cz + cabD / 2 + L * 0.08, { rx: PI / 2, color, seg: 18 });
  // faixa da companhia
  for (const s of [-1, 1]) k.box('paint', 0.06, 0.22, cabD + 0.4, s * (R - 0.02), 1.35, cz, { color: stripe });
  // asas, motores, estabilizadores, trem de pouso
  k.box('paint', 17, 0.22, 3.6, 0, 0.55, cz + 1.0, { color: 0xd8dae0, bevel: 0.08 });
  for (const s of [-1, 1]) {
    k.cyl('metal', 0.48, 0.55, 2.4, s * 4.6, 0.25, cz + 0.4, { rx: PI / 2, color: 0x6a7078, seg: 16 });
    k.glow(0.6, 0.2, 0.06, s * 4.6, 0.25, cz - 0.82, 0x2a4050, 0.8);
    k.box('paint', 3.8, 0.16, 1.7, s * 6.2, 1.9, cz + cabD / 2 + L * 0.1, { color: 0xd8dae0, bevel: 0.05 });
    k.cyl('rubber', 0.34, 0.34, 0.22, s * 2.2, -0.25, cz + 1.5, { rz: PI / 2, color: 0x16181a, seg: 14 });
    k.cyl('rubber', 0.26, 0.26, 0.18, s * 1.2, -0.2, cz - cabD / 2 - 1.6, { rz: PI / 2, color: 0x16181a, seg: 14 });
  }
  k.box('paint', 0.22, 2.6, 2.2, 0, 3.0, cz + cabD / 2 + 1.0, { color: stripe, bevel: 0.06 });
  // interior: fileiras de poltronas, bagageiro, janelas, cozinha, lavabo, cockpit
  const r = rng(p.seed ?? 7), nx = 2, aisle = 0.62;
  for (let z = cz - cabD / 2 + 2.6; z < cz + cabD / 2 - 1.4; z += 0.95) {
    for (const s of [-1, 1]) {
      put(k, 'planeSeat', s * (aisle / 2 + 0.32), z, PI, { color: r.pick([0x2a3a5a, 0x3a2a4a, 0x2a4a4a]) }, r, 0.11);
      put(k, 'planeSeat', s * (aisle / 2 + 0.85), z, PI, { color: r.pick([0x2a3a5a, 0x3a2a4a, 0x2a4a4a]) }, r, 0.11);
    }
  }
  for (const s of [-1, 1]) {
    k.box('plastic', 0.5, 0.35, cabD - 2.2, s * 1.35, cabH - 0.28, cz - 0.3, { color: 0xdcd8cc });
    for (let z = cz - cabD / 2 + 1.2; z < cz + cabD / 2 - 0.8; z += 1.15) {
      k.box('glass', 0.035, 0.42, 0.62, s * (cabW / 2 - 0.01), 1.45, z, { color: 0x263848 });
      k.glow(0.02, 0.18, 0.18, s * (cabW / 2 - 0.03), cabH - 0.12, z, 0xfff0d0, 1.1);
    }
  }
  // cockpit (frente = -z) com consoles, e painel de comando
  k.box('plastic', cabW - 0.4, 0.1, 1.1, 0, cabH - 0.35, cz - cabD / 2 + 0.7, { color: 0x2a2e34 });
  k.box('plastic', cabW - 0.5, 0.75, 0.35, 0, 0.55, cz - cabD / 2 + 0.42, { color: 0x2e3238, bevel: 0.04 });
  for (const s of [-1, 1]) {
    put(k, 'console', s * 0.78, cz - cabD / 2 + 0.6, 0, { w: 1.2, glow: 0x5ad8ff }, r, 0.11);
    put(k, 'planeSeat', s * 0.78, cz - cabD / 2 + 1.5, 0, { color: 0x1a2030 }, r, 0.11);
    k.glow(0.72, 0.42, 0.04, s * 0.78, 1.55, cz - cabD / 2 + 0.35, 0x3aa8e8, 1.0);
  }
  // cozinha/galley no fundo (+z) e lavabo
  put(k, 'counter', 0.9, cz + cabD / 2 - 0.55, PI, { w: 1.4, sink: true, color: 0xd8d4cc, top: 'steel' }, r, 0.11);
  put(k, 'fridge', 1.42, cz + cabD / 2 - 0.55, PI, { color: 0xd8d8d4 }, r, 0.11);
  // porta de embarque visível (oeste): batente, folha aberta, placa ENTRADA e escada com corrimão
  const dpx = -cabW / 2 - 0.02, dpz = cz - cabD / 2 + cabD * 0.82;
  k.box('paint', 0.1, 2.1, 0.14, dpx, 1.1, dpz - 0.56, { color: 0x9aa0a8 }); k.box('paint', 0.1, 2.1, 0.14, dpx, 1.1, dpz + 0.56, { color: 0x9aa0a8 }); k.box('paint', 0.1, 0.12, 1.26, dpx, 2.12, dpz, { color: 0x9aa0a8 });
  k.push(dpx - 0.05, 0, dpz - 0.52, 0.9); k.box('paint', 0.05, 1.95, 0.96, 0, 1.02, 0.5, { color: 0xe4e2dc, bevel: 0.01 }); k.box('glass', 0.02, 0.5, 0.3, 0.03, 1.5, 0.5, { color: 0x263848 }); k.box('chrome', 0.04, 0.05, 0.14, 0.04, 1.02, 0.86, { color: 0xcfd2d6 }); k.pop();
  k.box('paint', 0.06, 0.28, 1.0, dpx - 0.14, 2.42, dpz, { color: 0x2a5aa8 }); k.box('matte', 0.02, 0.16, 0.7, dpx - 0.18, 2.42, dpz, { color: 0xf4f2ea });
  for (let i = 0; i < 6; i++) { const sx = -cabW / 2 - 0.2 - i * 0.3, sy = 0.12 - i * 0.02; k.box('metal', 0.32, 0.06, 1.1, sx, sy, dpz, { color: 0xa8aeb4, bevel: 0.01 }); }
  for (const s of [-1, 1]) { k.rod('steel', [-cabW / 2 - 0.1, 1.05, dpz + s * 0.58], [-cabW / 2 - 1.75, 0.05, dpz + s * 0.58], 0.025, { color: 0xd8dade }); k.rod('steel', [-cabW / 2 - 0.1, 0.05, dpz + s * 0.58], [-cabW / 2 - 1.75, 0.05, dpz + s * 0.58], 0.012, { color: 0xd8dade }); }
  k.solid(0.12, 0.12, 1.2, dpx - 0.1, 2.15, dpz);
  // janelas do passageiro ao longo da fuselagem (lado de fora) e para-brisa do cockpit
  for (const s of [-1, 1]) for (let z = cz - cabD / 2 + 1.3; z < cz + cabD / 2 - 0.9; z += 1.0) { k.box('glass', 0.05, 0.34, 0.42, s * (R - 0.03), 1.75, z, { color: 0x223446 }); k.glow(0.02, 0.24, 0.3, s * (R - 0.005), 1.75, z, 0xffe8b0, 0.9); }
  for (const s of [-1, 1]) k.box('glass', 0.62, 0.42, 0.06, s * 0.55, 1.92, cz - cabD / 2 - 1.62, { color: 0x1c2c3c, rx: 0.35 });
  k.box('paint', 0.1, 0.28, cabD + 0.7, 0, 0.85, cz, { color: stripe });
  k.solid(cabW, 0.2, cabD, 0, 0.0, cz);
  k.solid(17, 0.3, 3.6, 0, 0.55, cz + 1.0);
}

// =============================================================================================
//  TANQUE: casco, esteiras, torre, canhão e cabine interna
// =============================================================================================
function buildTank(k, p = {}) {
  const c1 = p.color || '#4a523a', c2 = p.dark || '#2e3328', r = rng(p.seed ?? 9);
  // casco em chapas (lado a lado, com a traseira aberta para a cabine)
  k.box('metal', 3.0, 1.15, 5.0, 0, 1.25, -0.5, { color: c1, bevel: 0.16 });
  k.box('metal', 2.8, 0.5, 2.0, 0, 1.3, -2.8, { color: c1, bevel: 0.12, rx: 0.35 });
  k.solid(0.14, 1.15, 5.0, -1.43, 1.25, -0.5); k.solid(0.14, 1.15, 5.0, 1.43, 1.25, -0.5); k.solid(3.0, 1.15, 0.14, 0, 1.25, -2.94);
  for (const s of [-1, 1]) {
    k.box('rubber', 0.72, 0.75, 6.4, s * 1.78, 0.58, 0, { color: 0x1e2122, bevel: 0.12 });
    for (let z = -2.6; z <= 2.6; z += 0.85) k.cyl('metal', 0.36, 0.36, 0.78, s * 1.78, 0.5, z, { rz: PI / 2, color: 0x3a3e32, seg: 14 });
    k.box('metal', 0.16, 0.14, 6.3, s * 1.78, 1.02, 0, { color: c2 });
  }
  // torre com anel e canhão
  k.cyl('metal', 0.95, 1.1, 0.72, 0, 2.12, 0.2, { color: c1, seg: 22 });
  k.sphere('metal', 0.55, 0, 2.5, 0.2, { color: c1, seg: 18 });
  k.cyl('metal', 0.09, 0.11, 3.1, 0, 2.25, 2.0, { rx: PI / 2, color: c2, seg: 12 });
  k.cyl('metal', 0.13, 0.13, 0.35, 0, 2.25, 3.5, { rx: PI / 2, color: c2, seg: 12 });
  k.cyl('steel', 0.05, 0.05, 1.4, 0.42, 3.1, -0.6, { color: 0xa8acb0, seg: 8 });
  // cabine interna acessível pela porta traseira (piso no chão)
  room(k, { x: -0.85, y: 0.06, z: 0.3, w: 1.7, d: 2.4, height: 1.72, thickness: 0.1, wall: 'metal', color: c2, floor: 'concrete', floorColor: 0x50545a, doors: [{ side: 'south', at: 0.5, width: 0.9, height: 1.6 }], light: { color: 0xffd8a0, intensity: 5, distance: 4 } });
  k.push(-0.72, 0.09, 0.42, 0); try { FURNISH.control(k, 1.45, 1.9, r); } catch (e) { } k.pop();
}

// =============================================================================================
//  Tubo de esgoto (seção de túnel subterrâneo)
// =============================================================================================
function buildSewer(k, p = {}) {
  const L = p.length ?? 12, W = p.width ?? 4, H = p.height ?? 2.6, mat = p.material || 'brick', col = p.color || '#6a5a4a';
  // piso, paredes e teto (uma seção reta; uma porta aberta em cada ponta)
  slab(k, { rect: [-W / 2, -L / 2, W / 2, L / 2], y: 0, thickness: 0.25, material: 'concrete', color: 0x8a867e });
  walls(k, { path: [[-W / 2, -L / 2], [-W / 2, L / 2]], height: H, thickness: 0.3, material: mat, color: col, skirting: false });
  walls(k, { path: [[W / 2, -L / 2], [W / 2, L / 2]], height: H, thickness: 0.3, material: mat, color: col, skirting: false });
  k.box('concrete', W + 0.3, 0.3, L, 0, H + 0.15, 0, { color: 0x7a766e });
  // canal de água no centro, bordas de pedra, tubos nas paredes e lâmpadas
  k.box('asphalt', W * 0.42, 0.05, L, 0, -0.02, 0, { color: 0x16303a, r: 0.08, m: 0.2 });
  for (const s of [-1, 1]) {
    k.cyl('rust', 0.14, 0.14, L, s * (W / 2 - 0.28), H - 0.42, 0, { rx: PI / 2, color: 0x7a5a48, seg: 12 });
    k.cyl('steel', 0.08, 0.08, L, s * (W / 2 - 0.28), 0.55, 0, { rx: PI / 2, color: 0x8a8e92, seg: 10 });
  }
  const nl = Math.max(1, Math.floor(L / 5));
  for (let i = 0; i < nl; i++) {
    const z = -L / 2 + (i + 0.5) * L / nl;
    k.box('paint', 0.2, 0.06, 0.8, 0, H - 0.05, z, { color: 0x2a2e32 });
    k.glow(0.08, 0.05, 0.55, 0, H - 0.1, z, 0xffe0a0, 1.4);
    k.light('point', 0, H - 0.5, z, { color: 0xffd8a0, intensity: 6, distance: 7, flicker: 'broken' });
  }
  // decoração do túnel: tubulações quebradas, válvulas, barril e corda
  { const rr = rng(p.seed ?? 5); pt(k, 'sewerPipeBroken', -W / 2 + 0.75, L / 2 - 2.6, 0, { color: 0x7a5a48 }, rr); pt(k, 'sewerValve', W / 2 - 0.65, -L / 4, PI / 2, {}, rr); pt(k, 'sewerBarrel', W / 2 - 0.75, L / 4 + 1, rr.range(-0.4, 0.4), {}, rr); pt(k, 'ropeCoil', -W / 2 + 0.6, -L / 2 + 1.8, 0, {}, rr); if (L > 10) pt(k, 'toolBox', -W / 2 + 0.55, 0.5, 0.3, {}, rr); }
  // escada de ferro em uma das pontas
  for (let y = 0.3; y < H; y += 0.32) k.rod('steel', [-W / 2 + 0.18, y, L / 2 - 0.5], [W / 2 - 0.18, y, L / 2 - 0.5], 0.025, { color: 0x8a8e92 });
  for (const s of [-1, 1]) k.rod('steel', [s * (W / 2 - 0.18), 0, L / 2 - 0.5], [s * (W / 2 - 0.18), H, L / 2 - 0.5], 0.045, { color: 0x8a8e92 });
}

// =============================================================================================
//  ELEVADOR avulso (caixa de vidro + plataforma móvel que sobe e desce)
// =============================================================================================
function buildElevator(k, p = {}) {
  const floors = Math.max(2, p.floors ?? 3), FH = p.floorHeight ?? 3.2, w = p.w ?? 2.0, H = (floors - 1) * FH + 2.4;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('steel', 0.1, H, 0.1, sx * w / 2, H / 2, sz * w / 2, { color: 0x8a9098 });
  for (const s of [-1, 1]) {
    k.box('glass', 0.04, H, w, s * w / 2, H / 2, 0, { color: 0xa0c8d8, opacity: 0.35 });
    k.box('glass', w, H, 0.04, 0, H / 2, s * w / 2, { color: 0xa0c8d8, opacity: 0.35 });
  }
  k.box('steel', w + 0.2, 0.12, w + 0.2, 0, H, 0, { color: 0x6a7078 });
  k.box('concrete', w + 0.2, 0.08, w + 0.2, 0, 0.04, 0, { color: 0x8a867e });
  k.glow(0.3, 0.05, 0.05, w / 2 - 0.06, 1.9, 0, 0x9ad8ff, 1.4);
  return [{ type: 'box', name: 'Cabine do elevador', position: [0, 0.08, 0], params: { size: [w - 0.2, 0.14, w - 0.2] }, material: { preset: 'metal', color: '#7a848e' }, scripts: [{ name: 'MovingPlatform', params: { to: [0, (floors - 1) * FH, 0], speed: 1.1, wait: 2.2 } }] }];
}

// =============================================================================================
//  Registro dos tipos de cena
// =============================================================================================
const reg = (name, build) => registerObjectType(name, (game, s) => {
  const k = new Kit();
  const out = build(k, s.params || {}) || {};
  const info = out.info || out || {};
  const children = out.children || info.children;
  return { object: k.build(s.name || name), kit: k, info: children ? { ...info, children } : info };
});

reg('house', (k, p) => { buildHouse(k, p); return {}; });
reg('store', (k, p) => { buildStore(k, p); return {}; });
reg('mall', (k, p) => ({ info: buildMall(k, p) }));
reg('hospital', (k, p) => ({ info: buildHospital(k, p) }));
reg('school', (k, p) => ({ info: buildSchool(k, p) }));
reg('ship', (k, p) => { buildShip(k, p); return {}; });
reg('plane', (k, p) => { buildPlane(k, p); return {}; });
reg('tank', (k, p) => { buildTank(k, p); return {}; });
reg('sewer', (k, p) => { buildSewer(k, p); return {}; });
registerObjectType('elevator', (game, s) => {
  const k = new Kit(), p = s.params || {};
  const children = buildElevator(k, p);
  return { object: k.build(s.name || 'Elevador'), kit: k, info: { children } };
});

export { buildHouse, buildStore, buildMall, buildHospital, buildSchool, buildShip, buildPlane, buildTank, buildSewer };
