/*! Nexo · corpo humano realista: malha, morphs e pesos do MakeHuman (CC0) compactados em vendor/makehuman (gerados por ferramentas/makehuman.mjs).
 *  O Character usa isto sozinho; quem cria o jogo só descreve a pessoa:
 *
 *    { "type": "character", "params": { "sex": "f", "age": 34, "height": 1.68, "build": -0.2, "muscle": 0.1, "skin": "tan", "seed": 12,
 *        "etnia": "asiatica", "rosto": { "narizLargura": -0.4, "labioInferior": 0.6, "queixoLargura": 0.3 } } }
 *
 *  sex 'm'|'f' (ou genero 0…1) · age 5…90 · build −1 magro…1 gordo · muscle −1…1 · bust 0…1 · etnia 'africana'|'asiatica'|'caucasiana'|{ africana: 0.5, asiatica: 0.5 }
 *  (sem etnia: segue o tom de pele) · seed = outro rosto · variacao 0…1 (quanto o seed muda o rosto, padrão 0.5) · rosto: traços de −1 a 1 (TRACOS lista todos)
 *  modelo: 'simples' volta ao corpo procedural antigo. */
import { THREE, clamp, clamp01, lerp, smoothstep as ss, rng } from './core.js';

let D = null, carga = null;
export const humanoPronto = () => !!D;
/** nomes dos traços do rosto/corpo aceitos em params.rosto (−1…1) */
export const tracosHumanos = () => D ? Object.keys(D.tracos) : [];
export function carregarHumano(base = new URL('./vendor/makehuman/', import.meta.url).href) {
  return carga ||= (async () => {
    const [h, b] = await Promise.all([fetch(base + 'humano.json').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }), fetch(base + 'humano.bin').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })]);
    const v = (T, [p, n]) => new T(b, p, n), q = x => x && { e: x.e, a: v(Int16Array, x.b), i: x.i && v(Uint16Array, x.i) };
    D = { ...h, base: q(h.base), comp: h.comp.map(q), tracos: Object.fromEntries(Object.entries(h.tracos).map(([k, l]) => [k, l.map(q)])), si: v(Uint8Array, h.bloco.si), sw: v(Uint8Array, h.bloco.sw), uv: v(Uint16Array, h.bloco.uv), labio: v(Uint8Array, h.bloco.mLabio), boch: v(Uint8Array, h.bloco.mBoch), orelha: v(Uint8Array, h.bloco.mOrelha), olheira: v(Uint8Array, h.bloco.mOlheira),
      partes: Object.fromEntries(Object.entries(h.partes).map(([k, p]) => { const c = v(Uint32Array, p.canto), u = v(Uint16Array, p.cantoUV), m = new Map(); c.forEach((x, i) => m.set(x, i)); return [k, { tri: v(Uint16Array, p.tri), leve: p.leve ? v(Uint16Array, p.leve) : null, canto: m, cantoUV: u }]; })) };
    return true;
  })().catch(e => { console.warn('[Nexo] corpo do MakeHuman indisponível (' + e.message + '): usando o corpo simples.'); return false; });
}

export const PAIS = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', jaw: 'head', palpS_L: 'head', palpS_R: 'head', palpI_L: 'head', palpI_R: 'head' };
for (const s of ['_L', '_R']) Object.assign(PAIS, { ['clavicle' + s]: 'chest', ['upperArm' + s]: 'clavicle' + s, ['forearm' + s]: 'upperArm' + s, ['hand' + s]: 'forearm' + s, ['dedos' + s]: 'hand' + s, ['dedosB' + s]: 'dedos' + s, ['polegar' + s]: 'hand' + s, ['thigh' + s]: 'hips', ['shin' + s]: 'thigh' + s, ['foot' + s]: 'shin' + s });
const ETNIA = { pale: [0, 0.05, 0.95], light: [0, 0.1, 0.9], fair: [0.05, 0.15, 0.8], medium: [0.25, 0.25, 0.5], tan: [0.3, 0.35, 0.35], brown: [0.6, 0.15, 0.25], dark: [0.85, 0.05, 0.1], deep: [0.95, 0, 0.05] };
export const alturaPadrao = (f, idade) => idade >= 17 ? (f ? 1.65 : 1.77) : lerp(1.08, f ? 1.62 : 1.72, clamp01((idade - 5) / 12));

