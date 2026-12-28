/*! Nexo · decoração procedural (engine): 250+ prefabs novos de enfeite + arranjos por ambiente.
 *  Os arranjos (export decorarSala / decorarCorredor / decorarFachada / decorarRua / decorarNavio) usam a mesma
 *  planta baixa das salas (x∈[0,w], z∈[0,d], porta em z=d) e sorteiam cor, tamanho, posição e tipo com semente.
 *  Uso direto na cena: { "type":"prefab", "params":{ "prefab":"wallPaintingA", "color":"#c84a4a" } }.
 *  Tipos de sala com arranjo: living kitchen bedroom bathroom office classroom library lobby cafeteria ward lab
 *  storage meeting store foodcourt market control reception emergency playground gym locker.
 */
import { THREE, PI, TAU, rng } from './core.js';
import { PREFABS, registerPrefab } from './props.js';
import { colocar } from './passagem.js';

const B = (k, m, w, h, d, x, y, z, c, o) => k.box(m, w, h, d, x, y, z, o ? { color: c, ...o } : { color: c });
const CY = (k, m, rt, rb, h, x, y, z, c, o) => k.cyl(m, rt, rb, h, x, y, z, { color: c, seg: 12, ...(o || {}) });
const SP = (k, m, r, x, y, z, c, o) => k.sphere(m, r, x, y, z, { color: c, seg: 10, ...(o || {}) });
const TO = (k, m, R, t, x, y, z, c, o) => k.torus(m, R, t, x, y, z, { rx: PI / 2, color: c, ...(o || {}) });
const SL = (k, w, h, d, x, y, z) => k.solid(w, h, d, x, y, z);
const P = (name, build, params = {}) => registerPrefab(name, build, params);
const COR = {
  quente: [0xd85a3a, 0xe89a3a, 0xc84a6a, 0xf0c060, 0xb83a2a], fria: [0x3a7ab8, 0x4ab8c8, 0x6a8ad8, 0x3a8a7a, 0x2a5a8a],
  terra: [0x9a6a44, 0xb08454, 0x7a5a3a, 0xc8a878, 0x8a5a3a], neutra: [0xe8e4dc, 0xc8c4bc, 0x9a9a96, 0xf4f2ee, 0xd8d0c0],
  verde: [0x3a7a4a, 0x5a9a5a, 0x2f6a5a, 0x8aa84a, 0x4a6a3a],
};
const pc = (r, list) => list[Math.floor((r ? r() : 0.5) * list.length) % list.length];

