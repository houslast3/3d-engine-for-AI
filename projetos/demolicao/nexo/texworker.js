/*! Nexo · worker de texturas: recebe { id, nome, size, p, ns } e devolve os pixels prontos (sem travar o jogo). */
import { GENERATORS, gerarPixels } from './texgen.js';
onmessage = ({ data: d }) => { try { const r = gerarPixels(d.size, GENERATORS[d.nome], d.p, d.ns); postMessage({ id: d.id, ...r }, [r.C.buffer, r.N.buffer, r.RG.buffer]); } catch (e) { postMessage({ id: d.id, erro: e.message }); } };
postMessage({ pronto: true });