function macro(o, f) {
  const c = new Float64Array(D.comp.length), idade = o.age ?? 28, g = o.genero ?? (f ? 1 : 0), I = idade <= 10 ? [1, 0, 0] : idade < 24 ? [(24 - idade) / 14, (idade - 10) / 14, 0] : [0, 1 - clamp01((idade - 24) / 61), clamp01((idade - 24) / 61)];
  let e = o.etnia; if (typeof e === 'string') e = { [e]: 1 }; e = e ? [e.africana || 0, e.asiatica || 0, e.caucasiana || 0] : ETNIA[o.skin] || ETNIA.medium; const es = e[0] + e[1] + e[2] || 1;
  const tri = v => { v = clamp(v, -1, 1); return v < 0 ? [-v, 1 + v, 0] : [0, 1 - v, v]; }, m = tri(o.muscle ?? 0), w = tri(o.build ?? 0), soma = (nome, k) => { if (k < 1e-4) return; const x = D.macros[nome]; for (let i = 0; i < c.length; i++) c[i] += x[i] * k; };
  for (const [s, kg] of [['female', g], ['male', 1 - g]]) for (const [j, i] of ['child', 'young', 'old'].entries()) { const k = kg * I[j]; if (k < 1e-4) continue; ['african', 'asian', 'caucasian'].forEach((n, q) => soma(`${n}-${s}-${i}`, k * e[q] / es)); ['min', 'average', 'max'].forEach((a, x) => ['min', 'average', 'max'].forEach((b, y) => soma(`universal-${s}-${i}-${a}muscle-${b}weight`, k * m[x] * w[y]))); }
  return c;
}
/** traços: variação sorteada pelo seed + o que foi pedido em o.rosto */
function tracos(o, f) {
  const r = rng((o.seed ?? 7) * 31 + 11), k = 0.75 * (o.variacao ?? 0.5), T = {}, jovem = (o.age ?? 28) < 14 ? 0.4 : 1;
  for (const n of Object.keys(D.tracos)) { const z = clamp(r.gauss(), -2, 2); T[n] = /^(busto|orelhasPontudas|papada|rugas|rosto|queixoCovinha|olheiras|pescoco)/.test(n) ? 0 : z * k * jovem * (/^(olhos|sobrancelha)/.test(n) ? 0.55 : 1); }
  const formas = ['rostoOval', 'rostoRedondo', 'rostoQuadrado', 'rostoTriangulo', 'rostoLosango']; T[formas[Math.floor(r() * formas.length)]] = (o.variacao ?? 0.5) * r() * 1.2; if (f) T.busto = ((o.bust ?? 0.5) - 0.5) * 2;
  for (const [n, v] of Object.entries(o.rosto || {})) { if (n in D.tracos) T[n] = clamp(+v, -1.5, 1.5); else console.warn(`[Nexo] traço desconhecido em rosto: "${n}". Use: ${Object.keys(D.tracos).join(', ')}`); }
  return T;
}

const CACHE = new Map();
/** gera a pessoa: { J, ossos, geo, leve(), cabeca, olho, S, WY, hw, hh, hd, hc }. Parâmetros iguais devolvem a mesma malha (multidões). */
export function gerarHumano(o, visual) {
  const f = o.sex === 'f' || o.sex === 'female', of = visual.roupa, chave = JSON.stringify([f, o.genero, o.age, o.height, o.build, o.muscle, o.bust, o.etnia, o.skin, o.seed, o.variacao, o.rosto, o.detail === 'low', of.shirtStyle, of.pantsStyle, of.dress, of.shoes === false || of.shoes === 'none', of.skirtLength, visual.tons]);
  const c = CACHE.get(chave); if (c) { CACHE.delete(chave); CACHE.set(chave, c); return c; }
  const N = D.nTotal, P = new Float32Array(N * 3), { a: B, e: be } = D.base; for (let i = 0; i < P.length; i++) P[i] = B[i] * be;
  macro(o, f).forEach((k, q) => { if (Math.abs(k) < 1e-5) return; const { a, e } = D.comp[q], s = k * e; for (let i = 0; i < P.length; i++) P[i] += a[i] * s; });
  for (const [n, v] of Object.entries(tracos(o, f))) { const t = D.tracos[n][v < 0 ? 0 : 1]; if (!t || !v) continue; const s = Math.abs(v) * t.e, { i: id, a } = t; for (let i = 0; i < id.length; i++) { const j = id[i] * 3; P[j] += a[i * 3] * s; P[j + 1] += a[i * 3 + 1] * s; P[j + 2] += a[i * 3 + 2] * s; } }
  const R = posar(P, o, f); R.f = f; R.chave = chave; Object.assign(R, cabeca(R));
  R.geo = vestir(R, of, visual.tons, o.detail === 'low'); let lv = null; R.leve = () => lv ||= o.detail === 'low' ? R.geo : vestir(R, of, visual.tons, true);
  CACHE.set(chave, R); if (CACHE.size > 32) CACHE.delete(CACHE.keys().next().value); return R;
}

