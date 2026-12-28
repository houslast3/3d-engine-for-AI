/*! Nexo · planta procedural de prédios de concreto armado para a demolição (demolicao.js). Sem dependências: roda também no Node (testes).
 *  gerarPredio(C, { x, z, nx, nz, bx, bz, fh, andares, estilo, leve, r }) → { id, grupos: { estrutura:[ini,n], casca:[…], painel:[…], vidro:[…] }, … }
 *  C = exports do demolicao.wasm. Pilares e lajes sustentam; painéis, vidros e divisórias são carga. */
/** aleatório com semente própria: a thread da física e a principal montam exatamente o mesmo prédio */
export const sorte = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const T = { PILAR: 0, LAJE: 1, VIGA: 2, PAREDE: 3, VIDRO: 4, INTERNA: 5 };
export const MAT = { CONCRETO: 0, FACHADA: 1, VIDRO: 2, GESSO: 3 };
// janelas por estilo: retângulos [x0,y0,x1,y1] em frações do painel
export const JANELAS = {
  residencial: [[0.2, 0.3, 0.8, 0.8]], duplo: [[0.1, 0.3, 0.44, 0.8], [0.56, 0.3, 0.9, 0.8]], escritorio: [[0.05, 0.27, 0.95, 0.85]],
  vertical: [[0.08, 0.1, 0.29, 0.93], [0.395, 0.1, 0.605, 0.93], [0.71, 0.1, 0.92, 0.93]], cortina: [[0.02, 0.03, 0.49, 0.97], [0.51, 0.03, 0.98, 0.97]],
};
export function gerarPredio(C, o) {
  const { x, z, nx, nz, bx = 4.6, bz = 4.6, fh = 3.3, andares, estilo = 'residencial', leve = false, r = Math.random } = o, V = o.vaga, id = V ? V.id : C.predio(x, z, bx, bz, fh, nx, nz, andares), g = {}; if (V) C.vaga(V.id, V.cap, x, z, bx, bz, fh, nx, nz, andares); let conta = V ? V.id * V.cap : o.inicio ?? 0; const base = conta;
  const peca = (tipo, mat, f, i, k, cx, cy, cz, sx, sy, sz, hp, dens) => { C.peca(id, tipo, mat, f, i, k, cx, cy, cz, sx / 2, sy / 2, sz / 2, hp, dens); conta++; };
  const grupo = (nome, fn) => { if (V) { conta = base + V.grupos[nome]; C.vai(conta); } const a = conta; fn(); g[nome] = [a, conta - a]; }, W = nx * bx, D = nz * bz, st = 0.24, X = i => x + i * bx, Z = k => z + k * bz, jan = JANELAS[estilo] || JANELAS.residencial, ep = 0.24;
  const terreo = Math.min(4.2, fh * 1.2), Y = f => f * fh; void terreo;
  grupo('estrutura', () => {
    for (let f = 0; f < andares; f++) { const y = Y(f), lado = Math.max(0.42, 0.72 - f * 0.03);
      for (let k = 0; k <= nz; k++) for (let i = 0; i <= nx; i++) { const dx = i === 0 ? lado / 2 : i === nx ? -lado / 2 : 0, dz = k === 0 ? lado / 2 : k === nz ? -lado / 2 : 0; peca(T.PILAR, MAT.CONCRETO, f, i, k, X(i) + dx, y + (fh - st) / 2, Z(k) + dz, lado, fh - st, lado, 260 + (andares - f) * 12, 2400); }
      if (f < andares - 1) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) peca(T.LAJE, MAT.CONCRETO, f, i, k, X(i) + bx / 2, y + fh - st / 2, Z(k) + bz / 2, bx, st, bz, 170, 2500);
      if (!leve) { for (let k = 0; k <= nz; k++) for (let i = 0; i < nx; i++) peca(T.VIGA, MAT.CONCRETO, f, i, k, X(i) + bx / 2, y + fh - st - 0.19, Z(k) + (k === 0 ? 0.16 : k === nz ? -0.16 : 0), bx - lado, 0.38, 0.28, 190, 2400); }
      const nd = leve ? 1 : 2; for (let n = 0; n < nd; n++) { const i = 1 + Math.floor(r() * Math.max(1, nx - 1)), k = Math.floor(r() * nz); if (i < nx) peca(T.INTERNA, MAT.GESSO, f, i, k, X(i), y + (fh - st - 0.4) / 2, Z(k) + bz / 2, 0.14, fh - st - 0.4, bz - 0.9, 60, 1100); }
      if (nx > 1) { const i = Math.floor(r() * nx), k = 1 + Math.floor(r() * Math.max(1, nz - 1)); if (k < nz) peca(T.INTERNA, MAT.GESSO, f, i, k, X(i) + bx / 2, y + (fh - st - 0.4) / 2, Z(k) + 0.25, bx - 0.9, fh - st - 0.4, 0.14, 60, 1100); } } });
  const lados = fn => { for (let i = 0; i < nx; i++) { fn(i, 0, X(i) + bx / 2, z - ep / 2, 0, bx); fn(i, nz - 1, X(i) + bx / 2, z + D + ep / 2, 0, bx); } for (let k = 0; k < nz; k++) { fn(0, k, x - ep / 2, Z(k) + bz / 2, 1, bz); fn(nx - 1, k, x + W + ep / 2, Z(k) + bz / 2, 1, bz); } };
  // painéis de frente (eixo X) e de lado (eixo Z) em grupos separados: a geometria com o vão da janela é orientada
  for (const eixo of [0, 1]) grupo(eixo ? 'painelZ' : 'painelX', () => { for (let f = 0; f < andares; f++) lados((i, k, cx, cz, e, L) => { if (e !== eixo) return; const c = L + (e ? 0 : ep * 2 - 0.002); peca(T.PAREDE, MAT.FACHADA, f, i, k, cx, Y(f) + fh / 2, cz, e ? ep : c, fh, e ? c : ep, estilo === 'cortina' ? 60 : 110, estilo === 'cortina' ? 700 : 1500); }); });
  grupo('vidro', () => { for (let f = 0; f < andares; f++) lados((i, k, cx, cz, e, L) => { let a = 1, b = 1, c = 0, d = 0; for (const j of jan) { a = Math.min(a, j[0]); b = Math.min(b, j[1]); c = Math.max(c, j[2]); d = Math.max(d, j[3]); }
    const w = (c - a) * L, h = (d - b) * fh, dentro = 0.03; peca(T.VIDRO, MAT.VIDRO, f, i, k, cx + (e ? (cx < x ? dentro : -dentro) : ((a + c) / 2 - 0.5) * L), Y(f) + (b + d) / 2 * fh, cz + (e ? ((a + c) / 2 - 0.5) * L : (cz < z ? dentro : -dentro)), e ? 0.05 : w, h, e ? w : 0.05, 7, 300); }); });
  grupo('casca', () => { const f = andares - 1, y = Y(andares); for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) peca(T.LAJE, MAT.CONCRETO, f, i, k, X(i) + bx / 2, y - st / 2, Z(k) + bz / 2, bx, st, bz, 170, 2500);
    lados((i, k, cx, cz, e, L) => peca(T.PAREDE, MAT.FACHADA, f, i, k, cx, y + 0.45, cz, e ? ep * 1.25 : L + ep * 2, 0.9, e ? L : ep * 1.25, 90, 1500));
    if (nx > 1 && nz > 1) { const i = Math.floor(r() * (nx - 1)), k = Math.floor(r() * (nz - 1)); peca(T.PAREDE, MAT.FACHADA, f, i, k, X(i) + bx, y + 1.3, Z(k) + bz, bx * 0.8, 2.6, bz * 0.7, 120, 500); peca(T.PAREDE, MAT.CONCRETO, f, nx - 1, nz - 1, x + W - bx * 0.55, y + 0.55, z + D - bz * 0.5, 1.7, 1.1, 1.2, 80, 300); } });
  if (V) { C.liga_vaga(V.id, V.cap); C.calibra_vaga(V.id); } return { id, inicio: base, fim: V ? base + V.cap : conta, grupos: g, x, z, W, D, H: andares * fh, fh, bx, bz, nx, nz, andares, estilo, n: V ? V.cap : conta - base };
}

/** divide a memória de uma vaga pelos grupos de peças, para o maior prédio permitido */
export function capacidade({ nx, nz, andares, leve }) { const g = {}, p = (nx + 1) * (nz + 1), l = nx * nz; let c = 0; const add = (k, n) => { g[k] = c; c += n; }; add('estrutura', andares * (p + l + (leve ? 0 : (nz + 1) * nx) + (leve ? 2 : 3))); add('painelX', andares * nx * 2); add('painelZ', andares * nz * 2); add('vidro', andares * (nx + nz) * 2); add('casca', l + (nx + nz) * 2 + 2); return { cap: c, grupos: g, tam: Object.fromEntries(Object.keys(g).map((k, i, a) => [k, (i + 1 < a.length ? g[a[i + 1]] : c) - g[k]])) }; }
