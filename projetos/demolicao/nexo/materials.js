/*! Nexo · materiais PBR com nome. UVs da Nexo são em metros: a textura mantém escala real em qualquer peça. */
import { THREE, TSL, color, warn } from './core.js';
import { texture, TEX_METERS, textureQuality } from './textures.js';

/**
 * Presets. tex = textura procedural; c = cor (multiplica a textura); r = rugosidade; m = metalicidade;
 * ns = força da normal; scale = repetição extra; phys = MeshPhysical (clearcoat, sheen, transmissão).
 */
export const PRESETS = {
  default: { c: 0xd8d8d8, r: 0.6 },
  plaster: { tex: 'plaster', c: 0xe9e4d8, r: 0.92 },
  paint: { tex: 'plaster', c: 0xdedad0, r: 0.55, ns: 0.3 },
  brick: { tex: 'brick', r: 0.85 },
  brickWhite: { tex: 'brickWhite', c: 0xeeeae2, r: 0.85 },
  concrete: { tex: 'concrete', r: 0.8 },
  wood: { tex: 'wood', c: 0xd9b48a, r: 0.7, ns: 0.6 },
  woodDark: { tex: 'wood', c: 0x7a5236, r: 0.6, ns: 0.6 },
  woodVarnish: { tex: 'wood', tp: { varnish: 1 }, c: 0xd2a77a, r: 0.28, ns: 0.4, phys: { clearcoat: 0.6, clearcoatRoughness: 0.18 } },
  planks: { tex: 'planks', c: 0xe2c49a, r: 0.6 },
  floorWood: { tex: 'planks', tp: { varnish: 1 }, c: 0xd8b48a, r: 0.35, phys: { clearcoat: 0.4, clearcoatRoughness: 0.25 } },
  parquet: { tex: 'parquet', c: 0xe0bf95, r: 0.35, phys: { clearcoat: 0.5, clearcoatRoughness: 0.2 } },
  tiles: { tex: 'tiles', c: 0xf2f2ee, r: 0.2 },
  terrazzo: { tex: 'terrazzo', r: 0.3 },
  marble: { tex: 'marble', c: 0xf4f2ee, r: 0.12, phys: { clearcoat: 0.8, clearcoatRoughness: 0.08 } },
  stone: { tex: 'stone', c: 0xb9b2a6, r: 0.8 },
  cobblestone: { tex: 'cobblestone', c: 0xc8c0b4, r: 0.8 },
  rockWall: { tex: 'rockWall', c: 0xc2b8a8, r: 0.85 },
  metal: { tex: 'metal', c: 0xc4c7ca, r: 0.35, m: 1 },
  steel: { tex: 'metal', c: 0xa9adb2, r: 0.28, m: 1 },
  brushedSteel: { tex: 'metal', c: 0xc8ccd0, r: 0.4, m: 1, ns: 0.4 },
  chrome: { c: 0xf2f4f6, r: 0.04, m: 1 },
  gold: { c: 0xffc35a, r: 0.18, m: 1 },
  copper: { c: 0xe08a5a, r: 0.25, m: 1 },
  brass: { c: 0xd6b05a, r: 0.28, m: 1 },
  iron: { tex: 'rust', c: 0x8a8580, r: 0.6, m: 0.8 },
  rust: { tex: 'rust', r: 0.8 },
  diamondPlate: { tex: 'diamondPlate', c: 0xbfc3c6, r: 0.4, m: 1 },
  asphalt: { tex: 'asphalt', r: 0.9 },
  grass: { tex: 'grass', r: 0.95 },
  dirt: { tex: 'dirt', r: 0.95 },
  sand: { tex: 'sand', r: 0.95 },
  snow: { tex: 'snow', r: 0.7, phys: { sheen: 0.3, sheenRoughness: 0.5, sheenColor: 0xffffff } },
  rock: { tex: 'rock', c: 0xb0a898, r: 0.85 },
  bark: { tex: 'bark', c: 0xb08f72, r: 0.92 },
  leaves: { tex: 'leaves', c: 0x5a8a3a, r: 0.7, side: 2 },
  foliage: { tex: 'leaves', c: 0xffffff, r: 0.7, ns: 1.2, side: 2 },
  fabric: { tex: 'fabric', c: 0x8a8f99, r: 1, phys: { sheen: 0.6, sheenRoughness: 0.6, sheenColor: 0xffffff } },
  velvet: { tex: 'fabric', tp: { weave: 160 }, c: 0x6a1f2a, r: 1, phys: { sheen: 1, sheenRoughness: 0.35, sheenColor: 0xff9aa8 } },
  carpet: { tex: 'carpet', c: 0x7a4a3a, r: 1 },
  leather: { tex: 'leather', c: 0x5a3824, r: 0.5, phys: { clearcoat: 0.2, clearcoatRoughness: 0.5 } },
  roofTiles: { tex: 'roofTiles', r: 0.7 },
  roofMetal: { tex: 'roofMetal', c: 0x8a8f94, r: 0.45, m: 0.8 },
  ceiling: { tex: 'ceiling', c: 0xf4f2ee, r: 0.95 },
  plastic: { c: 0xdddddd, r: 0.38, phys: { clearcoat: 0.3, clearcoatRoughness: 0.3 } },
  rubber: { c: 0x1e1e1e, r: 0.9 },
  matte: { c: 0xcccccc, r: 0.95 },
  ceramic: { c: 0xf6f4ef, r: 0.15, phys: { clearcoat: 1, clearcoatRoughness: 0.05 } },
  paper: { tex: 'paper', r: 0.92 },
  leafCard: { cutout: 'leaves', c: 0xffffff, r: 0.75 },
  needleCard: { cutout: 'needles', c: 0xffffff, r: 0.8 },
  fernCard: { cutout: 'fern', c: 0xffffff, r: 0.75 },
  glass: { c: 0xa8c4d4, r: 0.03, transparent: true, opacity: 0.18, depthWrite: false, phys: { ior: 1.5, specularIntensity: 1 } },
  frostedGlass: { c: 0xdfe8ee, r: 0.35, transparent: true, opacity: 0.55, depthWrite: false },
  ice: { c: 0xcfe8ff, r: 0.08, transparent: true, opacity: 0.7, phys: { clearcoat: 1, clearcoatRoughness: 0.02 } },
  mirror: { c: 0xffffff, r: 0.0, m: 1 },
  water: { water: true },
  skin: { tex: 'skin', tp: {}, c: 0xd8a787, r: 0.66, ns: 0.18, phys: { sheen: 0.22, sheenRoughness: 0.75, sheenColor: 0xffb8a0, clearcoat: 0, clearcoatRoughness: 0.8 } },
  hair: { tex: 'hair', c: 0x3a2618, r: 0.74, ns: 0.6, phys: { sheen: 0.35, sheenRoughness: 0.4, sheenColor: 0xffe8c8 } },
  eye: { c: 0xffffff, r: 0.05, phys: { clearcoat: 1, clearcoatRoughness: 0.0 } },
  emissive: { c: 0x000000, emissive: 0xffffff, ei: 3, r: 0.5 },
  neon: { c: 0x000000, emissive: 0x40e0ff, ei: 6, r: 0.4 },
  lava: { tex: 'rock', c: 0x2a1a14, emissive: 0xff4a10, ei: 2.5, r: 0.9, animate: { flow: 0.5, glow: 3.2 } },
  screen: { c: 0x050608, emissive: 0x6fa8ff, ei: 1.6, r: 0.15 },
};

