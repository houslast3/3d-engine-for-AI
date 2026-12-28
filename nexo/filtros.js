/*! Nexo · FILTROS DE IMAGEM e LUTs: acabamento de foto por cima do jogo pronto, igual no PC e no celular. Desligado não custa nada.
 *    game.filtros.usar({ claridade: 0.4, textura: 0.3, estrutura: 0, drama: 0, lut: 'cinema', lutForca: 0.7 })   // 0 a 1 cada · { ligado: false } desliga
 *    game.filtros.preset('nitido')                                   // nitido estruturado drama cinema noir … (PRESETS) · game.filtros.proximo() troca para o seguinte
 *    game.filtros.registrarLut('meu', 'Meu visual', (r, g, b) => [r, g, b])        // conta própria (cores de tela, 0 a 1)
 *    await game.filtros.carregarLut('filme', 'Filme', 'luts/filme.cube')           // arquivo .cube de qualquer editor (Resolve, Photoshop, Lightroom)
 *    game.filtros.registrar('sepia', { nome: 'Sépia', no: ({ cor, k }) => mix(cor, vec3(luma(cor)), k) })   // efeito novo: já aparece nas Opções com ajuste de %
 *      no({ cor, luz, k, uv, media, tempo, TSL }) → cor nova. media(nivel) = cor média em volta (1 = 2 px … 5 = 32 px): serve para nitidez, brilho e contraste local
 *  Na cena: "filtros": { "ligado": true, "claridade": 0.3, "lut": "cinema", "lutForca": 0.6 }. O que o jogador mudar nas Opções fica guardado.
 *  Como funciona: a cena vai para um quadro com versões reduzidas (mipmaps) e UMA passada faz tudo; só entra no shader o que está acima de 0. */
import { THREE, TSL, clamp01, warn } from './core.js';