/** da pose A do MakeHuman (braços abertos) para o repouso da Nexo (braços e pernas retos), em metros, pés em y = 0 */
function posar(P, o, f) {
  const nV = D.nVert, OS = D.ossos, j = {}, V3 = THREE.Vector3; D.juntas.forEach((n, i) => { const k = (nV + i) * 3; j[n] = new V3(P[k], P[k + 1], P[k + 2]); }); for (const s of ['_L', '_R']) j['palpS' + s] = j['palpI' + s] = j['olho' + s];
  const Q = {}, dir = (a, b) => j[b].clone().sub(j[a]).normalize(), gira = (a, b, alvo) => new THREE.Quaternion().setFromUnitVectors(dir(a, b), alvo.normalize()), torce = {};
  for (const [s, x] of [['_L', 1], ['_R', -1]]) {
    const gordo = Math.max(0, o.build ?? 0) * 0.07; Q['upperArm' + s] = gira('upperArm' + s, 'forearm' + s, new V3(x * (0.17 + gordo), -1, -0.05)); const af = new V3(x * 0.07, -1, 0.09).normalize(), q = gira('forearm' + s, 'hand' + s, af.clone()); Q['forearm' + s] = q;
    // torce o antebraço para o polegar apontar para a frente
    const p = j['polegar' + s].clone().sub(j['hand' + s]).applyQuaternion(q); p.addScaledVector(af, -p.dot(af)).normalize(); const alvo = new V3(-x * 0.45, 0, 1); alvo.addScaledVector(af, -alvo.dot(af)).normalize(); const ang = Math.atan2(new V3().crossVectors(p, alvo).dot(af), p.dot(alvo)); torce['forearm' + s] = { eixo: af, ang };
    const qh = new THREE.Quaternion().setFromAxisAngle(af, ang).multiply(q), d = j['dedos' + s].clone().sub(j['hand' + s]).normalize().applyQuaternion(qh); qh.premultiply(new THREE.Quaternion().setFromUnitVectors(d, new V3(-x * 0.02, -1, 0.1).normalize())); for (const n of ['hand', 'dedos', 'dedosB', 'polegar']) Q[n + s] = qh;
    Q['thigh' + s] = gira('thigh' + s, 'shin' + s, new V3(x * 0.035, -1, 0.02)); Q['shin' + s] = gira('shin' + s, 'foot' + s, new V3(x * 0.012, -1, -0.045)); const t = j['ponta' + s].clone().sub(j['foot' + s]); Q['foot' + s] = new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), x * 0.14 - Math.atan2(t.x, t.z));
  }
  const I = new THREE.Quaternion(), J = {}; const lugar = n => { if (J[n]) return J[n]; const p = PAIS[n]; if (!p) return (J[n] = j[n].clone()); const b = lugar(p); return (J[n] = j[n].clone().sub(j[p]).applyQuaternion(Q[p] || I).add(b)); }; for (const n of OS) lugar(n);
  const M = OS.map(n => { const q = Q[n] || I, m = new THREE.Matrix4().makeRotationFromQuaternion(q), t = J[n].clone().sub(j[n].clone().applyMatrix4(m)); m.setPosition(t); return m.elements; }), X = new Float32Array(nV * 3), { si, sw } = D;
  const FA = ['_L', '_R'].map(s => ({ i: OS.indexOf('forearm' + s), a: J['forearm' + s], d: J['hand' + s].clone().sub(J['forearm' + s]), ...torce['forearm' + s] })), v = new V3(), v2 = new V3();
  for (let i = 0; i < nV; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let ox = 0, oy = 0, oz = 0;
    for (let k = 0; k < 4; k++) { const w = sw[i * 4 + k] / 255; if (!w) break; const b = si[i * 4 + k], e = M[b]; let px = e[0] * x + e[4] * y + e[8] * z + e[12], py = e[1] * x + e[5] * y + e[9] * z + e[13], pz = e[2] * x + e[6] * y + e[10] * z + e[14];
      const F = b === FA[0].i ? FA[0] : b === FA[1].i ? FA[1] : null; if (F) { v.set(px, py, pz).sub(F.a); const t = clamp01(v.dot(F.d) / F.d.lengthSq()); v.applyAxisAngle(F.eixo, F.ang * t).add(F.a); px = v.x; py = v.y; pz = v.z; } ox += px * w; oy += py * w; oz += pz * w; }
    X[i * 3] = ox; X[i * 3 + 1] = oy; X[i * 3 + 2] = oz; }
  let y0 = 1e9, y1 = -1e9; const T = D.partes.corpo.tri; for (let i = 0; i < T.length; i++) { const y = X[T[i] * 3 + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const H = o.height ?? alturaPadrao(f, o.age ?? 28), esc = H / (y1 - y0); for (let i = 0; i < nV; i++) { X[i * 3] *= esc; X[i * 3 + 1] = (X[i * 3 + 1] - y0) * esc; X[i * 3 + 2] *= esc; }
  for (const n of OS) { J[n].y -= y0; J[n].multiplyScalar(esc); } for (const s of ['_L', '_R']) J['toe' + s] = J['foot' + s].clone().add(new V3(0, -0.03 * H, 0.09 * H)); J.top = new V3(0, H, 0); J.H = H; void v2; return { X, J, H, ossos: OS, esc };
}
/** peso total de um conjunto de ossos em cada vértice */
function peso(nomes) { const s = new Set(nomes.map(n => D.ossos.indexOf(n))), w = new Float32Array(D.nVert); for (let i = 0; i < w.length; i++) for (let k = 0; k < 4; k++) if (s.has(D.si[i * 4 + k])) w[i] += D.sw[i * 4 + k] / 255; return w; }
let PESOS = null; const pesos = () => PESOS ||= { cab: peso(['head', 'jaw', 'palpS_L', 'palpS_R', 'palpI_L', 'palpI_R']), palp: peso(['palpS_L', 'palpS_R']), bE: peso(['upperArm_L', 'forearm_L', 'hand_L', 'dedos_L', 'dedosB_L', 'polegar_L']), bD: peso(['upperArm_R', 'forearm_R', 'hand_R', 'dedos_R', 'dedosB_R', 'polegar_R']), aE: peso(['forearm_L', 'hand_L', 'dedos_L', 'dedosB_L', 'polegar_L']), aD: peso(['forearm_R', 'hand_R', 'dedos_R', 'dedosB_R', 'polegar_R']) };

/** espaço da cabeça (−1…1 em cada eixo) compatível com o do corpo simples: cabelo, barba, óculos e chapéus servem nos dois */
function cabeca(R) {
  const { X, J } = R, W = pesos(), T = D.partes.corpo.tri, na = new Uint8Array(D.nVert); for (let i = 0; i < T.length; i++) if (W.cab[T[i]] > 0.6) na[T[i]] = 1;
  let x1 = 0, y0 = 1e9, y1 = -1e9, zb = 1e9, zf = -1e9, ly = 0, lz = 0, ln = 0, raio = 1e9; const eL = J.palpS_L; for (let i = 0; i < na.length; i++) { if (!na[i]) continue; const x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2]; if (D.labio[i] > 120) { ly += y; lz += z; ln++; } if (D.orelha[i] > 20) continue; if (y > eL.y) x1 = Math.max(x1, Math.abs(x)); y1 = Math.max(y1, y); zb = Math.min(zb, z); if (Math.abs(x) < 0.012 && y > eL.y + 0.015 && y < eL.y + 0.05) zf = Math.max(zf, z); if (z > eL.z && Math.abs(x) < 0.02) y0 = Math.min(y0, y); if (W.palp[i] > 0.4) raio = Math.min(raio, Math.hypot(Math.abs(x) - eL.x, y - eL.y, z - eL.z)); }
  const hw = x1 / 0.98, hh = (y1 - y0) / 2 / 1.02, hd = (zf - zb) / 2 / 1.02, hc = new THREE.Vector3(0, (y0 + y1) / 2, (zf + zb) / 2), n = y => (y - hc.y) / hh, ye = n(eL.y), ym = n(ly / ln);
  const A = [[-1.4, -1.4], [-1, -1], [ym, -0.588], [ye, 0.08], [1, 1], [1.6, 1.6]], pl = (a, b) => v => { let i = 1; while (i < A.length - 1 && A[i][a] < v) i++; const p = A[i - 1], q = A[i]; return p[b] + (q[b] - p[b]) * (v - p[a]) / (q[a] - p[a]); }, WY = pl(0, 1), IY = pl(1, 0);
  const NV = normais(X, T), pos = [], nor = [], id = [], mapa = new Map(); for (let t = 0; t < T.length; t += 3) { const q = [T[t], T[t + 1], T[t + 2]]; if (q.some(i => !na[i] || (D.orelha[i] > 60 && WY(n(X[i * 3 + 1])) < 0.19) || W.palp[i] > 0.75)) continue; for (const i of q) { let k = mapa.get(i); if (k === undefined) { k = pos.length / 3; mapa.set(i, k); pos.push(X[i * 3] / hw, n(X[i * 3 + 1]), (X[i * 3 + 2] - hc.z) / hd); nor.push(NV[i * 3], NV[i * 3 + 1], NV[i * 3 + 2]); } id.push(k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.length / 3 * 2, 2)); g.setIndex(id);
  return { NV, cabeca: g, hw, hh, hd, hc, WY, S: (x, y, z) => new THREE.Vector3(x * hw, IY(y) * hh, z * hd), raioOlho: clamp(raio * 0.985, 0.008 * R.H / 1.7, 0.02), bocaY: ly / ln, bocaZ: lz / ln };
}
function normais(X, T) { const N = new Float32Array(X.length); for (let t = 0; t < T.length; t += 3) { const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const i of [a, b, c]) { N[i] += nx; N[i + 1] += ny; N[i + 2] += nz; } } for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; }