const CACHE = new Map();
let MAT_ID = 0;
/**
 * material('brick') · material('wood', { color: '#a0704a', roughness: 0.4, scale: 2 }) · material({ color: '#f00' })
 * opções: color, roughness, metalness, emissive, emissiveIntensity, opacity, scale, world (triplanar em coordenadas de mundo),
 *         normalScale, side ('double'), wireframe, vc (cores por vértice, usado pelo Batcher), seed, texture (outra textura procedural)
 */
export function material(preset = 'default', o = {}) {
  if (preset && preset.isMaterial) return preset;
  if (typeof preset === 'object' && preset !== null) { o = preset; preset = o.preset || 'default'; }
  if (typeof preset === 'string' && preset.startsWith('#')) { o = { ...o, color: preset }; preset = 'default'; }
  let P = PRESETS[preset]; if (!P) { warn(`material desconhecido "${preset}" — usando "default". Disponíveis: ${Object.keys(PRESETS).join(', ')}`); P = PRESETS.default; }
  const key = preset + JSON.stringify(o); let m = CACHE.get(key); if (m) return m;
  m = P.water ? waterMaterial(o) : build(P, o); m.name = preset; m.userData.preset = preset; m.userData.opts = o; m.userData.nexoId = ++MAT_ID;
  CACHE.set(key, m); return m;
}
/** material novo (fora do cache), para editar à vontade */
/** clone() de material de nós no three r180 NÃO copia as propriedades de MeshStandard/Physical (cor, rugosidade, metal, clearcoat…):
 *  o clone volta branco, fosco e sem verniz (ex.: a água virava "neve" iluminada pela lua). Use sempre clonarMaterial(m). */