const mistura = (a, b, k) => a + (b - a) * k, suave = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b, curva = (x, k) => mistura(x, x * x * (3 - 2 * x), k);
/** tinge sombras e luzes: s e a = [r, g, b] somados nas partes escuras e claras */
const divide = (r, g, b, s, a, sat = 1, con = 0) => { const l = lum(r, g, b), e = (1 - l) ** 2, c = l * l; return [r, g, b].map((v, i) => curva(clamp01(l + (v - l) * sat + s[i] * e + a[i] * c), con)); };
export const LUTS = {
  nenhum: ['Nenhum', null],
  cinema: ['Cinema', (r, g, b) => divide(r, g, b, [-0.035, 0.02, 0.06], [0.07, 0.02, -0.06], 1.12, 0.35)],
  dourado: ['Dourado', (r, g, b) => divide(r, g, b, [0.03, 0.005, -0.02], [0.09, 0.045, -0.09], 1.08, 0.2)],
  frio: ['Frio', (r, g, b) => divide(r, g, b, [-0.03, 0.005, 0.06], [-0.05, 0.01, 0.06], 0.9, 0.25)],
  filme: ['Filme antigo', (r, g, b) => { const [x, y, z] = divide(r, g, b, [0.05, 0.03, 0.045], [0.03, 0.0, -0.07], 0.82, 0.1); return [0.045 + x * 0.9, 0.04 + y * 0.9, 0.06 + z * 0.82]; }],
  noir: ['Preto e branco', (r, g, b) => { const l = curva(clamp01(0.42 * r + 0.46 * g + 0.12 * b), 0.8); return [l, l, l]; }],
  sepia: ['Sépia', (r, g, b) => { const l = curva(lum(r, g, b), 0.3); return [clamp01(l * 1.1 + 0.03), clamp01(l * 0.93 + 0.015), l * 0.72]; }],
  prata: ['Prata (bleach)', (r, g, b) => { const l = lum(r, g, b), f = v => { const o = l < 0.5 ? 2 * v * l : 1 - 2 * (1 - v) * (1 - l); return clamp01(mistura(mistura(l, v, 0.55), o, 0.6)); }; return [f(r), f(g), f(b)]; }],
  neon: ['Neon', (r, g, b) => divide(r, g, b, [0.05, -0.03, 0.12], [0.06, -0.02, 0.06], 1.4, 0.45)],
  terror: ['Terror', (r, g, b) => { const [x, y, z] = divide(r, g, b, [-0.03, 0.015, 0.0], [-0.03, 0.03, -0.04], 0.55, 0.6); return [x * 0.92, y * 0.97, z * 0.88]; }],
  verao: ['Verão', (r, g, b) => divide(r, g, b, [0.0, 0.02, 0.04], [0.05, 0.03, -0.02], 1.32, 0.18)],
  pastel: ['Pastel', (r, g, b) => { const [x, y, z] = divide(r, g, b, [0.06, 0.05, 0.08], [0.01, 0.0, 0.01], 0.78, -0.25); return [0.07 + x * 0.9, 0.07 + y * 0.9, 0.09 + z * 0.88]; }]
};
/** efeitos com ajuste de %: a ordem aqui é a ordem em que são aplicados e mostrados nas Opções */
const EFEITOS = new Map();
export const PRESETS = {
  original: ['Original', { ligado: false }],
  nitido: ['Nítido', { claridade: 0.35, textura: 0.45 }], estruturado: ['Estruturado', { estrutura: 0.6, textura: 0.3 }], drama: ['Drama HDR', { drama: 0.7, claridade: 0.25 }],
  cinema: ['Cinema', { claridade: 0.25, lut: 'cinema', lutForca: 0.8 }], ouro: ['Fim de tarde', { claridade: 0.2, lut: 'dourado', lutForca: 0.85 }], noir: ['Noir', { claridade: 0.5, textura: 0.3, lut: 'noir', lutForca: 1 }], neon: ['Neon', { claridade: 0.3, lut: 'neon', lutForca: 0.8 }], terror: ['Terror', { estrutura: 0.4, lut: 'terror', lutForca: 0.9 }], antigo: ['Filme antigo', { lut: 'filme', lutForca: 1 }]
};
{ const { float, vec3, dot, max } = TSL, luma = c => dot(c, vec3(0.3, 0.59, 0.11)), aplica = (cor, luz, d) => cor.mul(max(luz.add(d), 0).add(0.02).div(luz.add(0.02)).clamp(0.25, 2.6)).clamp(0, 1), macio = (d, lim) => d.div(d.abs().div(lim).add(1)); // macio: detalhe forte não vira halo branco
  EFEITOS.set('claridade', { nome: 'Claridade', dica: 'contraste nos tons médios: superfícies e volumes saltam', no: ({ cor, luz, k, media }) => aplica(cor, luz, macio(luz.sub(luma(media(4.4))), 0.34).mul(k).mul(1.5).mul(luz.mul(luz.oneMinus()).mul(3).add(0.25))) });
  EFEITOS.set('textura', { nome: 'Textura', dica: 'só o detalhe fino: tijolo, folha, asfalto', no: ({ cor, luz, k, media }) => aplica(cor, luz, macio(luz.sub(luma(media(1.1))), 0.1).mul(k).mul(3)) });
  EFEITOS.set('estrutura', { nome: 'Estrutura', dica: 'aspecto duro e definido', no: ({ cor, luz, k, media }) => aplica(cor, luz, macio(luz.sub(luma(media(2.7))), 0.2).mul(k).mul(2.4)) });
  EFEITOS.set('drama', { nome: 'Drama (HDR)', dica: 'abre as sombras, segura as luzes e endurece tudo', no: ({ cor, luz, k, media }) => { const b = luma(media(5.2)), d = macio(luz.sub(b), 0.28).mul(1.7).add(float(0.46).sub(b).mul(0.62)); const c = aplica(cor, luz, d.mul(k)), l = luma(c); return TSL.mix(c, vec3(l), k.mul(0.22)); } });
}

/** lê um arquivo .cube (LUT 3D) → { n, d: Float32Array rgb } */
export function lerCube(txt) { let n = 0; const v = [], a = [0, 0, 0], b = [1, 1, 1]; for (const l of txt.split(/\r?\n/)) { const t = l.trim(); if (!t || t[0] === '#') continue; const p = t.split(/\s+/); if (p[0] === 'LUT_3D_SIZE') n = +p[1]; else if (p[0] === 'LUT_1D_SIZE') throw new Error('este .cube é 1D; exporte como LUT 3D'); else if (p[0] === 'DOMAIN_MIN') p.slice(1).forEach((x, i) => { a[i] = +x; }); else if (p[0] === 'DOMAIN_MAX') p.slice(1).forEach((x, i) => { b[i] = +x; }); else if (/^[-\d.]/.test(p[0]) && p.length >= 3) v.push(+p[0], +p[1], +p[2]); } if (!n || v.length !== n * n * n * 3) throw new Error(`.cube inválido (tamanho ${n}, ${v.length / 3} cores)`); void a; void b; return { n, d: Float32Array.from(v) }; }
const amostra = ({ n, d }) => (r, g, b) => { const x = clamp01(r) * (n - 1), y = clamp01(g) * (n - 1), z = clamp01(b) * (n - 1), X = Math.min(n - 2, x | 0), Y = Math.min(n - 2, y | 0), Z = Math.min(n - 2, z | 0), o = [0, 0, 0]; for (let q = 0; q < 8; q++) { const i = q & 1, j = q >> 1 & 1, k = q >> 2, w = (i ? x - X : 1 - x + X) * (j ? y - Y : 1 - y + Y) * (k ? z - Z : 1 - z + Z), e = ((Z + k) * n * n + (Y + j) * n + X + i) * 3; for (let c = 0; c < 3; c++) o[c] += d[e + c] * w; } return o; };
const N3 = 24, GUARDA = 'nexo:luts'; // toda LUT vira um cubo de 24³ (55 KB): leve para o celular e sem degrau visível

