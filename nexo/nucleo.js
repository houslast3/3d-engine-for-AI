/*! Nexo · acesso ao núcleo C++ (modulos/nucleo → vendor/nucleo.wasm, SIMD): céu, nuvens e som. Cada chamada de novoNucleo() tem memória própria (os ponteiros nunca mudam).
 *    await carregaNucleo();  const N = novoNucleo();   // null se o aparelho não tiver WASM SIMD: quem usa mantém o caminho em JS */
let mod = null; export const carregaNucleo = async () => { if (mod === null && !/[?&]semnucleo/.test(location.search)) try { const r = await fetch(new URL('./vendor/nucleo.wasm', import.meta.url)); mod = await WebAssembly.compile(await r.arrayBuffer()); } catch (e) { mod = false; } return !!mod; };
export const novoNucleo = () => { try { return mod ? new WebAssembly.Instance(mod, {}).exports : null; } catch (e) { return null; } };