export function clonarMaterial(m) {
  const c = m.clone();
  for (const k of Object.keys(m)) {
    if (k === 'uuid' || k === 'id' || k === 'userData' || k === 'version') continue; const v = m[k];
    if (k[0] === '_') { const pub = k.slice(1); if (typeof v === 'number' && pub in c) try { c[pub] = v; } catch (e) { } continue; } // _clearcoat, _sheen, _transmission…
    if (v && (v.isColor || v.isVector2 || v.isVector3 || v.isEuler)) { if (c[k] && c[k].copy) c[k].copy(v); }
    else if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string' || (v && (v.isTexture || v.isNode))) { if (c[k] !== v) try { c[k] = v; } catch (e) { } }
  }
  copiarRefs(m, c); if (m.nxNs) c.nxNs = m.nxNs.clone(); c.userData = { ...m.userData }; c.needsUpdate = true; return c;
}
export function uniqueMaterial(preset, o = {}) { const m = material(preset, { ...o, __u: ++MAT_ID }); return m; }

/** modificadores de cor da textura: hue (graus), saturation, contrast, brightness, gamma, invert, tint ('#hex' multiplicado), posterize (níveis) */
function colorMods(c, o) {
  if (o.hue === undefined && o.saturation === undefined && o.contrast === undefined && o.brightness === undefined && o.gamma === undefined && !o.invert && !o.posterize) return c;
  const { vec3, vec4, float, dot, mix, pow, floor } = TSL; let rgb = c.rgb;
  if (o.hue) { const a = o.hue * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), k = vec3(0.57735, 0.57735, 0.57735); rgb = rgb.mul(cs).add(k.cross(rgb).mul(sn)).add(k.mul(dot(k, rgb)).mul(1 - cs)); }
  if (o.saturation !== undefined) { const l = dot(rgb, vec3(0.2126, 0.7152, 0.0722)); rgb = mix(vec3(l, l, l), rgb, float(o.saturation)); }
  if (o.contrast !== undefined) rgb = rgb.sub(0.5).mul(o.contrast).add(0.5);
  if (o.brightness !== undefined) rgb = rgb.mul(o.brightness);
  if (o.gamma !== undefined) rgb = pow(rgb.max(0), vec3(o.gamma, o.gamma, o.gamma));
  if (o.invert) rgb = vec3(1, 1, 1).sub(rgb);
  if (o.posterize) rgb = floor(rgb.mul(o.posterize)).div(o.posterize);
  return vec4(rgb.clamp(0, 4), c.a);
}

// ---------- grafo compartilhado ----------
// Cada nó criado com texture(T.map) tem identidade própria, e o three monta (na thread principal, ~80 ms) um shader por GRAFO, não por
// código igual. Aqui os nós são únicos e leem a textura e a escala do próprio material (nxMap, nxNormal, nxRough, nxK, nxNs): tijolo, madeira e
// azulejo usam o MESMO shader montado, só trocam as texturas.
const GRAFO = {};
const ref = (nome, tipo) => TSL.materialReference(nome, tipo), amostra = (nome, U) => ref(nome, 'texture').context({ getUV: () => U });
function grafo(modo) {
  if (GRAFO[modo]) return GRAFO[modo]; const { uv, normalMap, materialColor, materialRoughness, materialMetalness, positionWorld, normalWorld, float, vec3 } = TSL, k = ref('nxK', 'float'); let map, rough, G = {};
  if (modo === 'uv') { const U = uv().mul(k); map = amostra('nxMap', U); rough = amostra('nxRough', U); G.normal = normalMap(amostra('nxNormal', U), ref('nxNs', 'vec2')); G.metal = rough.b.mul(materialMetalness); }
  else { const geo = modo === 'geo', n = (geo ? TSL.normalGeometry : normalWorld).abs(), p = (geo ? TSL.positionGeometry : positionWorld).mul(k); // 'geo': pose de repouso da malha (roupas: o tecido acompanha o corpo)
    if (modo === 'box') { // eixo dominante: em faces alinhadas aos eixos (caixas, paredes, lajes) é IDÊNTICO ao triplanar com 1 amostra em vez de 3
      const wx = TSL.step(TSL.max(n.y, n.z), n.x), wy = TSL.step(n.z, n.y).mul(float(1).sub(wx)), wz = float(1).sub(wx).sub(wy), U = p.zy.mul(wx).add(p.xz.mul(wy)).add(p.xy.mul(wz)); map = amostra('nxMap', U); rough = amostra('nxRough', U); }
    else if (modo === 'bi') { // biplanar (Quilez): só as 2 projeções mais fortes — 2 amostras em vez de 3, quase igual em superfícies curvas
      const mx = TSL.max(n.x, TSL.max(n.y, n.z)), mn = TSL.min(n.x, TSL.min(n.y, n.z)), ax = TSL.step(mx, n.x), ay = TSL.step(mx, n.y).mul(float(1).sub(ax)), az = float(1).sub(ax).sub(ay), Ua = p.zy.mul(ax).add(p.xz.mul(ay)).add(p.xy.mul(az)), mid = n.x.add(n.y).add(n.z).sub(mx).sub(mn);
      const bx = TSL.step(mn, n.x).mul(TSL.step(n.x, mid)), by = TSL.step(mn, n.y).mul(TSL.step(n.y, mid)).mul(float(1).sub(bx)), bz = float(1).sub(bx).sub(by), Ub = p.zy.mul(bx).add(p.xz.mul(by)).add(p.xy.mul(bz)), wA = mx.pow(8), wB = mid.pow(8), s = wA.add(wB), mist = q => amostra(q, Ua).mul(wA).add(amostra(q, Ub).mul(wB)).div(s); map = mist('nxMap'); rough = mist('nxRough'); }
    else { const b0 = n.normalize(), b = b0.div(b0.dot(vec3(1, 1, 1))), tri = q => amostra(q, p.yz).mul(b.x).add(amostra(q, p.zx).mul(b.y)).add(amostra(q, p.xy).mul(b.z)); map = tri('nxMap'); rough = tri('nxRough'); } }
  G.color = map.mul(materialColor); G.rough = rough.g.mul(materialRoughness); if (modo === 'uv') G.rough = G.rough.clamp(0.02, 1);
  return (GRAFO[modo] = G);
}
/** copia para outro material as referências que o grafo compartilhado lê (ao reaproveitar colorNode/normalNode de um material da Nexo) */
export function copiarRefs(de, para) { for (const k of ['nxMap', 'nxNormal', 'nxRough', 'nxK', 'nxNs']) if (de[k] !== undefined) para[k] = de[k]; return para; }