export class Filtros {
  constructor(game) {
    this.game = game; this.luts = LUTS; this.efeitos = EFEITOS; this.presets = PRESETS; this._tex = new Map(); this.u = {}; this.rt = null; this.quad = null; this._ch = ''; this.erro = false; const st = game.settings, d = game.spec.filtros || {};
    try { for (const [id, q] of Object.entries(JSON.parse(localStorage.getItem(GUARDA) || '{}'))) this._deBytes(id, q.nome, q.b); } catch (e) { }
    if (st.filtros === undefined) st.filtros = !!(d.ligado ?? Object.keys(d).length); for (const id of EFEITOS.keys()) st['f_' + id] ??= d[id] ?? 0; st.lut ??= d.lut || 'nenhum'; st.lutForca ??= d.lutForca ?? 0.8; this.atualiza();
  }
  _deBytes(id, nome, b64) { const s = atob(b64), n = N3; this.luts[id] = [nome, amostra({ n, d: Float32Array.from({ length: s.length }, (_, i) => s.charCodeAt(i) / 255) })]; this._tex.delete(id); }
  /** efeitos acima de zero, na ordem */
  _vivos() { const st = this.game.settings; return [...this.efeitos.keys()].filter(id => (st['f_' + id] || 0) > 0.005); }
  get ativo() { return this._liga && !this.erro; }
  atualiza() { const st = this.game.settings, l = this._vivos(), lut = this.luts[st.lut] && this.luts[st.lut][1] && st.lutForca > 0.005 ? st.lut : ''; for (const id of l) (this.u[id] ||= TSL.uniform(0)).value = st['f_' + id]; (this.u.lut ||= TSL.uniform(0)).value = st.lutForca || 0; this._liga = !!st.filtros && (l.length > 0 || !!lut); this._novo = l.join() + '|' + lut; return this; }
  usar(o = {}) { const st = this.game.settings; for (const [k, v] of Object.entries(o)) { if (k === 'ligado') st.filtros = !!v; else if (k === 'lut' || k === 'lutForca') st[k] = v; else if (this.efeitos.has(k)) st['f_' + k] = clamp01(v); else warn(`filtro "${k}" não existe; use: ${[...this.efeitos.keys()].join(', ')}, lut, lutForca, ligado`); } if (o.ligado === undefined) st.filtros = true; this.game._salvaSettings && this.game._salvaSettings(); return this.atualiza(); }
  /** aplica um pronto (zera o resto) → nome para mostrar */
  preset(id) { const P = this.presets[id]; if (!P) { warn(`preset "${id}" não existe; use: ${Object.keys(this.presets).join(', ')}`); return ''; } const z = Object.fromEntries([...this.efeitos.keys()].map(k => [k, 0])); this.atual = id; this.usar({ ...z, lut: 'nenhum', lutForca: 0.8, ligado: true, ...P[1] }); return P[0]; }
  proximo() { const l = Object.keys(this.presets), i = this.game.settings.filtros ? l.indexOf(this.atual) : 0; return this.preset(l[(i + 1) % l.length]); }
  registrar(id, { nome = id, dica = '', no, valor = 0 }) { this.efeitos.set(id, { nome, dica, no }); this.game.settings['f_' + id] ??= valor; this._ch = ''; return this.atualiza(); }
  registrarLut(id, nome, f) { this.luts[id] = [nome, f]; this._tex.delete(id); if (this.game.settings.lut === id) this._ch = ''; return this.atualiza(); }
  /** arquivo .cube (endereço, File ou texto). guardar: fica no aparelho para as próximas vezes */
  async carregarLut(id, nome, fonte, { guardar = false } = {}) { const txt = typeof fonte !== 'string' ? await fonte.text() : /LUT_3D_SIZE/.test(fonte) ? fonte : await fetch(fonte).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }), f = amostra(lerCube(txt)); this.registrarLut(id, nome, f); if (guardar) try { const g = JSON.parse(localStorage.getItem(GUARDA) || '{}'), b = this._bytes(f); let s = ''; for (let i = 0; i < b.length; i += 4) s += String.fromCharCode(b[i], b[i + 1], b[i + 2]); g[id] = { nome, b: btoa(s) }; const k = Object.keys(g); if (k.length > 8) delete g[k[0]]; localStorage.setItem(GUARDA, JSON.stringify(g)); } catch (e) { warn('LUT carregada, mas não coube no aparelho para a próxima vez'); } return this; }
  _bytes(f) { const n = N3, d = new Uint8Array(n * n * n * 4); for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const c = f(x / (n - 1), y / (n - 1), z / (n - 1)); for (let k = 0; k < 3; k++) d[i + k] = Math.round(clamp01(c[k]) * 255); d[i + 3] = 255; } return d; }
  textura(id) { let t = this._tex.get(id); if (!t) { t = new THREE.Data3DTexture(this._bytes(this.luts[id][1]), N3, N3, N3); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.NoColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true; this._tex.set(id, t); } return t; }
  _monta(direto, pos) {
    const { vec2, vec3, vec4, float, texture, texture3D, uv, mix, time, dot, Fn, renderOutput } = TSL, R = this.game.renderer, [lista, lut] = this._novo.split('|'), l = lista ? lista.split(',') : [], pronto = direto || pos, tam = R.getDrawingBufferSize(new THREE.Vector2());
    if (this.rt) this.rt.dispose(); const rt = this.rt = new THREE.RenderTarget(tam.x, tam.y, { type: pronto ? THREE.UnsignedByteType : THREE.HalfFloatType, samples: pos ? 0 : 4, depthBuffer: true, stencilBuffer: false, resolveDepthBuffer: false, resolveStencilBuffer: false, /* a profundidade não é usada depois: não copia */ generateMipmaps: l.length > 0, minFilter: l.length ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter }); rt.texture.colorSpace = THREE.NoColorSpace; rt.texture.name = 'filtros';
    const px = this._px = TSL.uniform(new THREE.Vector2(1 / tam.x, 1 / tam.y)), sai = c => pronto ? c : renderOutput(vec4(c, 1), R.toneMapping, R.outputColorSpace).rgb, m = new THREE.NodeMaterial(); m.name = 'filtros'; m.depthTest = m.depthWrite = false; m.toneMapped = false;
    m.fragmentNode = Fn(() => { const p = uv(), guardada = new Map(), media = niv => { if (!guardada.has(niv)) { /* 4 leituras cruzadas na versão reduzida: média redonda, sem quadradinhos */ const d = px.mul(2 ** niv * 0.8), t = (a, b) => sai(texture(rt.texture, p.add(vec2(a, b).mul(d)).clamp(0.001, 0.999)).level(niv).rgb); guardada.set(niv, (direto ? t(0.8, 0.45).add(t(-0.8, -0.45)).mul(0.5) : t(1, 0.4).add(t(-0.4, 1)).add(t(-1, -0.4)).add(t(0.4, -1)).mul(0.25)).toVar()); } return guardada.get(niv); };
      const cor = sai(texture(rt.texture, p).level(0).rgb).clamp(0, 1).toVar(); for (const id of l) cor.assign(this.efeitos.get(id).no({ cor, luz: dot(cor, vec3(0.3, 0.59, 0.11)).toVar(), k: this.u[id], uv: p, media, tempo: time, TSL }));
      if (lut) { const e = (N3 - 1) / N3, o = 0.5 / N3; cor.assign(mix(cor, texture3D(this.textura(lut), cor.clamp(0, 1).mul(e).add(o)).level(0).rgb, this.u.lut)); } return vec4(cor, float(1)); })();
    if (this.quad) this.quad.material.dispose(); else this.quad = new THREE.QuadMesh(m); this.quad.material = m; m.needsUpdate = true;
  }
  /** a engine chama: desenha() = quadro normal do jogo */
  render(desenha, pos) {
    const R = this.game.renderer, direto = !!this.game._direto, ch = this._novo + direto + !!pos; if (ch !== this._ch) { this._ch = ch; this._monta(direto, pos); }
    const t = R.getDrawingBufferSize(this._t ||= new THREE.Vector2()); if (this.rt.width !== t.x || this.rt.height !== t.y) { this.rt.setSize(t.x, t.y); this._px.value.set(1 / t.x, 1 / t.y); }
    const antes = R.getRenderTarget(); try { R.setRenderTarget(this.rt); desenha(); } finally { R.setRenderTarget(antes); }
    const tm = R.toneMapping, cs = R.outputColorSpace; try { R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace; this.quad.render(R); } catch (e) { this.erro = true; warn('filtros desligados: ' + e.message); } finally { R.toneMapping = tm; R.outputColorSpace = cs; }
  }
}
