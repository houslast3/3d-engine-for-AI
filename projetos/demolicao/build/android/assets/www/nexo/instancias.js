/*! Nexo · malhas instanciadas que compartilham o shader.
 *  O three r180 monta um shader novo para CADA InstancedMesh (a chave do cache leva o uuid da malha, porque o nó guarda o array de
 *  matrizes daquela malha). Um bioma com 100 lotes de árvores montava 100 vezes o mesmo shader (~85 ms cada, na thread principal).
 *  Aqui as matrizes viram atributos da geometria (nxI0…nxI3, nxIc): o shader não conhece mais a malha e é montado uma vez só.
 *  A geometria da malha passa a ser uma casca própria que aponta para os MESMOS atributos (nada é duplicado na GPU). */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';

const DADOS = new WeakMap(), N = ['nxI0', 'nxI1', 'nxI2', 'nxI3'];
function sincronizar(b, a) { if (b.version === a.version) return; b.version = a.version; b.clearUpdateRanges(); for (const r of a.updateRanges) b.addUpdateRange(r.start, r.count); }
/** garante os atributos de instância e copia as mudanças da matriz/cor (chamado a cada desenho) */
export function prepararInstancias(m) {
  const im = m.instanceMatrix, ic = m.instanceColor, d = DADOS.get(m);
  if (d && d.geo === m.geometry && d.arr === im.array && d.cor === (ic ? ic.array : null)) { sincronizar(d.b, im); if (ic) sincronizar(d.c, ic); return true; }
  const G = d && d.geo === m.geometry ? d.base : m.geometry; if (G.isInstancedBufferGeometry || G.attributes.nxI0 && !d) return false;
  const g = new THREE.BufferGeometry(); g.name = G.name; g.index = G.index; Object.assign(g.attributes, G.attributes); for (const k of [...N, 'nxIc']) delete g.attributes[k];
  g.morphAttributes = G.morphAttributes; g.morphTargetsRelative = G.morphTargetsRelative; g.groups = G.groups; g.drawRange = G.drawRange; g.boundingBox = G.boundingBox; g.boundingSphere = G.boundingSphere; g.userData = G.userData;
  const b = new THREE.InstancedInterleavedBuffer(im.array, 16, 1); b.setUsage(im.usage); b.version = im.version; N.forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
  let c = null; if (ic) { c = new THREE.InstancedBufferAttribute(ic.array, 3); c.setUsage(ic.usage); c.version = ic.version; g.setAttribute('nxIc', c); }
  m.geometry = g; DADOS.set(m, { geo: g, base: G, arr: im.array, cor: ic ? ic.array : null, b, c }); return true;
}

{ const IN = THREE.InstanceNode; if (IN && IN.prototype.setup && !IN.prototype.setup.__nexo) { const orig = IN.prototype.setup;
  IN.prototype.setup = function (builder) {
    const m = builder.object;
    if (m && m.instanceMatrix === this.instanceMatrix && DADOS.has(m)) {
      const { attribute, mat4, positionLocal, normalLocal, transformNormal, varyingProperty } = TSL, M = mat4(...N.map(n => attribute(n, 'vec4')));
      positionLocal.assign(M.mul(positionLocal).xyz); if (builder.hasGeometryAttribute('normal')) normalLocal.assign(transformNormal(normalLocal, M));
      if (m.instanceColor) varyingProperty('vec3', 'vInstanceColor').assign(attribute('nxIc', 'vec3')); return;
    }
    // sem preparo (InstancedBufferGeometry): ao menos usa atributo em vez de uniforme com o tamanho escrito no shader
    const im = this.instanceMatrix, c0 = im && im.count; try { if (im && c0 <= 1000) im.count = 1001; return orig.call(this, builder); } finally { if (im) im.count = c0; }
  };
  IN.prototype.setup.__nexo = true; } }

// Cada câmera (espelho, água, poça) tem um LightsNode próprio, e a chave padrão leva o número do nó: a mesma cena vista por outra câmera recompilava
// TODOS os materiais e redesenhava as sombras. A chave passa a ser só o conjunto de luzes (ids + sombra): mesmas luzes = mesmo shader.
{ const LN = THREE.LightsNode; if (LN) LN.prototype.getCacheKey = function () { return this.customCacheKey(); }; }

/** liga no renderer: prepara cada InstancedMesh antes de desenhar e tira o uuid da chave do shader */
export function instalarInstancias(renderer) {
  const O = renderer._objects, get = O.get.bind(O), criar = O.createRenderObject; let proto = null;
  // A chave do three não diz se o passe tem saída múltipla (cor + normal + metal, usada por AO/SSR). Com a chave de luzes compartilhada acima, um objeto
  // desenhado primeiro num reflexo (saída única) deixava no cache um shader sem as outras saídas: a câmera principal o recusava e o objeto sumia.
  // O shader completo serve aos dois passes; o de saída única só serve ao reflexo.
  const N0 = renderer._nodes, chaveDe = N0.getForRenderCacheKey.bind(N0), usada = new WeakMap();
  N0.getForRenderCacheKey = ro => { let k = usada.get(ro); if (k === undefined) { const c = chaveDe(ro), m = c + 104729; k = renderer.getMRT() !== null || N0.nodeBuilderCache.has(m) ? m : c; usada.set(ro, k); } return k; };
  // passe de sombra: o three troca alphaTest do material único de sombra a cada objeto, e isso soma 1 na versão dele → TODOS os objetos
  // refaziam a chave do shader em todo quadro (~7 ms com 800 objetos). A versão passa a ser a do material verdadeiro do objeto.
  O.get = (o, mat, ...a) => { if (o.isInstancedMesh === true) prepararInstancias(o); if (mat.isShadowPassMaterial === true) { const m = o.material; mat.version = m && m.version !== undefined ? m.version : 0; } return get(o, mat, ...a); };
  O.createRenderObject = function (...a) { const ro = criar.apply(this, a);
    if (!proto) { proto = Object.getPrototypeOf(ro); const chave = proto.getMaterialCacheKey;
      proto.getMaterialCacheKey = function () { const o = this.object; if (o.isInstancedMesh !== true || !DADOS.has(o)) return chave.call(this); const n = o.count; o.isInstancedMesh = false; o.count = 1; try { return chave.call(this) + 7919; } finally { o.isInstancedMesh = true; o.count = n; } };
      if (a[3].isInstancedMesh === true) { ro.initialCacheKey = ro.getCacheKey(); } }
    return ro; };
}
