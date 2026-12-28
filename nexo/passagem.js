/*! Nexo · passagem livre: garante que móvel gerado nunca feche porta nem isole parte da sala.
 *  Cada móvel é colocado, testado e, se atrapalhar, deslocado (até 1,5 m) ou desfeito. O teste é o do jogador: corpo de 0,6 m
 *  andando no piso, a partir da porta. Usado por todas as salas mobiliadas (facility, casas, lojas, navio…).
 *
 *    iniciar(k, w, d, portas)   // portas = [[x0, z0, x1, z1], …] no referencial da sala: área que fica sempre livre
 *    colocar(k, x, z, y, (x, z) => constrói o móvel)
 *    terminar() → { movidos, tirados, fechadas }
 *    portaSul(x, d, vao = 1)    // área livre de uma porta no lado z = d */
import { THREE } from './core.js';

const CEL = 0.2, CORPO = 0.3, DEGRAU = 0.42, ALTURA = 1.7, PERDA = 0.5; // PERDA: m² de piso que um móvel pode isolar (cantinho entre carteiras)
let S = null; const PILHA = [], _v = new THREE.Vector3(), _m = new THREE.Matrix4();
export const portaSul = (x, d, vao = 1) => [x - vao / 2, d - 1.2, x + vao / 2, d + 0.1];

export function iniciar(k, w, d, portas = []) {
  PILHA.push(S); S = { k, w, d, portas, inv: k.top.clone().invert(), n0: k.colliders.length, nx: Math.max(1, Math.ceil(w / CEL)), nz: Math.max(1, Math.ceil(d / CEL)), caixas: [], lidos: k.colliders.length, log: [], movidos: 0, tirados: 0 };
  S.area = alcance(S.caixas).n; return S; }
export function terminar() { const s = S; S = PILHA.pop() || null; if (!s) return null; ler(s); return { movidos: s.movidos, tirados: s.tirados, fechadas: s.portas.length ? alcance(s.caixas, s).fechadas : 0, itens: s.log }; }

/** caixa do colisor no referencial da sala (só o que está na altura do corpo) */
function caixa(c, inv) { _m.multiplyMatrices(inv, c.matrix); let a = 1e9, b = 1e9, e = -1e9, f = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < 8; i++) { _v.set((i & 1 ? 0.5 : -0.5) * c.size[0], (i & 2 ? 0.5 : -0.5) * c.size[1], (i & 4 ? 0.5 : -0.5) * c.size[2]).applyMatrix4(_m); a = Math.min(a, _v.x); e = Math.max(e, _v.x); b = Math.min(b, _v.z); f = Math.max(f, _v.z); y0 = Math.min(y0, _v.y); y1 = Math.max(y1, _v.y); }
  return y1 > DEGRAU && y0 < ALTURA ? [a, b, e, f] : null; }
function ler(s) { for (; s.lidos < s.k.colliders.length; s.lidos++) { const c = caixa(s.k.colliders[s.lidos], s.inv); if (c) s.caixas.push(c); } }
/** piso que o jogador alcança a partir da primeira porta: { n: células, fechadas: portas sem acesso } */
function alcance(caixas, s = S) { const { nx, nz, portas } = s, g = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * CEL, z = (j + 0.5) * CEL; if (x < CORPO || z < CORPO || x > s.w - CORPO || z > s.d - CORPO) g[j * nx + i] = 1; }
  // a faixa junto à parede fica livre no vão da porta
  for (const p of portas) cel(s, p, 0, (q) => { g[q] = 0; }, true);
  for (const c of caixas) cel(s, c, CORPO - 0.02, q => { g[q] = 1; });
  if (!portas.length) return { n: 0, fechadas: 0 };
  let n = 0; const pil = []; cel(s, portas[0], 0, q => { if (!g[q]) { g[q] = 2; pil.push(q); n++; } }, true);
  while (pil.length) { const q = pil.pop(), i = q % nx, j = (q - i) / nx; if (i > 0 && !g[q - 1]) { g[q - 1] = 2; pil.push(q - 1); n++; } if (i < nx - 1 && !g[q + 1]) { g[q + 1] = 2; pil.push(q + 1); n++; } if (j > 0 && !g[q - nx]) { g[q - nx] = 2; pil.push(q - nx); n++; } if (j < nz - 1 && !g[q + nx]) { g[q + nx] = 2; pil.push(q + nx); n++; } }
  let fechadas = 0; for (const p of portas) { let ok = false; cel(s, p, 0, q => { if (g[q] === 2) ok = true; }, true); if (!ok) fechadas++; }
  return { n, fechadas, g }; }
