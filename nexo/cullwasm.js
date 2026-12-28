/*! Nexo · WebAssembly: filtro de instâncias por distância (LOD/culling dos biomas).
 *  O núcleo (modulos/cull-wasm, em Rust) percorre as instâncias e grava as visíveis direto no buffer da GPU
 *  (matriz 4×4 + cor por instância), sem loop em JavaScript e sem alocar arrays por instância.
 *  Memória fixa de 32 MB que nunca cresce: as views do JS sobre o WebAssembly.Memory continuam válidas.
 *  Se o navegador não tiver WebAssembly ou o arquivo faltar, a engine usa o caminho JavaScript normal. */
const MEM_BYTES = 32 * 1024 * 1024;
let loaded = null;

export async function loadCullWasm() {
  if (loaded) return loaded;
  const falha = { ok: false, alloc: () => -1, select: null };
  try {
    if (typeof WebAssembly === 'undefined' || !WebAssembly.Memory) { loaded = falha; return loaded; }
    const pages = MEM_BYTES / 65536;
    const mem = new WebAssembly.Memory({ initial: pages, maximum: pages });
    const resp = await fetch(new URL('./vendor/cull.wasm', import.meta.url));
    if (!resp.ok) { loaded = falha; return loaded; }
    const bytes = await resp.arrayBuffer();
    const { instance } = await WebAssembly.instantiate(bytes, { env: { memory: mem } });
    const ex = instance.exports;
    if (typeof ex.select !== 'function') { loaded = falha; return loaded; }
    let top = 0;
    loaded = {
      ok: true, mem, buffer: mem.buffer, select: ex.select, plasma: ex.plasma, static_noise: ex.static_noise,
      /** aloca `count` floats (ponteiro em bytes, alinhado a 16); -1 se a memória acabou */
      alloc(count) { const b = (count * 4 + 15) & ~15; if (top + b > MEM_BYTES) return -1; const p = top; top += b; return p; },
    };
    return loaded;
  } catch (e) { loaded = falha; return loaded; }
}
