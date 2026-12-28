/*! Nexo · compilação de shaders em paralelo.
 *  O three cria cada pipeline de forma síncrona: a GPU compila um de cada vez (~0,4 s cada no Windows/D3D) e o jogo fica parado
 *  esperando — 158 pipelines da Vitrine levavam 63 s. Aqui o MESMO caminho de desenho do jogo (pós, MRT, sombras) pede a versão
 *  assíncrona: o driver compila várias ao mesmo tempo e o objeto só é desenhado quando o shader dele fica pronto.
 *
 *    const C = instalarCompilador(renderer);
 *    C.paralelo(() => render());  // tudo que faltar compilar dentro da função vai para a fila
 *    await C.pronto();            // espera a fila esvaziar
 *
 *  Ficam síncronos os desenhos de "uma vez só" (PMREM do céu, cubemaps): se pulassem o desenho, a textura ficaria preta para sempre. */
import { THREE } from './core.js';
import { instalarInstancias } from './instancias.js';

export function instalarCompilador(renderer) {
  instalarInstancias(renderer);
  const B = renderer.backend, criar = B.createRenderPipeline.bind(B), draw = B.draw.bind(B), pend = new Map();
  const C = { ativo: false, total: 0, pulados: 0, get pendentes() { return pend.size; }, /** quem ainda está compilando (filme.mjs mostra quando o jogo não abre) */ get esperando() { return [...pend.values()]; } }; globalThis.__nexoCompila = C;
  const umaVez = ro => { const rt = ro.context && ro.context.renderTarget; return !!rt && (rt.isCubeRenderTarget || rt.isWebGLCubeRenderTarget || (rt.texture && rt.texture.mapping === THREE.CubeUVReflectionMapping)); };
  B.createRenderPipeline = (ro, promises) => {
    if (promises || !C.ativo || umaVez(ro)) return criar(ro, promises);
    const l = [], p = ro.pipeline; criar(ro, l); C.total++; if (C.tardios) C.tardios.push(`${ro.material.name || ro.material.type} · ${ro.object.name || ro.object.type} · ${(ro.context.renderTarget && ro.context.renderTarget.texture && ro.context.renderTarget.texture.name) || 'tela'} ${ro.context.sampleCount || ''}`); if (!l.length) return; // backend sem compilação paralela: já saiu pronto
    const job = l[0]; pend.set(p, `${ro.material.name || ro.material.type}·${ro.object.name || ro.object.type}`); job.then(() => pend.delete(p), () => pend.delete(p));
  };
  B.draw = (ro, info) => { if (pend.size && pend.has(ro.pipeline)) { C.pulados++; return; } return draw(ro, info); };
  // ?diag: conta quantos shaders cada material monta (C.montagens: nome → [vezes, ms]) — muitos do mesmo preset = grafo que não está sendo compartilhado
  if (/[?&]diag/.test(globalThis.location ? location.search : '')) { globalThis.__R = renderer; const N = renderer._nodes, orig = N.getForRender.bind(N); C.montagens = {}; N.getForRender = ro => { const n0 = N.nodeBuilderCache.size, t = performance.now(), r = orig(ro); if (N.nodeBuilderCache.size !== n0) { const m = ro.material, k = `${m.name || m.type}|${ro.object.type}|${(ro.context.renderTarget && ro.context.renderTarget.texture && ro.context.renderTarget.texture.name) || ''}|${ro.scene.type || ''}`, q = C.montagens[k] || (C.montagens[k] = [0, 0]); q[0]++; q[1] += performance.now() - t; } return r; }; }
  C.paralelo = fn => { const a = C.ativo; C.ativo = true; try { return fn(); } finally { C.ativo = a; } };
  /** resolve quando nada mais está compilando (ou no tempo máximo) → true se tudo ficou pronto */
  C.pronto = async (max = 90000) => { const fim = performance.now() + max; while (pend.size && performance.now() < fim) await new Promise(r => setTimeout(r, 15)); return !pend.size; };
  return C;
}