/** monta a malha final: pele visível + roupas recortadas da malha justa do MakeHuman. Materiais: 0 pele, 1 camisa, 2 calça/saia, 3 sapato, 4 sola */
function vestir(R, of, tons, leve) {
  const { X, J, H } = R, W = pesos(), nV = D.nVert, vestido = !!of.dress, saia = of.pantsStyle === 'skirt' || vestido, calcado = of.shoes !== false && of.shoes !== 'none', cam = of.shirtStyle, semCamisa = cam === 'none' && !vestido;
  const cint = J.hips.y + 0.052 * H, manga = cam === 'long' ? 0.97 : cam === 'tank' ? -1 : 0.36, perna = of.pantsStyle === 'shorts' ? 0.4 : saia ? -1 : of.pantsStyle === 'none' ? -2 : 0.99, sola = calcado ? 0.014 * H : 0;
  // campos em metros: ≥ 0 = coberto pela peça
  const fC = new Float32Array(nV).fill(-1), fP = new Float32Array(nV).fill(-1), fS = new Float32Array(nV).fill(-1), braco = (i, s, w, a) => { const el = J['forearm' + s], p = a[i] > w[i] * 0.5 ? [el, J['hand' + s], 0.5] : [J['upperArm' + s], el, 0], d = p[1].clone().sub(p[0]), t = ((X[i * 3] - p[0].x) * d.x + (X[i * 3 + 1] - p[0].y) * d.y + (X[i * 3 + 2] - p[0].z) * d.z) / d.lengthSq(); return p[2] + 0.5 * clamp(t, 0, 1.3); };
  const yq = J.thigh_L.y, yj = J.shin_L.y, yt = J.foot_L.y, gola = J.neck.y + 0.004 * H, cano = yt + 0.012 * H;
  for (let i = 0; i < nV; i++) { const y = X[i * 3 + 1], z = X[i * 3 + 2], wb = Math.max(W.bE[i], W.bD[i]);
    const t = wb > 0.15 ? (W.bE[i] > W.bD[i] ? braco(i, '_L', W.bE, W.aE) : braco(i, '_R', W.bD, W.aD)) : 0, tronco = wb < 0.6;
    if (!semCamisa) { const m = manga < 0 ? (0.45 - wb) * 0.08 : wb > 0.15 ? (manga - t) * 0.6 * H * 0.5 : 0.1; fC[i] = Math.min(m, gola - y - (z - J.neck.z) * 0.42, tronco ? y - (cint - 0.05 * H) : 1); }
    if (tronco && perna > -2) { const tp = y > yj ? 0.5 * (yq - y) / (yq - yj) : 0.5 + 0.5 * (yj - y) / (yj - yt); fP[i] = Math.min(cint - y, perna < 0 ? y - (yq - 0.055 * H) : (perna - tp) * 0.5 * H); }
    if (calcado && tronco) fS[i] = cano - y; }
  const pos = [], nor = [], uv = [], cor = [], si = [], sw = [], grupos = [[], [], [], [], []];
  const poe = (v, p, n, u, c) => { const k = pos.length / 3; pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); uv.push(u[0], u[1]); cor.push(c[0], c[1], c[2]); for (let q = 0; q < 4; q++) { si.push(v[0][q]); sw.push(v[1][q]); } return k; };
  const pv = i => [[D.si[i * 4], D.si[i * 4 + 1], D.si[i * 4 + 2], D.si[i * 4 + 3]], [D.sw[i * 4] / 255, D.sw[i * 4 + 1] / 255, D.sw[i * 4 + 2] / 255, D.sw[i * 4 + 3] / 255]];
  const mistura = (a, b, t) => { const m = new Map(); for (const [v, k] of [[a, 1 - t], [b, t]]) for (let q = 0; q < 4; q++) if (v[1][q]) m.set(v[0][q], (m.get(v[0][q]) || 0) + v[1][q] * k); const l = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), s = l.reduce((x, y) => x + y[1], 0) || 1; while (l.length < 4) l.push([0, 0]); return [l.map(x => x[0]), l.map(x => x[1] / s)]; };
  const L3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  /** acrescenta uma peça: campo = recorte (null = tudo); infla(i) = folga em metros; mat(i, y) */
  const peca = (nome, mat, { campo = null, NN, infla = () => 0, fora = null, tinta = null, uvK = 2.2, ajuste = null, corte2 = null }) => {
    const p = D.partes[nome], T = leve && p.leve ? p.leve : p.tri, cant = T === p.tri ? p.canto : null, mapa = new Map(), G = grupos[mat], arest = new Map();
    const vert = (i, c) => { const cu = cant ? cant.get(c) : undefined, k = cu === undefined ? i : nV + cu; let q = mapa.get(k); if (q) return q; const e = infla(i), P = [X[i * 3] + NN[i * 3] * e, X[i * 3 + 1] + NN[i * 3 + 1] * e, X[i * 3 + 2] + NN[i * 3 + 2] * e]; if (ajuste) ajuste(P, i); const U = cu === undefined ? [D.uv[i * 2], D.uv[i * 2 + 1]] : [p.cantoUV[cu * 2], p.cantoUV[cu * 2 + 1]];
      q = { i, k, P, N: [NN[i * 3], NN[i * 3 + 1], NN[i * 3 + 2]], U: [U[0] / 65535 * uvK, U[1] / 65535 * uvK], C: tinta ? tinta(i) : [1, 1, 1], W: pv(i), id: -1 }; mapa.set(k, q); return q; };
    const usa = q => q.id >= 0 ? q.id : (q.id = poe(q.W, q.P, q.N, q.U, q.C)), corta = (a, b, fa, fb) => { const c = a.k < b.k ? a.k + '_' + b.k : b.k + '_' + a.k; let k = arest.get(c); if (k === undefined) { const t = fa / (fa - fb); k = poe(mistura(a.W, b.W, t), L3(a.P, b.P, t), L3(a.N, b.N, t), [lerp(a.U[0], b.U[0], t), lerp(a.U[1], b.U[1], t)], L3(a.C, b.C, t)); arest.set(c, k); } return k; };
    for (let t = 0; t < T.length; t += 3) { const I = [T[t], T[t + 1], T[t + 2]]; if (fora && fora(I)) continue; const q = [vert(I[0], t), vert(I[1], t + 1), vert(I[2], t + 2)], g = corte2 ? grupos[corte2(q)] : G; if (!campo) { g.push(usa(q[0]), usa(q[1]), usa(q[2])); continue; }
      const fv = [campo[I[0]], campo[I[1]], campo[I[2]]]; if (fv[0] < 0 && fv[1] < 0 && fv[2] < 0) continue; if (fv[0] >= 0 && fv[1] >= 0 && fv[2] >= 0) { g.push(usa(q[0]), usa(q[1]), usa(q[2])); continue; }
      const pol = []; for (let a = 0; a < 3; a++) { const b = (a + 1) % 3; if (fv[a] >= 0) pol.push(usa(q[a])); if ((fv[a] >= 0) !== (fv[b] >= 0)) pol.push(corta(q[a], q[b], fv[a], fv[b])); } for (let a = 1; a + 1 < pol.length; a++) g.push(pol[0], pol[a], pol[a + 1]); }
  };
  const mg = 0.016 * H / 1.7, coberto = i => Math.max(fC[i], fP[i], fS[i]) > mg, tinta = i => { const l = ss(0.2, 0.85, D.labio[i] / 255), b = D.boch[i] / 255, o = D.olheira[i] / 255, c = [0, 1, 2].map(k => lerp(lerp(lerp(1, tons.cheek[k], b * 0.4), tons.socket[k], o * 0.4), tons.lip[k], l)); return c; };
  peca('corpo', 0, { NN: R.NV, tinta, fora: I => coberto(I[0]) && coberto(I[1]) && coberto(I[2]) });
  if (!leve) { const NT = normais(X, D.partes.dentes.tri); peca('dentes', 0, { NN: NT, tinta: () => tons.dente }); }
  const NM = R.NM ||= normais(X, D.partes.malha.tri), folga = 0.0035 * H / 1.7;
  if (!saia && perna > 0) peca('malha', 2, { campo: fP, NN: NM, infla: i => folga * (1.2 + 2.6 * ss(yq, yj, X[i * 3 + 1])) });
  if (saia && perna > -2) { const comp = lerp(yq, yt, clamp(of.skirtLength ?? (vestido ? 0.5 : 0.42), 0.12, 0.95)), fK = new Float32Array(nV).fill(-1), K = D.partes.saia.tri; for (let i = 0; i < K.length; i++) { const y = X[K[i] * 3 + 1]; fK[K[i]] = Math.min(cint + 0.012 * H - y, y - comp); } peca('saia', vestido ? 1 : 2, { campo: fK, NN: normais(X, K), infla: () => folga * 0.8 }); peca('malha', vestido ? 1 : 2, { campo: fP, NN: NM, infla: () => folga * 0.3 }); }
  if (!semCamisa) peca('malha', 1, { campo: fC, NN: NM, infla: i => folga * (1.6 + 2.6 * ss(J.chest.y + 0.06 * H, cint, X[i * 3 + 1])) });
  // sapato: malha do pé inflada; a sola fica plana no chão (o corpo sobe a altura da sola)
  if (calcado) peca('malha', 3, { campo: fS, NN: NM, infla: () => folga * 1.4, ajuste: P => { if (P[1] < 0.02 * H) P[1] = lerp(-sola, P[1], ss(0.002 * H, 0.02 * H, P[1])); }, corte2: q => (q[0].P[1] + q[1].P[1] + q[2].P[1]) / 3 < 0.001 * H ? 4 : 3 });
  const g = new THREE.BufferGeometry(), all = new Uint32Array(grupos.reduce((s, a) => s + a.length, 0)); let ini = 0; grupos.forEach((a, m) => { if (!a.length) return; all.set(a, ini); g.addGroup(ini, a.length, m); ini += a.length; });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(new THREE.BufferAttribute(all, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, H / 2, 0), H * 0.95); g.boundingBox = new THREE.Box3(new THREE.Vector3(-0.35 * H, 0, -0.25 * H), new THREE.Vector3(0.35 * H, H, 0.25 * H)); R.sola = sola; return g;
}