function build(P, o) {
  const { texture: tx, uv, vec2, normalMap, materialColor, materialRoughness, materialMetalness, uniform } = TSL;
  // qualidade baixa: Physical (clearcoat/sheen) vira Standard — ~40% menos instruções por pixel; vidro com transmissão continua
  const phys = (P.phys || o.clearcoat || o.sheen || o.transmission) && (textureQuality() > 0 || o.transmission || (P.phys && P.phys.transmission));
  const params = {
    color: color(o.color ?? P.c ?? 0xffffff), roughness: o.roughness ?? P.r ?? 0.6, metalness: o.metalness ?? P.m ?? 0,
    vertexColors: o.vc !== false, transparent: o.transparent ?? (o.opacity !== undefined && o.opacity < 1 ? true : !!P.transparent), opacity: o.opacity ?? P.opacity ?? 1,
    side: (o.side === 'double' || o.side === 2 || P.side === 2) ? THREE.DoubleSide : THREE.FrontSide, wireframe: !!o.wireframe,
  };
  if (P.depthWrite === false || o.depthWrite === false) params.depthWrite = false;
  const m = phys ? new THREE.MeshPhysicalNodeMaterial(params) : new THREE.MeshStandardNodeMaterial(params);
  if (phys) { const ph = { ...(P.phys || {}) }; for (const k of ['clearcoat', 'clearcoatRoughness', 'sheen', 'sheenRoughness', 'transmission', 'ior', 'thickness']) if (o[k] !== undefined) ph[k] = o[k];
    for (const [k, v] of Object.entries(ph)) { if (k === 'sheenColor') m.sheenColor = color(v).clone(); else m[k] = v; } }
  const em = o.emissive ?? P.emissive; if (em !== undefined && em !== null) { m.emissive = color(em).clone(); m.emissiveIntensity = o.emissiveIntensity ?? P.ei ?? 1; }
  // textura: nome do preset, nome pedido (o.texture: 'brick') ou gerador com parâmetros (o.texture: { name:'brick', rows:20, mortar:0.03 })
  const texSpec = o.texture && typeof o.texture === 'object' ? o.texture : null, texName = texSpec ? texSpec.name : (o.texture || P.tex);
  const A = o.animate ?? P.animate ?? null, { time, sin, vec3 } = TSL;
  // textura animada (canvas redesenhado a cada quadro): o.video = 'static' | 'plasma' | 'caustics' | 'scanlines' | nome registrado
  if (o.video) { const V = animatedTexture(o.video, o.videoSize || 256); if (V) { m.userData.animTex = V; m.colorNode = tx(V, uv().mul(o.scale ?? 1)).mul(materialColor); if (o.videoGlow !== false) { m.emissive = new THREE.Color(1, 1, 1); m.emissiveNode = tx(V, uv().mul(o.scale ?? 1)).rgb.mul(o.videoGlow ?? 1.2); } return m; } }
  if (texName && o.texture !== false) {
    const { name: _n, ...tparams } = texSpec || {};
    const T = texture(texName, { ...(P.tp || {}), ...(o.seed ? { seed: o.seed } : {}), ...tparams });
    if (T) {
      const k = (o.scale ?? 1) / (T.meters || 1), ns = (o.normalScale ?? P.ns ?? 1);
      if (o.world) {
        // triplanar em coordenadas de mundo: peças vizinhas continuam o mesmo padrão sem emendas
        const G = grafo(o.world === 'geo' ? 'geo' : o.world === 'box' ? 'box' : textureQuality() <= 0 ? 'bi' : 'tri'); m.nxMap = T.map; m.nxRough = T.roughnessMap; m.nxK = k; m.colorNode = G.color; m.roughnessNode = G.rough;
      } else if (!A && !o.texRotate && !o.texOffset && !o.warp && !o.emissiveMap && o.hue === undefined && o.saturation === undefined && o.contrast === undefined && o.brightness === undefined && o.gamma === undefined && !o.invert && !o.posterize) {
        const G = grafo('uv'); m.nxMap = T.map; m.nxNormal = T.normalMap; m.nxRough = T.roughnessMap; m.nxK = k; m.nxNs = new THREE.Vector2(ns, ns); m.colorNode = G.color; m.normalNode = G.normal; m.roughnessNode = G.rough; if (T.metalnessMap && params.metalness > 0) m.metalnessNode = G.metal;
      } else {
        let U = uv().mul(k);
        // animação de UV: rolar (esteiras, cachoeiras, telas), ondular (bandeiras, calor), fluir (lava)
        if (A && A.scroll) U = U.add(time.mul(vec2(A.scroll[0] ?? 0, A.scroll[1] ?? 0)));
        if (A && A.wave) U = U.add(vec2(sin(U.y.mul(6.0).add(time.mul(A.waveSpeed ?? 2))).mul(A.wave), sin(U.x.mul(5.0).add(time.mul((A.waveSpeed ?? 2) * 0.8))).mul(A.wave)));
        if (A && A.flow) { const f = time.mul(A.flow); U = U.add(vec2(sin(U.y.mul(3.1).add(f)).mul(0.04), sin(U.x.mul(2.7).sub(f.mul(0.7))).mul(0.04))).add(vec2(f.mul(0.02), f.mul(0.013))); }
        // modificadores de UV: girar (graus), deslocar, distorcer (warp) e espelhar
        if (o.texRotate) { const a = o.texRotate * Math.PI / 180, c = Math.cos(a), s2 = Math.sin(a); U = vec2(U.x.mul(c).sub(U.y.mul(s2)), U.x.mul(s2).add(U.y.mul(c))); }
        if (o.texOffset) U = U.add(vec2(o.texOffset[0] ?? 0, o.texOffset[1] ?? 0));
        if (o.warp) { const w = typeof o.warp === 'number' ? { amount: o.warp } : o.warp, wf = w.freq ?? 4; U = U.add(vec2(sin(U.y.mul(wf).add(U.x.mul(wf * 0.37))).mul(w.amount ?? 0.05), sin(U.x.mul(wf * 1.13).add(U.y.mul(wf * 0.53))).mul(w.amount ?? 0.05))); }
        let col = tx(T.map, U);
        col = colorMods(col, o);
        m.colorNode = col.mul(materialColor);
        if (o.emissiveMap || (A && A.glow)) { const base = color(o.emissive ?? P.emissive ?? 0xffffff), k2 = o.emissiveIntensity ?? A?.glow ?? 1; m.emissive = base.clone(); m.emissiveNode = tx(T.map, U).rgb.mul(vec3(base.r, base.g, base.b)).mul(k2); }
        m.normalNode = normalMap(tx(T.normalMap, U), uniform(new THREE.Vector2(ns, ns)));
        m.roughnessNode = tx(T.roughnessMap, U).g.mul(materialRoughness).clamp(0.02, 1);
        if (T.metalnessMap && (params.metalness > 0)) m.metalnessNode = tx(T.metalnessMap, U).b.mul(materialMetalness);
      }
      m.userData.tex = T;
    }
  }
  // recorte alfa (folhas, agulhas, grades, cercas): o.cutout = 'leaves' | 'needles' | 'fern' | nome registrado em CUTOUTS
  const cut = o.cutout ?? P.cutout; if (cut && CUTOUTS[cut]) { const C = cutoutTexture(cut), Cs = tx(C, uv()); m.colorNode = Cs.rgb.mul(materialColor); m.opacityNode = Cs.a; m.alphaTest = o.alphaTest ?? 0.45; m.normalNode = null; m.roughnessNode = null; m.side = o.side === 2 || o.side === 'double' ? THREE.DoubleSide : THREE.FrontSide; m.transparent = false; m.shadowSide = THREE.DoubleSide; }
  // pulsar o brilho (alarmes, neon, cristais): animate.pulse = Hz
  // mechas de cabelo: fita fina vista de lado teria a normal virada para longe da câmera (brilho branco/preto na silhueta) → puxa a normal para quem olha
  if (o.mechas) { const { normalView, positionViewDirection: vd, max } = TSL; m.normalNode = normalView.add(vd.mul(max(0, TSL.float(0.35).sub(normalView.dot(vd))))).normalize(); m.sheen = 0; m.specularIntensity = 0.45; }
  if (A && A.pulse) { const e = m.emissive ? m.emissive.clone() : color(o.color ?? P.c ?? 0xffffff).clone(), k3 = (o.emissiveIntensity ?? 1); m.emissive = e; m.emissiveNode = vec3(e.r, e.g, e.b).mul(sin(time.mul(A.pulse * Math.PI * 2)).mul(0.5).add(0.5).mul(A.pulseDepth ?? 0.9).add(1 - (A.pulseDepth ?? 0.9)).mul(k3)); }
  return m;
}