// =============================================================================================
//  1) SALA (living)
// =============================================================================================
P('cushion', (k, p) => { const s = p.size ?? 0.42; B(k, 'fabric', s, 0.14, s, 0, 0.07, 0, p.color, { bevel: 0.05, rx: -0.08 }); B(k, 'fabric', s * 0.66, 0.02, s * 0.66, 0, 0.145, 0, p.color2, { bevel: 0.01 }); SL(k, s, 0.16, s, 0, 0.08, 0); }, { size: 0.42, color: 0xd85a3a, color2: 0xf4f0e6 });
P('cushionRound', (k, p) => { const s = p.size ?? 0.2; CY(k, 'fabric', s, s, 0.12, 0, 0.06, 0, p.color, { bevel: 0.03 }); CY(k, 'fabric', s * 0.18, s * 0.18, 0.03, 0, 0.13, 0, p.color2); SL(k, s * 2, 0.14, s * 2, 0, 0.07, 0); }, { size: 0.2, color: 0x3a7ab8, color2: 0xf0ece2 });
P('cushionLong', (k, p) => { const w = p.size ?? 0.55; B(k, 'fabric', w, 0.12, 0.24, 0, 0.08, 0, p.color, { bevel: 0.05 }); B(k, 'fabric', 0.08, 0.13, 0.25, -w * 0.3, 0.08, 0, p.color2); B(k, 'fabric', 0.08, 0.13, 0.25, w * 0.3, 0.08, 0, p.color2); SL(k, w, 0.14, 0.26, 0, 0.08, 0); }, { size: 0.55, color: 0x8a6a4a, color2: 0xe8dcc4 });
P('throwBlanket', (k, p, r) => { B(k, 'fabric', 0.7, 0.06, 0.5, 0, 0.03, 0, p.color, { bevel: 0.02 }); for (let i = 0; i < 3; i++) B(k, 'fabric', 0.7, 0.065, 0.06, 0, 0.032, -0.16 + i * 0.16, p.color2 ?? pc(r, COR.neutra)); }, { color: 0x3a6a8a, color2: 0xf0ece2 });
P('coffeeTable', (k, p) => { const w = p.w ?? 1.1, d = p.d ?? 0.6, h = p.h ?? 0.42; B(k, 'woodVarnish', w, 0.04, d, 0, h, 0, p.color, { bevel: 0.01 }); B(k, 'woodVarnish', w - 0.16, 0.03, d - 0.14, 0, 0.16, 0, p.color); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(k, 'steel', 0.04, h, 0.04, sx * (w / 2 - 0.06), h / 2, sz * (d / 2 - 0.06), 0x2c2e30); SL(k, w, h, d, 0, h / 2, 0); }, { w: 1.1, d: 0.6, h: 0.42, color: 0xb48a62 });
P('sideTable', (k, p) => { const h = p.h ?? 0.52, rr = p.r ?? 0.28; CY(k, 'woodVarnish', rr, rr, 0.04, 0, h, 0, p.color, { seg: 18 }); CY(k, 'steel', 0.025, 0.025, h - 0.04, 0, (h - 0.04) / 2, 0, 0x2a2c2e, { seg: 8 }); CY(k, 'steel', rr * 0.8, rr * 0.9, 0.03, 0, 0.015, 0, 0x2a2c2e, { seg: 18 }); SL(k, rr * 2, h, rr * 2, 0, h / 2, 0); }, { h: 0.52, r: 0.28, color: 0x9a7650 });
P('tvStand', (k, p) => { const w = p.w ?? 1.5, h = p.h ?? 0.48, d = p.d ?? 0.42; B(k, 'woodVarnish', w, h, d, 0, h / 2, 0, p.color, { bevel: 0.012 }); for (const s of [-1, 1]) { B(k, 'woodVarnish', w / 2 - 0.04, h - 0.1, 0.015, s * w / 4, h / 2, d / 2 + 0.006, p.color2 ?? p.color, { bevel: 0.004 }); B(k, 'chrome', 0.12, 0.015, 0.02, s * w / 4, h * 0.55, d / 2 + 0.016, 0xcfd2d6); } SL(k, w, h, d, 0, h / 2, 0); }, { w: 1.5, h: 0.48, d: 0.42, color: 0x4a3a2c, color2: 0x5a4636 });
P('soundbar', (k, p) => { B(k, 'plastic', p.w ?? 0.9, 0.08, 0.11, 0, 0.04, 0, p.color, { bevel: 0.02 }); B(k, 'rubber', (p.w ?? 0.9) - 0.04, 0.05, 0.012, 0, 0.04, 0.058, 0x1c1e20); }, { w: 0.9, color: 0x1e2022 });
P('speaker', (k, p) => { B(k, 'wood', 0.26, 0.44, 0.24, 0, 0.22, 0, p.color, { bevel: 0.02 }); CY(k, 'rubber', 0.085, 0.085, 0.02, 0, 0.3, 0.125, 0x16181a, { rx: PI / 2, seg: 16 }); CY(k, 'rubber', 0.055, 0.055, 0.02, 0, 0.14, 0.125, 0x16181a, { rx: PI / 2, seg: 14 }); SL(k, 0.26, 0.44, 0.24, 0, 0.22, 0); }, { color: 0x33291f });
P('vaseTall', (k, p) => { const s = p.size ?? 1; k.lathe('ceramic', [[0, 0], [0.09 * s, 0], [0.13 * s, 0.14 * s], [0.1 * s, 0.36 * s], [0.05 * s, 0.48 * s], [0.07 * s, 0.54 * s], [0, 0.54 * s]], 0, 0, 0, { color: p.color, seg: 18 }); SL(k, 0.26 * s, 0.54 * s, 0.26 * s, 0, 0.27 * s, 0); }, { color: 0x3a6a8a, size: 1 });
P('vaseRound', (k, p) => { const s = p.size ?? 1; k.lathe('ceramic', [[0, 0], [0.07 * s, 0], [0.16 * s, 0.1 * s], [0.19 * s, 0.2 * s], [0.12 * s, 0.3 * s], [0.05 * s, 0.34 * s], [0, 0.34 * s]], 0, 0, 0, { color: p.color, seg: 20 }); }, { color: 0xc8784a, size: 1 });
P('vaseBranches', (k, p, r) => { k.lathe('ceramic', [[0, 0], [0.08, 0], [0.12, 0.12], [0.07, 0.34], [0.09, 0.38], [0, 0.38]], 0, 0, 0, { color: p.color, seg: 16 }); for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4, L = 0.5 + (i % 3) * 0.14; k.rod('bark', [0, 0.36, 0], [Math.cos(a) * 0.16 * L, 0.36 + L, Math.sin(a) * 0.16 * L], 0.008, { color: 0x5a4630 }); SP(k, 'foliage', 0.05, Math.cos(a) * 0.16 * L, 0.36 + L, Math.sin(a) * 0.16 * L, pc(r, COR.verde)); } }, { color: 0xe8e4dc });
P('booksStack', (k, p, r) => { let y = 0; for (let i = 0; i < 4; i++) { const w = 0.26 - i * 0.015, h = 0.045 + (i % 2) * 0.01; B(k, 'matte', w, h, 0.2, (i % 2) * 0.02 - 0.01, y + h / 2, 0, pc(r, [0x7a2a2a, 0x2a4a7a, 0x2f6a3f, 0x8a6a2a, 0x4a2a6a, 0x2a2a2a]), { ry: (i - 1.5) * 0.18 }); y += h; } }, {});
P('magazineFan', (k, p, r) => { for (let i = 0; i < 3; i++) B(k, 'matte', 0.22, 0.012, 0.3, 0.04 * i, 0.008 + i * 0.004, 0, pc(r, COR.quente), { ry: -0.35 + i * 0.32 }); }, {});
P('wallClock', (k, p) => { const R = p.r ?? 0.18; TO(k, 'metal', R, 0.025, 0, 0, 0, p.color, { rx: PI / 2 }); CY(k, 'plastic', R - 0.02, R - 0.02, 0.025, 0, 0, 0.01, 0xf4f2ee, { rx: PI / 2, seg: 22 }); B(k, 'plastic', 0.015, R * 0.62, 0.01, 0, R * 0.24, 0.028, 0x1e2022); B(k, 'plastic', R * 0.46, 0.015, 0.01, R * 0.18, 0, 0.028, 0x1e2022, { rz: 0.2 }); }, { r: 0.18, color: 0x2c2e30 });
P('wallClockModern', (k, p) => { B(k, 'wood', 0.5, 0.22, 0.04, 0, 0, 0, p.color, { bevel: 0.01 }); B(k, 'plastic', 0.42, 0.14, 0.02, 0, 0, 0.024, 0x121416); k.glow(0.24, 0.035, 0.01, 0, 0.01, 0.036, 0x7ad8ff, 1.4); }, { color: 0x3a2a1e });
P('wallPaintingA', (k, p, r) => { const w = p.w ?? 0.62, h = p.h ?? 0.46; B(k, 'woodVarnish', w, h, 0.035, 0, 0, 0, p.color, { bevel: 0.006 }); B(k, 'matte', w - 0.1, h - 0.1, 0.01, 0, 0, 0.021, 0xf4f0e6); B(k, 'matte', w * 0.32, h * 0.38, 0.012, -w * 0.14, h * 0.1, 0.028, p.color2 ?? pc(r, COR.quente)); B(k, 'matte', w * 0.28, h * 0.28, 0.012, w * 0.15, -h * 0.14, 0.028, p.color3 ?? pc(r, COR.fria)); }, { w: 0.62, h: 0.46, color: 0x3a2a1a, color2: 0xc84a3a, color3: 0x3a6a9a });
P('wallPaintingB', (k, p, r) => { const w = p.w ?? 0.72, h = p.h ?? 0.5; B(k, 'woodVarnish', w, h, 0.035, 0, 0, 0, p.color, { bevel: 0.006 }); B(k, 'matte', w - 0.1, h * 0.55, 0.01, 0, -h * 0.18, 0.021, p.color2 ?? 0x8ac0e0); B(k, 'matte', w * 0.42, h * 0.34, 0.012, -w * 0.16, h * 0.02, 0.027, 0x4a7a4a); B(k, 'matte', w * 0.4, h * 0.3, 0.012, w * 0.18, -h * 0.06, 0.027, pc(r, COR.verde)); SP(k, 'matte', 0.045, w * 0.22, h * 0.2, 0.03, 0xffe8a0); }, { w: 0.72, h: 0.5, color: 0x2a2a2e, color2: 0x9ac8e0 });
P('wallPaintingTrio', (k, p, r) => { for (let i = 0; i < 3; i++) { B(k, 'woodVarnish', 0.26, 0.34, 0.03, (i - 1) * 0.32, i === 1 ? 0.05 : 0, 0, p.color, { bevel: 0.005 }); B(k, 'matte', 0.2, 0.28, 0.01, (i - 1) * 0.32, i === 1 ? 0.05 : 0, 0.018, pc(r, [0xd8b06a, 0x6a9ab8, 0xc87a6a, 0x8aa87a])); } }, { color: 0x2a2622 });
P('wallMirror', (k, p) => { const w = p.w ?? 0.6, h = p.h ?? 0.9; B(k, 'woodVarnish', w, h, 0.03, 0, 0, 0, p.color); B(k, 'mirror', w - 0.08, h - 0.08, 0.01, 0, 0, 0.02, 0xffffff); }, { w: 0.6, h: 0.9, color: 0xb08a5a });
P('wallShelf', (k, p) => { const w = p.w ?? 0.9; B(k, 'woodVarnish', w, 0.04, 0.2, 0, 0, 0.1, p.color); for (const s of [-1, 1]) B(k, 'steel', 0.03, 0.16, 0.16, s * (w / 2 - 0.08), -0.1, 0.08, 0x2a2c2e); }, { w: 0.9, color: 0xa87e56 });
P('wallShelfBooks', (k, p, r) => { PREFABS.wallShelf.build(k, { ...PREFABS.wallShelf.params, w: p.w ?? 0.9, color: p.color }, r); for (let x = -(p.w ?? 0.9) / 2 + 0.1; x < (p.w ?? 0.9) / 2 - 0.08; x += 0.055) { const h = 0.16 + (r() * 0.08); B(k, 'matte', 0.042, h, 0.14, x, 0.02 + h / 2, 0.11, pc(r, [0x7a2a2a, 0x2a4a7a, 0x2f6a3f, 0x8a6a2a, 0x4a2a6a, 0xc8b070])); } }, { w: 0.9, color: 0xa87e56 });
P('curtainPanel', (k, p, r) => { const h = p.h ?? 2.2, w = p.w ?? 0.6; CY(k, 'steel', 0.02, 0.02, w + 0.1, 0, h, 0, 0x2a2c2e, { rz: PI / 2, seg: 8 }); for (let i = 0; i < 5; i++) B(k, 'fabric', 0.09, h, 0.05, -w / 2 + (i + 0.5) * w / 5, h / 2, (i % 2 ? 0.03 : -0.03), p.color, { bevel: 0.02 }); }, { h: 2.2, w: 0.6, color: 0xb84a3a });
P('windowBlind', (k, p) => { const w = p.w ?? 0.9, h = p.h ?? 1.3; B(k, 'plastic', w, 0.05, 0.06, 0, h, 0, p.color); for (let i = 0; i < 9; i++) B(k, 'plastic', w, 0.09, 0.012, 0, h - 0.1 - i * 0.13, 0, p.color, { rx: 0.25 }); }, { w: 0.9, h: 1.3, color: 0xe8e4dc });
P('candleSet', (k, p) => { for (let i = 0; i < 3; i++) { const h = [0.22, 0.15, 0.3][i]; CY(k, 'ceramic', 0.03, 0.035, h, (i - 1) * 0.1, h / 2, 0, p.color); k.glow(0.03, 0.05, 0.03, (i - 1) * 0.1, h + 0.03, 0, 0xffd080, 2.2); } CY(k, 'metal', 0.16, 0.17, 0.02, 0, 0.01, 0, 0x7a6a4a, { seg: 16 }); }, { color: 0xeadcc0 });
P('photoFrameSmall', (k, p) => { B(k, 'wood', 0.16, 0.2, 0.025, 0, 0, 0, p.color); B(k, 'matte', 0.11, 0.15, 0.008, 0, 0, 0.018, 0xd8d0c0); SP(k, 'matte', 0.025, 0.02, 0.02, 0.024, 0x8a6a4a, { sz: 0.2 }); }, { color: 0x4a3a2a });
P('globe', (k, p) => { CY(k, 'woodVarnish', 0.1, 0.13, 0.04, 0, 0.02, 0, p.color, { seg: 14 }); CY(k, 'steel', 0.015, 0.015, 0.2, 0, 0.14, 0, 0x3a3c40, { seg: 8 }); SP(k, 'paint', 0.14, 0, 0.36, 0, 0x3a7aa8); SP(k, 'foliage', 0.07, 0.03, 0.4, 0.1, 0x4a8a4a); TO(k, 'gold', 0.15, 0.01, 0, 0.36, 0, 0xd8b040, { rx: 0.3 }); }, { color: 0x6a4a2a });
P('sculpture', (k, p) => { B(k, 'marble', 0.24, 0.1, 0.24, 0, 0.05, 0, 0xe8e4dc); TO(k, 'gold', 0.14, 0.035, 0, 0.28, 0, p.color, { rx: 0.5 }); TO(k, 'gold', 0.1, 0.03, 0, 0.42, 0.02, p.color, { rx: -0.4, ry: 0.6 }); }, { color: 0xc8a040 });
P('basketBlanket', (k, p) => { k.lathe('wood', [[0, 0], [0.22, 0], [0.26, 0.32], [0.24, 0.34], [0, 0.3]], 0, 0, 0, { color: 0xb08a5a, seg: 16 }); CY(k, 'fabric', 0.2, 0.2, 0.14, 0, 0.34, 0, p.color, { seg: 14 }); }, { color: 0xc84a3a });
P('basketToy', (k, p, r) => { k.lathe('wood', [[0, 0], [0.2, 0], [0.24, 0.26], [0, 0.24]], 0, 0, 0, { color: 0xa87a4a, seg: 14 }); for (let i = 0; i < 4; i++) SP(k, 'plastic', 0.06 + r() * 0.03, (r() - 0.5) * 0.2, 0.28 + r() * 0.06, (r() - 0.5) * 0.2, pc(r, COR.quente)); }, {});
P('slippersPair', (k, p) => { for (const s of [-1, 1]) { B(k, 'fabric', 0.1, 0.04, 0.24, s * 0.07, 0.02, 0, p.color, { bevel: 0.015 }); B(k, 'fabric', 0.1, 0.06, 0.09, s * 0.07, 0.06, 0.04, p.color2 ?? 0xf0ece2, { bevel: 0.02 }); } }, { color: 0x4a4a52, color2: 0xd8d4c8 });
P('robotVacuum', (k, p) => { CY(k, 'plastic', 0.17, 0.18, 0.07, 0, 0.04, 0, p.color, { seg: 20 }); CY(k, 'rubber', 0.17, 0.17, 0.02, 0, 0.015, 0, 0x16181a, { seg: 20 }); k.glow(0.02, 0.015, 0.02, 0, 0.085, 0.12, 0x5aff9a, 1.2); }, { color: 0x2a2c30 });
P('airPurifier', (k, p) => { CY(k, 'plastic', 0.14, 0.15, 0.5, 0, 0.25, 0, p.color, { seg: 16 }); for (let i = 0; i < 4; i++) B(k, 'rubber', 0.16, 0.015, 0.02, 0, 0.14 + i * 0.07, 0.14, 0x3a3c40); k.glow(0.03, 0.012, 0.02, 0, 0.44, 0.145, 0x7ad8ff, 1.2); }, { color: 0xe8e8e4 });
P('fanStanding', (k, p) => { CY(k, 'plastic', 0.2, 0.22, 0.04, 0, 0.02, 0, p.color, { seg: 16 }); CY(k, 'steel', 0.02, 0.02, 0.9, 0, 0.47, 0, 0x8a8e92, { seg: 8 }); CY(k, 'plastic', 0.06, 0.06, 0.1, 0, 0.94, 0, p.color, { rx: PI / 2, seg: 12 }); TO(k, 'metal', 0.22, 0.02, 0, 1.0, 0.06, 0xb8bcc0, { rx: PI / 2 }); for (let i = 0; i < 3; i++) B(k, 'plastic', 0.14, 0.24, 0.012, Math.cos(i * 2.09) * 0.08, 1.0 + Math.sin(i * 2.09) * 0.08, 0.05, 0xdfe2e4, { rz: i * 2.09 }); }, { color: 0xd8d8d2 });
P('radiator', (k, p) => { B(k, 'metal', p.w ?? 0.8, 0.55, 0.09, 0, 0.35, 0, p.color, { bevel: 0.02 }); for (let i = 0; i < 7; i++) B(k, 'metal', 0.06, 0.5, 0.012, -(p.w ?? 0.8) / 2 + 0.08 + i * ((p.w ?? 0.8) - 0.16) / 6, 0.35, 0.05, 0xf4f2ee); CY(k, 'steel', 0.02, 0.02, 0.16, (p.w ?? 0.8) / 2 - 0.06, 0.08, 0, 0xb8bcc0, { seg: 8 }); }, { w: 0.8, color: 0xe8e4dc });
P('firewoodStack', (k, p, r) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) CY(k, 'bark', 0.06, 0.06, 0.5, -0.24 + i * 0.14 + j * 0.07, 0.07 + j * 0.11, 0, [0x6a4a2a, 0x7a5a34, 0x5a4028][(i + j) % 3], { rz: PI / 2, seg: 9 }); }, {});
P('petBed', (k, p) => { TO(k, 'fabric', 0.3, 0.09, 0, 0.09, 0, p.color, { seg: 18 }); CY(k, 'fabric', 0.27, 0.28, 0.08, 0, 0.06, 0, p.color2 ?? 0xe8dcc4, { seg: 18 }); }, { color: 0x8a4a3a, color2: 0xd8c8a8 });
P('petBowl', (k, p) => { CY(k, 'ceramic', 0.13, 0.1, 0.07, 0, 0.035, 0, p.color, { seg: 16 }); CY(k, 'rubber', 0.1, 0.09, 0.01, 0, 0.07, 0, 0x5a3a2a, { seg: 14 }); }, { color: 0x3a7ab8 });
P('guitar', (k, p) => { B(k, 'woodVarnish', 0.26, 0.3, 0.07, 0, 0.2, 0, p.color, { bevel: 0.07 }); B(k, 'woodVarnish', 0.2, 0.2, 0.07, 0, 0.42, 0, p.color, { bevel: 0.06 }); B(k, 'woodDark', 0.06, 0.62, 0.03, 0, 0.82, 0, 0x3a2a1c); B(k, 'woodDark', 0.09, 0.16, 0.035, 0, 1.18, 0, 0x2e2218); CY(k, 'rubber', 0.045, 0.045, 0.03, 0, 0.34, 0.04, 0x141210, { rx: PI / 2, seg: 12 }); for (let i = 0; i < 3; i++) B(k, 'steel', 0.004, 0.7, 0.004, (i - 1) * 0.014, 0.78, 0.045, 0xc8c4b8); SL(k, 0.28, 1.2, 0.1, 0, 0.6, 0); }, { color: 0xb06a2a });
P('dartboard', (k, p) => { CY(k, 'wood', 0.26, 0.26, 0.04, 0, 0, 0, p.color, { rx: PI / 2, seg: 20 }); CY(k, 'rubber', 0.23, 0.23, 0.01, 0, 0, 0.025, 0x1c1c1c, { rx: PI / 2, seg: 20 }); CY(k, 'paint', 0.05, 0.05, 0.012, 0, 0, 0.032, 0xc83a2a, { rx: PI / 2, seg: 12 }); TO(k, 'steel', 0.15, 0.008, 0, 0, 0.032, 0xd8d8d0, { rx: PI / 2 }); }, { color: 0x3a2a1e });
P('chessSet', (k, p) => { B(k, 'woodVarnish', 0.34, 0.025, 0.34, 0, 0.03, 0, p.color); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) B(k, 'matte', 0.075, 0.004, 0.075, -0.12 + i * 0.08, 0.044, -0.12 + j * 0.08, 0x2a2018); for (let i = 0; i < 5; i++) { CY(k, 'plastic', 0.014, 0.017, 0.05, -0.1 + i * 0.05, 0.07, 0.1, 0xf4f0e6, { seg: 8 }); CY(k, 'plastic', 0.014, 0.017, 0.05, -0.1 + i * 0.05, 0.07, -0.1, 0x1e1c1a, { seg: 8 }); } }, { color: 0x6a4a2a });
P('boardGameStack', (k, p, r) => { for (let i = 0; i < 3; i++) { B(k, 'matte', 0.32, 0.05, 0.32, 0, 0.025 + i * 0.05, 0, pc(r, COR.fria), { ry: i * 0.3 }); B(k, 'matte', 0.24, 0.008, 0.16, 0, 0.052 + i * 0.05, 0, pc(r, COR.quente), { ry: i * 0.3 }); } }, {});
P('remoteControl', (k, p) => { B(k, 'plastic', 0.06, 0.025, 0.18, 0, 0.014, 0, p.color, { bevel: 0.008 }); for (let i = 0; i < 4; i++) B(k, 'rubber', 0.025, 0.005, 0.02, 0, 0.028, -0.06 + i * 0.035, i === 0 ? 0xd83a2a : 0x3a3c40); }, { color: 0x1e2022 });
P('tissueBox', (k, p) => { B(k, 'paint', 0.22, 0.1, 0.12, 0, 0.05, 0, p.color, { bevel: 0.015 }); B(k, 'fabric', 0.14, 0.03, 0.08, 0, 0.11, 0, 0xf8f8f4, { bevel: 0.02, rx: 0.4 }); }, { color: 0x6a9ab8 });
P('paperLamp', (k, p) => { CY(k, 'steel', 0.15, 0.17, 0.02, 0, 0.01, 0, 0x2a2c2e, { seg: 16 }); CY(k, 'steel', 0.012, 0.012, 1.1, 0, 0.56, 0, 0x2a2c2e, { seg: 8 }); k.lathe('fabric', [[0.12, 0], [0.2, 0.06], [0.22, 0.22], [0.18, 0.36], [0.06, 0.4], [0, 0.4]], 0, 1.1, 0, { color: p.color, seg: 20 }); k.glow(0.05, 0.06, 0.05, 0, 1.26, 0, 0xffe2b0, 2.2); }, { color: 0xf0e6d0 });
P('lantern', (k, p) => { CY(k, 'metal', 0.07, 0.09, 0.04, 0, 0.02, 0, p.color, { seg: 12 }); CY(k, 'glass', 0.06, 0.06, 0.16, 0, 0.12, 0, 0xfff0c0, { seg: 12, opacity: 0.5 }); CY(k, 'metal', 0.1, 0.07, 0.04, 0, 0.22, 0, p.color, { seg: 12 }); TO(k, 'metal', 0.06, 0.008, 0, 0.29, 0, p.color, { rx: PI / 2 }); k.glow(0.04, 0.1, 0.04, 0, 0.12, 0, 0xffc860, 2.6); }, { color: 0x3a3c40 });
P('footstool', (k, p) => { B(k, 'fabric', 0.5, 0.16, 0.4, 0, 0.28, 0, p.color, { bevel: 0.05 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(k, 'woodDark', 0.04, 0.2, 0.04, sx * 0.19, 0.1, sz * 0.14, 0x3a2a1c); SL(k, 0.5, 0.36, 0.4, 0, 0.18, 0); }, { color: 0x7a4a3a });
P('beanBag', (k, p) => { SP(k, 'leather', 0.38, 0, 0.26, 0, p.color, { sx: 1.1, sy: 0.72, sz: 1.05 }); SP(k, 'leather', 0.16, 0, 0.52, -0.12, p.color, { sy: 0.7 }); SL(k, 0.8, 0.5, 0.8, 0, 0.25, 0); }, { color: 0xc8783a });
P('foldingChair', (k, p) => { B(k, 'plastic', 0.42, 0.03, 0.4, 0, 0.45, 0, p.color); B(k, 'plastic', 0.42, 0.3, 0.03, 0, 0.75, -0.2, p.color, { rx: -0.1 }); for (const s of [-1, 1]) { k.rod('steel', [s * 0.2, 0, 0.16], [s * 0.2, 0.45, 0.16], 0.014, { color: 0x3a3c40 }); k.rod('steel', [s * 0.2, 0, -0.16], [s * 0.2, 0.88, -0.24], 0.014, { color: 0x3a3c40 }); } SL(k, 0.44, 0.5, 0.42, 0, 0.25, 0); }, { color: 0x4a6a8a });
P('barCart', (k, p, r) => { for (const y of [0.15, 0.62]) B(k, 'woodVarnish', 0.62, 0.03, 0.36, 0, y, 0, p.color); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { CY(k, 'chrome', 0.015, 0.015, 0.66, sx * 0.28, 0.33, sz * 0.15, 0xcfd2d6, { seg: 8 }); CY(k, 'rubber', 0.03, 0.03, 0.02, sx * 0.28, 0.03, sz * 0.15, 0x16181a, { rz: PI / 2, seg: 10 }); } for (let i = 0; i < 4; i++) { CY(k, 'glass', 0.03, 0.035, 0.2, -0.2 + i * 0.12, 0.76, (i % 2) * 0.06, [0x3a6a3a, 0x7a2a2a, 0xc8a040, 0x4a7a8a][i], { seg: 10, opacity: 0.75 }); } }, { color: 0x8a5a3a });
P('wineRack', (k, p) => { B(k, 'woodDark', 0.5, 0.6, 0.22, 0, 0.3, 0, p.color, { bevel: 0.01 }); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) CY(k, 'glass', 0.035, 0.035, 0.2, -0.15 + i * 0.15, 0.14 + j * 0.26, 0.12, [0x3a5a3a, 0x5a2a2a, 0x2a2a3a][(i + j) % 3], { rx: PI / 2, seg: 10 }); }, { color: 0x3a2a1e });

// =============================================================================================
//  2) COZINHA
// =============================================================================================
P('fruitBowl', (k, p, r) => { k.lathe('ceramic', [[0, 0], [0.1, 0], [0.2, 0.08], [0.21, 0.1], [0, 0.05]], 0, 0, 0, { color: p.color, seg: 18 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; SP(k, 'plastic', 0.055, Math.cos(a) * 0.09, 0.12 + (i % 2) * 0.04, Math.sin(a) * 0.09, pc(r, [0xc83a2a, 0xe89a2a, 0x8ab83a, 0xf0c040, 0x9a3a6a])); } }, { color: 0xe8e4dc });
P('breadBoard', (k, p) => { B(k, 'wood', 0.4, 0.025, 0.26, 0, 0.014, 0, p.color, { bevel: 0.01 }); k.lathe('ceramic', [[0, 0], [0.11, 0], [0.13, 0.05], [0.1, 0.11], [0, 0.13]], 0, 0.03, 0, { color: 0xc8904a, seg: 14 }); B(k, 'wood', 0.05, 0.02, 0.14, 0.24, 0.012, 0, p.color); }, { color: 0xc8a06a });
P('kettle', (k, p) => { k.lathe('steel', [[0, 0], [0.1, 0], [0.12, 0.14], [0.08, 0.22], [0.03, 0.24], [0, 0.24]], 0, 0, 0, { color: p.color, seg: 16 }); k.rod('steel', [0.1, 0.1, 0], [0.19, 0.17, 0], 0.02, { color: p.color }); TO(k, 'rubber', 0.08, 0.012, 0, 0.25, 0, 0x1e1e1e, { rz: 0.4 }); }, { color: 0xb8bcc0 });
P('toaster', (k, p) => { B(k, 'steel', 0.28, 0.18, 0.18, 0, 0.09, 0, p.color, { bevel: 0.03 }); for (const s of [-0.06, 0.06]) B(k, 'rubber', 0.2, 0.02, 0.03, 0, 0.18, s, 0x16181a); B(k, 'steel', 0.04, 0.02, 0.03, 0.15, 0.1, 0, 0x2a2c2e); B(k, 'ceramic', 0.18, 0.045, 0.04, 0, 0.21, 0.04, 0xd8a860); }, { color: 0xcfd2d6 });
P('microwave', (k, p) => { B(k, 'plastic', 0.5, 0.3, 0.36, 0, 0.15, 0, p.color, { bevel: 0.02 }); B(k, 'glass', 0.32, 0.2, 0.012, -0.06, 0.15, 0.183, 0x1a2024); B(k, 'steel', 0.11, 0.24, 0.012, 0.18, 0.15, 0.183, 0xc8ccd0); for (let i = 0; i < 3; i++) B(k, 'plastic', 0.03, 0.03, 0.015, 0.16 + (i % 2) * 0.05, 0.2 - i * 0.06, 0.19, 0x3a3c40); k.glow(0.06, 0.025, 0.01, 0.18, 0.26, 0.19, 0x5aff9a, 1.0); }, { color: 0xe8e8e4 });
P('coffeeMachine', (k, p) => { B(k, 'plastic', 0.26, 0.34, 0.28, 0, 0.17, 0, p.color, { bevel: 0.02 }); B(k, 'glass', 0.14, 0.16, 0.012, 0, 0.11, 0.142, 0x3a2418); B(k, 'chrome', 0.18, 0.04, 0.12, 0, 0.3, 0.14, 0xcfd2d6); k.glow(0.02, 0.02, 0.01, 0.08, 0.27, 0.146, 0xff5a3a, 1.4); }, { color: 0x2a2c30 });
P('blender', (k, p) => { B(k, 'plastic', 0.2, 0.14, 0.2, 0, 0.07, 0, p.color, { bevel: 0.02 }); CY(k, 'glass', 0.08, 0.07, 0.26, 0, 0.27, 0, 0xbfd8e0, { seg: 14, opacity: 0.6 }); CY(k, 'plastic', 0.05, 0.08, 0.05, 0, 0.42, 0, p.color, { seg: 12 }); }, { color: 0x3a4048 });
P('dishRack', (k, p) => { const w = p.w ?? 0.5; for (const s of [-1, 1]) B(k, 'steel', 0.02, 0.18, 0.34, s * w / 2, 0.09, 0, 0xb8bcc0); for (let i = 0; i < 5; i++) { CY(k, 'ceramic', 0.1, 0.1, 0.015, -w / 2 + 0.08 + i * 0.08, 0.1, 0, 0xf0ece4, { rx: PI / 2, rz: 1.4, seg: 14 }); } B(k, 'steel', w, 0.015, 0.34, 0, 0.02, 0, 0xb8bcc0); }, { w: 0.5 });
P('plateStack', (k, p) => { for (let i = 0; i < 6; i++) CY(k, 'ceramic', 0.12, 0.09, 0.014, 0, 0.01 + i * 0.016, 0, i % 2 ? p.color : 0xf4f2ee, { seg: 16 }); }, { color: 0x3a7ab8 });
P('mug', (k, p) => { CY(k, 'ceramic', 0.045, 0.04, 0.095, 0, 0.048, 0, p.color, { seg: 14 }); TO(k, 'ceramic', 0.035, 0.011, 0.056, 0.05, 0, p.color, { rx: PI / 2, rz: 0.2 }); }, { color: 0xf0ece4 });
P('potSaucepan', (k, p) => { CY(k, 'steel', 0.13, 0.12, 0.14, 0, 0.07, 0, p.color, { seg: 16 }); CY(k, 'steel', 0.135, 0.135, 0.02, 0, 0.15, 0, 0xcfd2d6, { seg: 16 }); SP(k, 'rubber', 0.025, 0, 0.17, 0, 0x1e1e1e); for (const s of [-1, 1]) B(k, 'steel', 0.08, 0.025, 0.03, s * 0.15, 0.11, 0, 0x2a2c2e); }, { color: 0xb8bcc0 });
P('panFrying', (k, p) => { CY(k, 'iron', 0.14, 0.11, 0.05, 0, 0.03, 0, p.color, { seg: 16 }); k.rod('iron', [0.12, 0.04, 0], [0.36, 0.1, 0], 0.018, { color: 0x2a2c2e }); SP(k, 'ceramic', 0.07, 0, 0.045, 0, 0xf4f0e6, { sy: 0.1 }); SP(k, 'plastic', 0.035, 0, 0.052, 0, 0xf0c030, { sy: 0.5 }); }, { color: 0x2a2c2e });
P('cuttingBoard', (k, p) => { B(k, 'wood', 0.42, 0.03, 0.28, 0, 0.016, 0, p.color, { bevel: 0.01 }); B(k, 'steel', 0.02, 0.05, 0.16, 0.1, 0.04, 0, 0xcfd2d6); B(k, 'woodDark', 0.02, 0.025, 0.11, 0.22, 0.04, 0, 0x2e2218); SP(k, 'plastic', 0.04, -0.12, 0.05, 0.05, 0xc83a2a); SP(k, 'plastic', 0.035, -0.04, 0.05, -0.04, 0x8ab83a); }, { color: 0xb8905a });
P('knifeBlock', (k, p) => { B(k, 'wood', 0.12, 0.24, 0.1, 0, 0.12, 0, p.color, { bevel: 0.015, rx: -0.15 }); for (let i = 0; i < 4; i++) { B(k, 'steel', 0.012, 0.14, 0.025, -0.04 + i * 0.026, 0.3, 0.02, 0xcfd2d6); B(k, 'rubber', 0.016, 0.08, 0.026, -0.04 + i * 0.026, 0.36, 0.02, 0x1e1e1e); } }, { color: 0x6a4a2a });
P('spiceRack', (k, p) => { B(k, 'wood', 0.34, 0.02, 0.09, 0, 0.0, 0, p.color); B(k, 'wood', 0.34, 0.02, 0.09, 0, 0.16, 0, p.color); B(k, 'wood', 0.34, 0.02, 0.09, 0, 0.32, 0, p.color); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) CY(k, 'glass', 0.025, 0.028, 0.08, -0.12 + j * 0.08, 0.07 + i * 0.16, 0.02, [0xc83a2a, 0xe8a020, 0x7a8a3a, 0x8a5a2a][(i + j) % 4], { seg: 10 }); }, { color: 0x8a5a3a });
P('bottleOil', (k, p) => { k.lathe('glass', [[0, 0], [0.04, 0], [0.045, 0.16], [0.02, 0.22], [0.018, 0.28], [0, 0.28]], 0, 0, 0, { color: 0xb8a030, seg: 12, opacity: 0.8 }); CY(k, 'steel', 0.02, 0.02, 0.03, 0, 0.29, 0, 0x8a8e92, { seg: 8 }); }, {});
P('jarSet', (k, p, r) => { for (let i = 0; i < 3; i++) { const h = 0.12 + i * 0.04; CY(k, 'glass', 0.045, 0.045, h, (i - 1) * 0.11, h / 2, 0, [0xd8b060, 0xc86a3a, 0x8a9a4a][i], { seg: 12, opacity: 0.85 }); CY(k, 'steel', 0.048, 0.048, 0.02, (i - 1) * 0.11, h + 0.01, 0, 0x9a9e9a, { seg: 12 }); } }, {});
P('dishTowel', (k, p) => { B(k, 'fabric', 0.28, 0.36, 0.02, 0, 0, 0, p.color); B(k, 'fabric', 0.28, 0.04, 0.022, 0, -0.1, 0, p.color2 ?? 0xf4f0e6); B(k, 'fabric', 0.28, 0.04, 0.022, 0, 0.1, 0, p.color2 ?? 0xf4f0e6); }, { color: 0xc84a3a, color2: 0xf4f0e6 });
P('compostBin', (k, p) => { CY(k, 'paint', 0.14, 0.12, 0.3, 0, 0.15, 0, p.color, { seg: 16 }); CY(k, 'plastic', 0.15, 0.15, 0.03, 0, 0.31, 0, 0x3a5a3a, { seg: 16 }); B(k, 'plastic', 0.03, 0.04, 0.04, 0.13, 0.33, 0, 0x2a3c2a); }, { color: 0x5a6a4a });
P('paperTowel', (k, p) => { CY(k, 'wood', 0.06, 0.06, 0.024, 0, 0.015, 0, 0xc8a06a, { seg: 14 }); CY(k, 'steel', 0.012, 0.012, 0.26, 0, 0.14, 0, 0xb8bcc0, { seg: 8 }); CY(k, 'fabric', 0.055, 0.055, 0.22, 0, 0.15, 0, 0xf8f6f0, { seg: 14 }); }, {});
P('ovenMitt', (k, p) => { B(k, 'fabric', 0.14, 0.22, 0.03, 0, 0, 0, p.color, { bevel: 0.02 }); B(k, 'fabric', 0.06, 0.08, 0.025, 0.09, 0.02, 0, p.color, { rz: -0.5, bevel: 0.02 }); }, { color: 0xc84a3a });
P('dishSoap', (k, p) => { CY(k, 'plastic', 0.035, 0.045, 0.14, 0, 0.07, 0, p.color, { seg: 12 }); CY(k, 'plastic', 0.015, 0.025, 0.05, 0, 0.16, 0, 0xf0f0f0, { seg: 10 }); B(k, 'plastic', 0.05, 0.015, 0.02, 0.03, 0.18, 0, 0xf0f0f0); }, { color: 0x3a9a8a });
P('fruitCrate', (k, p, r) => { const w = p.w ?? 0.52; B(k, 'planks', w, 0.06, w, 0, 0.03, 0, p.color); for (const s of [-1, 1]) { B(k, 'planks', 0.02, 0.2, w, s * w / 2, 0.1, 0, p.color); B(k, 'planks', w, 0.2, 0.02, 0, 0.1, s * w / 2, p.color); } for (let i = 0; i < 6; i++) SP(k, 'plastic', 0.07, -0.15 + (i % 3) * 0.15, 0.16 + (i > 2 ? 0.05 : 0), (i % 2 ? 0.08 : -0.08), pc(r, [0xc83a2a, 0xe89a2a, 0x8ab83a, 0xf0c040, 0x9a4a8a])); }, { w: 0.52, color: 0xa8865a });
P('vegetableBasket', (k, p, r) => { k.lathe('wood', [[0, 0], [0.2, 0], [0.24, 0.22], [0, 0.2]], 0, 0, 0, { color: 0xb08a5a, seg: 16 }); for (let i = 0; i < 5; i++) SP(k, 'plastic', 0.06, (r() - 0.5) * 0.24, 0.24, (r() - 0.5) * 0.24, pc(r, [0x8ab83a, 0xe87a2a, 0x4a8a3a, 0xc83a2a])); }, {});
P('teapot', (k, p) => { k.lathe('ceramic', [[0, 0], [0.07, 0], [0.11, 0.07], [0.1, 0.14], [0.06, 0.18], [0, 0.18]], 0, 0, 0, { color: p.color, seg: 16 }); k.rod('ceramic', [0.1, 0.08, 0], [0.18, 0.14, 0], 0.02, { color: p.color }); TO(k, 'ceramic', 0.07, 0.012, -0.11, 0.1, 0, p.color, { rx: PI / 2 }); SP(k, 'ceramic', 0.025, 0, 0.2, 0, p.color); }, { color: 0x6a8a9a });
P('cakeStand', (k, p) => { CY(k, 'ceramic', 0.03, 0.08, 0.04, 0, 0.02, 0, 0xf0ece4, { seg: 14 }); CY(k, 'steel', 0.02, 0.02, 0.1, 0, 0.09, 0, 0xb8bcc0, { seg: 8 }); CY(k, 'ceramic', 0.17, 0.17, 0.02, 0, 0.15, 0, 0xf4f2ee, { seg: 18 }); CY(k, 'glass', 0.14, 0.16, 0.16, 0, 0.24, 0, 0xd8e4e8, { seg: 18, opacity: 0.35 }); SP(k, 'plastic', 0.025, 0, 0.34, 0, 0xc84a3a); }, {});
P('cookieJar', (k, p) => { k.lathe('glass', [[0, 0], [0.09, 0], [0.1, 0.18], [0.07, 0.22], [0.07, 0.25], [0, 0.25]], 0, 0, 0, { color: 0xd8e0e4, seg: 16, opacity: 0.45 }); CY(k, 'ceramic', 0.075, 0.075, 0.03, 0, 0.27, 0, p.color, { seg: 14 }); for (let i = 0; i < 5; i++) SP(k, 'ceramic', 0.04, (i % 3 - 1) * 0.05, 0.04 + (i > 2 ? 0.04 : 0), (i % 2 ? 0.04 : -0.04), 0xc8904a, { sy: 0.6 }); }, { color: 0xc84a3a });

// =============================================================================================
//  3) QUARTO E BANHEIRO
// =============================================================================================
P('pillow', (k, p) => { B(k, 'fabric', 0.42, 0.14, 0.58, 0, 0.07, 0, p.color, { bevel: 0.06 }); }, { color: 0xf4f2ee });
P('pillowLong', (k, p) => { B(k, 'fabric', 0.7, 0.14, 0.36, 0, 0.07, 0, p.color, { bevel: 0.06 }); }, { color: 0xe8e4dc });
P('foldedClothes', (k, p, r) => { for (let i = 0; i < 3; i++) B(k, 'fabric', 0.34 - i * 0.015, 0.05, 0.28, (r() - 0.5) * 0.03, 0.026 + i * 0.05, 0, pc(r, [0x3a5a8a, 0xc84a3a, 0x4a7a4a, 0xe8e0d0, 0x8a6a9a]), { bevel: 0.015 }); }, {});
P('laundryBasket', (k, p, r) => { k.lathe('fabric', [[0, 0], [0.2, 0], [0.27, 0.44], [0.25, 0.46], [0, 0.42]], 0, 0, 0, { color: p.color, seg: 16 }); for (let i = 0; i < 4; i++) SP(k, 'fabric', 0.1, (r() - 0.5) * 0.2, 0.42, (r() - 0.5) * 0.2, pc(r, COR.neutra), { sy: 0.7 }); }, { color: 0xc8a878 });
P('shoesPair', (k, p) => { for (const s of [-1, 1]) { B(k, 'leather', 0.11, 0.08, 0.27, s * 0.08, 0.045, 0, p.color, { bevel: 0.03 }); B(k, 'rubber', 0.12, 0.02, 0.28, s * 0.08, 0.012, 0, 0xe8e4dc); } }, { color: 0x3a2e26 });
P('alarmClock', (k, p) => { B(k, 'plastic', 0.14, 0.09, 0.07, 0, 0.05, 0, p.color, { bevel: 0.02 }); B(k, 'plastic', 0.1, 0.05, 0.008, 0, 0.05, 0.038, 0x121416); for (const s of [-1, 1]) SP(k, 'steel', 0.025, s * 0.05, 0.1, 0, 0xb8bcc0); }, { color: 0xc84a3a });
P('nightstand', (k, p) => { const w = p.w ?? 0.45, h = p.h ?? 0.52, d = p.d ?? 0.4; B(k, 'woodVarnish', w, h - 0.06, d, 0, 0.06 + (h - 0.06) / 2, 0, p.color, { bevel: 0.01 }); B(k, 'woodVarnish', w + 0.03, 0.03, d + 0.03, 0, h, 0, p.color, { bevel: 0.008 }); B(k, 'woodVarnish', w - 0.08, 0.16, 0.012, 0, h - 0.19, d / 2 + 0.004, p.color2 ?? p.color, { bevel: 0.004 }); B(k, 'chrome', 0.08, 0.015, 0.02, 0, h - 0.19, d / 2 + 0.014, 0xcfd2d6); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(k, 'woodDark', 0.035, 0.06, 0.035, sx * (w / 2 - 0.05), 0.03, sz * (d / 2 - 0.05), 0x3a2a1c); SL(k, w, h, d, 0, h / 2, 0); }, { w: 0.45, h: 0.52, d: 0.4, color: 0x9a7650, color2: 0xaa8660 });
P('clothesRack', (k, p, r) => { const w = p.w ?? 1.0; for (const s of [-1, 1]) { k.rod('steel', [s * w / 2, 0, 0], [s * w / 2, 1.5, 0], 0.02, { color: 0xb8bcc0 }); B(k, 'steel', 0.4, 0.03, 0.03, s * w / 2, 0.015, 0, 0xb8bcc0); } k.rod('steel', [-w / 2, 1.5, 0], [w / 2, 1.5, 0], 0.018, { color: 0xb8bcc0 }); for (let i = 0; i < 6; i++) { const x = -w / 2 + 0.12 + i * (w - 0.24) / 5; B(k, 'fabric', 0.28, 0.7, 0.08, x, 1.05, 0, pc(r, [0x3a5a8a, 0xc84a3a, 0x4a7a4a, 0xe8e0d0, 0x8a6a9a, 0xd8a840]), { bevel: 0.03 }); B(k, 'steel', 0.01, 0.14, 0.01, x, 1.44, 0, 0x8a8e92); } SL(k, w + 0.1, 1.5, 0.4, 0, 0.75, 0); }, { w: 1.0 });
P('toyBlocks', (k, p, r) => { for (let i = 0; i < 4; i++) B(k, 'plastic', 0.12, 0.12, 0.12, (i % 2) * 0.13 - 0.06, 0.06 + (i > 1 ? 0.12 : 0), (i < 2 ? 0 : 0.13) - 0.06, pc(r, COR.quente), { bevel: 0.015, ry: i * 0.4 }); }, {});
P('toyCar', (k, p) => { B(k, 'plastic', 0.14, 0.07, 0.26, 0, 0.07, 0, p.color, { bevel: 0.025 }); B(k, 'plastic', 0.12, 0.06, 0.12, 0, 0.12, -0.02, p.color, { bevel: 0.02 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) CY(k, 'rubber', 0.035, 0.035, 0.02, sx * 0.075, 0.035, sz * 0.09, 0x16181a, { rz: PI / 2, seg: 10 }); }, { color: 0xd83a2a });
P('teddyBear', (k, p) => { SP(k, 'fabric', 0.16, 0, 0.2, 0, p.color, { sy: 1.1 }); SP(k, 'fabric', 0.12, 0, 0.42, 0.02, p.color); for (const s of [-1, 1]) { SP(k, 'fabric', 0.045, s * 0.1, 0.52, 0.0, p.color); SP(k, 'fabric', 0.06, s * 0.16, 0.14, 0.06, p.color); SP(k, 'fabric', 0.045, s * 0.14, 0.06, 0.12, p.color); } SP(k, 'fabric', 0.05, 0, 0.4, 0.12, 0xe8d8c0); SP(k, 'rubber', 0.015, -0.04, 0.46, 0.11, 0x1a1410); SP(k, 'rubber', 0.015, 0.04, 0.46, 0.11, 0x1a1410); }, { color: 0x9a6a3a });
P('mirrorStand', (k, p) => { B(k, 'woodVarnish', 0.34, 0.04, 0.14, 0, 0.02, 0, p.color); B(k, 'woodVarnish', 0.32, 0.44, 0.03, 0, 0.26, 0, p.color, { rx: -0.12 }); B(k, 'mirror', 0.27, 0.38, 0.01, 0, 0.26, 0.018, 0xffffff, { rx: -0.12 }); }, { color: 0x8a6a4a });
P('jewelryBox', (k, p) => { B(k, 'woodVarnish', 0.2, 0.1, 0.14, 0, 0.05, 0, p.color, { bevel: 0.01 }); B(k, 'woodVarnish', 0.2, 0.04, 0.14, 0, 0.12, -0.04, p.color, { rx: -0.5, bevel: 0.01 }); B(k, 'gold', 0.03, 0.02, 0.02, 0, 0.1, 0.07, 0xd8b040); }, { color: 0x7a3a3a });
P('perfumeSet', (k, p, r) => { for (let i = 0; i < 3; i++) { const h = 0.09 + i * 0.03; k.lathe('glass', [[0, 0], [0.03, 0], [0.035, h], [0.018, h + 0.02], [0, h + 0.02]], (i - 1) * 0.09, 0, 0, { color: [0xe8b8c8, 0xb8d8e8, 0xd8d0a8][i], seg: 12, opacity: 0.7 }); CY(k, 'gold', 0.02, 0.02, 0.025, (i - 1) * 0.09, h + 0.032, 0, 0xd8b040, { seg: 10 }); } }, {});
P('towelStack', (k, p) => { for (let i = 0; i < 3; i++) B(k, 'fabric', 0.34, 0.045, 0.26, 0, 0.025 + i * 0.05, 0, i % 2 ? p.color : p.color2, { bevel: 0.02 }); }, { color: 0x4a8aa8, color2: 0xf4f2ee });
P('towelHanging', (k, p) => { k.rod('steel', [-0.24, 0, 0], [0.24, 0, 0], 0.014, { color: 0xb8bcc0 }); B(k, 'fabric', 0.42, 0.56, 0.025, 0, -0.3, 0, p.color, { bevel: 0.01 }); B(k, 'fabric', 0.42, 0.05, 0.028, 0, -0.4, 0, p.color2 ?? 0xf4f2ee); B(k, 'fabric', 0.42, 0.05, 0.028, 0, -0.2, 0, p.color2 ?? 0xf4f2ee); }, { color: 0x4a8aa8, color2: 0xf4f2ee });
P('soapDispenser', (k, p) => { CY(k, 'ceramic', 0.045, 0.05, 0.14, 0, 0.07, 0, p.color, { seg: 14 }); CY(k, 'chrome', 0.015, 0.02, 0.04, 0, 0.16, 0, 0xcfd2d6, { seg: 10 }); B(k, 'chrome', 0.06, 0.015, 0.02, 0.03, 0.18, 0, 0xcfd2d6); }, { color: 0xe8e4dc });
P('toothbrushCup', (k, p, r) => { CY(k, 'ceramic', 0.04, 0.035, 0.11, 0, 0.055, 0, p.color, { seg: 14 }); for (let i = 0; i < 2; i++) { k.rod('plastic', [0, 0.02, 0], [(i ? 0.035 : -0.03), 0.2, 0.02], 0.008, { color: [0x3a8ac8, 0xd84a6a][i] }); B(k, 'plastic', 0.012, 0.04, 0.006, (i ? 0.035 : -0.03), 0.215, 0.02, 0xf4f2ee); } }, { color: 0x8ac8b8 });
P('toiletPaperRoll', (k, p) => { CY(k, 'fabric', 0.055, 0.055, 0.095, 0, 0.055, 0, 0xf8f6f0, { seg: 14 }); CY(k, 'wood', 0.02, 0.02, 0.1, 0, 0.056, 0, 0xc8a878, { seg: 10 }); B(k, 'fabric', 0.08, 0.16, 0.01, 0.05, -0.04, 0, 0xf8f6f0); }, {});
P('bathMat', (k, p) => { B(k, 'carpet', 0.6, 0.018, 0.4, 0, 0.01, 0, p.color); for (const s of [-1, 1]) B(k, 'carpet', 0.54, 0.02, 0.04, 0, 0.011, s * 0.14, p.color2 ?? 0xf0ece4); }, { color: 0x6a9ab0, color2: 0xf0ece4 });
P('shampooBottles', (k, p, r) => { for (let i = 0; i < 3; i++) { const h = 0.16 + (i % 2) * 0.04; CY(k, 'plastic', 0.035, 0.04, h, (i - 1) * 0.085, h / 2, 0, pc(r, [0x3a8ab8, 0xd85a8a, 0xe8c040, 0x5aaa6a]), { seg: 12 }); CY(k, 'plastic', 0.016, 0.016, 0.04, (i - 1) * 0.085, h + 0.02, 0, 0xf4f2ee, { seg: 10 }); } }, {});
P('laundryDetergent', (k, p) => { B(k, 'plastic', 0.2, 0.28, 0.12, 0, 0.14, 0, p.color, { bevel: 0.03 }); B(k, 'plastic', 0.06, 0.04, 0.03, 0.07, 0.3, 0, 0xe8e4dc); B(k, 'plastic', 0.12, 0.08, 0.012, 0, 0.17, 0.062, 0xf0ece4); }, { color: 0x3a6ab8 });
P('bathScale', (k, p) => { B(k, 'glass', 0.3, 0.025, 0.3, 0, 0.015, 0, p.color); B(k, 'plastic', 0.16, 0.01, 0.06, 0, 0.03, 0.07, 0x1a1c1e); k.glow(0.06, 0.006, 0.02, 0, 0.036, 0.07, 0x7ad8ff, 1.0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) CY(k, 'steel', 0.015, 0.015, 0.012, sx * 0.11, 0.006, sz * 0.11, 0xb8bcc0, { seg: 8 }); }, { color: 0xd8e0e4 });
P('hairdryer', (k, p) => { B(k, 'plastic', 0.2, 0.07, 0.09, 0, 0.15, 0, p.color, { bevel: 0.03 }); B(k, 'plastic', 0.06, 0.14, 0.06, 0, 0.07, 0.04, p.color, { rx: 0.3, bevel: 0.02 }); CY(k, 'plastic', 0.035, 0.03, 0.04, -0.11, 0.15, 0, 0x2a2c2e, { rz: PI / 2, seg: 12 }); }, { color: 0x3a3c40 });
P('showerCaddy', (k, p, r) => { B(k, 'steel', 0.3, 0.02, 0.14, 0, 0, 0, 0xb8bcc0); for (const s of [-1, 1]) B(k, 'steel', 0.02, 0.1, 0.14, s * 0.15, 0.05, 0, 0xb8bcc0); for (let i = 0; i < 3; i++) CY(k, 'plastic', 0.03, 0.034, 0.12 + (i % 2) * 0.04, -0.09 + i * 0.09, 0.08, 0, pc(r, [0x3a8ab8, 0xd85a8a, 0x5aaa6a]), { seg: 10 }); }, {});
P('medicineCabinet', (k, p) => { B(k, 'paint', 0.5, 0.62, 0.16, 0, 0, 0, p.color, { bevel: 0.015 }); B(k, 'mirror', 0.44, 0.56, 0.01, 0, 0, 0.084, 0xffffff); B(k, 'chrome', 0.02, 0.1, 0.025, 0.19, 0, 0.09, 0xcfd2d6); }, { color: 0xf0eee8 });
P('firstAidBox', (k, p) => { B(k, 'plastic', 0.3, 0.22, 0.14, 0, 0.11, 0, p.color, { bevel: 0.02 }); B(k, 'plastic', 0.12, 0.04, 0.01, 0, 0.12, 0.073, 0xf4f2ee); B(k, 'plastic', 0.04, 0.12, 0.01, 0, 0.12, 0.073, 0xf4f2ee); B(k, 'plastic', 0.1, 0.03, 0.03, 0, 0.23, 0, 0xe8e4dc); }, { color: 0xc83a2a });
P('curtainShower', (k, p) => { k.rod('steel', [-0.5, 0, 0], [0.5, 0, 0], 0.016, { color: 0xb8bcc0 }); for (let i = 0; i < 6; i++) B(k, 'fabric', 0.14, 1.7, 0.03, -0.42 + i * 0.168, -0.88, (i % 2 ? 0.025 : -0.025), p.color, { bevel: 0.01 }); }, { color: 0x8ab8c8 });
P('diffuserBottle', (k, p, r) => { CY(k, 'glass', 0.04, 0.045, 0.12, 0, 0.06, 0, p.color, { seg: 12, opacity: 0.7 }); for (let i = 0; i < 4; i++) { const a = i * 1.57; k.rod('wood', [0, 0.12, 0], [Math.cos(a) * 0.06, 0.3, Math.sin(a) * 0.06], 0.004, { color: 0x6a4a2a }); } }, { color: 0xd8a878 });
P('trashBinBath', (k, p) => { CY(k, 'plastic', 0.11, 0.1, 0.28, 0, 0.14, 0, p.color, { seg: 14 }); CY(k, 'plastic', 0.115, 0.115, 0.02, 0, 0.29, 0, 0xd8d8d4, { seg: 14 }); }, { color: 0x8a9a9a });

// =============================================================================================
//  4) ESCRITÓRIO, ESCOLA E HOSPITAL
// =============================================================================================
P('deskOrganizer', (k, p) => { B(k, 'woodVarnish', 0.32, 0.02, 0.2, 0, 0.01, 0, p.color); for (const x of [-0.15, 0.15]) B(k, 'woodVarnish', 0.015, 0.14, 0.2, x, 0.08, 0, p.color); for (const x of [-0.05, 0.05]) B(k, 'woodVarnish', 0.012, 0.11, 0.2, x, 0.065, 0, p.color); B(k, 'matte', 0.06, 0.09, 0.14, 0.1, 0.07, 0, 0xe8e2d0); B(k, 'plastic', 0.05, 0.02, 0.03, -0.1, 0.03, 0.02, 0xd84a3a); }, { color: 0x9a7650 });
P('penHolder', (k, p, r) => { CY(k, 'metal', 0.045, 0.045, 0.1, 0, 0.05, 0, p.color, { seg: 14 }); for (let i = 0; i < 4; i++) { const a = i * 1.6; k.rod('plastic', [0, 0.02, 0], [Math.cos(a) * 0.05, 0.2, Math.sin(a) * 0.05], 0.006, { color: pc(r, [0x2a4a8a, 0xd84a3a, 0x2a2a2a, 0x3a8a4a]) }); } }, { color: 0x3a4048 });
P('paperStack', (k, p, r) => { for (let i = 0; i < 6; i++) B(k, 'matte', 0.21, 0.012, 0.29, (r() - 0.5) * 0.02, 0.008 + i * 0.013, (r() - 0.5) * 0.02, 0xf4f2ea, { ry: (r() - 0.5) * 0.12 }); }, {});
P('binderRow', (k, p, r) => { for (let i = 0; i < 5; i++) { B(k, 'matte', 0.05, 0.3, 0.24, i * 0.058, 0.15, 0, pc(r, [0x2a4a8a, 0xc84a3a, 0x2f6a3f, 0x2a2a2e, 0xd8a840]), { bevel: 0.006 }); B(k, 'matte', 0.05, 0.1, 0.012, i * 0.058, 0.2, 0.122, 0xf4f0e6); } }, {});
P('laptop', (k, p) => { B(k, 'metal', 0.34, 0.015, 0.24, 0, 0.01, 0, p.color, { bevel: 0.006 }); B(k, 'metal', 0.34, 0.23, 0.014, 0, 0.125, -0.115, p.color, { rx: -0.22 }); k.glow(0.31, 0.2, 0.006, 0, 0.12, -0.105, p.glow, 1.3, { rx: -0.22 }); for (let i = 0; i < 4; i++) B(k, 'plastic', 0.28, 0.004, 0.012, 0, 0.022, -0.04 + i * 0.035, 0x2a2c30); }, { color: 0xb8bcc0, glow: 0x8ac8ff });
P('keyboard', (k, p) => { B(k, 'plastic', 0.42, 0.018, 0.14, 0, 0.01, 0, p.color, { bevel: 0.006 }); for (let i = 0; i < 10; i++) B(k, 'plastic', 0.032, 0.008, 0.032, -0.18 + i * 0.04, 0.024, -0.03, 0x2e3034); for (let i = 0; i < 9; i++) B(k, 'plastic', 0.032, 0.008, 0.032, -0.16 + i * 0.04, 0.024, 0.02, 0x2e3034); }, { color: 0x222428 });
P('mouse', (k, p) => { B(k, 'carpet', 0.24, 0.006, 0.2, 0, 0.004, 0, p.color2); SP(k, 'plastic', 0.045, 0, 0.03, 0, p.color, { sx: 0.8, sy: 0.55, sz: 1.25 }); }, { color: 0x2a2c30, color2: 0x3a5a8a });
P('printer', (k, p) => { B(k, 'plastic', 0.42, 0.24, 0.34, 0, 0.12, 0, p.color, { bevel: 0.03 }); B(k, 'plastic', 0.34, 0.03, 0.14, 0, 0.25, 0.1, 0x2a2c30); B(k, 'matte', 0.3, 0.12, 0.01, 0, 0.1, 0.17, 0xf4f2ea); for (let i = 0; i < 3; i++) B(k, 'plastic', 0.05, 0.03, 0.01, -0.1 + i * 0.07, 0.2, 0.172, 0x3a3c40); k.glow(0.02, 0.02, 0.01, 0.16, 0.2, 0.172, 0x5aff9a, 1.2); SL(k, 0.42, 0.26, 0.34, 0, 0.13, 0); }, { color: 0xe4e2dc });
P('router', (k, p) => { B(k, 'plastic', 0.22, 0.05, 0.16, 0, 0.025, 0, p.color, { bevel: 0.015 }); for (const s of [-1, 1]) k.rod('plastic', [s * 0.08, 0.04, -0.06], [s * 0.1, 0.22, -0.09], 0.008, { color: 0x1a1c1e }); for (let i = 0; i < 4; i++) k.glow(0.015, 0.01, 0.008, -0.06 + i * 0.04, 0.052, 0.06, i % 2 ? 0x5aff9a : 0xffc040, 1.4); }, { color: 0x1e2022 });
P('deskPhone', (k, p) => { B(k, 'plastic', 0.22, 0.06, 0.2, 0, 0.03, 0, p.color, { bevel: 0.02 }); B(k, 'plastic', 0.06, 0.05, 0.22, -0.09, 0.08, 0, 0x1e2022, { bevel: 0.02 }); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) B(k, 'plastic', 0.03, 0.012, 0.03, 0.02 + j * 0.04, 0.065, -0.06 + i * 0.05, 0x3a3c40); }, { color: 0x2c2e32 });
P('deskLamp', (k, p) => { CY(k, 'metal', 0.09, 0.1, 0.02, 0, 0.01, 0, p.color, { seg: 14 }); k.rod('metal', [0, 0.02, 0], [-0.04, 0.32, 0.04], 0.012, { color: p.color }); k.rod('metal', [-0.04, 0.32, 0.04], [0.1, 0.42, -0.04], 0.012, { color: p.color }); k.lathe('metal', [[0.02, 0], [0.09, 0.02], [0.11, 0.1], [0.1, 0.11], [0.02, 0.02]], 0.1, 0.4, -0.04, { color: p.color2, seg: 14 }); k.glow(0.05, 0.03, 0.05, 0.1, 0.38, -0.04, 0xffe2b0, 2.2); }, { color: 0x2c2e30, color2: 0x3a6a8a });
P('pinboard', (k, p, r) => { const w = p.w ?? 0.9, h = p.h ?? 0.6; B(k, 'wood', w, h, 0.03, 0, 0, 0, p.color); B(k, 'matte', w - 0.06, h - 0.06, 0.012, 0, 0, 0.02, 0xc8a878); for (let i = 0; i < 6; i++) B(k, 'matte', 0.14, 0.17, 0.006, -w / 2 + 0.14 + (i % 3) * 0.26, h / 2 - 0.16 - ((i / 3) | 0) * 0.22, 0.03, pc(r, [0xf4f2ea, 0xf0e2a0, 0xd8e8f0]), { ry: (r() - 0.5) * 0.16 }); }, { w: 0.9, h: 0.6, color: 0x8a5a3a });
P('wallMap', (k, p) => { const w = p.w ?? 1.2, h = p.h ?? 0.8; B(k, 'wood', w, h, 0.025, 0, 0, 0, p.color); B(k, 'matte', w - 0.08, h - 0.08, 0.008, 0, 0, 0.016, 0x9ac4d8); B(k, 'foliage', w * 0.34, h * 0.36, 0.01, -w * 0.16, h * 0.1, 0.02, 0x6a9a5a); B(k, 'foliage', w * 0.3, h * 0.3, 0.01, w * 0.18, -h * 0.12, 0.02, 0x5a8a4a); B(k, 'foliage', w * 0.2, h * 0.22, 0.01, w * 0.05, h * 0.2, 0.02, 0x7aaa6a); }, { w: 1.2, h: 0.8, color: 0x6a4a2a });
P('wallCalendar', (k, p) => { B(k, 'matte', 0.42, 0.56, 0.012, 0, 0, 0, 0xf4f2ea); B(k, 'paint', 0.42, 0.16, 0.015, 0, 0.2, 0, p.color); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) B(k, 'matte', 0.05, 0.05, 0.014, -0.15 + i * 0.1, 0.06 - j * 0.075, 0.002, 0xd8d4cc); B(k, 'paint', 0.055, 0.055, 0.018, 0.05, -0.09, 0, 0xd83a2a); }, { color: 0xc83a2a });
P('wallCertificate', (k, p) => { B(k, 'woodVarnish', 0.4, 0.3, 0.025, 0, 0, 0, p.color); B(k, 'matte', 0.34, 0.24, 0.01, 0, 0, 0.016, 0xf4f0e0); for (let i = 0; i < 3; i++) B(k, 'matte', 0.24 - i * 0.04, 0.018, 0.012, 0, 0.06 - i * 0.055, 0.02, 0x4a4038); CY(k, 'gold', 0.035, 0.035, 0.015, 0.1, -0.07, 0.022, 0xd8b040, { rx: PI / 2, seg: 12 }); }, { color: 0x8a6a3a });
P('microscope', (k, p) => { B(k, 'plastic', 0.18, 0.04, 0.22, 0, 0.02, 0, p.color, { bevel: 0.01 }); B(k, 'plastic', 0.05, 0.26, 0.05, 0, 0.16, -0.06, p.color); B(k, 'plastic', 0.06, 0.05, 0.18, 0, 0.28, 0.0, p.color, { rx: 0.5 }); CY(k, 'chrome', 0.03, 0.035, 0.14, 0, 0.34, 0.06, 0xb8bcc0, { rx: 0.4, seg: 12 }); CY(k, 'chrome', 0.02, 0.02, 0.06, 0, 0.39, 0.1, 0xb8bcc0, { rx: 0.4, seg: 10 }); CY(k, 'plastic', 0.07, 0.07, 0.015, 0, 0.08, 0.05, 0x2a2c30, { seg: 14 }); }, { color: 0xe8e6e0 });
P('telescope', (k, p) => { for (let i = 0; i < 3; i++) { const a = i * 2.09; k.rod('steel', [0, 0.5, 0], [Math.cos(a) * 0.22, 0.02, Math.sin(a) * 0.22], 0.015, { color: 0x3a3c40 }); } CY(k, 'steel', 0.04, 0.04, 0.1, 0, 0.5, 0, 0x3a3c40, { seg: 10 }); CY(k, 'paint', 0.07, 0.1, 0.7, 0, 0.78, 0.06, p.color, { rx: 1.1, seg: 16 }); CY(k, 'glass', 0.065, 0.065, 0.02, 0, 1.08, 0.32, 0x3a6a9a, { rx: 1.1, seg: 14 }); CY(k, 'steel', 0.04, 0.05, 0.12, 0, 0.52, -0.16, 0x8a8e92, { rx: 1.1, seg: 10 }); SL(k, 0.4, 1.0, 0.4, 0, 0.5, 0); }, { color: 0xdfe2e4 });
P('labFlask', (k, p) => { const s = p.size ?? 1; k.lathe('glass', [[0, 0], [0.08 * s, 0], [0.02 * s, 0.12 * s], [0.02 * s, 0.24 * s], [0, 0.24 * s]], 0, 0, 0, { color: 0xcfe8f0, seg: 14, opacity: 0.5 }); k.lathe('paint', [[0, 0], [0.07 * s, 0], [0.03 * s, 0.08 * s], [0, 0.08 * s]], 0, 0.004, 0, { color: p.color, seg: 12 }); }, { size: 1, color: 0x4ad8a8 });
P('labBeakers', (k, p, r) => { for (let i = 0; i < 3; i++) { const h = 0.12 + (i % 2) * 0.05; CY(k, 'glass', 0.045, 0.045, h, (i - 1) * 0.11, h / 2, 0, pc(r, [0xcfe8f0, 0xd8f0d8, 0xf0e4d0]), { seg: 12, opacity: 0.45 }); CY(k, 'paint', 0.04, 0.04, h * 0.45, (i - 1) * 0.11, h * 0.23, 0, pc(r, [0x4ad8a8, 0xd85a8a, 0x5a9ae8, 0xe8c040]), { seg: 10, opacity: 0.8 }); } }, {});
P('labRack', (k, p, r) => { B(k, 'plastic', 0.36, 0.03, 0.12, 0, 0.015, 0, 0xe8e6e0); B(k, 'plastic', 0.36, 0.03, 0.12, 0, 0.14, 0, 0xe8e6e0); for (let i = 0; i < 6; i++) { CY(k, 'glass', 0.014, 0.014, 0.16, -0.14 + i * 0.056, 0.11, 0, 0xcfe8f0, { seg: 8, opacity: 0.55 }); CY(k, 'paint', 0.012, 0.012, 0.06, -0.14 + i * 0.056, 0.05, 0, pc(r, [0xc83a2a, 0x3a8ae8, 0x4ad8a8]), { seg: 8 }); } }, {});
P('ivStand', (k, p) => { CY(k, 'steel', 0.012, 0.012, 1.7, 0, 0.88, 0, 0xb8bcc0, { seg: 8 }); for (let i = 0; i < 5; i++) { const a = i * 1.26; k.rod('steel', [0, 0.08, 0], [Math.cos(a) * 0.24, 0.03, Math.sin(a) * 0.24], 0.012, { color: 0xb8bcc0 }); CY(k, 'rubber', 0.03, 0.03, 0.02, Math.cos(a) * 0.24, 0.03, Math.sin(a) * 0.24, 0x16181a, { rz: PI / 2, seg: 8 }); } k.rod('steel', [-0.12, 1.7, 0], [0.12, 1.7, 0], 0.012, { color: 0xb8bcc0 }); B(k, 'plastic', 0.14, 0.24, 0.05, 0.1, 1.5, 0, p.color, { bevel: 0.02 }); k.rod('plastic', [0.1, 1.38, 0], [0.1, 0.9, 0.06], 0.005, { color: 0xdfe8ec }); }, { color: 0xe8f0f4 });
P('medicalMonitor', (k, p) => { B(k, 'plastic', 0.4, 0.3, 0.06, 0, 1.1, 0, p.color, { bevel: 0.02 }); k.glow(0.34, 0.24, 0.008, 0, 1.1, 0.032, 0x1a3a3a, 1.0); k.glow(0.24, 0.012, 0.01, -0.03, 1.12, 0.04, 0x5aff9a, 2.2); k.glow(0.06, 0.06, 0.01, 0.12, 1.16, 0.04, 0xff5a5a, 1.8); CY(k, 'steel', 0.02, 0.02, 0.5, 0, 0.72, 0, 0xb8bcc0, { seg: 8 }); CY(k, 'steel', 0.16, 0.18, 0.04, 0, 0.46, 0, 0x8a8e92, { seg: 14 }); }, { color: 0xe8eaec });
P('wheelchair', (k, p) => {
  const c = p.color;
  for (const s of [-1, 1]) {
    // rodas grandes em pé (planos YZ), raios e aro de mão
    TO(k, 'rubber', 0.3, 0.03, s * 0.31, 0.31, -0.05, 0x1a1c1e, { ry: PI / 2 });
    TO(k, 'steel', 0.25, 0.012, s * 0.32, 0.31, -0.05, 0xc8ccd0, { ry: PI / 2 });
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; k.rod('steel', [s * 0.31, 0.31, -0.05], [s * 0.31, 0.31 + Math.sin(a) * 0.27, -0.05 + Math.cos(a) * 0.27], 0.007, { color: 0xc8ccd0 }); }
    // quadro lateral, braço e apoio de mão
    k.rod('steel', [s * 0.31, 0.31, -0.05], [s * 0.31, 0.95, -0.26], 0.018, { color: 0xc8ccd0 });
    k.rod('steel', [s * 0.29, 0.5, -0.22], [s * 0.29, 0.72, 0.2], 0.016, { color: 0xc8ccd0 });
    B(k, 'rubber', 0.055, 0.04, 0.3, s * 0.3, 0.72, 0.0, 0x1a1c1e, { bevel: 0.015 });
    // roda pequena dianteira com garfo
    k.rod('steel', [s * 0.28, 0.34, 0.34], [s * 0.27, 0.09, 0.38], 0.014, { color: 0xc8ccd0 });
    TO(k, 'rubber', 0.09, 0.025, s * 0.27, 0.09, 0.38, 0x1a1c1e, { ry: PI / 2 });
    // estribo do pé
    k.rod('steel', [s * 0.25, 0.12, 0.3], [s * 0.13, 0.07, 0.56], 0.014, { color: 0xc8ccd0 });
  }
  B(k, 'fabric', 0.46, 0.07, 0.44, 0, 0.5, -0.04, c, { bevel: 0.025 });
  B(k, 'fabric', 0.44, 0.46, 0.06, 0, 0.76, -0.25, c, { bevel: 0.025, rx: -0.08 });
  B(k, 'fabric', 0.34, 0.04, 0.16, 0, 0.1, 0.52, c, { bevel: 0.015 });
  B(k, 'rubber', 0.3, 0.03, 0.04, 0, 0.99, -0.27, 0x1a1c1e);
  SL(k, 0.66, 0.95, 0.62, 0, 0.47, 0);
}, { color: 0x3a5a8a });
P('medicalCart', (k, p, r) => { B(k, 'metal', 0.5, 0.62, 0.4, 0, 0.42, 0, p.color, { bevel: 0.02 }); for (let i = 0; i < 3; i++) { B(k, 'metal', 0.46, 0.16, 0.012, 0, 0.26 + i * 0.19, 0.204, 0xd8dce0); B(k, 'chrome', 0.12, 0.015, 0.02, 0, 0.3 + i * 0.19, 0.216, 0xcfd2d6); } B(k, 'marble', 0.56, 0.04, 0.44, 0, 0.75, 0, 0xe8ecf0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) CY(k, 'rubber', 0.05, 0.05, 0.03, sx * 0.2, 0.05, sz * 0.15, 0x1a1c1e, { rz: PI / 2, seg: 10 }); for (let i = 0; i < 3; i++) CY(k, 'plastic', 0.025, 0.03, 0.09, -0.15 + i * 0.12, 0.82, 0.04, pc(r, [0x3a8ab8, 0xe8e4dc, 0xd85a5a]), { seg: 10 }); SL(k, 0.5, 0.8, 0.4, 0, 0.4, 0); }, { color: 0xe4e8ec });
P('crutchPair', (k, p) => { for (const s of [-1, 1]) { k.rod('steel', [s * 0.12, 0.04, 0], [s * 0.12, 1.25, 0], 0.016, { color: p.color }); k.rod('steel', [s * 0.12 - 0.07, 1.25, 0], [s * 0.12 + 0.07, 1.25, 0], 0.018, { color: 0x3a3c40 }); B(k, 'rubber', 0.1, 0.03, 0.05, s * 0.12, 0.72, 0.04, 0x1a1c1e); B(k, 'rubber', 0.05, 0.04, 0.05, s * 0.12, 0.02, 0, 0x1a1c1e); } }, { color: 0xb8bcc0 });
P('oxygenTank', (k, p) => { CY(k, 'paint', 0.14, 0.14, 1.1, 0, 0.56, 0, p.color, { seg: 16 }); SP(k, 'paint', 0.14, 0, 1.12, 0, p.color, { sy: 0.5 }); CY(k, 'steel', 0.04, 0.05, 0.12, 0, 1.24, 0, 0xb8bcc0, { seg: 10 }); CY(k, 'steel', 0.09, 0.09, 0.04, 0, 1.3, 0, 0xd8dce0, { seg: 12 }); B(k, 'matte', 0.14, 0.16, 0.01, 0, 0.7, 0.14, 0xf4f2ea); SL(k, 0.32, 1.3, 0.32, 0, 0.65, 0); }, { color: 0x2f8a7a });
P('lockerUnit', (k, p, r) => { const n = p.n ?? 4, w = n * 0.38; for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * 0.38; B(k, 'paint', 0.36, 1.75, 0.42, x, 0.9, 0, i % 2 ? p.color : p.color2, { bevel: 0.01 }); B(k, 'metal', 0.26, 0.08, 0.012, x, 1.62, 0.214, 0x3a3c40); B(k, 'metal', 0.26, 0.08, 0.012, x, 1.18, 0.214, 0x3a3c40); for (let j = 0; j < 4; j++) B(k, 'metal', 0.2, 0.02, 0.012, x, 1.44 - j * 0.05, 0.214, 0x2a2c2e); B(k, 'chrome', 0.03, 0.1, 0.02, x + 0.14, 1.0, 0.22, 0xcfd2d6); } SL(k, w, 1.78, 0.42, 0, 0.89, 0); }, { n: 4, color: 0x4a6a8a, color2: 0x5a7a9a });
P('backpack', (k, p, r) => { B(k, 'fabric', 0.3, 0.4, 0.18, 0, 0.2, 0, p.color, { bevel: 0.06 }); B(k, 'fabric', 0.22, 0.16, 0.05, 0, 0.14, 0.11, p.color2, { bevel: 0.02 }); B(k, 'fabric', 0.04, 0.36, 0.03, -0.1, 0.22, -0.11, p.color2); B(k, 'fabric', 0.04, 0.36, 0.03, 0.1, 0.22, -0.11, p.color2); B(k, 'fabric', 0.16, 0.04, 0.04, 0, 0.42, 0, 0x2a2c30); }, { color: 0x3a5a8a, color2: 0x2a4066 });
P('pencilCase', (k, p) => { B(k, 'fabric', 0.24, 0.05, 0.1, 0, 0.03, 0, p.color, { bevel: 0.02 }); B(k, 'steel', 0.22, 0.008, 0.01, 0, 0.05, 0.05, 0xb8bcc0); for (let i = 0; i < 3; i++) k.rod('wood', [-0.08 + i * 0.06, 0.02, 0.06], [-0.04 + i * 0.06, 0.12, 0.09], 0.006, { color: [0xe8c040, 0xc84a3a, 0x3a8a5a][i] }); }, { color: 0xd85a5a });
P('geometrySet', (k, p) => { B(k, 'plastic', 0.26, 0.02, 0.16, 0, 0.012, 0, 0x8ab8d8, { bevel: 0.008 }); B(k, 'plastic', 0.2, 0.012, 0.04, 0, 0.03, 0, 0xf0c040, { rz: 0.5 }); TO(k, 'plastic', 0.07, 0.01, 0.08, 0.04, 0.01, 0xd85a5a, { rx: 0, rz: 0.3 }); }, {});
P('fireExtinguisher', (k, p) => { CY(k, 'paint', 0.09, 0.09, 0.42, 0, 0.24, 0, p.color, { seg: 16 }); SP(k, 'paint', 0.09, 0, 0.45, 0, p.color, { sy: 0.5 }); CY(k, 'plastic', 0.025, 0.025, 0.08, 0, 0.53, 0, 0x1a1c1e, { seg: 10 }); B(k, 'metal', 0.14, 0.02, 0.03, 0, 0.55, 0.02, 0x3a3c40); k.rod('rubber', [0.05, 0.52, 0], [0.12, 0.3, 0.04], 0.012, { color: 0x1a1c1e }); B(k, 'matte', 0.12, 0.18, 0.01, 0, 0.26, 0.092, 0xf4f2ea); SL(k, 0.2, 0.56, 0.2, 0, 0.28, 0); }, { color: 0xc8302a });
P('waterCooler', (k, p) => { B(k, 'plastic', 0.36, 0.92, 0.36, 0, 0.46, 0, p.color, { bevel: 0.03 }); CY(k, 'glass', 0.14, 0.15, 0.4, 0, 1.14, 0, 0x9ac8e0, { seg: 16, opacity: 0.5 }); CY(k, 'glass', 0.1, 0.11, 0.28, 0, 1.14, 0, 0x5a9ad8, { seg: 14, opacity: 0.45 }); for (const s of [-1, 1]) { B(k, 'plastic', 0.03, 0.07, 0.05, s * 0.07, 0.72, 0.19, s < 0 ? 0xd83a2a : 0x3a7ae8); } B(k, 'steel', 0.2, 0.02, 0.08, 0, 0.64, 0.18, 0xcfd2d6); }, { color: 0xe8e8e4 });
P('wallPoster', (k, p, r) => { const w = p.w ?? 0.5, h = p.h ?? 0.7; B(k, 'matte', w, h, 0.012, 0, 0, 0, p.color); for (let i = 0; i < 4; i++) B(k, 'matte', w * 0.7, 0.05, 0.006, 0, h * 0.3 - i * 0.12, 0.01, i === 0 ? 0xf4f2ea : p.color2); SP(k, 'matte', w * 0.2, -0.05, 0.12, 0.008, 0xf0c040, { sz: 0.2 }); }, { w: 0.5, h: 0.7, color: 0xd8a840, color2: 0x3a4a6a });
P('trophyShelf', (k, p, r) => { PREFABS.wallShelf.build(k, { ...PREFABS.wallShelf.params, w: 1.0, color: p.color }, r); for (let i = 0; i < 3; i++) { const x = -0.32 + i * 0.32; CY(k, 'gold', 0.03, 0.05, 0.05, x, 0.03, 0.1, 0xd8b040, { seg: 10 }); CY(k, 'gold', 0.012, 0.012, 0.06, x, 0.08, 0.1, 0xd8b040, { seg: 8 }); k.lathe('gold', [[0, 0], [0.05, 0], [0.06, 0.09], [0.05, 0.09]], x, 0.11, 0.1, { color: i === 1 ? 0xc8c8c8 : 0xd8b040, seg: 12 }); } SP(k, 'gold', 0.02, 0, 0.12, 0.1, 0xe8c860); }, { color: 0x8a5a3a });
P('schoolBell', (k, p) => { B(k, 'metal', 0.06, 0.06, 0.06, 0, 0.06, 0, 0x3a3c40); SP(k, 'gold', 0.10, 0, 0, 0, p.color, { sy: 0.85 }); CY(k, 'gold', 0.02, 0.02, 0.03, 0, -0.09, 0, 0xc8a030, { seg: 8 }); SP(k, 'steel', 0.015, 0, -0.12, 0, 0x8a8e92); }, { color: 0xc8a030 });
P('bookCart', (k, p, r) => { for (const y of [0.2, 0.52, 0.84]) B(k, 'metal', 0.7, 0.025, 0.32, 0, y, 0, p.color); for (const sx of [-1, 1]) for (const sz of [-1, 1]) CY(k, 'steel', 0.015, 0.015, 0.95, sx * 0.32, 0.48, sz * 0.14, 0xb8bcc0, { seg: 8 }); for (const y of [0.22, 0.54, 0.86]) for (let i = 0; i < 7; i++) B(k, 'matte', 0.04, 0.2, 0.18, -0.28 + i * 0.085, y + 0.11, 0, pc(r, [0x7a2a2a, 0x2a4a7a, 0x2f6a3f, 0x8a6a2a, 0x4a2a6a, 0xc8b070]), { rz: (r() - 0.5) * 0.15 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) CY(k, 'rubber', 0.05, 0.05, 0.03, sx * 0.28, 0.05, sz * 0.12, 0x1a1c1e, { rz: PI / 2, seg: 10 }); SL(k, 0.7, 0.95, 0.34, 0, 0.48, 0); }, { color: 0x9a9ea4 });
// =============================================================================================
//  5) RUA E CIDADE
// =============================================================================================
P('bollard', (k, p) => { CY(k, 'metal', 0.08, 0.09, 0.9, 0, 0.45, 0, p.color, { seg: 14 }); CY(k, 'paint', 0.088, 0.088, 0.1, 0, 0.72, 0, p.faixa, { seg: 14 }); SP(k, 'metal', 0.08, 0, 0.91, 0, p.color); SL(k, 0.18, 0.92, 0.18, 0, 0.46, 0); }, { color: 0x3a4048, faixa: 0xe8c040 });
P('bollardChain', (k, p) => { const w = p.w ?? 1.6; for (const s of [-1, 1]) { CY(k, 'metal', 0.07, 0.08, 0.85, s * w / 2, 0.42, 0, p.color, { seg: 12 }); SP(k, 'metal', 0.07, s * w / 2, 0.87, 0, p.color); SL(k, 0.16, 0.88, 0.16, s * w / 2, 0.44, 0); } for (let i = 0; i < 7; i++) { const t = (i + 0.5) / 7, x = -w / 2 + t * w, y = 0.7 - Math.sin(t * PI) * 0.22; TO(k, 'steel', 0.04, 0.012, x, y, 0, 0x6a6e72, { rx: PI / 2, ry: PI / 2 }); } }, { w: 1.6, color: 0x2c3036 });
P('benchModern', (k, p) => { const l = p.l ?? 1.8; for (let i = 0; i < 5; i++) B(k, 'metal', l, 0.035, 0.1, 0, 0.45, -0.2 + i * 0.1, p.color); for (let i = 0; i < 4; i++) B(k, 'metal', l, 0.07, 0.03, 0, 0.62 + i * 0.1, -0.27, p.color, { rx: -0.2 }); for (const s of [-1, 1]) { B(k, 'steel', 0.06, 0.45, 0.5, s * (l / 2 - 0.12), 0.22, 0, 0x9a9ea4); B(k, 'steel', 0.06, 0.55, 0.05, s * (l / 2 - 0.12), 0.72, -0.29, 0x9a9ea4, { rx: -0.2 }); } SL(k, l, 0.48, 0.56, 0, 0.24, 0); }, { l: 1.8, color: 0x8a5a3a });
P('benchConcrete', (k, p) => { const l = p.l ?? 1.9; B(k, 'concrete', l, 0.12, 0.55, 0, 0.46, 0, p.color, { bevel: 0.04 }); B(k, 'concrete', l, 0.42, 0.14, 0, 0.7, -0.24, p.color, { bevel: 0.04 }); for (const s of [-1, 1]) B(k, 'concrete', 0.24, 0.4, 0.5, s * (l / 2 - 0.3), 0.2, 0, 0x9a9a94); SL(k, l, 0.55, 0.55, 0, 0.28, 0); }, { l: 1.9, color: 0xb8b4aa });
P('planterBox', (k, p, r) => { const w = p.w ?? 1.2; B(k, 'wood', w, 0.45, 0.42, 0, 0.225, 0, p.color, { bevel: 0.02 }); B(k, 'dirt', w - 0.1, 0.04, 0.32, 0, 0.44, 0, 0x4a3a2a); for (let i = 0; i < Math.round(w / 0.28); i++) { const x = -w / 2 + 0.2 + i * 0.28; SP(k, 'foliage', 0.16, x, 0.58, (r() - 0.5) * 0.12, pc(r, COR.verde)); if (i % 2 === 0) SP(k, 'plastic', 0.045, x, 0.7, 0.04, pc(r, COR.quente)); } SL(k, w, 0.6, 0.42, 0, 0.3, 0); }, { w: 1.2, color: 0x6a4a30 });
P('planterConcrete', (k, p, r) => { const s = p.size ?? 0.6; B(k, 'concrete', s, 0.5, s, 0, 0.25, 0, p.color, { bevel: 0.03 }); B(k, 'dirt', s - 0.1, 0.04, s - 0.1, 0, 0.49, 0, 0x4a3a2a); SP(k, 'foliage', s * 0.4, 0, 0.68, 0, p.planta ?? pc(r, COR.verde)); SP(k, 'foliage', s * 0.26, 0.12, 0.6, 0.1, pc(r, COR.verde)); SL(k, s, 0.75, s, 0, 0.38, 0); }, { size: 0.6, color: 0xa8a49a, planta: 0x3a7a4a });
P('trashBinStreet', (k, p) => { CY(k, 'metal', 0.24, 0.22, 0.7, 0, 0.35, 0, p.color, { seg: 16 }); CY(k, 'metal', 0.26, 0.26, 0.06, 0, 0.72, 0, p.color2, { seg: 16 }); for (let i = 0; i < 3; i++) TO(k, 'metal', 0.245, 0.015, 0, 0.2 + i * 0.18, 0, p.color2, { rx: PI / 2 }); CY(k, 'steel', 0.04, 0.04, 0.06, 0, 0.76, 0, 0x8a8e92, { seg: 8 }); SL(k, 0.5, 0.78, 0.5, 0, 0.39, 0); }, { color: 0x4a5a4a, color2: 0x2e3a2e });
P('recycleBin', (k, p) => { B(k, 'plastic', 0.5, 0.8, 0.45, 0, 0.4, 0, p.color, { bevel: 0.03 }); B(k, 'plastic', 0.54, 0.08, 0.49, 0, 0.82, 0, p.color2 ?? 0x2a5a9a, { bevel: 0.02 }); B(k, 'matte', 0.22, 0.22, 0.01, 0, 0.45, 0.228, 0xf4f2ea); TO(k, 'matte', 0.07, 0.022, 0, 0.45, 0.236, 0x2a7a4a, { rx: PI / 2 }); SL(k, 0.5, 0.86, 0.45, 0, 0.43, 0); }, { color: 0x2a5a9a, color2: 0x1e4278 });
P('mailbox', (k, p) => { B(k, 'paint', 0.36, 0.3, 0.46, 0, 1.0, 0, p.color, { bevel: 0.03 }); SP(k, 'paint', 0.18, 0, 1.15, 0, p.color, { sz: 1.28, sy: 0.6 }); B(k, 'paint', 0.3, 0.03, 0.02, 0, 1.12, 0.235, 0x1a1c1e); B(k, 'paint', 0.05, 0.06, 0.025, 0.13, 1.22, 0.2, 0xd83a2a); B(k, 'wood', 0.1, 0.9, 0.1, 0, 0.45, 0, 0x7a5a3a); SL(k, 0.36, 1.3, 0.48, 0, 0.65, 0); }, { color: 0x2a4a8a });
P('newspaperBox', (k, p) => { B(k, 'paint', 0.4, 0.5, 0.34, 0, 0.85, 0, p.color, { bevel: 0.02 }); B(k, 'glass', 0.3, 0.26, 0.01, 0, 0.94, 0.175, 0x8ab8d0); B(k, 'matte', 0.26, 0.2, 0.012, 0, 0.94, 0.182, 0xe8e4d8); B(k, 'paint', 0.26, 0.05, 0.014, 0, 0.94, 0.188, 0x2a2c30); CY(k, 'metal', 0.04, 0.05, 0.6, 0, 0.3, 0, 0x3a3c40, { seg: 10 }); SL(k, 0.4, 1.1, 0.34, 0, 0.55, 0); }, { color: 0xc84a2a });
P('bikeRack', (k, p) => { const n = p.n ?? 4; for (let i = 0; i < n; i++) { const x = -((n - 1) * 0.5) * 0.7 + i * 0.7; TO(k, 'steel', 0.32, 0.025, x, 0.32, 0, p.color, { rx: 0, rz: 0 }); B(k, 'steel', 0.05, 0.06, 0.5, x, 0.03, 0, p.color); } SL(k, n * 0.7, 0.68, 0.12, 0, 0.34, 0); }, { n: 4, color: 0x9a9ea4 });
P('bicycle', (k, p) => { const c = p.color; for (const z of [-0.5, 0.5]) { TO(k, 'rubber', 0.32, 0.035, 0, 0.34, z, 0x16181a, { rz: 0 }); TO(k, 'steel', 0.26, 0.01, 0, 0.34, z, 0xc8ccd0, { rz: 0 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; k.rod('steel', [0, 0.34, z], [Math.cos(a) * 0.26, 0.34 + Math.sin(a) * 0.26, z], 0.006, { color: 0xc8ccd0 }); } } k.rod('steel', [0, 0.34, -0.5], [0, 0.72, -0.18], 0.022, { color: c }); k.rod('steel', [0, 0.72, -0.18], [0, 0.68, 0.28], 0.022, { color: c }); k.rod('steel', [0, 0.34, 0.5], [0, 0.88, 0.3], 0.022, { color: c }); k.rod('steel', [0, 0.34, 0.5], [0, 0.68, 0.28], 0.02, { color: c }); k.rod('steel', [0, 0.68, 0.28], [0, 0.8, 0.22], 0.02, { color: c }); B(k, 'rubber', 0.12, 0.05, 0.24, 0, 0.9, -0.2, 0x1a1c1e, { bevel: 0.02 }); B(k, 'steel', 0.46, 0.025, 0.025, 0, 0.93, 0.3, 0x3a3c40); B(k, 'metal', 0.2, 0.16, 0.28, 0, 0.76, 0.44, 0x6a6e72, { bevel: 0.02 }); SL(k, 0.3, 1.0, 1.3, 0, 0.5, 0); }, { color: 0x3a8a8a });
P('trafficCone', (k, p) => { B(k, 'plastic', 0.36, 0.035, 0.36, 0, 0.018, 0, p.color); CY(k, 'plastic', 0.035, 0.14, 0.62, 0, 0.35, 0, p.color, { seg: 14 }); CY(k, 'paint', 0.075, 0.1, 0.09, 0, 0.42, 0, 0xf4f2ee, { seg: 14 }); SL(k, 0.34, 0.66, 0.34, 0, 0.33, 0); }, { color: 0xe8641e });
P('barrierPlastic', (k, p) => { const w = p.w ?? 1.6; B(k, 'plastic', w, 0.5, 0.32, 0, 0.55, 0, p.color, { bevel: 0.06 }); for (let i = 0; i < 4; i++) B(k, 'paint', w / 8, 0.42, 0.012, -w / 2 + w / 8 + i * w / 4, 0.55, 0.164, 0xf4f2ee); for (const s of [-1, 1]) B(k, 'plastic', 0.18, 0.32, 0.5, s * (w / 2 - 0.1), 0.16, 0, p.color, { bevel: 0.04 }); SL(k, w, 0.8, 0.42, 0, 0.4, 0); }, { w: 1.6, color: 0xe8641e });
P('barricadeWood', (k, p) => { const w = p.w ?? 1.4; for (let i = 0; i < 2; i++) B(k, 'planks', w, 0.16, 0.04, 0, 0.5 + i * 0.3, 0, p.color, { ry: 0 }); B(k, 'paint', w * 0.8, 0.14, 0.045, 0, 0.8, 0, 0xe8c040); B(k, 'planks', w * 0.8, 0.14, 0.045, 0, 0.5, 0, 0xe8c040); for (const s of [-1, 1]) { B(k, 'wood', 0.07, 0.95, 0.07, s * (w / 2 - 0.1), 0.47, 0.12, 0x7a5a3a, { rx: 0.2 }); B(k, 'wood', 0.07, 0.95, 0.07, s * (w / 2 - 0.1), 0.47, -0.12, 0x7a5a3a, { rx: -0.2 }); } SL(k, w, 1.0, 0.5, 0, 0.5, 0); }, { w: 1.4, color: 0xb89464 });
P('roadSignStop', (k, p) => { CY(k, 'steel', 0.04, 0.045, 2.2, 0, 1.1, 0, 0x9a9ea4, { seg: 10 }); B(k, 'paint', 0.62, 0.62, 0.03, 0, 2.3, 0.04, p.color, { rz: PI / 4, bevel: 0.02 }); B(k, 'paint', 0.5, 0.5, 0.012, 0, 2.3, 0.058, 0xf4f2ee, { rz: PI / 4 }); B(k, 'paint', 0.34, 0.09, 0.014, 0, 2.3, 0.066, p.color); SL(k, 0.2, 2.6, 0.2, 0, 1.3, 0); }, { color: 0xc8302a });
P('roadSignWarning', (k, p) => { CY(k, 'steel', 0.04, 0.045, 2.2, 0, 1.1, 0, 0x9a9ea4, { seg: 10 }); B(k, 'paint', 0.56, 0.56, 0.03, 0, 2.3, 0.04, p.color, { rz: PI / 4, bevel: 0.02 }); B(k, 'paint', 0.42, 0.42, 0.012, 0, 2.3, 0.058, 0x1a1c1e, { rz: PI / 4 }); B(k, 'paint', 0.1, 0.1, 0.014, 0, 2.36, 0.066, p.color); B(k, 'paint', 0.04, 0.2, 0.014, 0, 2.24, 0.066, p.color); SL(k, 0.2, 2.6, 0.2, 0, 1.3, 0); }, { color: 0xe8c040 });
P('roadSignSpeed', (k, p) => { CY(k, 'steel', 0.04, 0.045, 2.2, 0, 1.1, 0, 0x9a9ea4, { seg: 10 }); CY(k, 'paint', 0.3, 0.3, 0.03, 0, 2.3, 0.04, p.color, { rx: PI / 2, seg: 20 }); CY(k, 'paint', 0.24, 0.24, 0.012, 0, 2.3, 0.06, 0xf4f2ee, { rx: PI / 2, seg: 20 }); B(k, 'paint', 0.12, 0.05, 0.014, 0.03, 2.34, 0.07, 0x1a1c1e); B(k, 'paint', 0.12, 0.05, 0.014, -0.03, 2.26, 0.07, 0x1a1c1e); SL(k, 0.2, 2.6, 0.2, 0, 1.3, 0); }, { color: 0xc8302a });
P('streetSignName', (k, p) => { CY(k, 'steel', 0.035, 0.04, 2.4, 0, 1.2, 0, 0x9a9ea4, { seg: 10 }); B(k, 'paint', 0.9, 0.22, 0.025, 0, 2.42, 0.03, p.color, { bevel: 0.01 }); B(k, 'paint', 0.76, 0.1, 0.012, 0, 2.44, 0.048, 0xf4f2ee); B(k, 'paint', 0.5, 0.03, 0.014, -0.08, 2.39, 0.05, 0xf4f2ee); SL(k, 0.2, 2.6, 0.2, 0, 1.3, 0); }, { color: 0x2a6a4a });
P('utilityBox', (k, p) => { B(k, 'metal', 0.7, 1.1, 0.42, 0, 0.55, 0, p.color, { bevel: 0.03 }); for (let i = 0; i < 5; i++) B(k, 'metal', 0.4, 0.02, 0.012, 0, 0.86 - i * 0.05, 0.214, 0x2a2c30); B(k, 'paint', 0.12, 0.12, 0.012, 0.18, 0.3, 0.216, 0xe8c040, { rz: 0.3 }); B(k, 'concrete', 0.86, 0.12, 0.56, 0, 0.06, 0, 0x9a968e); SL(k, 0.8, 1.16, 0.46, 0, 0.58, 0); }, { color: 0x6a7a6a });
P('phoneBooth', (k, p) => { B(k, 'metal', 0.9, 2.3, 0.9, 0, 1.15, 0, p.color, { bevel: 0.02 }); for (const s of [-1, 1]) { B(k, 'glass', 0.74, 1.7, 0.02, 0, 1.2, s * 0.452, 0x9ac8d8, { opacity: 0.45 }); B(k, 'glass', 0.02, 1.7, 0.74, s * 0.452, 1.2, 0, 0x9ac8d8, { opacity: 0.45 }); } B(k, 'paint', 0.9, 0.28, 0.06, 0, 2.35, 0.44, 0x2a5a9a); B(k, 'paint', 0.78, 0.24, 0.02, 0, 2.35, 0.475, 0xf4f2ee); B(k, 'metal', 0.2, 0.34, 0.12, 0.24, 1.35, 0.28, 0x3a3c40, { bevel: 0.02 }); B(k, 'plastic', 0.06, 0.22, 0.06, 0.24, 1.36, 0.36, 0x1a1c1e); k.glow(0.5, 0.05, 0.05, 0, 2.2, 0.3, 0xfff0c0, 1.6); SL(k, 0.9, 2.4, 0.9, 0, 1.2, 0); }, { color: 0x2a4a6a });
P('kiosk', (k, p, r) => { B(k, 'woodVarnish', 1.1, 1.0, 0.9, 0, 0.5, 0, p.color, { bevel: 0.02 }); B(k, 'woodVarnish', 1.2, 0.06, 1.0, 0, 1.03, 0, 0xd8d0c0, { bevel: 0.01 }); for (let i = 0; i < 5; i++) B(k, 'fabric', 1.2 / 5, 0.05, 1.2, -0.48 + (i + 0.5) * 0.24, 2.1 - (i % 2) * 0.0, 0.05, i % 2 ? p.color2 : 0xf4f2ee, { rx: -0.2 }); for (const sx of [-1, 1]) B(k, 'wood', 0.06, 2.1, 0.06, sx * 0.55, 1.05, 0.55, 0x7a5a3a); B(k, 'paint', 0.9, 0.32, 0.05, 0, 2.3, 0.55, p.color2); B(k, 'matte', 0.74, 0.2, 0.02, 0, 2.3, 0.578, 0xf4f2ee); for (let i = 0; i < 4; i++) SP(k, 'plastic', 0.06, -0.36 + i * 0.24, 1.12, 0.2, pc(r, COR.quente)); SL(k, 1.1, 2.4, 0.95, 0, 1.2, 0); }, { color: 0xc8a05a, color2: 0x2a6a8a });
P('pallet', (k, p) => { B(k, 'planks', 1.0, 0.03, 0.8, 0, 0.1, 0, p.color); for (let i = 0; i < 4; i++) B(k, 'planks', 0.12, 0.04, 0.8, -0.42 + i * 0.28, 0.05, 0, p.color); for (let i = 0; i < 4; i++) B(k, 'planks', 0.12, 0.02, 0.8, -0.42 + i * 0.28, 0.0, 0, p.color); for (let i = 0; i < 7; i++) B(k, 'planks', 0.1, 0.025, 0.8, -0.45 + i * 0.15, 0.12, 0, p.color2 ?? 0xb89464, {}); }, { color: 0xa8865a, color2: 0xb89464 });
P('palletStack', (k, p, r) => { PREFABS.pallet.build(k, { ...PREFABS.pallet.params, color: p.color }, r); k.push(0, 0.14, 0, 0.05); PREFABS.pallet.build(k, { ...PREFABS.pallet.params, color: p.color }, r); k.pop(); PREFABS.pallet.build(k, { ...PREFABS.pallet.params, color: p.color }, r); k.push(0, 0.28, 0, -0.06); PREFABS.pallet.build(k, { ...PREFABS.pallet.params, color: p.color }, r); k.pop(); B(k, 'planks', 0.7, 0.5, 0.5, -0.1, 0.58, 0, 0xb89464, { bevel: 0.01, ry: 0.2 }); B(k, 'planks', 0.6, 0.4, 0.5, 0.16, 0.52, 0.05, 0xc8a474, { bevel: 0.01, ry: -0.15 }); }, { color: 0xa8865a });
P('shoppingCart', (k, p) => {
  const c = p.color, c2 = p.color2 ?? 0xd83a2a;
  const cx = 0.24, z0 = -0.32, z1 = 0.3;
  // chassi, eixos e rodas
  for (const sx of [-1, 1]) {
    k.rod('steel', [sx * cx, 0.16, z0], [sx * cx, 0.16, z1], 0.018, { color: 0x7a7e82 });
    for (const z of [z0 + 0.04, z1 - 0.02]) { k.rod('steel', [sx * cx, 0.16, z], [sx * cx, 0.06, z], 0.012, { color: 0x7a7e82 }); CY(k, 'rubber', 0.06, 0.06, 0.04, sx * cx, 0.06, z, 0x1a1c1e, { rz: PI / 2, seg: 12 }); }
    // colunas do cesto (afunilam para cima)
    for (const z of [z0, z0 * 0.4, z1 * 0.4, z1]) k.rod('steel', [sx * cx, 0.42, z], [sx * (cx + 0.04), 0.98, z * 1.06], 0.012, { color: c });
    // aros horizontais das laterais
    for (let i = 0; i < 4; i++) { const t = i / 3, y = 0.42 + t * 0.56, x = sx * (cx + 0.04 * t), zz = 1 + 0.06 * t; k.rod('steel', [x, y, z0 * zz], [x, y, z1 * zz], 0.01, { color: c }); }
  }
  // grade do fundo, da frente e do bordo superior
  for (let i = 0; i <= 6; i++) { const x = -cx + i * (cx * 2 / 6), t = i / 6 * 2 - 1; k.rod('steel', [x, 0.42, z0], [x * 1.12, 0.98, z0 * 1.06], 0.008, { color: c }); }
  for (let i = 0; i <= 6; i++) { const x = -cx + i * (cx * 2 / 6); k.rod('steel', [x, 0.42, z1], [x * 1.12, 0.98, z1 * 1.06], 0.008, { color: c }); }
  for (const y of [0.42, 0.6, 0.78, 0.98]) { const t = (y - 0.42) / 0.56, x = cx + 0.04 * t, a = 1 + 0.06 * t; k.rod('steel', [-x, y, z0 * a], [x, y, z0 * a], 0.01, { color: c }); k.rod('steel', [-x, y, z1 * a], [x, y, z1 * a], 0.01, { color: c }); }
  // puxador e painel da criança
  for (const s of [-1, 1]) k.rod('steel', [s * (cx + 0.04), 0.98, z0 * 1.06], [s * cx, 1.03, -0.58], 0.016, { color: c });
  k.rod('rubber', [-cx, 1.03, -0.58], [cx, 1.03, -0.58], 0.024, { color: 0x1a1c1e });
  B(k, 'plastic', 0.32, 0.2, 0.045, 0, 0.9, -0.62, c2, { bevel: 0.03 });
  SL(k, 0.6, 1.0, 0.74, 0, 0.5, -0.05);
}, { color: 0x9aa0a6, color2: 0xd83a2a });
P('adPoster', (k, p, r) => { B(k, 'metal', 0.9, 1.3, 0.06, 0, 1.5, 0, p.color); B(k, 'matte', 0.76, 1.16, 0.012, 0, 1.5, 0.036, p.color2); B(k, 'matte', 0.6, 0.34, 0.014, 0, 1.82, 0.044, p.color3 ?? 0xf4f2ee); B(k, 'matte', 0.5, 0.5, 0.014, -0.06, 1.34, 0.044, pc(r, [0xe8a03a, 0xc84a6a, 0x4a8ab8, 0x6aa85a])); for (const s of [-1, 1]) CY(k, 'steel', 0.045, 0.05, 1.0, s * 0.36, 0.5, 0, 0x6a6e72, { seg: 10 }); SL(k, 0.9, 2.2, 0.12, 0, 1.1, 0); }, { color: 0x3a3e44, color2: 0xf0ece2, color3: 0xd83a2a });
P('sandwichBoard', (k, p) => { for (const s of [-1, 1]) { B(k, 'planks', 0.56, 0.9, 0.04, 0, 0.45, s * 0.16, p.color, { rx: s * 0.3 }); B(k, 'paint', 0.44, 0.7, 0.012, 0, 0.46, s * 0.19 + s * 0.12, 0xf4f2ea, { rx: s * 0.3 }); B(k, 'paint', 0.3, 0.07, 0.014, 0, 0.7, s * 0.205 + s * 0.12, p.color2, { rx: s * 0.3 }); for (let i = 0; i < 3; i++) B(k, 'paint', 0.28 - i * 0.05, 0.03, 0.014, 0, 0.55 - i * 0.08, s * 0.195 + s * 0.12, 0x3a3c40, { rx: s * 0.3 }); } SL(k, 0.56, 0.95, 0.5, 0, 0.47, 0); }, { color: 0x8a5a3a, color2: 0xc84a2a });
P('flowerPlanter', (k, p, r) => { B(k, 'concrete', 1.1, 0.4, 0.4, 0, 0.2, 0, p.color, { bevel: 0.03 }); B(k, 'dirt', 0.96, 0.04, 0.28, 0, 0.4, 0, 0x4a3a2a); for (let i = 0; i < 8; i++) { const x = -0.42 + i * 0.12; k.rod('foliage', [x, 0.4, 0], [x + (r() - 0.5) * 0.06, 0.58 + r() * 0.08, (r() - 0.5) * 0.1], 0.008, { color: 0x4a7a3a }); SP(k, 'plastic', 0.05, x, 0.62 + r() * 0.06, (r() - 0.5) * 0.12, pc(r, COR.quente)); } SL(k, 1.1, 0.65, 0.4, 0, 0.32, 0); }, { color: 0xb0aca2 });
P('treeGuard', (k, p) => { for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; CY(k, 'metal', 0.03, 0.035, 0.7, Math.cos(a) * 0.45, 0.35, Math.sin(a) * 0.45, p.color, { seg: 8 }); } TO(k, 'metal', 0.46, 0.025, 0, 0.65, 0, p.color); TO(k, 'metal', 0.46, 0.025, 0, 0.15, 0, p.color); for (let i = 0; i < 4; i++) { const a = i * PI / 2; B(k, 'metal', 0.9, 0.02, 0.02, 0, 0.45, 0, p.color, { ry: a }); } B(k, 'dirt', 0.8, 0.03, 0.8, 0, 0.03, 0, 0x4a3a2a); }, { color: 0x3a3e44 });
P('drainGrate', (k, p) => { B(k, 'metal', 0.6, 0.03, 0.4, 0, 0.015, 0, p.color); for (let i = 0; i < 7; i++) B(k, 'rubber', 0.04, 0.035, 0.34, -0.24 + i * 0.08, 0.016, 0, 0x080a0c); }, { color: 0x3a3e42 });
P('parkingMeter', (k, p) => { CY(k, 'metal', 0.04, 0.05, 1.2, 0, 0.6, 0, p.color, { seg: 10 }); B(k, 'metal', 0.22, 0.32, 0.18, 0, 1.32, 0, p.color, { bevel: 0.04 }); B(k, 'glass', 0.16, 0.14, 0.01, 0, 1.38, 0.092, 0x8ac8d8); B(k, 'chrome', 0.06, 0.03, 0.02, 0, 1.24, 0.1, 0xcfd2d6); }, { color: 0x6a7078 });
P('cameraCCTV', (k, p) => { k.rod('metal', [0, 0, 0], [0, 0, 0.4], 0.025, { color: p.color }); B(k, 'metal', 0.06, 0.06, 0.16, 0, -0.03, 0.14, p.color); B(k, 'metal', 0.14, 0.12, 0.32, 0, -0.1, 0.44, 0xf4f4f0, { bevel: 0.02, rx: 0.2 }); CY(k, 'rubber', 0.05, 0.05, 0.04, 0, -0.14, 0.62, 0x16181a, { rx: PI / 2, seg: 12 }); k.glow(0.015, 0.015, 0.01, 0.05, 0.03, 0.55, 0xff3a2a, 1.6); }, { color: 0x2c3036 });
P('satelliteDish', (k, p) => { CY(k, 'steel', 0.05, 0.07, 0.9, 0, 0.45, 0, p.color, { seg: 12 }); k.lathe('paint', [[0, 0], [0.2, 0.03], [0.42, 0.12], [0.46, 0.14], [0.4, 0.1], [0.16, 0.02]], 0, 0.95, 0, { color: p.color2, seg: 20, rx: 0.7 }); k.rod('steel', [0, 0.95, 0], [0, 1.3, -0.22], 0.012, { color: 0x8a8e92 }); SP(k, 'plastic', 0.04, 0, 1.3, -0.22, 0xd8dce0); }, { color: 0x6a6e72, color2: 0xe4e2dc });
P('solarPanel', (k, p) => { for (const s of [-1, 1]) B(k, 'metal', 0.06, 0.5, 0.06, s * 0.5, 0.25, 0.25, p.color); B(k, 'metal', 1.4, 0.05, 0.04, 0, 0.5, 0.25, p.color); B(k, 'glass', 1.5, 0.04, 1.0, 0, 0.62, 0, 0x1a3a6a, { rx: -0.5 }); for (let i = 0; i < 4; i++) B(k, 'steel', 1.46, 0.01, 0.02, 0, 0.6, -0.3 + i * 0.2, 0x8a8e92, { rx: -0.5 }); SL(k, 1.5, 0.7, 1.0, 0, 0.35, 0); }, { color: 0x5a5e62 });
P('waterTankRoof', (k, p) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(k, 'wood', 0.08, 0.6, 0.08, sx * 0.45, 0.3, sz * 0.45, 0x6a4a2a); CY(k, 'metal', 0.62, 0.62, 1.1, 0, 1.15, 0, p.color, { seg: 18 }); CY(k, 'metal', 0.66, 0.5, 0.16, 0, 1.78, 0, 0x5a5e62, { seg: 18 }); for (let i = 0; i < 3; i++) TO(k, 'steel', 0.64, 0.02, 0, 0.8 + i * 0.34, 0, 0x8a8e92); }, { color: 0x8a9098 });
P('ventPipe', (k, p) => { CY(k, 'metal', 0.12, 0.14, 0.7, 0, 0.35, 0, p.color, { seg: 14 }); CY(k, 'metal', 0.2, 0.16, 0.08, 0, 0.72, 0, p.color, { seg: 14 }); CY(k, 'metal', 0.18, 0.18, 0.04, 0, 0.4, 0, 0x5a5e62, { seg: 14 }); }, { color: 0x8a8e92 });
P('streetBanner', (k, p) => { CY(k, 'steel', 0.05, 0.06, 3.4, 0, 1.7, 0, 0x9a9ea4, { seg: 10 }); k.rod('steel', [0, 3.2, 0], [0, 3.2, 1.3], 0.025, { color: 0x9a9ea4 }); B(k, 'fabric', 0.04, 1.1, 1.0, 0, 2.6, 0.75, p.color, { bevel: 0.01 }); B(k, 'fabric', 0.05, 0.14, 0.7, 0, 2.86, 0.75, p.color2 ?? 0xf4f2ee); B(k, 'fabric', 0.05, 0.08, 0.5, 0, 2.36, 0.75, p.color2 ?? 0xf4f2ee); SL(k, 0.2, 3.4, 0.2, 0, 1.7, 0); }, { color: 0xc84a3a, color2: 0xf4f2ee });
P('flagPole', (k, p) => { CY(k, 'steel', 0.04, 0.05, 4.0, 0, 2.0, 0, 0xcfd2d6, { seg: 10 }); SP(k, 'gold', 0.06, 0, 4.05, 0, 0xd8b040); for (let i = 0; i < 4; i++) B(k, 'fabric', 0.03, 0.75, 1.1 / 4, 0, 3.5, 0.56 + i * 0.001, i % 2 ? p.color2 : p.color, { ry: 0.05 * i }); }, { color: 0x2a5aa8, color2: 0xf0e8d8 });
P('stringLights', (k, p) => { const w = p.w ?? 4; for (const s of [-1, 1]) CY(k, 'wood', 0.05, 0.06, 2.8, s * w / 2, 1.4, 0, 0x6a4a2a, { seg: 10 }); for (let i = 0; i <= 10; i++) { const t = i / 10, x = -w / 2 + t * w, y = 2.7 - Math.sin(t * PI) * 0.35; k.rod('rubber', [x, y, 0], [x, y - 0.06, 0], 0.006, { color: 0x2a2c2e }); SP(k, 'paint', 0.04, x, y - 0.1, 0, i % 2 ? 0xffd080 : 0xfff0c0); k.glow(0.035, 0.045, 0.035, x, y - 0.1, 0, i % 2 ? 0xffb050 : 0xfff0c0, 1.6); } k.rod('rubber', [-w / 2, 2.7, 0], [0, 2.35, 0], 0.008, { color: 0x2a2c2e }); k.rod('rubber', [0, 2.35, 0], [w / 2, 2.7, 0], 0.008, { color: 0x2a2c2e }); }, { w: 4 });
P('wallLamp', (k, p) => { B(k, 'metal', 0.12, 0.2, 0.04, 0, -0.1, 0, p.color); k.rod('metal', [0, -0.05, 0], [0, -0.05, 0.3], 0.03, { color: p.color }); k.lathe('metal', [[0.02, 0.02], [0.1, 0], [0.16, 0.12], [0.14, 0.13], [0.02, 0.02]], 0, -0.12, 0.34, { color: p.color, seg: 14 }); k.glow(0.08, 0.08, 0.08, 0, -0.16, 0.34, 0xffe2b0, 2.4); }, { color: 0x2c2e32 });
P('fountainSmall', (k, p) => { k.lathe('stone', [[0, 0], [0.9, 0], [1.0, 0.35], [0.94, 0.36], [0.86, 0.06], [0, 0.06]], 0, 0, 0, { color: p.color, seg: 26 }); CY(k, 'water', 0.86, 0.86, 0.04, 0, 0.24, 0, 0x3a8ab8, { seg: 24, opacity: 0.7 }); CY(k, 'water', 0.06, 0.08, 0.7, 0, 0.7, 0, 0x9ad0e8, { seg: 12, opacity: 0.55 }); CY(k, 'stone', 0.2, 0.3, 0.2, 0, 0.5, 0, p.color, { seg: 16 }); SP(k, 'water', 0.1, 0, 1.05, 0, 0xbfe0f0, { sy: 0.8 }); SL(k, 1.9, 0.4, 1.9, 0, 0.2, 0); }, { color: 0xb8b4a8 });
P('statue', (k, p) => { B(k, 'concrete', 0.9, 0.4, 0.9, 0, 0.2, 0, 0x9a968e, { bevel: 0.04 }); B(k, 'stone', 0.5, 1.2, 0.36, 0, 1.0, 0, p.color, { bevel: 0.08 }); SP(k, 'stone', 0.2, 0, 1.78, 0, p.color); B(k, 'stone', 0.14, 0.7, 0.14, -0.32, 1.25, 0.08, p.color, { rz: 0.5 }); B(k, 'stone', 0.14, 0.7, 0.14, 0.34, 1.05, 0.1, p.color, { rz: -0.9 }); B(k, 'stone', 0.18, 0.8, 0.2, -0.14, 0.5, 0, p.color); B(k, 'stone', 0.18, 0.8, 0.2, 0.14, 0.5, 0, p.color); SL(k, 0.9, 2.0, 0.9, 0, 1.0, 0); }, { color: 0xb0a898 });
P('flowerBed', (k, p, r) => { B(k, 'dirt', 1.4, 0.16, 1.0, 0, 0.08, 0, 0x4a3a2a); for (const s of [-1, 1]) { B(k, 'wood', 1.44, 0.12, 0.08, 0, 0.08, s * 0.5, 0x8a6a44); B(k, 'wood', 0.08, 0.12, 1.0, s * 0.72, 0.08, 0, 0x8a6a44); } for (let i = 0; i < 14; i++) { const x = (r() - 0.5) * 1.2, z = (r() - 0.5) * 0.8; SP(k, 'foliage', 0.11, x, 0.2, z, pc(r, COR.verde)); SP(k, 'plastic', 0.045, x, 0.3 + r() * 0.08, z, pc(r, COR.quente)); } }, {});
P('hedgeBox', (k, p) => { const w = p.w ?? 1.6; B(k, 'foliage', w, 0.7, 0.5, 0, 0.35, 0, p.color, { bevel: 0.12 }); B(k, 'foliage', w, 0.62, 0.56, 0, 0.42, 0, p.color2 ?? p.color, { bevel: 0.14 }); SL(k, w, 0.75, 0.56, 0, 0.37, 0); }, { w: 1.6, color: 0x3a6a3a, color2: 0x4a7a44 });
P('lawnGnome', (k, p) => { CY(k, 'plastic', 0.08, 0.12, 0.26, 0, 0.13, 0, p.color, { seg: 12 }); SP(k, 'plastic', 0.08, 0, 0.32, 0, 0xf0c8a8); B(k, 'plastic', 0.12, 0.14, 0.06, 0, 0.26, 0.07, 0xf4f2ee, { bevel: 0.02 }); CY(k, 'plastic', 0.02, 0.09, 0.24, 0, 0.48, 0, p.color2, { seg: 12 }); SP(k, 'plastic', 0.025, 0, 0.34, 0.08, 0xe8a898); SL(k, 0.24, 0.55, 0.24, 0, 0.28, 0); }, { color: 0x2a5a9a, color2: 0xc8302a });
// =============================================================================================
//  6) MERCADO, LOJA E PRAIA
// =============================================================================================
P('produceCrate', (k, p, r) => { const w = p.w ?? 0.6; B(k, 'planks', w, 0.05, w * 0.7, 0, 0.03, 0, p.color); for (const s of [-1, 1]) { B(k, 'planks', 0.02, 0.16, w * 0.7, s * w / 2, 0.1, 0, p.color); B(k, 'planks', w, 0.16, 0.02, 0, 0.1, s * w * 0.35, p.color); } for (let i = 0; i < 8; i++) SP(k, 'plastic', 0.075, -w / 2 + 0.1 + (i % 4) * (w - 0.2) / 3, 0.14 + ((i / 4) | 0) * 0.04, ((i / 4) | 0) ? -0.06 : 0.06, p.fruta ?? pc(r, [0xc83a2a, 0xe89a2a, 0x8ab83a, 0xf0c040, 0x9a4a8a])); }, { w: 0.6, color: 0xb89464, fruta: 0xe8641e });
P('fruitStandTier', (k, p, r) => { for (let i = 0; i < 3; i++) { const y = 0.35 + i * 0.26, z = 0.28 - i * 0.26; B(k, 'wood', 0.9, 0.04, 0.3, 0, y, z, p.color, { rx: 0.25 }); B(k, 'wood', 0.06, y, 0.06, -0.42, y / 2, z, 0x7a5a3a); B(k, 'wood', 0.06, y, 0.06, 0.42, y / 2, z, 0x7a5a3a); for (let j = 0; j < 5; j++) SP(k, 'plastic', 0.07, -0.32 + j * 0.16, y + 0.09, z, pc(r, [0xc83a2a, 0xe89a2a, 0x8ab83a, 0xf0c040, 0x9a4a8a, 0xd85a2a])); } SL(k, 0.9, 1.0, 0.8, 0, 0.5, 0); }, { color: 0xa8865a });
P('breadBasket', (k, p, r) => { k.lathe('wood', [[0, 0], [0.2, 0], [0.24, 0.14], [0, 0.12]], 0, 0, 0, { color: 0xb08a5a, seg: 16 }); for (let i = 0; i < 4; i++) k.lathe('ceramic', [[0, 0], [0.06, 0], [0.07, 0.1], [0, 0.16]], -0.1 + (i % 2) * 0.16, 0.12, (i > 1 ? 0.06 : -0.08), { color: [0xc8904a, 0xb87a3a, 0xd8a860][i % 3], seg: 10 }); }, {});
P('bottleShelf', (k, p, r) => { for (const y of [0.05, 0.45, 0.85]) { B(k, 'wood', 0.9, 0.03, 0.28, 0, y, 0, p.color); for (let i = 0; i < 5; i++) { const h = 0.24 + (i % 2) * 0.06; k.lathe('glass', [[0, 0], [0.035, 0], [0.038, h * 0.7], [0.016, h], [0, h]], -0.34 + i * 0.17, y + 0.015, 0, { color: [0x3a6a3a, 0x7a2a2a, 0xc8a040, 0x4a7a8a, 0x5a2a5a][(i + (y > 0.2 ? 2 : 0)) % 5], seg: 10, opacity: 0.8 }); } } for (const s of [-1, 1]) B(k, 'wood', 0.04, 0.95, 0.28, s * 0.45, 0.48, 0, p.color); SL(k, 0.94, 1.0, 0.3, 0, 0.5, 0); }, { color: 0x8a5a3a });
P('cannedStack', (k, p, r) => { for (let i = 0; i < 6; i++) { const x = -0.25 + (i % 3) * 0.13, y = 0.05 + ((i / 3) | 0) * 0.12; CY(k, 'metal', 0.055, 0.055, 0.11, x, y, (i % 2) * 0.04, pc(r, [0xc83a2a, 0x3a8a5a, 0xe8c040, 0x3a6ab8]), { seg: 12 }); CY(k, 'matte', 0.058, 0.058, 0.06, x, y, (i % 2) * 0.04, 0xf4f2ea, { seg: 12 }); } }, {});
P('priceSign', (k, p) => { CY(k, 'plastic', 0.012, 0.012, 0.3, 0, 0.15, 0, 0x3a3c40, { seg: 8 }); B(k, 'paint', 0.22, 0.15, 0.02, 0, 0.36, 0, p.color, { bevel: 0.01 }); B(k, 'paint', 0.16, 0.04, 0.012, 0, 0.38, 0.014, 0xf4f2ee); B(k, 'paint', 0.1, 0.03, 0.012, -0.02, 0.31, 0.014, 0xf4f2ee); B(k, 'concrete', 0.14, 0.03, 0.14, 0, 0.015, 0, 0x7a7a74); }, { color: 0xe8c040 });
P('shoppingBasket', (k, p, r) => { const c = p.color; for (let i = 0; i < 4; i++) { B(k, 'plastic', 0.42, 0.02, 0.3, 0, 0.1 + i * 0.07, 0, c); B(k, 'plastic', 0.02, 0.3, 0.3, -0.21, 0.22, 0, c, { rz: 0.15 }); B(k, 'plastic', 0.02, 0.3, 0.3, 0.21, 0.22, 0, c, { rz: -0.15 }); } B(k, 'plastic', 0.04, 0.03, 0.4, 0, 0.44, 0, 0x2a2c30); B(k, 'plastic', 0.04, 0.03, 0.4, 0, 0.44, 0, 0x2a2c30, { ry: PI / 2 }); SP(k, 'plastic', 0.08, 0.06, 0.32, 0.04, 0xd83a2a); B(k, 'plastic', 0.14, 0.16, 0.1, -0.06, 0.34, -0.03, 0x3a8a5a, { bevel: 0.02 }); }, { color: 0xd83a2a });
P('cashRegister', (k, p) => { B(k, 'plastic', 0.42, 0.16, 0.38, 0, 0.08, 0, p.color, { bevel: 0.02 }); B(k, 'plastic', 0.42, 0.14, 0.3, 0, 0.22, -0.04, p.color, { bevel: 0.02 }); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) B(k, 'plastic', 0.05, 0.02, 0.04, -0.15 + j * 0.06, 0.3, -0.12 + i * 0.06, i === 0 && j === 3 ? 0xd83a2a : 0xf0ece2); B(k, 'plastic', 0.2, 0.14, 0.04, 0, 0.38, 0.05, 0x2a2c30, { rx: -0.3 }); k.glow(0.16, 0.05, 0.01, 0, 0.4, 0.078, 0x5aff9a, 1.2); B(k, 'metal', 0.36, 0.02, 0.1, 0, 0.17, 0.19, 0xcfd2d6); }, { color: 0x4a4e54 });
P('scaleWeigh', (k, p) => { B(k, 'metal', 0.34, 0.1, 0.3, 0, 0.05, 0, p.color, { bevel: 0.02 }); CY(k, 'steel', 0.12, 0.14, 0.02, 0, 0.11, -0.02, 0xd8dce0, { seg: 16 }); B(k, 'metal', 0.2, 0.18, 0.08, 0, 0.18, -0.12, p.color); CY(k, 'plastic', 0.07, 0.07, 0.012, 0, 0.18, -0.075, 0xf4f2ee, { rx: PI / 2, seg: 14 }); B(k, 'plastic', 0.008, 0.05, 0.01, 0, 0.2, -0.068, 0xd83a2a); }, { color: 0xc8ccd0 });
P('awningStriped', (k, p) => { const w = p.w ?? 2.4; for (let i = 0; i < 8; i++) B(k, 'fabric', w / 8, 0.04, 1.1, -w / 2 + (i + 0.5) * w / 8, 2.3, 0.45, i % 2 ? p.color : p.color2, { rx: -0.35 }); for (const s of [-1, 1]) k.rod('steel', [s * (w / 2 - 0.08), 1.75, 0], [s * (w / 2 - 0.08), 2.58, 0.95], 0.022, { color: 0x8a8e92 }); B(k, 'fabric', w, 0.16, 0.02, 0, 2.08, 0.96, p.color, { rz: 0 }); }, { w: 2.4, color: 0xc84a3a, color2: 0xf4f2ee });
P('hangingSign', (k, p) => { for (const s of [-1, 1]) k.rod('steel', [s * 0.3, 0, 0], [s * 0.3, -0.2, 0], 0.012, { color: 0x8a8e92 }); B(k, 'woodVarnish', 0.8, 0.4, 0.05, 0, -0.42, 0, p.color, { bevel: 0.015 }); B(k, 'matte', 0.66, 0.26, 0.012, 0, -0.42, 0.03, 0xf4f2ea); B(k, 'paint', 0.44, 0.07, 0.014, 0, -0.4, 0.038, p.color2); B(k, 'paint', 0.3, 0.04, 0.014, -0.04, -0.48, 0.038, 0x3a3c40); }, { color: 0x6a4a2a, color2: 0xc84a2a });
P('displayCase', (k, p, r) => { const w = p.w ?? 1.2; B(k, 'woodVarnish', w, 0.5, 0.5, 0, 0.25, 0, p.color, { bevel: 0.02 }); B(k, 'glass', w - 0.06, 0.9, 0.03, 0, 0.96, 0.23, 0xbfe0ec, { opacity: 0.35 }); B(k, 'glass', w - 0.06, 0.9, 0.03, 0, 0.96, -0.23, 0xbfe0ec, { opacity: 0.35 }); for (const s of [-1, 1]) B(k, 'glass', 0.03, 0.9, 0.46, s * (w / 2 - 0.03), 0.96, 0, 0xbfe0ec, { opacity: 0.35 }); B(k, 'glass', w - 0.06, 0.03, 0.48, 0, 1.4, 0, 0xbfe0ec, { opacity: 0.35 }); for (const y of [0.8, 1.1]) { B(k, 'metal', w - 0.1, 0.02, 0.42, 0, y, 0, 0xd8dce0); for (let i = 0; i < 4; i++) SP(k, 'gold', 0.045, -w / 2 + 0.18 + i * (w - 0.36) / 3, y + 0.06, 0, pc(r, [0xd8b040, 0xc83a2a, 0x3a8a8a, 0xe8e4dc])); } SL(k, w, 1.42, 0.5, 0, 0.71, 0); }, { w: 1.2, color: 0x6a4a2a });
P('mannequin', (k, p) => { CY(k, 'metal', 0.22, 0.25, 0.05, 0, 0.025, 0, 0x3a3c40, { seg: 16 }); CY(k, 'metal', 0.03, 0.03, 0.75, 0, 0.42, 0, 0x6a6e72, { seg: 8 }); k.lathe('plastic', [[0.12, 0], [0.2, 0.06], [0.19, 0.35], [0.15, 0.52], [0.1, 0.55], [0, 0.55]], 0, 0.8, 0, { color: p.color, seg: 16 }); SP(k, 'plastic', 0.1, 0, 1.45, 0, p.color); for (const s of [-1, 1]) CY(k, 'plastic', 0.035, 0.045, 0.5, s * 0.24, 1.15, 0, p.color, { rz: s * 0.15, seg: 10 }); CY(k, 'fabric', 0.23, 0.24, 0.42, 0, 1.26, 0, p.roupa, { seg: 16 }); SL(k, 0.5, 1.55, 0.5, 0, 0.78, 0); }, { color: 0xe8e4dc, roupa: 0xc84a3a });
P('shopClothesRack', (k, p, r) => { const w = p.w ?? 1.4; for (const s of [-1, 1]) { k.rod('steel', [s * w / 2, 0, 0], [s * w / 2, 1.6, 0], 0.022, { color: 0xb8bcc0 }); B(k, 'steel', 0.5, 0.04, 0.04, s * w / 2, 0.02, 0, 0xb8bcc0); } k.rod('steel', [-w / 2, 1.6, 0], [w / 2, 1.6, 0], 0.02, { color: 0xb8bcc0 }); for (let i = 0; i < 9; i++) { const x = -w / 2 + 0.14 + i * (w - 0.28) / 8; B(k, 'fabric', 0.26, 0.72, 0.1, x, 1.12, 0, pc(r, [0x3a5a8a, 0xc84a3a, 0x4a7a4a, 0xe8e0d0, 0x8a6a9a, 0xd8a840, 0x2a2c30]), { bevel: 0.03 }); B(k, 'steel', 0.012, 0.14, 0.012, x, 1.54, 0, 0x8a8e92); } SL(k, w + 0.1, 1.6, 0.46, 0, 0.8, 0); }, { w: 1.4 });
P('shoeRack', (k, p, r) => { for (const y of [0.1, 0.42, 0.74]) { B(k, 'woodVarnish', 0.8, 0.03, 0.3, 0, y, 0, p.color); for (let i = 0; i < 3; i++) { B(k, 'leather', 0.12, 0.08, 0.24, -0.26 + i * 0.26, y + 0.055, 0.02, pc(r, [0x3a2e26, 0xc84a3a, 0x3a5a8a, 0xe8e4dc, 0x2a2c30]), { bevel: 0.025 }); B(k, 'rubber', 0.13, 0.02, 0.25, -0.26 + i * 0.26, y + 0.02, 0.02, 0x1a1c1e); } } for (const s of [-1, 1]) B(k, 'woodVarnish', 0.04, 0.85, 0.3, s * 0.4, 0.43, 0, p.color); SL(k, 0.84, 0.9, 0.32, 0, 0.45, 0); }, { color: 0x7a5a3a });
P('giftBoxStack', (k, p, r) => { for (let i = 0; i < 4; i++) { const s = 0.24 + (i % 2) * 0.08, x = (i % 2 ? 0.18 : -0.08), z = ((i > 2) ? -0.14 : 0.08), y = i > 2 ? s + 0.12 : 0.03; const c = pc(r, [0xc84a3a, 0x3a7ab8, 0x3a8a5a, 0xe8c040]); B(k, 'paint', s, s * 0.8, s, i === 3 ? 0 : (i === 2 ? 0.02 : x), i > 1 ? 0.2 : 0.1, i === 3 ? 0 : z, c, { bevel: 0.01, ry: i * 0.3 }); k.rod('paint', [i === 3 ? -0.05 : x - 0.02, i > 1 ? 0.2 + s * 0.4 : 0.1 + s * 0.4, i === 3 ? 0 : z - 0.02], [i === 3 ? 0.05 : x + 0.02, i > 1 ? 0.2 + s * 0.4 : 0.1 + s * 0.4, i === 3 ? 0 : z + 0.02], 0.015, { color: 0xf0e0a0 }); } }, {});
P('balloonBunch', (k, p, r) => { CY(k, 'plastic', 0.1, 0.12, 0.04, 0, 0.02, 0, 0x3a3c40, { seg: 12 }); for (let i = 0; i < 5; i++) { const a = i * 1.26, d = i === 0 ? 0 : 0.2; const x = Math.cos(a) * d, z = Math.sin(a) * d, y = 1.0 + (i === 0 ? 0.25 : 0); SP(k, 'plastic', 0.17, x, y, z, pc(r, COR.quente), { sy: 1.2 }); k.rod('plastic', [x, y - 0.17, z], [0, 0.05, 0], 0.005, { color: 0xe8e4dc }); } }, {});
P('iceCreamFreezer', (k, p, r) => { B(k, 'paint', 1.1, 0.82, 0.62, 0, 0.45, 0, p.color, { bevel: 0.05 }); B(k, 'glass', 0.96, 0.03, 0.5, 0, 0.88, -0.04, 0xbfe0ec, { rx: -0.2, opacity: 0.45 }); for (let i = 0; i < 6; i++) CY(k, 'plastic', 0.08, 0.07, 0.12, -0.36 + (i % 3) * 0.36, 0.8, ((i / 3) | 0) * 0.22 - 0.02, pc(r, [0xf0c8a0, 0xd85a8a, 0x8ac85a, 0x6a4a3a, 0xf0e0c0]), { seg: 12 }); B(k, 'steel', 1.0, 0.04, 0.08, 0, 0.86, 0.3, 0xcfd2d6); SL(k, 1.1, 0.92, 0.64, 0, 0.46, 0); }, { color: 0xe8eef0 });
P('butcherBlock', (k, p) => { B(k, 'wood', 0.9, 0.12, 0.5, 0, 0.85, 0, p.color, { bevel: 0.02 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(k, 'wood', 0.08, 0.8, 0.08, sx * 0.38, 0.4, sz * 0.18, 0x6a4a2a); B(k, 'wood', 0.8, 0.03, 0.44, 0, 0.25, 0, 0x8a6a44); B(k, 'steel', 0.5, 0.02, 0.28, -0.1, 0.92, 0, 0xc8ccd0); B(k, 'plastic', 0.03, 0.14, 0.12, 0.24, 0.98, 0.04, 0x3a3c40, { rz: 0.3 }); SL(k, 0.9, 0.95, 0.5, 0, 0.48, 0); }, { color: 0xb8905a });
P('flowerBucket', (k, p, r) => { CY(k, 'metal', 0.16, 0.13, 0.34, 0, 0.17, 0, p.color, { seg: 16 }); for (let i = 0; i < 7; i++) { const a = i * 0.9, d = 0.07; k.rod('foliage', [Math.cos(a) * d, 0.3, Math.sin(a) * d], [Math.cos(a) * 0.14, 0.6 + (i % 2) * 0.1, Math.sin(a) * 0.14], 0.007, { color: 0x4a7a3a }); SP(k, 'plastic', 0.06, Math.cos(a) * 0.14, 0.64 + (i % 2) * 0.1, Math.sin(a) * 0.14, pc(r, COR.quente)); } SL(k, 0.32, 0.6, 0.32, 0, 0.3, 0); }, { color: 0x8a9098 });
P('trayStack', (k, p) => { for (let i = 0; i < 6; i++) B(k, 'plastic', 0.42, 0.018, 0.32, 0, 0.02 + i * 0.022, 0, i % 2 ? p.color : p.color2, { bevel: 0.008, ry: (i % 3 - 1) * 0.06 }); }, { color: 0xc84a3a, color2: 0x3a3c40 });
P('magazineRack', (k, p, r) => { for (let i = 0; i < 3; i++) { const y = 0.3 + i * 0.28, z = 0.24 - i * 0.2; B(k, 'metal', 0.7, 0.04, 0.26, 0, y, z, p.color, { rx: 0.3 }); for (let j = 0; j < 4; j++) B(k, 'matte', 0.14, 0.2, 0.012, -0.24 + j * 0.16, y + 0.12, z, pc(r, [0xc84a3a, 0x3a7ab8, 0xe8c040, 0x3a8a5a, 0xf4f2ea, 0x8a5a9a]), { rx: 0.3 }); } for (const s of [-1, 1]) B(k, 'metal', 0.04, 1.15, 0.04, s * 0.34, 0.58, 0.1, p.color); SL(k, 0.74, 1.15, 0.5, 0, 0.58, 0); }, { color: 0x4a4e54 });
P('shopBag', (k, p, r) => { for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.28, c = pc(r, [0xc84a3a, 0x3a7ab8, 0xe8c040, 0x3a8a5a, 0xf4f2ea]); B(k, 'fabric', 0.24, 0.32, 0.1, x, 0.17, (i % 2) * 0.06, c, { bevel: 0.01, ry: i * 0.15 }); TO(k, 'fabric', 0.07, 0.008, x, 0.35, (i % 2) * 0.06, c, { rx: 0, ry: i * 0.15 }); } }, {});
P('umbrellaRack', (k, p) => { B(k, 'metal', 0.5, 0.5, 0.3, 0, 0.25, 0, p.color, { bevel: 0.02 }); for (let i = 0; i < 4; i++) { const x = -0.18 + i * 0.12; k.rod('steel', [x, 0.1, 0], [x + (i % 2 ? 0.05 : -0.04), 0.95, 0], 0.016, { color: 0xc8ccd0 }); CY(k, 'fabric', 0.05, 0.02, 0.5, x + (i % 2 ? 0.04 : -0.03), 0.62, 0, [0x2a2c30, 0xc84a3a, 0x3a5a8a, 0x3a8a5a][i], { seg: 10, rz: (i % 2 ? 0.06 : -0.05) }); } }, { color: 0x6a6e72 });
P('doormatShop', (k, p) => { B(k, 'carpet', 0.8, 0.016, 0.5, 0, 0.01, 0, p.color); for (let i = 0; i < 5; i++) B(k, 'carpet', 0.62, 0.018, 0.03, 0, 0.011, -0.16 + i * 0.08, p.color2); SL(k, 0.1, 0.02, 0.1, 0, 0.01, 0); }, { color: 0x3a4048, color2: 0xd8b060 });
P('sandcastle', (k, p, r) => { B(k, 'concrete', 0.9, 0.22, 0.9, 0, 0.11, 0, p.color, { bevel: 0.04 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) CY(k, 'concrete', 0.13, 0.17, 0.36, sx * 0.36, 0.38, sz * 0.36, p.color, { seg: 10 }); CY(k, 'concrete', 0.2, 0.26, 0.44, 0, 0.42, 0, p.color, { seg: 14 }); CY(k, 'concrete', 0.12, 0.16, 0.26, 0, 0.74, 0, p.color, { seg: 12 }); k.rod('wood', [0, 0.85, 0], [0, 1.15, 0], 0.01, { color: 0x8a6a44 }); B(k, 'fabric', 0.012, 0.12, 0.18, 0, 1.08, 0.09, 0xc84a3a); }, { color: 0xd8c08a });
P('beachChair', (k, p) => { const c = p.color; for (const s of [-1, 1]) { k.rod('wood', [s * 0.26, 0, 0.3], [s * 0.26, 0.55, 0.3], 0.02, { color: 0xb89464 }); k.rod('wood', [s * 0.26, 0, -0.3], [s * 0.26, 0.85, -0.32], 0.02, { color: 0xb89464 }); k.rod('wood', [s * 0.26, 0.55, 0.3], [s * 0.26, 0.85, -0.32], 0.02, { color: 0xb89464 }); } B(k, 'fabric', 0.48, 0.03, 0.7, 0, 0.55, 0, c, { rx: 0.35, bevel: 0.01 }); B(k, 'fabric', 0.48, 0.03, 0.5, 0, 0.76, -0.34, c, { rx: 0.9, bevel: 0.01 }); SL(k, 0.56, 0.6, 0.66, 0, 0.3, 0); }, { color: 0x3a8ab8 });
P('sunbed', (k, p) => { B(k, 'fabric', 0.66, 0.1, 1.2, 0, 0.34, 0, p.color, { bevel: 0.04 }); B(k, 'fabric', 0.66, 0.1, 0.62, 0, 0.52, -0.72, p.color, { bevel: 0.04, rx: -0.6 }); B(k, 'plastic', 0.02, 0.28, 0.02, 0.28, 0.15, 0.48, 0xe8e4dc); B(k, 'plastic', 0.02, 0.28, 0.02, -0.28, 0.15, 0.48, 0xe8e4dc); B(k, 'plastic', 0.02, 0.28, 0.02, 0.28, 0.15, -0.48, 0xe8e4dc); B(k, 'plastic', 0.02, 0.28, 0.02, -0.28, 0.15, -0.48, 0xe8e4dc); B(k, 'fabric', 0.56, 0.06, 0.3, 0, 0.42, 0.2, p.color2, { bevel: 0.03 }); SL(k, 0.66, 0.5, 1.6, 0, 0.25, -0.1); }, { color: 0xe8e4dc, color2: 0x3a8ab8 });
P('lifeguardChair', (k, p) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(k, 'wood', 0.09, 2.2, 0.09, sx * 0.45, 1.1, sz * 0.45, p.color, { rx: sz * -0.12, rz: sx * 0.1 }); B(k, 'wood', 1.1, 0.08, 1.1, 0, 2.15, 0, p.color); B(k, 'paint', 1.0, 0.08, 0.5, 0, 2.3, 0, 0xc84a3a, { bevel: 0.02 }); B(k, 'paint', 1.0, 0.5, 0.06, 0, 2.62, -0.42, 0xc84a3a); for (const sx of [-1, 1]) CY(k, 'wood', 0.04, 0.04, 0.9, sx * 0.45, 3.0, -0.42, p.color, { seg: 8 }); B(k, 'fabric', 1.3, 0.05, 1.2, 0, 3.5, -0.2, 0xf4f2ee, { rx: 0.15 }); B(k, 'fabric', 1.3, 0.05, 0.8, 0, 3.45, 0.42, 0xc84a3a, { rx: 0.3 }); for (let i = 0; i < 5; i++) B(k, 'wood', 0.8, 0.05, 0.05, 0, 0.4 + i * 0.4, 0.5, p.color); SL(k, 1.2, 2.4, 1.2, 0, 1.2, 0); }, { color: 0xd8c8a8 });
P('lifeRing', (k, p) => { TO(k, 'plastic', 0.3, 0.09, 0, 0.09, 0, p.color, { seg: 20 }); for (let i = 0; i < 4; i++) { const a = i * PI / 2; B(k, 'plastic', 0.24, 0.2, 0.1, Math.cos(a) * 0.3, 0.09, Math.sin(a) * 0.3, 0xf4f2ee, { ry: -a + PI / 2 }); } k.rod('fabric', [0, 0.09, 0.3], [0, -0.2, 0.34], 0.008, { color: 0xdfe0d8 }); }, { color: 0xe85a2a });
P('shellCluster', (k, p, r) => { for (let i = 0; i < 6; i++) { const x = (r() - 0.5) * 0.4, z = (r() - 0.5) * 0.4, s = 0.04 + r() * 0.03; SP(k, 'ceramic', s, x, s * 0.5, z, pc(r, [0xf0e0d0, 0xe8c8b8, 0xd8c0a0, 0xf4eee4]), { sy: 0.4 }); TO(k, 'ceramic', s * 1.3, s * 0.25, x, s * 0.6, z, pc(r, [0xf0d8c8, 0xe0b8a8]), { rx: 0.3 }); } }, {});
P('driftwoodLog', (k, p) => { CY(k, 'bark', 0.16, 0.2, 1.8, 0, 0.17, 0, p.color, { rz: PI / 2, seg: 12 }); CY(k, 'bark', 0.06, 0.1, 0.6, 0.5, 0.32, 0.14, p.color, { rz: PI / 2 - 0.3, seg: 8 }); CY(k, 'wood', 0.17, 0.17, 0.03, -0.9, 0.17, 0, 0xc8b088, { rz: PI / 2, seg: 12 }); SL(k, 1.8, 0.34, 0.4, 0, 0.17, 0); }, { color: 0x9a8a74 });
P('beachBall', (k, p, r) => { SP(k, 'plastic', 0.2, 0, 0.2, 0, p.color, { seg: 16 }); for (let i = 0; i < 4; i++) { const a = i * PI / 2; SP(k, 'plastic', 0.201, 0, 0.2, 0, p.color2, { sx: 0.35, sy: 0.95, sz: 0.95, ry: a }); } SP(k, 'plastic', 0.06, 0, 0.39, 0, 0xf4f2ee); SL(k, 0.36, 0.4, 0.36, 0, 0.2, 0); }, { color: 0xc84a3a, color2: 0xf4f2ee });
P('snorkelSet', (k, p) => { B(k, 'glass', 0.16, 0.09, 0.06, 0, 0.05, 0, p.color, { bevel: 0.02 }); B(k, 'rubber', 0.18, 0.02, 0.07, 0, 0.1, 0, 0x2a2c30); CY(k, 'plastic', 0.018, 0.018, 0.42, 0.11, 0.24, -0.02, p.color2, { seg: 8 }); CY(k, 'plastic', 0.022, 0.022, 0.12, 0.11, 0.46, 0.03, p.color2, { rx: 0.8, seg: 8 }); }, { color: 0x3a7ab8, color2: 0xe8c040 });
P('kayak', (k, p) => { B(k, 'plastic', 0.62, 0.28, 2.6, 0, 0.2, 0, p.color, { bevel: 0.14 }); B(k, 'plastic', 0.5, 0.1, 1.3, 0, 0.32, 0, 0x2a2c30, { bevel: 0.04 }); B(k, 'plastic', 0.4, 0.08, 0.35, 0, 0.38, -0.8, p.color, { bevel: 0.03 }); k.rod('steel', [-0.5, 0.44, 0.2], [0.5, 0.44, 0.2], 0.022, { color: 0x9a9ea4 }); for (const s of [-1, 1]) B(k, 'plastic', 0.14, 0.03, 0.42, s * 0.62, 0.44, 0.2, p.color2 ?? 0xf0c040, { bevel: 0.01 }); SL(k, 0.64, 0.4, 2.6, 0, 0.2, 0); }, { color: 0xe8641e, color2: 0xf0c040 });
P('beachSign', (k, p) => { CY(k, 'wood', 0.06, 0.07, 1.3, 0, 0.65, 0, 0x8a6a44, { seg: 10 }); B(k, 'planks', 0.8, 0.32, 0.04, 0, 1.2, 0.03, p.color, { bevel: 0.01 }); B(k, 'paint', 0.6, 0.08, 0.012, 0, 1.26, 0.056, 0xf4f2ee); B(k, 'paint', 0.42, 0.06, 0.012, -0.04, 1.15, 0.056, 0xf4f2ee); }, { color: 0x2a7a8a });
P('outdoorShower', (k, p) => { CY(k, 'steel', 0.05, 0.06, 2.4, 0, 1.2, 0, p.color, { seg: 10 }); k.rod('steel', [0, 2.3, 0], [0, 2.35, 0.4], 0.025, { color: p.color }); CY(k, 'steel', 0.11, 0.05, 0.08, 0, 2.3, 0.42, 0xcfd2d6, { seg: 12 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; k.rod('water', [0, 2.26, 0.42], [Math.cos(a) * 0.1, 1.9, 0.42 + Math.sin(a) * 0.1], 0.008, { color: 0x9ad0e8 }); } B(k, 'wood', 0.8, 0.06, 0.8, 0, 0.03, 0.2, 0x8a6a44); CY(k, 'metal', 0.03, 0.03, 0.14, 0.16, 0.95, 0.06, 0xb8bcc0, { seg: 8 }); }, { color: 0x6a7078 });
P('iceCreamCart', (k, p, r) => { B(k, 'paint', 0.9, 0.8, 0.5, 0, 0.62, 0, p.color, { bevel: 0.04 }); B(k, 'glass', 0.76, 0.32, 0.42, 0, 1.12, 0, 0xbfe0ec, { opacity: 0.4 }); for (let i = 0; i < 4; i++) CY(k, 'plastic', 0.07, 0.06, 0.12, -0.27 + i * 0.18, 1.02, 0, pc(r, [0xf0c8a0, 0xd85a8a, 0x8ac85a, 0x6a4a3a]), { seg: 12 }); for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) CY(k, 'rubber', 0.16, 0.16, 0.06, s * 0.42, 0.16, z, 0x1a1c1e, { rz: PI / 2, seg: 14 }); k.rod('steel', [0.45, 1.0, 0], [0.45, 1.75, 0], 0.025, { color: 0xb8bcc0 }); for (let i = 0; i < 8; i++) { const a = i * PI / 4; B(k, 'fabric', 1.1, 0.03, 0.26, 0.45 + Math.cos(a) * 0.32, 1.72, Math.sin(a) * 0.32, i % 2 ? 0xc84a3a : 0xf4f2ee, { ry: -a + PI / 2, rx: 0.25 }); } SL(k, 0.9, 1.2, 0.5, 0, 0.6, 0); }, { color: 0x3a9ac8 });
P('cargoCrate', (k, p) => { const w = p.w ?? 1.0, h = p.h ?? 0.9, d = p.d ?? 0.8; B(k, 'metal', w, h, d, 0, h / 2, 0, p.color, { bevel: 0.02 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(k, 'metal', 0.08, h + 0.02, 0.08, sx * (w / 2 - 0.04), h / 2, sz * (d / 2 - 0.04), 0x7a8088); B(k, 'paint', w * 0.5, 0.16, 0.012, 0, h * 0.62, d / 2 + 0.006, p.marca ?? 0xe8c040); B(k, 'paint', w * 0.3, 0.05, 0.012, -w * 0.1, h * 0.42, d / 2 + 0.006, 0xf4f2ea); for (const y of [0.05, h - 0.05]) B(k, 'metal', w + 0.02, 0.06, d + 0.02, 0, y, 0, 0x5a6068); SL(k, w, h, d, 0, h / 2, 0); }, { w: 1.0, h: 0.9, d: 0.8, color: 0x8a6a4a, marca: 0xe8c040 });
P('ropeCoil', (k, p) => { for (let i = 0; i < 3; i++) TO(k, 'fabric', 0.24 - i * 0.015, 0.05, 0, 0.05 + i * 0.07, 0, p.color); for (let i = 0; i < 3; i++) TO(k, 'fabric', 0.24 - i * 0.015, 0.05, 0, 0.05 + i * 0.07, 0, p.color2); SL(k, 0.5, 0.22, 0.5, 0, 0.11, 0); }, { color: 0xc8b088, color2: 0xb8a078 });
// =============================================================================================
//  7) NAVIO, AVIÃO, TANQUE, ESGOTO E OFICINA
// =============================================================================================
P('buoy', (k, p) => { k.lathe('paint', [[0, 0], [0.28, 0], [0.34, 0.3], [0.22, 0.62], [0.08, 0.78], [0, 0.78]], 0, 0, 0, { color: p.color, seg: 18 }); CY(k, 'paint', 0.27, 0.33, 0.1, 0, 0.2, 0, p.color2 ?? 0xf4f2ee, { seg: 18 }); CY(k, 'steel', 0.03, 0.03, 0.35, 0, 0.95, 0, 0x8a8e92, { seg: 8 }); SP(k, 'paint', 0.07, 0, 1.15, 0, 0xe8c040); SL(k, 0.6, 0.8, 0.6, 0, 0.4, 0); }, { color: 0xc84a2a, color2: 0xf4f2ee });
P('anchor', (k, p) => { CY(k, 'metal', 0.07, 0.08, 1.5, 0, 1.1, 0, p.color, { seg: 12 }); CY(k, 'metal', 0.16, 0.1, 0.18, 0, 1.95, 0, p.color, { seg: 12 }); B(k, 'metal', 0.72, 0.1, 0.12, 0, 0.55, 0, p.color, { bevel: 0.04 }); k.rod('metal', [-0.36, 0.55, 0], [-0.55, 0.95, 0], 0.05, { color: p.color }); k.rod('metal', [0.36, 0.55, 0], [0.55, 0.95, 0], 0.05, { color: p.color }); B(k, 'wood', 0.9, 0.08, 0.1, 0, 0.22, 0, 0x8a6a44); SL(k, 1.0, 2.0, 0.3, 0, 1.0, 0); }, { color: 0x4a4e54 });
P('deckChair', (k, p) => { const c = p.color; for (const s of [-1, 1]) { k.rod('steel', [s * 0.3, 0, 0.25], [s * 0.3, 0.45, 0.25], 0.018, { color: 0xcfd2d6 }); k.rod('steel', [s * 0.3, 0, -0.25], [s * 0.3, 0.85, -0.3], 0.018, { color: 0xcfd2d6 }); k.rod('steel', [s * 0.3, 0.45, 0.25], [s * 0.3, 0.85, -0.3], 0.018, { color: 0xcfd2d6 }); } for (let i = 0; i < 5; i++) B(k, 'fabric', 0.56, 0.025, 0.12, 0, 0.47 + i * 0.075, 0.2 - i * 0.115, c, { rx: 0.5, bevel: 0.006 }); SL(k, 0.62, 0.5, 0.6, 0, 0.25, 0); }, { color: 0x2a5a8a });
P('radarDish', (k, p) => { CY(k, 'metal', 0.07, 0.09, 1.1, 0, 0.55, 0, p.color, { seg: 12 }); CY(k, 'metal', 0.2, 0.24, 0.1, 0, 1.15, 0, p.color, { seg: 14 }); k.lathe('paint', [[0, 0], [0.18, 0.03], [0.36, 0.12], [0.38, 0.14], [0.32, 0.1], [0.14, 0.02]], 0, 1.3, 0, { color: 0xe8e8e2, seg: 18, rx: 0.9 }); k.rod('steel', [0, 1.3, 0], [0, 1.62, 0.2], 0.012, { color: 0x8a8e92 }); SP(k, 'plastic', 0.04, 0, 1.62, 0.2, 0xd8dce0); k.glow(0.03, 0.03, 0.03, 0, 1.36, 0.2, 0xff5a3a, 1.5); SL(k, 0.4, 1.4, 0.4, 0, 0.7, 0); }, { color: 0x6a7078 });
P('marineBollard', (k, p) => { for (const s of [-1, 1]) { CY(k, 'metal', 0.13, 0.15, 0.5, s * 0.24, 0.25, 0, p.color, { seg: 14 }); CY(k, 'metal', 0.2, 0.15, 0.08, s * 0.24, 0.52, 0, p.color, { seg: 14 }); } B(k, 'metal', 0.7, 0.1, 0.3, 0, 0.05, 0, p.color); for (let i = 0; i < 3; i++) TO(k, 'fabric', 0.14, 0.035, 0, 0.16 + i * 0.07, 0, 0xc8b088, { ry: PI / 2 }); SL(k, 0.75, 0.55, 0.34, 0, 0.28, 0); }, { color: 0x3a4048 });
P('lifeJacket', (k, p) => { B(k, 'fabric', 0.44, 0.5, 0.14, 0, 0.28, 0, p.color, { bevel: 0.06 }); B(k, 'fabric', 0.44, 0.08, 0.145, 0, 0.34, 0, 0xf4f2ee); B(k, 'fabric', 0.44, 0.08, 0.145, 0, 0.18, 0, 0xf4f2ee); B(k, 'fabric', 0.06, 0.5, 0.145, 0, 0.28, 0, 0x2a2c30); for (const s of [-1, 1]) B(k, 'fabric', 0.1, 0.42, 0.02, s * 0.2, 0.34, 0.078, p.color, { rz: s * 0.08 }); }, { color: 0xe8641e });
P('luggageCase', (k, p) => { B(k, 'plastic', 0.5, 0.72, 0.28, 0, 0.42, 0, p.color, { bevel: 0.05 }); for (const y of [0.3, 0.55]) B(k, 'plastic', 0.46, 0.05, 0.29, 0, y, 0, p.color2 ?? 0x2a2c30); k.rod('metal', [-0.14, 0.78, 0], [-0.14, 0.95, 0], 0.015, { color: 0x9a9ea4 }); k.rod('metal', [0.14, 0.78, 0], [0.14, 0.95, 0], 0.015, { color: 0x9a9ea4 }); k.rod('metal', [-0.14, 0.95, 0], [0.14, 0.95, 0], 0.015, { color: 0x9a9ea4 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) CY(k, 'rubber', 0.04, 0.04, 0.03, sx * 0.19, 0.04, sz * 0.1, 0x1a1c1e, { rz: PI / 2, seg: 8 }); SL(k, 0.5, 0.8, 0.28, 0, 0.4, 0); }, { color: 0x3a5a8a, color2: 0x2a4066 });
P('snackTray', (k, p, r) => { B(k, 'plastic', 0.42, 0.02, 0.3, 0, 0.015, 0, p.color, { bevel: 0.01 }); B(k, 'plastic', 0.2, 0.04, 0.16, -0.1, 0.045, 0.03, 0xf0ece2, { bevel: 0.015 }); CY(k, 'plastic', 0.04, 0.035, 0.1, 0.08, 0.07, 0.06, 0xd84a3a, { seg: 12 }); CY(k, 'plastic', 0.035, 0.03, 0.08, 0.08, 0.06, -0.06, 0x3a7ab8, { seg: 12 }); SP(k, 'plastic', 0.05, 0.02, 0.06, -0.02, pc(r, [0xf0c040, 0x8ac85a, 0xc84a3a])); }, { color: 0xe8e4dc });
P('airplaneCart', (k, p, r) => { B(k, 'metal', 0.7, 0.55, 0.45, 0, 0.55, 0, p.color, { bevel: 0.02 }); B(k, 'metal', 0.76, 0.04, 0.5, 0, 0.84, 0, 0xd8dce0); for (let i = 0; i < 3; i++) CY(k, 'plastic', 0.05, 0.045, 0.1, -0.2 + i * 0.18, 0.92, 0, pc(r, [0xd84a3a, 0x3a7ab8, 0xe8c040]), { seg: 10 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) CY(k, 'rubber', 0.07, 0.07, 0.04, sx * 0.28, 0.08, sz * 0.18, 0x1a1c1e, { rz: PI / 2, seg: 10 }); k.rod('steel', [0.34, 0.82, 0], [0.5, 0.82, 0], 0.02, { color: 0xb8bcc0 }); SL(k, 0.7, 0.9, 0.45, 0, 0.45, 0); }, { color: 0xd8dce0 });
P('ammoCrate', (k, p) => { B(k, 'metal', 0.7, 0.4, 0.42, 0, 0.2, 0, p.color, { bevel: 0.02 }); B(k, 'metal', 0.74, 0.06, 0.46, 0, 0.42, 0, 0x4a5236); B(k, 'paint', 0.3, 0.12, 0.012, 0, 0.22, 0.216, 0xe8c040); B(k, 'paint', 0.2, 0.04, 0.012, -0.06, 0.12, 0.216, 0xf4f2ea); for (const s of [-1, 1]) B(k, 'metal', 0.06, 0.04, 0.44, s * 0.24, 0.46, 0, 0x3a4030); for (let i = 0; i < 3; i++) CY(k, 'gold', 0.025, 0.025, 0.22, -0.12 + i * 0.1, 0.5, 0, 0xd8b040, { rx: PI / 2, seg: 8 }); SL(k, 0.7, 0.46, 0.42, 0, 0.23, 0); }, { color: 0x4f5a3a });
P('jerryCan', (k, p) => { B(k, 'metal', 0.32, 0.44, 0.18, 0, 0.22, 0, p.color, { bevel: 0.03 }); B(k, 'metal', 0.14, 0.04, 0.18, -0.06, 0.46, 0, 0x3a3c40); k.rod('metal', [0.04, 0.44, 0], [0.2, 0.56, 0], 0.03, { color: p.color }); CY(k, 'metal', 0.03, 0.03, 0.06, 0.12, 0.47, 0, 0xe8c040, { seg: 8 }); B(k, 'paint', 0.16, 0.1, 0.012, 0, 0.2, 0.092, 0xe8c040); SL(k, 0.3, 0.5, 0.2, 0, 0.25, 0); }, { color: 0x5a6a4a });
P('tankTarp', (k, p) => { B(k, 'fabric', 2.2, 0.08, 1.4, 0, 0.06, 0, p.color, { bevel: 0.03 }); B(k, 'fabric', 1.9, 0.3, 1.1, -0.1, 0.25, 0.05, p.color2 ?? 0x4a5232, { rx: 0.1, bevel: 0.05 }); for (let i = 0; i < 4; i++) B(k, 'fabric', 0.12, 0.02, 1.44, -0.75 + i * 0.5, 0.11 + (i % 2 ? 0.06 : 0), 0, 0x2e3322); }, { color: 0x6a6a44, color2: 0x56583a });
P('sewerPipeBroken', (k, p) => { CY(k, 'rust', 0.22, 0.22, 1.4, -0.5, 0.5, 0, p.color, { rz: PI / 2, seg: 16 }); CY(k, 'rust', 0.22, 0.24, 0.5, 0.55, 0.42, 0, p.color, { rz: PI / 2 - 0.5, seg: 16 }); CY(k, 'asphalt', 0.18, 0.18, 0.03, 0.22, 0.5, 0, 0x16242a, { rz: PI / 2, seg: 14 }); TO(k, 'rust', 0.24, 0.04, -1.15, 0.5, 0, 0x5a4436); k.rod('water', [0.25, 0.46, 0], [0.5, 0.3, 0.12], 0.04, { color: 0x3a8a7a }); SL(k, 2.0, 0.7, 0.5, 0, 0.35, 0); }, { color: 0x7a5a48 });
P('sewerValve', (k, p) => { CY(k, 'rust', 0.12, 0.12, 0.9, -0.35, 0.8, 0, p.color, { rz: PI / 2, seg: 14 }); CY(k, 'rust', 0.12, 0.12, 0.6, 0.1, 0.5, 0, p.color, { seg: 14 }); CY(k, 'metal', 0.18, 0.18, 0.14, 0.1, 0.5, 0, 0x5a6068, { seg: 14 }); CY(k, 'steel', 0.025, 0.025, 0.34, 0.1, 0.78, 0, 0x9a9ea4, { seg: 8 }); TO(k, 'paint', 0.2, 0.03, 0.1, 1.0, 0, p.volante ?? 0xc83a2a, { seg: 18 }); for (let i = 0; i < 3; i++) B(k, 'paint', 0.38, 0.025, 0.025, 0.1, 1.0, 0, p.volante ?? 0xc83a2a, { ry: i * PI / 3 }); }, { color: 0x7a5a48, volante: 0xc83a2a });
P('sewerBarrel', (k, p) => { CY(k, 'rust', 0.26, 0.28, 0.85, 0, 0.44, 0, p.color, { seg: 16, rz: 0.24 }); for (const y of [0.2, 0.5, 0.75]) TO(k, 'rust', 0.27, 0.02, 0.02, y, 0, 0x4a3a2e); CY(k, 'water', 0.2, 0.2, 0.02, 0.1, 0.86, 0, 0x2a6a5a, { seg: 14, rz: 0.24 }); SL(k, 0.7, 0.8, 0.6, 0, 0.4, 0); }, { color: 0x5a6a4a });
P('toolBox', (k, p) => { B(k, 'plastic', 0.48, 0.24, 0.26, 0, 0.12, 0, p.color, { bevel: 0.02 }); B(k, 'plastic', 0.5, 0.06, 0.28, 0, 0.26, 0, p.color2 ?? 0x3a3c40, { bevel: 0.015 }); B(k, 'metal', 0.18, 0.03, 0.03, 0, 0.32, 0, 0x9a9ea4); B(k, 'metal', 0.06, 0.06, 0.03, 0, 0.2, 0.13, 0xcfd2d6); B(k, 'steel', 0.26, 0.03, 0.05, 0.34, 0.02, 0.08, 0xc8ccd0, { rz: 0.2 }); CY(k, 'plastic', 0.03, 0.035, 0.1, -0.32, 0.05, 0.06, 0xd8b040, { seg: 10 }); }, { color: 0xc83a2a, color2: 0x3a3c40 });
P('sandbagWall', (k, p, r) => { const n = p.n ?? 4; for (let j = 0; j < 3; j++) for (let i = 0; i < n - ((j === 2) ? 1 : 0); i++) { const x = -((n - 1) * 0.5) * 0.62 + i * 0.62 + (j % 2) * 0.2, y = 0.12 + j * 0.22; SP(k, 'fabric', 0.3, x, y, (r() - 0.5) * 0.04, p.color, { sx: 1.05, sy: 0.42, sz: 0.75, ry: (r() - 0.5) * 0.1 }); } SL(k, n * 0.62, 0.7, 0.5, 0, 0.35, 0); }, { n: 4, color: 0xb8a878 });
P('ambulance', (k, p) => { const c = p.color; B(k, 'paint', 2.0, 1.7, 3.4, 0, 1.15, -0.4, c, { bevel: 0.12 }); B(k, 'paint', 1.9, 1.25, 1.3, 0, 0.95, 1.7, c, { bevel: 0.14 }); B(k, 'glass', 1.7, 0.55, 0.04, 0, 1.3, 2.34, 0x263848, { rx: -0.2 }); for (const s of [-1, 1]) { B(k, 'paint', 0.05, 0.3, 3.2, s * 1.01, 1.05, -0.4, p.faixa ?? 0xd83a2a); B(k, 'glass', 0.03, 0.5, 0.7, s * 0.96, 1.35, 1.5, 0x263848); } B(k, 'paint', 0.3, 0.3, 0.05, 0, 1.45, -2.12, p.faixa ?? 0xd83a2a); B(k, 'paint', 0.1, 0.3, 0.05, 0, 1.45, -2.12, 0xf4f2ee); for (const s of [-1, 1]) { B(k, 'paint', 0.3, 0.1, 0.05, s * 0.1, 1.45, -2.12, 0xf4f2ee); SP(k, 'plastic', 0.08, s * 0.5, 2.08, 1.6, s < 0 ? 0xd83a2a : 0x3a7ae8); k.glow(0.14, 0.1, 0.1, s * 0.5, 2.12, 1.6, s < 0 ? 0xff3a2a : 0x3a8aff, 1.8); B(k, 'paint', 0.3, 0.18, 0.06, s * 0.65, 0.85, 2.36, 0xfff0c0); } for (const z of [-1.4, 0.9]) for (const s of [-1, 1]) { CY(k, 'rubber', 0.36, 0.36, 0.24, s * 0.92, 0.36, z, 0x16181a, { rz: PI / 2, seg: 16 }); CY(k, 'chrome', 0.2, 0.2, 0.25, s * 0.92, 0.36, z, 0xb8bcc0, { rz: PI / 2, seg: 12 }); } SL(k, 2.0, 1.9, 4.9, 0, 0.95, 0.2); }, { color: 0xf0f0ec, faixa: 0xd83a2a });
// =============================================================================================
//  8) ARRANJOS PROCEDURAIS POR AMBIENTE (usados por FURNISH/facility, ruas, navio, avião, lojas)
// =============================================================================================
// --- arrumação limpa: dentro de uma sala (decorarSala) nada é posto na frente de porta, nem um item sobre o outro
let ATIVO = false, ZONAS = [], OCUP = [], TEMA = '';
const PEGA = { wheelchair: [0.38, 0.42], shoppingCart: [0.34, 0.42], benchModern: [0.95, 0.34], benchConcrete: [1.0, 0.34], planterBox: [0.65, 0.25], planterConcrete: [0.34, 0.34], flowerPlanter: [0.58, 0.24], trashBinStreet: [0.28, 0.28], recycleBin: [0.28, 0.26], adPoster: [0.46, 0.14], bikeRack: [1.05, 0.2], bicycle: [0.4, 0.68], sandbagWall: [1.2, 0.28], palletStack: [0.52, 0.42], crate: [0.34, 0.34], barrel: [0.3, 0.3], plant: [0.26, 0.26], sofa: [0.9, 0.42], armchair: [0.46, 0.46], table: [0.7, 0.5], bed: [0.62, 1.02], counter: [1.5, 0.46], marketStall: [1.0, 0.5], shopClothesRack: [0.72, 0.26], clothesRack: [0.55, 0.28], mannequin: [0.26, 0.26], displayCase: [0.6, 0.28], produceCrate: [0.3, 0.3], fruitStandTier: [0.45, 0.4], iceCreamFreezer: [0.55, 0.32], bookshelf: [0.5, 0.2], cabinet: [0.4, 0.28], fridge: [0.38, 0.34], stove: [0.4, 0.34], desk: [0.6, 0.4], kid: [0.2, 0.2], chair: [0.24, 0.24], officeChair: [0.28, 0.28], stool: [0.2, 0.2], storeShelf: [0.8, 0.26], staffDesk: [0.5, 0.3] };
function pegada(name, params = {}) {
  const g = PEGA[name]; if (g) return g;
  const w = typeof params.w === 'number' ? params.w : (typeof params.size === 'number' ? params.size : 0.36);
  const d = typeof params.d === 'number' ? params.d : (typeof params.size === 'number' ? params.size : 0.36);
  return [Math.min(1.5, w / 2), Math.min(1.5, d / 2)];
}
function bloqueado(name, x, z, params, y) {
  if (!ATIVO) return false;
  const [hw, hd] = pegada(name, params), rr = Math.max(0.16, Math.min(hw, hd) * 0.85);
  for (const zn of ZONAS) if (x + rr > zn[0] && x - rr < zn[2] && z + rr > zn[1] && z - rr < zn[3]) return true;
  if (y > 0.48) return false; // item de mesa/parede não disputa o piso
  for (const o of OCUP) if (Math.hypot(x - o[0], z - o[1]) < (rr + o[2]) * 0.72) return true;
  return false;
}
function marcar(name, x, z, params) { if (!ATIVO) return; const [hw, hd] = pegada(name, params); OCUP.push([x, z, Math.max(0.14, Math.min(hw, hd) * 0.8)]); }
function pt(k, name, x, z, ry = 0, params = {}, r = Math.random, y = 0) {
  const Pr = PREFABS[name]; if (!Pr) return;
  if (bloqueado(name, x, z, params, y)) return;
  colocar(k, x, z, y, (px, pz) => { marcar(name, px, pz, params); k.push(px, y, pz, ry); try { Pr.build(k, { ...Pr.params, ...params }, r); } catch (e) { } k.pop(); }, name);
}
const pal = (r, list) => list[Math.floor(r() * list.length) % list.length];
// placa de parede com texto (identidade do lugar)
const placa = (k, texto, x, z, ry, y, r, o = {}) => pt(k, 'sign', x, z, ry, { text: texto, sub: o.sub || '', post: false, w: o.w ?? 1.7, h: o.h ?? 0.42, bg: o.bg || '#2a3a4a', fg: o.fg || '#f4f0e6' }, r, y);
// cruz vermelha de parede (hospital/clínica)
const cruz = (k, x, z, ry, y, s = 1) => { k.push(x, y, z, ry); B(k, 'paint', 0.44 * s, 0.44 * s, 0.04, 0, 0, 0, 0xf4f2ee); B(k, 'paint', 0.28 * s, 0.1 * s, 0.05, 0, 0, 0.005, 0xd8302a); B(k, 'paint', 0.1 * s, 0.28 * s, 0.05, 0, 0, 0.005, 0xd8302a); k.pop(); };
const tapete = (k, w, d, r, cor) => pt(k, 'doormatShop', w / 2, d - 0.55, 0, { color: cor ?? pal(r, [0x3a4048, 0x5a3a2a, 0x2a4a3a]) }, r);

const DECOR = {
  living(k, w, d, r) {
    pt(k, r.chance(0.5) ? 'wallPaintingA' : 'wallPaintingB', w * r.range(0.25, 0.45), 0.15, 0, { color: pal(r, COR.terra), color2: pal(r, COR.quente), color3: pal(r, COR.fria) }, r, 1.65);
    if (w > 4.5) pt(k, 'wallPaintingTrio', w * r.range(0.6, 0.75), 0.15, 0, {}, r, 1.75);
    pt(k, 'wallClock', w * 0.82, 0.15, 0, { color: pal(r, COR.terra) }, r, 2.25);
    pt(k, 'coffeeTable', w / 2, d / 2 + r.range(0.3, 0.55), 0, { color: pal(r, COR.terra), w: r.range(0.9, 1.2) }, r);
    pt(k, 'cushion', w / 2 + r.range(-0.6, -0.35), 0.66, r.range(-0.3, 0.3), { color: pal(r, COR.quente), size: r.range(0.34, 0.44) }, r, 0.48);
    pt(k, 'cushionRound', w / 2 + r.range(0.35, 0.6), 0.68, 0, { color: pal(r, COR.fria), size: r.range(0.16, 0.2) }, r, 0.5);
    pt(k, 'booksStack', w / 2 + r.range(-0.2, 0.15), d / 2 + 0.35, r(), {}, r, 0.44);
    pt(k, r.chance(0.5) ? 'vaseTall' : 'vaseRound', w - 0.85, 0.85, 0, { color: pal(r, COR.fria), size: r.range(0.8, 1.1) }, r);
    pt(k, 'sideTable', Math.max(0.55, w / 2 - 1.35), 0.65, 0, { color: pal(r, COR.terra) }, r);
    if (r.chance(0.6)) pt(k, 'basketBlanket', 0.45, d - 0.6, r(), { color: pal(r, COR.quente) }, r);
    if (r.chance(0.5)) pt(k, 'wallShelfBooks', 0.17, d * 0.55, PI / 2, { w: 0.9 }, r, 1.5);
    if (r.chance(0.4)) pt(k, 'beanBag', w - 1.1, d - 0.8, r() * 6, { color: pal(r, COR.quente) }, r);
  },
  kitchen(k, w, d, r) {
    const cw = Math.min(3, w - 1.4), cx = w / 2;
    pt(k, 'kettle', cx - cw * 0.25, 0.35, 0, {}, r, 0.91);
    pt(k, r.chance(0.5) ? 'toaster' : 'coffeeMachine', cx + cw * 0.28, 0.35, 0, { color: pal(r, [0x2a2c30, 0xc83a2a, 0xf0ece2, 0x3a6a8a]) }, r, 0.91);
    pt(k, 'fruitBowl', w / 2 + r.range(-0.2, 0.2), d / 2 + 0.4, 0, { color: pal(r, COR.neutra) }, r, 0.78);
    pt(k, r.chance(0.5) ? 'breadBoard' : 'cuttingBoard', w / 2 + r.range(-0.45, 0.45), d / 2 + 0.4, r() * 3, { color: 0xc8a06a }, r, 0.78);
    pt(k, 'mug', w / 2 + r.range(-0.5, 0.5), d / 2 + 0.35, 0, { color: pal(r, COR.quente) }, r, 0.78);
    pt(k, 'spiceRack', 0.17, d * r.range(0.45, 0.7), PI / 2, { color: pal(r, COR.terra) }, r, 1.35);
    pt(k, 'paperTowel', w - 0.2, d * 0.45, -PI / 2, {}, r, 1.2);
    pt(k, 'dishRack', w - 0.9, 0.4, 0, { w: 0.46 }, r, 0.91);
    pt(k, 'trashBinBath', w - 0.35, d - 0.4, 0, { color: 0x6a7a7a }, r);
    if (r.chance(0.6)) pt(k, 'jarSet', w - 0.4, 0.3, 0, {}, r, 0.91);
    if (r.chance(0.5)) pt(k, 'dishTowel', 0.16, d * 0.85, PI / 2, { color: pal(r, COR.quente), color2: 0xf4f0e6 }, r, 1.3);
    if (w > 4) pt(k, 'vegetableBasket', 0.55, d - 0.9, r() * 2, {}, r);
  },
  bedroom(k, w, d, r) {
    pt(k, 'pillow', w / 2 - 0.35, 0.78, 0, {}, r, 0.56);
    pt(k, 'pillow', w / 2 + 0.35, 0.78, 0, {}, r, 0.56);
    pt(k, 'foldedClothes', w / 2 + r.range(-0.2, 0.2), 1.75, r(), {}, r, 0.56);
    if (r.chance(0.6)) pt(k, 'teddyBear', w / 2 + r.range(-0.6, 0.6), 1.2, r.range(-0.5, 0.5), { color: pal(r, [0x9a6a3a, 0xc8a078, 0xe8dcc0]) }, r, 0.56);
    pt(k, 'nightstand', Math.max(0.35, w / 2 - 1.15), 0.35, 0, { color: pal(r, COR.terra) }, r);
    if (w / 2 - 1.15 > 0.6) { pt(k, 'alarmClock', w / 2 - 1.15, 0.3, 0.2, { color: pal(r, COR.quente) }, r, 0.55); pt(k, 'tableLamp', w / 2 - 1.15, 0.4, 0, { color: 0xf0e2c8, light: false }, r, 0.55); }
    pt(k, r.chance(0.5) ? 'wallPaintingA' : 'wallPaintingB', w * r.range(0.3, 0.7), 0.15, 0, { color: pal(r, COR.terra), color2: pal(r, COR.quente) }, r, 1.7);
    pt(k, 'slippersPair', w / 2 + r.range(-0.7, 0.7), 2.35, r.range(-0.3, 0.3), { color: pal(r, [0x4a4a52, 0x8a5a5a, 0x3a5a7a]) }, r);
    if (r.chance(0.6)) pt(k, 'laundryBasket', w - 0.5, d - 0.75, r() * 2, { color: pal(r, COR.neutra) }, r);
    if (r.chance(0.5)) pt(k, 'wallMirror', 0.17, d * 0.35, PI / 2, { w: 0.5, h: 0.8, color: pal(r, COR.terra) }, r, 1.55);
    if (r.chance(0.5)) pt(k, 'curtainPanel', w - 0.2, 1.2, -PI / 2, { color: pal(r, COR.quente), w: 0.6, h: 2.1 }, r, 0);
    if (r.chance(0.45)) pt(k, 'shoesPair', 0.55, d - 0.6, r.range(-0.4, 0.4), { color: 0x3a2e26 }, r);
  },
  bathroom(k, w, d, r) {
    pt(k, 'towelHanging', 0.16, d / 2 - 1.1, PI / 2, { color: pal(r, [0x4a8aa8, 0x8ab8a8, 0xd8a8a8]) }, r, 1.55);
    pt(k, 'soapDispenser', w / 2 + 0.4, d - 1.15, 0, { color: pal(r, COR.neutra) }, r, 0.9);
    pt(k, 'toothbrushCup', w / 2 - 0.35, d - 1.15, 0, { color: pal(r, COR.fria) }, r, 0.9);
    pt(k, 'bathMat', w / 2 + 0.3, d - 1.9, 0, { color: pal(r, [0x6a9ab0, 0x8a7a9a, 0x6a8a7a]) }, r);
    pt(k, 'toiletPaperRoll', 0.3, 0.65, 0, {}, r);
    pt(k, 'trashBinBath', w - 0.4, d - 0.5, 0, { color: 0x8a9a9a }, r);
    if (r.chance(0.7)) pt(k, 'mirrorStand', w - 0.5, 0.5, 0, { color: pal(r, COR.terra) }, r);
    if (r.chance(0.6)) pt(k, 'shampooBottles', 0.5, d - 0.35, 0, {}, r, 0.05);
    if (r.chance(0.5)) pt(k, 'bathScale', 0.7, d - 1.6, r.range(-0.3, 0.3), { color: 0xd8e0e4 }, r);
    if (r.chance(0.5)) pt(k, 'wallPoster', w - 0.16, d * 0.35, -PI / 2, { w: 0.4, h: 0.55, color: 0x8ab8c8, color2: 0x3a6a7a }, r, 1.6);
    if (r.chance(0.5)) pt(k, 'medicineCabinet', 0.16, d * 0.5, PI / 2, { color: 0xf0eee8 }, r, 1.7);
  },
  office(k, w, d, r) {
    const n = Math.max(1, Math.floor(w / 2.4));
    for (let i = 0; i < n; i++) { const x = (i + 0.5) * w / n; pt(k, 'deskLamp', x + 0.42, 1.15, PI, { color: 0x2c2e30, color2: pal(r, [0x3a6a8a, 0x6a4a3a, 0x3a6a4a]) }, r, 0.76); pt(k, 'paperStack', x - 0.32, 1.1, PI + r.range(-0.2, 0.2), {}, r, 0.76); if (r.chance(0.6)) pt(k, 'mug', x - 0.15, 1.15, 0, { color: pal(r, COR.quente) }, r, 0.76); }
    pt(k, 'pinboard', w * r.range(0.3, 0.6), 0.15, 0, { w: 1.0, h: 0.65 }, r, 1.65);
    pt(k, 'wallClock', w - 0.8, 0.15, 0, {}, r, 2.2);
    pt(k, 'printer', w - 0.75, d - 0.45, -PI / 2, { color: pal(r, [0xe4e2dc, 0x8a9098]) }, r);
    pt(k, 'wallCalendar', 0.17, d * 0.65, PI / 2, { color: pal(r, COR.quente) }, r, 1.75);
    if (r.chance(0.6)) pt(k, 'waterCooler', w - 0.45, 1.6, -PI / 2, {}, r);
    if (r.chance(0.5)) pt(k, 'backpack', w / 2 - 0.7, 2.0, r.range(-0.3, 0.3), { color: pal(r, COR.fria) }, r);
    if (r.chance(0.5)) pt(k, 'binderRow', 0.55, d - 1.0, 0, {}, r);
  },
  classroom(k, w, d, r) {
    pt(k, 'wallMap', 0.17, 0.85, PI / 2, { w: 1.2, h: 0.8, color: pal(r, COR.terra) }, r, 1.75);
    pt(k, 'wallCalendar', 0.17, d - 0.95, PI / 2, { color: pal(r, COR.quente) }, r, 1.85);
    pt(k, 'pinboard', w - 0.7, 0.15, 0, { w: 0.8, h: 0.5 }, r, 1.75);
    pt(k, 'wallPoster', Math.max(1.4, w - 1.75), 0.16, 0, { w: 0.44, h: 0.6, color: pal(r, [0xe8c040, 0x6a9ab8, 0xd87a5a]) }, r, 1.7);
    pt(k, 'globe', 1.3, d / 2 - 0.35, 0, { color: pal(r, COR.terra) }, r, 0.77);
    pt(k, 'paperStack', 1.3, d / 2 + 0.35, 0.2, {}, r, 0.77);
    pt(k, 'schoolBell', w - 0.6, 0.18, 0, {}, r, 2.55);
    pt(k, 'wallPoster', 0.16, d * 0.3, PI / 2, { w: 0.5, h: 0.7, color: pal(r, [0xe8c040, 0x6a9ab8, 0xd87a5a]) }, r, 1.65);
    const cols = Math.max(1, Math.floor((w - 3) / 1.25)), rows = Math.max(1, Math.floor((d - 1.4) / 1.15));
    if (cols >= 1 && rows >= 1) { pt(k, 'backpack', 2.8 + r.range(0, 0.4), 0.85 + r.range(0, 0.3), r.range(-0.4, 0.4), { color: pal(r, COR.fria) }, r); pt(k, 'booksStack', 2.8 + Math.max(0, cols - 1) * 1.25, 0.9 + r.range(0, 0.2), r.range(-0.3, 0.3), {}, r, 0.75); }
    if (w > 4) pt(k, 'trophyShelf', w - 0.17, d * 0.3, -PI / 2, { color: pal(r, COR.terra) }, r, 1.5);
    if (w > 5) pt(k, 'plant', w - 0.5, 0.5, 0, { pot: pal(r, COR.terra), leaves: 0x3f7a34 }, r);
  },
  library(k, w, d, r) {
    pt(k, 'booksStack', w - 1.4, d - 1.6, 0.3, {}, r, 0.78);
    pt(k, 'globe', w - 1.9, d - 1.35, 0, {}, r, 0.78);
    pt(k, 'wallPaintingB', w * 0.5, 0.15, 0, { color: pal(r, COR.terra) }, r, 1.85);
    pt(k, 'wallClock', w - 0.7, 0.15, 0, {}, r, 2.3);
    pt(k, 'armchair', w - 0.8, d - 0.7, -PI / 2, { color: pal(r, [0x7a4a2a, 0x4a5a3a, 0x5a3a4a]), material: 'leather' }, r);
    pt(k, 'plant', 0.5, d - 0.5, 0, {}, r);
    if (r.chance(0.6)) pt(k, 'curtainPanel', w - 0.2, d * 0.3, -PI / 2, { color: pal(r, [0x8a3a3a, 0x3a5a7a]), w: 0.6, h: 2.0 }, r);
  },
  lobby(k, w, d, r) {
    if (TEMA === 'hospital') {
      // saguão de hospital/clínica: cruz vermelha, placa, cadeiras de espera — sem nada de escola
      cruz(k, w * 0.5, 0.16, 0, 2.25, 1.0);
      placa(k, 'RECEPÇÃO', w * 0.5, 0.16, 0, 1.55, r, { w: 1.7, h: 0.36, bg: '#2a6a8a' });
      for (let i = 0; i < Math.min(4, Math.max(1, Math.floor((d - 2.2) / 0.75))); i++) pt(k, 'chair', 1.1 + i * 0.72, d * 0.55, PI, { color: 0x3a6a8a }, r);
      pt(k, 'plant', 0.5, 0.5, 0, {}, r);
      pt(k, 'soapDispenser', w - 0.5, 1.0, -PI / 2, { color: 0xe8e4dc }, r, 1.15);
      pt(k, 'trashBinBath', w - 0.4, d - 0.5, 0, { color: 0x8a9a9a }, r);
      return;
    }
    pt(k, r.chance(0.5) ? 'wallPaintingA' : 'wallPaintingB', w / 2 + r.range(-0.8, 0.8), 0.15, 0, { w: 0.8, h: 0.55, color: pal(r, COR.terra) }, r, 1.8);
    pt(k, 'wallClock', w - 0.9, 0.15, 0, {}, r, 2.25);
    pt(k, 'doormatShop', w / 2, d - 0.6, 0, { color: 0x3a4048, color2: 0xd8b060 }, r);
    pt(k, 'benchModern', 0.5, d * 0.5, PI / 2, { l: 1.6, color: pal(r, COR.terra) }, r);
    pt(k, 'waterCooler', w - 0.45, 1.2, -PI / 2, {}, r);
    pt(k, 'sculpture', w - 0.55, d - 0.5, 0, { color: pal(r, [0xc8a040, 0xb8bcc0]) }, r);
    if (r.chance(0.6)) pt(k, 'magazineFan', w / 2 + 0.4, 1.55, 0.3, {}, r, 0.9);
  },
  cafeteria(k, w, d, r) {
    pt(k, 'trayStack', w - 0.9, 0.4, 0, { color: pal(r, COR.quente), color2: pal(r, COR.fria) }, r, 0.91);
    pt(k, 'fruitBowl', 1.4, 2.2, 0, {}, r, 0.78);
    pt(k, 'trashBinStreet', w - 0.5, d - 0.5, 0, { color: 0x4a5a4a, color2: 0x2e3a2e }, r);
    pt(k, 'wallClock', w / 2, 0.15, 0, {}, r, 2.3);
    pt(k, 'plant', 0.5, 0.5, 0, {}, r);
    for (let i = 0; i < 2; i++) { const x = w * (0.35 + i * 0.3); if (x < w - 0.6) pt(k, 'priceSign', x, 0.2, 0, { color: pal(r, [0xe8c040, 0xf4f2ee, 0xc84a3a]) }, r, 2.15); }
    pt(k, 'mug', w / 2 + 0.5, 0.4, 0, { color: pal(r, COR.quente) }, r, 0.91);
  },
  ward(k, w, d, r) {
    // enfermaria: camas com soro, monitor, biombo, cruz vermelha e placa
    const n = Math.max(1, Math.floor(w / 2.3));
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * w / n;
      pt(k, 'ivStand', x - 0.72, 1.0, 0, { color: pal(r, [0xe8f0f4, 0xd8e8f0]) }, r);
      if (r.chance(0.75)) pt(k, 'medicalMonitor', x - 0.8, 0.45, 0.4, { color: 0xe8eaec }, r);
      if (r.chance(0.5)) pt(k, 'towelStack', x + 0.75, 2.3, 0, { color: pal(r, [0x8ab8c8, 0x6a9ab8]), color2: 0xf4f2ee }, r);
      if (i % 2 === 0) pt(k, 'wallPoster', 0.16, 1.1 + i * 2.2 < d ? 1.1 + i * 2.2 : 1.0, PI / 2, { w: 0.4, h: 0.55, color: 0xe8f0f4, color2: 0x3a7a9a }, r, 1.65);
    }
    pt(k, 'oxygenTank', w - 0.35, d - 0.45, 0, {}, r);
    pt(k, 'medicalCart', 0.35, d - 0.5, PI / 2, {}, r);
    pt(k, 'wallClock', w * 0.5, 0.15, 0, {}, r, 2.35);
    cruz(k, w * 0.65 < w - 0.3 ? w * 0.65 : w - 0.4, 0.16, 0, 2.25, 0.8);
    placa(k, 'ENFERMARIA', w * 0.3, 0.16, 0, 1.75, r, { w: 1.5, h: 0.34, bg: '#2a6a8a' });
    pt(k, 'vaseRound', w - 0.5, 0.35, 0, { color: 0xe8d8d8, size: 0.8 }, r);
    if (r.chance(0.5)) pt(k, 'trashBinBath', 0.3, 0.6, 0, { color: 0x8a9a9a }, r);
  },
  lab(k, w, d, r) {
    const n = Math.max(1, Math.floor((w - 1) / 2.6));
    for (let i = 0; i < n; i++) {
      const x = 1.6 + i * 2.6; if (x + 0.7 > w) break;
      pt(k, 'microscope', x + 0.65, d / 2 - 0.15, 0.3, { color: 0xe8e6e0 }, r, 0.91);
      pt(k, r.chance(0.5) ? 'labFlask' : 'labBeakers', x - 0.65, d / 2 + 0.1, 0, { color: pal(r, [0x4ad8a8, 0xd85a8a, 0x5a9ae8]) }, r, 0.91);
      pt(k, 'labRack', x, d / 2 + 0.25, 0.2, {}, r, 0.91);
    }
    pt(k, 'wallPoster', w * 0.5, 0.16, 0, { w: 0.7, h: 0.9, color: 0xf0f4f4, color2: 0x3a7a9a }, r, 1.75);
    pt(k, 'fireExtinguisher', w - 0.2, 0.5, -PI / 2, {}, r);
    pt(k, 'booksStack', 0.5, d / 2, 0.2, {}, r, 0.91);
    placa(k, 'LABORATÓRIO', w * 0.28, 0.16, 0, 2.25, r, { w: 1.7, h: 0.34, bg: '#3a5a8a' });
    if (r.chance(0.6)) pt(k, 'labFlask', w - 0.55, d / 2, 0, { size: 1.2, color: 0x5ae8c8 }, r, 0.91);
  },
  meeting(k, w, d, r) {
    pt(k, 'wallPaintingB', w / 2, 0.15, 0, { w: 0.9, h: 0.6, color: pal(r, COR.terra) }, r, 1.85);
    pt(k, 'wallClock', w - 0.7, 0.15, 0, {}, r, 2.25);
    pt(k, 'plant', 0.5, 0.5, 0, {}, r);
    pt(k, 'booksStack', w / 2, d / 2, 0.2, {}, r, 0.78);
    pt(k, 'laptop', w / 2 - 0.5, d / 2, 0, {}, r, 0.78);
    pt(k, 'mug', w / 2 + 0.5, d / 2, 0, { color: pal(r, COR.quente) }, r, 0.78);
    if (r.chance(0.6)) pt(k, 'waterCooler', w - 0.45, d - 0.6, -PI / 2, {}, r);
  },
  storage(k, w, d, r) {
    for (let i = 0; i < 2; i++) { const x = w * (0.35 + i * 0.3); pt(k, 'palletStack', x, d - 0.75, r.range(-0.2, 0.2), { color: pal(r, COR.terra) }, r); }
    pt(k, 'toolBox', 0.5, d - 0.5, 0.2, { color: pal(r, [0xc83a2a, 0x3a6a8a, 0xe8c040]) }, r);
    pt(k, 'jerryCan', w - 0.45, d - 0.6, 0.2, {}, r);
    if (r.chance(0.6)) pt(k, 'sandbagWall', w / 2, 1.4, 0, { n: 3 }, r);
  },
  reception(k, w, d, r) {
    // recepção de hospital/clínica: balcão, cadeira de rodas, placa e cruz
    pt(k, 'counter', w / 2, 1.1, PI, { w: Math.min(3.2, w - 1.4), sink: false, color: 0xf0f0ec, top: 'marble', topColor: 0xdfe8ec }, r);
    pt(k, 'laptop', w / 2 - 0.5, 1.15, PI, {}, r, 0.91);
    pt(k, 'deskPhone', w / 2 + 0.4, 1.1, PI, {}, r, 0.91);
    pt(k, 'officeChair', w / 2, 0.45, 0, {}, r);
    pt(k, 'wheelchair', 0.7, d - 1.3, r.range(-0.4, 0.4), { color: 0x3a5a8a }, r);
    pt(k, 'benchModern', w - 0.6, d * 0.55, -PI / 2, { l: 1.5, color: 0x5a6a7a }, r);
    pt(k, 'plant', 0.5, 0.5, 0, {}, r);
    pt(k, 'doormatShop', w / 2, d - 0.6, 0, { color: 0x3a4048, color2: 0xd8b060 }, r);
    cruz(k, w / 2, 0.16, 0, 2.15, 1.1);
    placa(k, 'RECEPÇÃO', w / 2, 0.16, 0, 1.55, r, { w: 1.7, h: 0.36, bg: '#2a6a8a' });
    pt(k, 'ivStand', w - 0.4, 1.0, 0, {}, r);
    pt(k, 'medicalCart', 0.45, 2.2, PI / 2, {}, r);
    pt(k, 'wallClock', w - 0.9, 0.15, 0, {}, r, 2.35);
  },
  store(k, w, d, r) {
    // loja: manequins, araras, balcão de caixa, placas de preço, sacolas e carrinho
    pt(k, 'cashRegister', w / 2 + 0.5, 0.45, 0, { color: 0x4a4e54 }, r, 0.91);
    pt(k, 'priceSign', w / 2 - 0.5, 0.42, 0, { color: 0xe8c040 }, r, 0.91);
    pt(k, 'shoppingCart', 0.65, d - 1.0, 0.3, { color: 0x9aa0a6 }, r);
    pt(k, 'shopClothesRack', w - 1.0, d - 0.85, 0, { w: Math.min(1.4, w * 0.3) }, r);
    if (w > 4.5) pt(k, 'mannequin', 1.3, 1.0, r.range(-0.3, 0.3), { color: 0xe8e4dc, roupa: pal(r, COR.quente) }, r);
    if (w > 6) pt(k, 'mannequin', 2.3, 1.1, r.range(-0.3, 0.3), { color: 0xe8e4dc, roupa: pal(r, COR.fria) }, r);
    pt(k, 'displayCase', w * 0.35, d / 2, 0, { w: Math.min(1.2, w * 0.25), color: pal(r, COR.terra) }, r);
    pt(k, 'shoppingBasket', w - 0.65, 1.0, 0.4, { color: pal(r, [0xd83a2a, 0x3a7ab8, 0x3a8a5a]) }, r);
    pt(k, 'shopBag', w / 2 - 0.8, d - 0.75, 0, {}, r);
    pt(k, 'hangingSign', w / 2, 2.2, 0, { color: pal(r, COR.terra), color2: pal(r, COR.quente) }, r);
    pt(k, 'priceSign', 0.65, 1.6, 0, { color: pal(r, [0xe8c040, 0xc84a3a]) }, r, 1.6);
    if (r.chance(0.6)) pt(k, 'balloonBunch', w - 0.6, d - 0.5, 0, {}, r);
    if (r.chance(0.5)) pt(k, 'adPoster', w - 0.1, d * 0.45, -PI / 2, { color: pal(r, COR.fria), color2: 0xf4f2ea, color3: pal(r, COR.quente) }, r, 1.7);
    pt(k, 'doormatShop', w / 2, d - 0.5, 0, { color: pal(r, [0x3a4048, 0x8a3a2a]), color2: 0xe8c040 }, r);
  },
  foodcourt(k, w, d, r) {
    placa(k, 'PRAÇA DE ALIMENTAÇÃO', w / 2, 0.16, 0, 2.35, r, { w: Math.min(3.2, w - 1), h: 0.4, bg: '#7a3a2a' });
    pt(k, 'trayStack', w / 2 - 0.6, 0.45, 0, {}, r, 0.91);
    pt(k, 'iceCreamFreezer', 0.75, d - 1.1, 0, { color: 0xe8eef0 }, r);
    pt(k, 'trashBinStreet', w - 0.95, d - 0.5, 0, { color: 0x4a5a4a, color2: 0x2e3a2e }, r);
    pt(k, 'balloonBunch', w - 0.7, 1.2, 0, {}, r);
    pt(k, 'mug', 1.4, 2.35, 0, { color: pal(r, COR.quente) }, r, 0.78);
    for (let i = 0; i < 2; i++) pt(k, 'priceSign', w * (0.35 + i * 0.3), 0.22, 0, { color: pal(r, [0xe8c040, 0xc84a3a, 0xf4f2ee]) }, r, 2.05);
  },
  market(k, w, d, r) {
    placa(k, 'MERCADO', w / 2, 0.16, 0, 2.3, r, { w: 1.8, h: 0.4, bg: '#2f6a3a' });
    const n = Math.max(1, Math.round((w - 1.4) / 2.6));
    for (let i = 0; i < n; i++) { const x = 0.7 + (i + 0.5) * (w - 1.4) / n; pt(k, 'priceSign', x - 0.6, 1.15, 0, { color: pal(r, [0xe8c040, 0xf4f2ee]) }, r, 1.5); pt(k, 'produceCrate', x + 0.7, 2.55, r.range(-0.2, 0.2), { color: 0xb89464, fruta: pal(r, [0xc83a2a, 0xe8641e, 0x8ab83a, 0xf0c040]) }, r); }
    pt(k, 'fruitStandTier', 0.75, d - 1.5, 0, {}, r);
    pt(k, 'flowerBucket', w - 0.7, d - 1.3, 0, { color: 0x8a9098 }, r);
    pt(k, 'scaleWeigh', w / 2 + 0.6, d - 0.55, 0, {}, r, 0.91);
    pt(k, 'shoppingBasket', w / 2 - 0.7, d - 0.8, 0.3, { color: pal(r, [0xd83a2a, 0x3a8a5a]) }, r);
    pt(k, 'breadBasket', w / 2 - 0.2, d - 0.55, 0, {}, r, 0.91);
    if (r.chance(0.6)) pt(k, 'plant', 0.5, 1.2, 0, {}, r);
  },
  control(k, w, d, r) {
    pt(k, 'wallMap', w / 2, 0.15, 0, { w: 1.3, h: 0.8 }, r, 1.8);
    pt(k, 'wallClock', w - 0.7, 0.15, 0, {}, r, 2.25);
    pt(k, 'deskPhone', w - 0.65, d / 2 + 0.4, -PI / 2, {}, r, 0.78);
    pt(k, 'mug', w - 0.65, d / 2 - 0.3, 0, { color: 0xd8a840 }, r, 0.78);
    pt(k, 'paperStack', w - 0.65, d / 2 + 0.7, 0, {}, r, 0.78);
    pt(k, 'fireExtinguisher', 0.2, 0.6, PI / 2, {}, r);
    pt(k, 'chair', w / 2 + 0.9, d - 0.7, 0, { color: pal(r, COR.fria) }, r);
  },
  emergency(k, w, d, r) {
    // emergência: macas, soro, monitor, balcão de enfermagem e placa
    placa(k, 'EMERGÊNCIA', w / 2, 0.16, 0, 2.3, r, { w: 2.0, h: 0.4, bg: '#b02a24' });
    cruz(k, w - 0.7, 0.16, 0, 2.0, 1.1);
    const n = Math.max(1, Math.floor((w - 1.2) / 2.2));
    for (let i = 0; i < n; i++) { const x = 0.9 + i * 2.2 + (w - 1.8 - n * 2.2) * 0.5; pt(k, 'bed', x, d / 2 + 0.5, 0, { w: 0.9, l: 1.9, blanket: 0xd8e0e8, frame: 0xd8dce0 }, r); pt(k, 'ivStand', x - 0.65, d / 2 + 1.0, 0, {}, r); pt(k, 'medicalMonitor', x + 0.65, d / 2 + 1.3, -0.4, {}, r); }
    pt(k, 'wheelchair', 0.55, d - 0.7, 0.3, {}, r);
    pt(k, 'medicalCart', w - 0.6, 0.5, -PI / 2, {}, r);
    pt(k, 'oxygenTank', w - 0.35, d - 0.6, 0, {}, r);
    pt(k, 'firstAidBox', 0.5, 0.4, 0, {}, r);
    pt(k, 'trashBinBath', w - 0.9, d - 0.4, 0, {}, r);
  },
};
/** decora uma sala já mobiliada (tipo = FURNISH); seguro: nunca lança erro */
export function decorarSala(k, tipo, w, d, r, opts = {}) {
  if (opts.decor === false) return;
  const f = DECOR[tipo]; if (!f) return;
  ATIVO = true; ZONAS = []; OCUP = []; TEMA = opts.tema || '';
  // vão da porta (lado z = d) sempre livre: nada de móvel/vaso/carrinho na frente da porta
  if (typeof opts.porta === 'number') ZONAS.push([opts.porta - 0.8, d - 1.3, opts.porta + 0.8, d + 0.4]);
  if (Array.isArray(opts.zonas)) for (const zn of opts.zonas) ZONAS.push(zn);
  try { f(k, w, d, r, opts); } catch (e) { }
  ATIVO = false; ZONAS = []; OCUP = []; TEMA = '';
}
export const DECOR_TYPES = Object.keys(DECOR);
/** decora o corredor de um facility: tema 'escola'|'hospital'|'loja'|'shopping'|'mercado'|'' */
export function decorarCorredor(k, L, D, Cw, r, tema = '') {
  const be = D + 0.34, fr = D + Cw - 0.34;
  let ci = 0;
  for (let x = 2.2; x < L - 1.6; x += r.range(2.6, 4.2), ci++) {
    const back = r.chance(0.55), z = back ? be : fr, ry = back ? 0 : PI;
    if (tema === 'escola') {
      const pick = ci % 3 === 0 ? 0 : r.int(0, 4);
      if (pick === 0) pt(k, 'lockerUnit', x, z, ry, { n: 4, color: 0x4a6a8a, color2: 0x5a7a9a }, r);
      else if (pick === 1) pt(k, 'benchModern', x, z, ry, { l: 1.5, color: 0xb89464 }, r);
      else if (pick === 2) pt(k, 'trophyShelf', x, back ? D + 0.16 : D + Cw - 0.16, ry, { color: 0x8a5a3a }, r, 1.55);
      else if (pick === 3) pt(k, 'backpack', x + 0.5, z + (back ? 0.2 : -0.2), r.range(-0.3, 0.3), { color: pal(r, COR.fria) }, r);
      else pt(k, 'pinboard', x, back ? D + 0.16 : D + Cw - 0.16, ry, { w: 0.9, h: 0.55 }, r, 1.7);
    } else if (tema === 'hospital') {
      const pick = r.int(0, 4);
      if (pick === 0) pt(k, 'benchModern', x, z, ry, { l: 1.5, color: 0x5a6a7a }, r);
      else if (pick === 1) pt(k, 'ivStand', x, z, 0, {}, r);
      else if (pick === 2) pt(k, 'wheelchair', x, z, r.range(-0.5, 0.5), {}, r);
      else if (pick === 3) { cruz(k, x, back ? D + 0.15 : D + Cw - 0.15, ry, 1.9, 0.8); pt(k, 'wallPoster', x + 1.1, back ? D + 0.16 : D + Cw - 0.16, ry, { w: 0.42, h: 0.58, color: 0xe8f0f4, color2: 0x3a7a9a }, r, 1.7); }
      else { pt(k, 'trashBinStreet', x, z, 0, { color: 0x5a7a8a, color2: 0x3a5a6a }, r); pt(k, 'medicalCart', x + 0.8, z, ry, {}, r); }
    } else if (tema === 'loja' || tema === 'shopping' || tema === 'mercado') {
      const pick = r.int(0, 5);
      if (pick === 0) pt(k, 'benchModern', x, z, ry, { l: 1.6, color: pal(r, COR.terra) }, r);
      else if (pick === 1) pt(k, 'planterConcrete', x, z, 0, { size: 0.55, color: 0xa8a49a }, r);
      else if (pick === 2) pt(k, 'trashBinStreet', x, z, 0, {}, r);
      else if (pick === 3) pt(k, 'adPoster', x, back ? D + 0.18 : D + Cw - 0.18, ry, { color: pal(r, COR.fria), color2: pal(r, COR.quente) }, r, 1.6);
      else if (pick === 4) pt(k, 'flowerPlanter', x, z, 0, {}, r);
      else pt(k, 'hangingSign', x, back ? D + 0.55 : D + Cw - 0.55, ry, { color: pal(r, COR.terra), color2: pal(r, COR.quente) }, r, 2.3);
    } else {
      const pick = r.int(0, 4);
      if (pick === 0) pt(k, 'benchModern', x, z, ry, { l: 1.5, color: pal(r, COR.terra) }, r);
      else if (pick === 1) pt(k, 'planterConcrete', x, z, 0, { size: 0.5 }, r);
      else if (pick === 2) pt(k, 'trashBinStreet', x, z, 0, {}, r);
      else if (pick === 3) pt(k, 'adPoster', x, back ? D + 0.18 : D + Cw - 0.18, ry, {}, r, 1.6);
      else pt(k, 'fireExtinguisher', x, back ? D + 0.22 : D + Cw - 0.22, ry, {}, r);
    }
  }
}
/** decora a frente do prédio (rua em z = DD + t/2): tema 'hospital'|'escola'|'loja'|'shopping'|'mercado' */
export function decorarFachada(k, tema, L, DD, t, r, o = {}) {
  if (o.fachada === false || !tema) return;
  const zf = DD + t / 2;
  const ex = o.entradaX ?? L / 2;
  if (tema === 'hospital') {
    pt(k, 'ambulance', Math.min(L - 3.2, ex + 5.6), zf + 3.4, -PI / 2, { color: 0xf0f0ec, faixa: 0xd83a2a }, r);
    pt(k, 'wheelchair', Math.min(L - 1.4, ex + 2.2), zf + 1.5, 0.4, {}, r);
    pt(k, 'benchModern', Math.max(2.0, ex - 3.4), zf + 1.3, PI, { l: 1.8, color: 0x5a6a7a }, r);
    pt(k, 'planterConcrete', Math.max(1.0, ex - 4.8), zf + 1.1, 0, { size: 0.6, color: 0xb8b4aa }, r);
    pt(k, 'planterConcrete', Math.min(L - 1.1, ex + 3.4), zf + 1.1, 0, { size: 0.6, color: 0xb8b4aa }, r);
    if (L > 16) pt(k, 'flowerPlanter', Math.max(2.2, ex - 6.4), zf + 1.3, PI, {}, r);
    placa(k, 'PRONTO-SOCORRO', ex, zf + 0.28, 0, 3.4, r, { w: 2.4, h: 0.42, bg: '#b02a24' });
  } else if (tema === 'escola') {
    pt(k, 'flagPole', Math.max(1.6, ex - 2.6), zf + 2.2, 0, { color: 0x2a7a4a, color2: 0xf0e8d8 }, r);
    pt(k, 'bikeRack', Math.max(2.2, ex - 5.2), zf + 1.9, 0, { n: 4, color: 0x9a9ea4 }, r);
    pt(k, 'bicycle', Math.max(2.9, ex - 4.5), zf + 2.1, PI / 2 + 0.2, { color: pal(r, [0x3a8a8a, 0xc84a3a, 0x3a5a8a]) }, r);
    pt(k, 'benchConcrete', Math.min(L - 2.2, ex + 2.4), zf + 1.4, PI, { l: 1.8, color: 0xb8b4aa }, r);
    pt(k, 'planterBox', Math.max(1.6, ex - 3.9), zf + 1.1, PI, { w: 1.2 }, r);
    pt(k, 'planterBox', Math.min(L - 1.6, ex + 4.2), zf + 1.1, PI, { w: 1.2 }, r);
  } else if (tema === 'loja' || tema === 'shopping') {
    pt(k, 'sandwichBoard', 1.4, zf + 1.4, 0.3, { color: 0x8a5a3a, color2: pal(r, COR.quente) }, r);
    pt(k, 'sandwichBoard', L - 1.4, zf + 1.4, -0.3, { color: 0x8a5a3a, color2: pal(r, COR.fria) }, r);
    pt(k, 'planterBox', L * 0.28, zf + 1.0, PI, { w: 1.3 }, r);
    pt(k, 'planterBox', L * 0.72, zf + 1.0, PI, { w: 1.3 }, r);
    pt(k, 'shoppingCart', 2.6, zf + 2.2, 0.4, {}, r);
    pt(k, 'trashBinStreet', 0.9, zf + 0.9, 0, {}, r);
    if (r.chance(0.7)) pt(k, 'balloonBunch', L - 2.4, zf + 1.3, 0, {}, r);
    pt(k, 'hangingSign', L / 2, zf + 0.35, 0, { color: pal(r, COR.terra), color2: pal(r, COR.quente) }, r, 3.2);
  } else if (tema === 'mercado' || tema === 'feira') {
    pt(k, 'awningStriped', L / 2, zf + 0.6, 0, { w: Math.min(4.4, L * 0.45), color: pal(r, COR.verde), color2: 0xf4f2ee }, r, 0.2);
    for (let i = 0; i < 3; i++) pt(k, 'produceCrate', 1.4 + i * 0.72, zf + 1.5, r.range(-0.2, 0.2), { color: 0xb89464, fruta: pal(r, [0xc83a2a, 0xe8641e, 0x8ab83a, 0xf0c040]) }, r);
    pt(k, 'fruitStandTier', L - 2.2, zf + 1.8, PI, {}, r);
    pt(k, 'priceSign', 2.4, zf + 1.2, 0, { color: 0xe8c040 }, r, 0.44);
  } else {
    pt(k, 'planterBox', Math.max(1.4, L * 0.25), zf + 1.0, PI, { w: 1.2 }, r);
    pt(k, 'trashBinStreet', Math.min(L - 1, L * 0.75), zf + 1.0, 0, {}, r);
  }
}
/** decora uma rua (referencial do road: x ∈ [-w/2-sw, w/2+sw], z ∈ [0,L]) com calçada */
export function decorarRua(k, L, w, sw, r, o = {}) {
  const off = w / 2 + Math.max(0.5, sw - 0.55);
  const tipos = ['benchModern', 'trashBinStreet', 'planterConcrete', 'bollard', 'hydrant', 'flowerPlanter', 'bicycle', 'mailbox', 'streetSignName', 'parkingMeter', 'treeGuard', 'bikeRack', 'recycling', 'adPoster'];
  for (let z = r.range(4, 9); z < L - 4; z += r.range(7, 13)) {
    const s = r.chance(0.5) ? 1 : -1, x = s * off, ry = s > 0 ? -PI / 2 : PI / 2;
    const pick = r.chance(0.5) ? 'benchModern' : r.pick(tipos);
    if (pick === 'benchModern') pt(k, 'benchModern', x, z, ry, { l: r.range(1.4, 1.9), color: pal(r, COR.terra) }, r);
    else if (pick === 'recycling') { pt(k, 'recycleBin', x, z, ry, { color: 0x2a5a9a }, r); if (r.chance(0.5)) pt(k, 'trashBinStreet', x, z + 0.9, ry, {}, r); }
    else if (pick === 'treeGuard') pt(k, 'treeGuard', x, z, 0, { color: 0x3a3e44 }, r);
    else if (pick === 'bikeRack') pt(k, 'bikeRack', x, z, ry, { n: 3 }, r);
    else if (pick === 'adPoster') pt(k, 'adPoster', x, z, ry, { color: pal(r, COR.fria), color2: 0xf0ece2, color3: pal(r, COR.quente) }, r);
    else if (pick === 'streetSignName') pt(k, 'streetSignName', x, z, ry, { color: pal(r, [0x2a6a4a, 0x2a4a7a, 0x8a3a2a]) }, r);
    else if (pick === 'hydrant') pt(k, 'hydrant', x, z, r() * 6, { color: pal(r, [0xc02a20, 0xe8c040]) }, r);
    else pt(k, pick, x, z, ry, {}, r);
  }
}
/** decora o convés de um navio (referencial do buildShip: x∈[-W/2,W/2], z∈[-L/2,L/2], convés em y≈2.69) */
export function decorarNavio(k, W, L, r) {
  const y = 2.7;
  pt(k, 'anchor', -W / 2 + 0.65, -L * 0.42, 0, {}, r, y);
  pt(k, 'ropeCoil', W / 2 - 0.7, -L * 0.36, 0, {}, r, y);
  pt(k, 'cargoCrate', -W / 2 + 0.85, -L * 0.34, 0, { w: 0.9, h: 0.8, d: 0.7, color: pal(r, [0x8a6a4a, 0x5a6a7a, 0x6a7a5a]) }, r, y);
  pt(k, 'lifeRing', W / 2 - 0.25, -L * 0.12, PI / 2, {}, r, y + 0.6);
  pt(k, 'deckChair', -W / 2 + 0.75, L * 0.12, PI / 2, { color: pal(r, [0x2a5a8a, 0xc84a3a, 0x3a7a5a]) }, r, y);
  pt(k, 'lifeJacket', W / 2 - 0.8, L * 0.4, 0.4, {}, r, y);
  pt(k, 'buoy', -W / 2 + 0.55, L * 0.43, 0, { color: pal(r, [0xc84a2a, 0xe8c040]) }, r, y);
  pt(k, 'barrel', W / 2 - 0.6, L * 0.3, 0, { color: pal(r, [0x3a5a7a, 0x7a3a2a, 0x5a5a5a]) }, r, y);
  pt(k, 'marineBollard', 0, -L * 0.46, 0, {}, r, y);
}
export { pt as _colocarPrefab, DECOR };
// == FIM PARTE 1 ==