/** células cujo centro cai na caixa (inflada por r); dentro = encolhe meio corpo para o centro do jogador caber no vão */
function cel(s, c, r, fn, dentro = false) { const m = dentro ? CORPO : -r, x0 = Math.min(c[0] + m, (c[0] + c[2]) / 2 - CEL / 2), x1 = Math.max(c[2] - m, (c[0] + c[2]) / 2 + CEL / 2);
  const a = dentro ? x0 : c[0] - r, b = dentro ? x1 : c[2] + r, z0 = dentro ? Math.min(c[1] + m, (c[1] + c[3]) / 2 - CEL / 2) : c[1] - r, z1 = dentro ? Math.max(c[3] - m, (c[1] + c[3]) / 2 + CEL / 2) : c[3] + r;
  for (let j = Math.max(0, Math.ceil(z0 / CEL - 0.5)); j < s.nz && (j + 0.5) * CEL <= z1; j++) for (let i = Math.max(0, Math.ceil(a / CEL - 0.5)); i < s.nx && (i + 0.5) * CEL <= b; i++) fn(j * s.nx + i); }
const toca = (a, b, f = 0.02) => a[0] < b[2] - f && a[2] > b[0] + f && a[1] < b[3] - f && a[3] > b[1] + f;

/** estado do kit antes de um móvel, para poder desfazer */
function foto(k) { const L = new Map(); for (const [q, b] of k.batches) L.set(q, tamanhos(b)); return { L, extra: k.extra.length, col: k.colliders.length, luz: k.lights.length, int: k.interact.length, tri: k.triggers.length, fx: k.fxList ? k.fxList.length : 0, rec: k.recordFurniture ? k.recordFurniture.length : 0, soq: { ...k.sockets }, pilha: k.stack.length }; }
function tamanhos(b) { const o = {}; for (const q in b) { const v = b[q]; if (Array.isArray(v)) o[q] = v.length; else if (typeof v === 'number') o[q] = -1 - v; } return o; }
function desfazer(k, f) { for (const [q, b] of k.batches) { const o = f.L.get(q); if (!o) { k.batches.delete(q); continue; } for (const n in o) if (o[n] < 0) b[n] = -1 - o[n]; else b[n].length = o[n]; }
  k.extra.length = f.extra; k.colliders.length = f.col; k.lights.length = f.luz; k.interact.length = f.int; k.triggers.length = f.tri; if (k.fxList) k.fxList.length = f.fx; if (k.recordFurniture) k.recordFurniture.length = f.rec; k.sockets = f.soq; k.stack.length = f.pilha; }

const PASSOS = []; for (const r of [0.3, 0.6, 0.9, 1.2, 1.5]) for (const [x, z] of [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]]) PASSOS.push([x * r, z * r]);

/** constrói o móvel em (x, z) se a passagem continuar livre; senão tenta perto; senão não constrói → true se ficou */
export function colocar(k, x, z, y, construir, nome = '', colisores = null) {
  const s = S; if (!s || s.k !== k || !s.portas.length) { construir(x, z); return true; }
  ler(s);
  // objeto em cima de um móvel que saiu do lugar vai junto (ou some com ele)
  if (y > 0.3) { const b = s.log.find(m => Math.abs(m.x - x) < m.hx + 0.1 && Math.abs(m.z - z) < m.hz + 0.1); if (b) { if (b.fora) return false; x += b.dx; z += b.dz; } }
  const f = foto(k), antes = s.caixas.length, tenta = (px, pz, mudou) => { construir(px, pz); const novas = [];
    for (const c of colisores ? colisores(px, pz) : k.colliders.slice(f.col)) { const b = caixa(c, s.inv); if (b) novas.push(b); }
    if (!novas.length) { s.lidos = k.colliders.length; return true; }
    let ok = !novas.some(b => s.portas.some(p => toca(b, p))); if (ok && mudou) ok = !novas.some(b => b[0] < -0.05 || b[1] < -0.05 || b[2] > s.w + 0.05 || b[3] > s.d + 0.05 || s.caixas.some(c => toca(b, c)));
    if (ok) { const todas = s.caixas.concat(novas), R = alcance(todas); let ocupa = 0; if (!s.g) s.g = alcance(s.caixas).g; const g = s.g, vis = new Set(); for (const b of novas) cel(s, b, CORPO - 0.02, q => { if (g[q] === 2 && !vis.has(q)) { vis.add(q); ocupa++; } });
      ok = !R.fechadas && (s.area - ocupa - R.n) * CEL * CEL <= PERDA; if (ok) { s.area = R.n; s.g = R.g; s.caixas = todas; s.lidos = k.colliders.length; return true; } }
    tenta.novas = tenta.novas || novas; return false; };
  if (s.caixas.length !== s.vistas) { const R = alcance(s.caixas); s.area = R.n; s.g = R.g; } // algo foi posto direto no kit (bancada, divisória)
  let ficou = tenta(x, z, false), dx = 0, dz = 0; if (!ficou) { desfazer(k, f); for (const [a, b] of PASSOS) { if (tenta(x + a, z + b, true)) { ficou = true; dx = a; dz = b; break; } desfazer(k, f); }
    let hx = 0.3, hz = 0.3; for (const b of tenta.novas || []) { hx = Math.max(hx, (b[2] - b[0]) / 2); hz = Math.max(hz, (b[3] - b[1]) / 2); } s.log.push({ nome, x, z, dx, dz, hx, hz, fora: !ficou }); if (ficou) s.movidos++; else s.tirados++; }
  if (!ficou && s.caixas.length > antes) s.caixas.length = antes; s.vistas = s.caixas.length; return ficou;
}