// ---------------------------------------------------------------------------------------------
//  TEXTURAS ANIMADAS (canvas redesenhado por quadro; atualizadas por updateAnimated(t) no laço do jogo)
// ---------------------------------------------------------------------------------------------
const ANIM = new Map(), ANIM_DRAW = {
  static(g, t, w, h) { const im = g.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255 * (0.6 + 0.4 * Math.sin(t * 30 + i * 0.0001)); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } g.putImageData(im, 0, 0); const y = (t * 60) % h; g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, y, w, 6); },
  plasma(g, t, w, h) { const im = g.getImageData(0, 0, w, h), d = im.data; for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const u = x / w * 8, v = y / h * 8, s = Math.sin(u + t) + Math.sin(v * 1.3 - t * 1.1) + Math.sin((u + v + t) * 0.7) + Math.sin(Math.hypot(u - 4, v - 4) * 1.5 - t * 2), i = (y * w + x) * 4; d[i] = 128 + 127 * Math.sin(s * Math.PI); d[i + 1] = 128 + 127 * Math.sin(s * Math.PI + 2.1); d[i + 2] = 128 + 127 * Math.sin(s * Math.PI + 4.2); d[i + 3] = 255; } g.putImageData(im, 0, 0); },
  caustics(g, t, w, h) { g.fillStyle = '#0d3a4a'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(160,230,255,0.25)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { g.beginPath(); for (let x = 0; x <= w; x += 8) { const y = (i / 26) * h + Math.sin(x * 0.05 + t * 1.3 + i) * 8 + Math.sin(x * 0.021 - t * 0.7 + i * 2) * 10; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.globalCompositeOperation = 'source-over'; },
  scanlines(g, t, w, h) { g.fillStyle = '#06140c'; g.fillRect(0, 0, w, h); g.fillStyle = '#3aff8a'; g.font = `${h / 14 | 0}px monospace`; for (let i = 0; i < 12; i++) { const s = ((t * 3 + i * 7) | 0) % 97; g.fillText(('> ' + (s * 7919).toString(16) + ' ' + (s * 31).toString(2)).slice(0, 22), 8, (i + 1) * h / 13); } g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1); },
  fireplace(g, t, w, h) { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#ffcf5a'); gr.addColorStop(0.4, '#ff6a10'); gr.addColorStop(1, '#200400'); g.fillStyle = '#100200'; g.fillRect(0, 0, w, h); g.fillStyle = gr; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) g.lineTo(x, h * (0.25 + 0.35 * Math.abs(Math.sin(x * 0.07 + t * 5) * Math.cos(x * 0.031 - t * 3)))); g.lineTo(w, h); g.fill(); },
};
/** registra uma textura animada: draw(ctx2d, tempo, largura, altura) */
export function registerAnimatedTexture(name, draw) { ANIM_DRAW[name] = draw; }
// núcleo WebAssembly (opcional): plasma e chuvisco de TV gerados pixel a pixel no WASM (mesma imagem, ~50× mais rápido que o laço JS)
let ANIM_WASM = null;
export function setAnimWasm(api) { ANIM_WASM = api && api.ok ? api : null; }
export function animatedTexture(name, size = 256) {
  const key = name + ':' + size; if (ANIM.has(key)) return ANIM.get(key).tex; const draw = ANIM_DRAW[name]; if (!draw) { warn(`textura animada "${name}" não existe (${Object.keys(ANIM_DRAW).join(', ')})`); return null; }
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }); draw(g, 0, size, size);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  let fast = null;
  if (ANIM_WASM && (name === 'plasma' || name === 'static')) { const p = ANIM_WASM.alloc(size * size * 4);
    if (p >= 0) { try { const buf = new Uint8ClampedArray(ANIM_WASM.buffer, p, size * size * 4); fast = { ptr: p, name, img: new ImageData(buf, size, size) }; } catch (e) { fast = null; } } }
  ANIM.set(key, { tex, g, draw, size, last: -1, fast }); return tex;
}
/** chamado pelo jogo a cada quadro (limita a ~30 atualizações/s) */
/** vivas: Set de texturas em uso perto da câmera (o jogo calcula a cada ~0,5 s); as outras ficam paradas no último quadro
 *  — longe/fora da tela não se vê a diferença e o canvas (plasma/static desenham pixel a pixel) deixa de custar CPU. */
