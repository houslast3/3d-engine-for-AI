// Teste do núcleo sem navegador: node modulos/demolicao/testar.mjs
import fs from 'node:fs'; import { gerarPredio } from '../../nexo/planta.js';
const { instance } = await WebAssembly.instantiate(fs.readFileSync(new URL('../../nexo/vendor/demolicao.wasm', import.meta.url)), {}), C = instance.exports, mem = C.memory;
let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
function monta(andares, md = 1400, qtd = 1) { C.zera(md); const l = []; let ini = 0; for (let i = 0; i < qtd; i++) { const p = gerarPredio(C, { x: i * 40, z: 0, nx: 4, nz: 3, andares, inicio: ini, r }); ini = p.fim; l.push(p); } C.liga(); C.calibra(); return l; }
function roda(seg, a) { let pior = 0, soma = 0, n = Math.round(seg * 60), nan = 0; const tipos = {}; for (let i = 0; i < n; i++) { const t = performance.now(); C.passo(1 / 60); const d = performance.now() - t; pior = Math.max(pior, d); soma += d; const q = C.n_eventos(), e = new Float32Array(mem.buffer, C.p_eventos(), q * 8); for (let k = 0; k < q; k++) tipos[e[k * 8]] = (tipos[e[k * 8]] || 0) + 1; }
  const m = new Float32Array(mem.buffer, C.p_corpos(), C.n_corpos() * 16); let alto = 0, baixo = 0; for (let i = 0; i < m.length; i += 16) { if (!Number.isFinite(m[i + 13])) nan++; if (m[i]) { alto = Math.max(alto, m[i + 13]); baixo = Math.min(baixo, m[i + 13]); } } const e = new Int32Array(mem.buffer, C.p_est(), 4);
  console.log(`   ${a}: vivas ${(C.vivas(0) * 100).toFixed(0)}% · entulho ${C.n_corpos()} (acordados ${e[0]}) · blocos ${e[2]} · alt ${baixo.toFixed(1)}..${alto.toFixed(1)} · média ${(soma / n).toFixed(2)} ms, pior ${pior.toFixed(1)} ms · eventos ${JSON.stringify(tipos)}`); ok(!nan, 'sem NaN'); return tipos; }
let [p] = monta(9); console.log('peças', p.n, JSON.stringify(p.grupos)); C.passo(0.016); roda(3, 'parado'); ok(C.vivas(0) === 1, 'prédio intacto não cai sozinho');
C.explode(0, 12, 6, 5, 420, 12); roda(8, 'míssil na fachada'); ok(C.vivas(0) > 0.6, 'um míssil na fachada abre um buraco, mas o prédio fica de pé');
[p] = monta(9); for (const x of [0, 9, 18]) C.explode(x, 1.5, 0, 6.5, 900, 14); roda(4, 'base destruída 4 s'); roda(6, 'base 10 s'); ok(C.vivas(0) < 0.45, 'base destruída de um lado derruba o prédio');
[p] = monta(9); C.explode(9, 1, 7, 11, 1500, 20); roda(3, 'bomba no centro 3 s'); roda(9, 'bomba 12 s'); ok(C.vivas(0) < 0.3, 'bomba grande na base demole'); 
process.exit(falhas ? 1 : 0);