export function updateAnimated(t, vivas = null) { for (const a of ANIM.values()) { if (vivas && a.last >= 0 && !vivas.has(a.tex)) continue; if (t - a.last < 1 / 30) continue; a.last = t;
  if (a.fast) { const s = a.size;
    if (a.fast.name === 'plasma') ANIM_WASM.plasma(a.fast.ptr, s, s, t % 62.83185307179586); else ANIM_WASM.static_noise(a.fast.ptr, s, s, t % 1000, (Math.random() * 4294967295) >>> 0);
    a.g.putImageData(a.fast.img, 0, 0);
    if (a.fast.name === 'static') { const y = (t * 60) % s; a.g.fillStyle = 'rgba(255,255,255,0.08)'; a.g.fillRect(0, y, s, 6); }
  } else a.draw(a.g, t, a.size, a.size);
  a.tex.needsUpdate = true; } }
export const animatedNames = () => Object.keys(ANIM_DRAW);

/** água: duas camadas de normal em movimento, reflexo do céu (IBL) + SSR quando ligado */
function waterMaterial(o = {}) {
  const { texture: tx, positionWorld, time, vec2, vec3, normalMap, uniform, mix, float, materialColor, sin } = TSL;
  const T = texture('water'), sp = o.speed ?? 1, sc = 1 / (o.waveScale ?? 6);
  const m = new THREE.MeshPhysicalNodeMaterial({ color: color(o.color ?? 0x1d3f4a), roughness: o.roughness ?? 0.04, metalness: 0, transparent: true, opacity: o.opacity ?? 0.88, clearcoat: 1, clearcoatRoughness: 0.02 });
  // agito: 1 = normal (ondula mais), calma:true ou agito baixo = água mais lisa (lagoa)
  const agit = o.agito ?? (o.calma ? 0.45 : 1), p = positionWorld.xz.mul(sc), t = time.mul(0.055 * sp * Math.max(0.35, agit));
  // três camadas de normal em escalas e direções diferentes: ondas longas + capilares
  const n1 = tx(T.normalMap, p.add(vec2(t, t.mul(0.55)))), n2 = tx(T.normalMap, p.mul(1.9).add(vec2(t.mul(-0.75), t.mul(0.45)))), n3 = tx(T.normalMap, p.mul(3.6).add(vec2(t.mul(1.15), t.mul(-0.9))));
  const nn = n1.mul(0.52).add(n2.mul(0.30)).add(n3.mul(0.18));
  const amp = o.waves ?? (0.55 + 0.35 * agit);
  m.normalNode = normalMap(nn, uniform(new THREE.Vector2(amp, amp)));
  // manchas de espuma/reflexo suaves nas cristas (movem com as ondas)
  const crista = sin(positionWorld.x.mul(0.9 * sc).add(t.mul(4.0))).mul(sin(positionWorld.z.mul(0.75 * sc).sub(t.mul(3.2)))).mul(0.5).add(0.5);
  m.colorNode = mix(materialColor, materialColor.add(vec3(0.05, 0.09, 0.1)), crista.mul(0.35).mul(float(agit)));
  m.userData.water = true; return m;
}

/** material que brilha (bloom) sem iluminação: lâmpadas, telas, LEDs */
export function glowMaterial(hex = 0xffffff, intensity = 2) {
  const key = 'glow:' + hex + ':' + intensity; let m = CACHE.get(key); if (m) return m;
  m = new THREE.MeshBasicNodeMaterial({ color: color(hex).clone().multiplyScalar(intensity) }); m.fog = false; m.userData.glow = true; m.userData.base = color(hex).clone(); m.userData.intensity = intensity;
  CACHE.set(key, m); return m;
}
export const materialNames = () => Object.keys(PRESETS);
export function registerMaterial(name, preset) { PRESETS[name] = preset; }
// ---- texturas recortadas (canvas com transparência): folhas, agulhas de pinheiro, samambaia
const CUT_CACHE = new Map();
export const CUTOUTS = {
  leaves(g, S, r) { g.strokeStyle = 'rgb(120,100,80)'; g.lineWidth = S * 0.012; g.lineCap = 'round'; g.beginPath(); g.moveTo(S * 0.5, S * 0.98); g.quadraticCurveTo(S * 0.47, S * 0.55, S * 0.52, S * 0.2); g.stroke();
    for (let i = 0; i < 46; i++) { const t = r(), ang = (r() - 0.5) * 3.4, x = S * (0.5 + Math.sin(ang) * (0.12 + r() * 0.3)), y = S * (0.12 + t * 0.78), len = S * (0.09 + r() * 0.06), wid = len * (0.42 + r() * 0.12), k = 0.72 + r() * 0.28, hu = r();
      g.save(); g.translate(x, y); g.rotate(ang + (r() - 0.5) * 0.8);
      const gr = g.createLinearGradient(0, 0, 0, -len); gr.addColorStop(0, `rgb(${(185 + hu * 20) * k | 0},${205 * k | 0},${170 * k | 0})`); gr.addColorStop(1, `rgb(${245 * k | 0},${252 * k | 0},${230 * k | 0})`); g.fillStyle = gr;
      g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(wid, -len * 0.25, wid * 0.8, -len * 0.8, 0, -len); g.bezierCurveTo(-wid * 0.8, -len * 0.8, -wid, -len * 0.25, 0, 0); g.fill();
      g.strokeStyle = `rgba(150,160,120,0.5)`; g.lineWidth = S * 0.003; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -len * 0.9); g.stroke(); g.restore(); } },
  needles(g, S, r) { g.lineCap = 'round'; g.strokeStyle = 'rgb(80,60,40)'; g.lineWidth = S * 0.014; g.beginPath(); g.moveTo(S * 0.5, S); g.lineTo(S * 0.5, S * 0.04); g.stroke();
    for (let j = 0; j < 7; j++) { const y0 = S * (0.15 + j * 0.12), sd = j % 2 ? 1 : -1; g.lineWidth = S * 0.008; g.beginPath(); g.moveTo(S * 0.5, y0 + S * 0.06); g.lineTo(S * (0.5 + sd * 0.3), y0 - S * 0.04); g.stroke();
      for (let i = 0; i < 70; i++) { const t = r(), bx = S * 0.5 + sd * S * 0.3 * t * (r() < 0.5 ? 1 : 0), by = y0 + S * 0.06 - S * 0.1 * t, a = (r() - 0.5) * 2.6 - Math.PI / 2, L = S * (0.04 + r() * 0.05), k = 0.72 + r() * 0.28;
        g.strokeStyle = `rgb(${200 * k | 0},${235 * k | 0},${205 * k | 0})`; g.lineWidth = S * 0.006; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(a) * L, by + Math.sin(a) * L); g.stroke(); } }
    for (let i = 0; i < 260; i++) { const y = S * (0.04 + r() * 0.92), a = (r() - 0.5) * 2.8 - Math.PI / 2, L = S * (0.04 + r() * 0.06), k = 0.72 + r() * 0.28; g.strokeStyle = `rgb(${200 * k | 0},${235 * k | 0},${205 * k | 0})`; g.lineWidth = S * 0.006; g.beginPath(); g.moveTo(S * 0.5, y); g.lineTo(S * 0.5 + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); } },
  fern(g, S, r) { g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const t = i / 26, y = S * (0.95 - t * 0.9), L = S * 0.42 * Math.sin((1 - t) * Math.PI * 0.9 + 0.15), k = 0.65 + r() * 0.35;
    for (const sd of [-1, 1]) { g.fillStyle = `rgb(${215 * k | 0},${245 * k | 0},${200 * k | 0})`; g.beginPath(); g.ellipse(S * 0.5 + sd * L / 2, y - L * 0.12, L / 2, S * 0.018, sd * -0.25, 0, TAU2); g.fill(); } }
    g.strokeStyle = 'rgb(90,120,60)'; g.lineWidth = S * 0.01; g.beginPath(); g.moveTo(S * 0.5, S); g.lineTo(S * 0.5, S * 0.03); g.stroke(); },
};
const TAU2 = Math.PI * 2;
export function registerCutout(name, draw) { CUTOUTS[name] = draw; CUT_CACHE.delete(name); }
export function cutoutTexture(name, size = 512) {
  let t = CUT_CACHE.get(name); if (t) return t; const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  CUTOUTS[name](g, size, r);
  // sangria de cor para as bordas transparentes (evita halo escuro com mipmaps)
  const im = g.getImageData(0, 0, size, size), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] === 0) { d[i] = 120; d[i + 1] = 150; d[i + 2] = 90; } g.putImageData(im, 0, 0);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; CUT_CACHE.set(name, t); return t;
}
export function clearMaterialCache() { CACHE.clear(); }
