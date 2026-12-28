// Painel de IA do Nexo Studio: Claude cria e edita o jogo com ferramentas; o jogo atualiza ao vivo no iframe.
// A chave da API fica só no localStorage deste navegador (máquina local). Usa o SDK oficial (@anthropic-ai/sdk) no navegador.

const $ = s => document.querySelector(s);
let C, client = null, conv = [], rodando = null, anexos = [];

const PREAMBULO = `Você é o assistente de criação de jogos do Nexo Studio. Você cria e edita jogos 3D da engine Nexo (JavaScript, Three.js r180) que rodam num iframe ao lado; cada arquivo que você grava aparece no jogo em tempo real para o usuário.

Como trabalhar:
- Responda em português do Brasil, curto e direto.
- O projeto aberto é uma pasta com index.html, scene.json (a cena declarativa), scripts/*.js e assets. Prefira a cena declarativa (scene.json) e os tipos/prefabs/scripts prontos da engine a código solto.
- Para montar uma cena, use editar_cena em várias chamadas pequenas (o chão e a estrutura primeiro, depois os detalhes, depois personagens, sons e missões): o usuário vê cada parte surgir ao vivo. Todo objeto precisa de "id" único.
- Use ler_arquivo em /AGENTS.md, /skills/nexo/SKILL.md, /skills/nexo/referencia/*.md ou nos fontes /nexo/*.js quando não tiver certeza de um parâmetro. Não invente APIs.
- Depois de mudanças grandes: ver_tela para conferir o visual e ler_console para erros; corrija o que estiver errado. Antes de dizer que o jogo está pronto, rode rodar_robo e corrija os problemas que ele apontar.
- O rodar_robo testa tudo sozinho (mapa, jogo, portas, interface, sons, fps) e devolve UMA imagem com o mapa e as fotos numeradas, mais o texto com o que corrigir. Olhe a imagem inteira, julgue também o que ele não mede (parece o que foi pedido? formas naturais, escala, materiais, luz, texto legível) e corrija todos os problemas de uma vez. Para ampliar uma foto, use ver_foto_robo com o número.
- Todo jogo deve ter objetivos em sequência: a próxima etapa só desbloqueia depois da anterior; o Goal precisa de params.requer (itens, notas, conversas) para o jogador não vencer indo direto ao final. O robô avisa quando falta essa cadeia.
- A inspeção do jogo é feita pelo ROBÔ, não por você: ele tira as fotos, analisa pixels/geometria e devolve tudo junto. Não use ver_tela para inspecionar o jogo nem peça fotos ao usuário; use ver_tela só quando o usuário pedir para ver a tela.
- Se o usuário anexar fotos de um ambiente, use escanear_fotos para recriar o lugar (paredes, portas, janelas e móveis com posições estimadas) e então monte o jogo dentro dele.
- Gráficos: use iluminação/ambiente/pós-processo da cena (environment, post), materiais e prefabs da engine; sons 3D com o campo "som3d" do objeto e game.audio.play/ambience (tudo sintetizado pela SoundEngine da engine; ids e nomes em /skills/nexo/referencia/som.md); falas com "chatter" (NPC) ou game.fala/game.conversa (legendas e voz).
- Nunca apague o trabalho do usuário sem ele pedir. Só é possível gravar dentro da pasta do projeto.`;

const TOOLS = [
  { name: 'listar_arquivos', description: 'Lista os arquivos do projeto aberto (caminhos relativos à pasta do projeto).', input_schema: { type: 'object', properties: { pasta: { type: 'string', description: 'subpasta, opcional' } } } },
  { name: 'ler_arquivo', description: 'Lê um arquivo de texto. Caminho relativo ao projeto (ex.: scene.json, scripts/Porta.js) ou absoluto a partir da raiz do Nexo para documentação e fontes (ex.: /AGENTS.md, /skills/nexo/SKILL.md, /nexo/scene.js, /projetos/vitrine/scripts/vitrine.js).', input_schema: { type: 'object', properties: { caminho: { type: 'string' }, de_linha: { type: 'integer', description: 'primeira linha (1 = início), opcional' }, linhas: { type: 'integer', description: 'quantas linhas, opcional' } }, required: ['caminho'] } },
  { name: 'escrever_arquivo', description: 'Cria ou substitui um arquivo de texto dentro do projeto (scene.json, scripts/*.js, index.html, etc.). O jogo recarrega sozinho. Devolve os erros do console que aparecerem logo depois.', eager_input_streaming: true, input_schema: { type: 'object', properties: { caminho: { type: 'string', description: 'relativo à pasta do projeto' }, conteudo: { type: 'string', description: 'conteúdo completo do arquivo' } }, required: ['caminho', 'conteudo'] } },
  { name: 'editar_cena', description: 'Edita scene.json do projeto por operações, e o jogo atualiza ao vivo sem recarregar. Operações: {"op":"adicionar","objeto":{...}} (objeto com id, type, position, rotation em graus, scale, params, scripts, tags, som3d, children); {"op":"alterar","id":"...","campos":{...}} (mescla campos; params é mesclado também); {"op":"remover","id":"..."}; {"op":"cena","campos":{...}} (title, environment, player, ui, post, meta, etc. — tudo menos objects).', eager_input_streaming: true, input_schema: { type: 'object', properties: { operacoes: { type: 'array', items: { type: 'object' } } }, required: ['operacoes'] } },
  { name: 'executar_js', description: 'Executa JavaScript dentro do jogo rodando (variáveis: game, THREE). Use "return" para devolver um valor. Bom para inspecionar estado e testar ideias; mudanças aqui não ficam salvas.', input_schema: { type: 'object', properties: { codigo: { type: 'string' } }, required: ['codigo'] } },
  { name: 'ver_tela', description: 'Captura a imagem atual do jogo e uma descrição textual da cena (objetos, posições, jogador). Use para conferir o visual.', input_schema: { type: 'object', properties: {} } },
  { name: 'ler_console', description: 'Últimas mensagens do console do jogo (erros e avisos primeiro).', input_schema: { type: 'object', properties: { quantas: { type: 'integer' } } } },
  { name: 'rodar_robo', description: 'Testa o jogo inteiro numa chamada: alcance e brechas do mapa, portas, escadas, objetos fora do lugar, recursos, combate, objetivo, interface, sons, desempenho e console (e o multijogador, se pedido). Devolve UMA imagem com o mapa visto de cima e as fotos numeradas, mais a lista do que corrigir agrupada por causa. Com assar_luz=true também grava scripts/bake-luz.json.', input_schema: { type: 'object', properties: { multiplayer: { type: 'boolean' }, tempo_max_s: { type: 'integer' }, assar_luz: { type: 'boolean' } } } },
  { name: 'ver_foto_robo', description: 'Amplia fotos da última rodada do robô pelo número que aparece na imagem única (até 4).', input_schema: { type: 'object', properties: { numeros: { type: 'array', items: { type: 'integer' } } }, required: ['numeros'] } },
  { name: 'escanear_fotos', description: 'Usa o scanner 3D nas fotos que o usuário anexou nesta conversa: estima piso, paredes, portas, janelas e móveis com posições e cores, grava scans/<nome>.json no projeto e devolve um resumo. Depois adicione à cena um objeto {"type":"scan","params":{"src":"scans/<nome>.json"}}.', input_schema: { type: 'object', properties: { nome: { type: 'string' }, modo: { type: 'string', enum: ['fast', 'balanced', 'ultra'] } }, required: ['nome'] } },
];
const SCHEMA = Object.fromEntries(TOOLS.map(t => [t.name, t.input_schema]));
function validar(nome, inp) {
  const s = SCHEMA[nome]; if (!s) return 'ferramenta desconhecida'; if (!inp || typeof inp !== 'object' || Array.isArray(inp)) return 'entrada não é um objeto';
  for (const k of s.required || []) if (inp[k] === undefined) return `faltou "${k}"`;
  for (const [k, def] of Object.entries(s.properties || {})) { const v = inp[k]; if (v === undefined) continue; const t = def.type;
    if (t === 'string' && typeof v !== 'string') return `"${k}" deve ser texto`; if (t === 'integer' && !Number.isInteger(v)) return `"${k}" deve ser inteiro`; if (t === 'boolean' && typeof v !== 'boolean') return `"${k}" deve ser booleano`; if (t === 'array' && !Array.isArray(v)) return `"${k}" deve ser lista`; if (def.enum && !def.enum.includes(v)) return `"${k}" inválido`; }
  return null;
}

// ------------------------------------------------------------------ UI do chat
const msgs = () => $('#iaMsgs');
function bolha(cls, texto = '') { const d = document.createElement('div'); d.className = 'msg ' + cls; d.textContent = texto; msgs().append(d); msgs().scrollTop = 1e9; return d; }
const rolar = () => { msgs().scrollTop = 1e9; };

async function sdk() {
  const key = $('#iaKey').value.trim(); if (!key) throw new Error('Cole sua chave da API Anthropic no campo acima (ela fica só neste navegador). Crie uma em console.anthropic.com.');
  localStorage.setItem('nexo-ia-key', key);
  if (!client || client._k !== key) { const { default: Anthropic } = await import('https://esm.sh/@anthropic-ai/sdk'); client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true }); client._k = key; client._A = Anthropic; }
  return client;
}

let sistema = null;
async function system() { if (sistema) return sistema; let ctx = ''; try { ctx = await C.api('/api/ia/contexto'); } catch (e) { } sistema = PREAMBULO + (ctx ? '\n\n# Documentação da engine Nexo (AGENTS.md + skills)\n\n' + ctx : ''); return sistema; }

function estadoProjeto() {
  const { S } = C; const n = S.scene ? (S.scene.objects || []).length : 0;
  return `[Studio] projeto: ${S.proj ? S.proj.caminho : '?'} (${S.proj && S.proj.tipo === 'projeto' ? 'editável, cena em scene.json com ' + n + ' objetos' : 'exemplo em HTML: só leitura; peça para criar um projeto para editar'}). Selecionado: ${S.sel || 'nada'}. Modo: ${S.modo}.`;
}

// imagens grandes → JPEG até 1568 px (economiza tokens)
async function paraBase64(file, max = 1568) {
  const img = await createImageBitmap(file); const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.86).split(',')[1];
}

async function enviar() {
  if (rodando) { rodando.abort(); return; }
  const texto = $('#iaIn').value.trim(); if (!texto && !anexos.length) return;
  let cli; try { cli = await sdk(); } catch (e) { bolha('erro', e.message); return; }
  const content = [];
  for (const f of anexos) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: await paraBase64(f) } });
  content.push({ type: 'text', text: estadoProjeto() + '\n\n' + (texto || '(veja as fotos)') });
  const ub = bolha('user', texto); for (const f of anexos) { const i = document.createElement('img'); i.src = URL.createObjectURL(f); ub.append(i); }
  C.S.iaFotos = anexos.length ? anexos.slice() : C.S.iaFotos; anexos = []; $('#iaAnexos').innerHTML = ''; $('#iaIn').value = '';
  conv.push({ role: 'user', content });
  await laco(cli);
}

async function laco(cli) {
  const btn = $('#iaEnviar'); btn.textContent = 'Parar'; const sys = await system();
  const model = $('#iaModel').value.trim() || 'claude-opus-5-5', effort = $('#iaEsforco').value;
  const fallback = /^claude-(opus-5|fable-5|sonnet-5-5)/.test(model);
  let falhasJson = 0;
  try {
    for (let volta = 0; volta < 80; volta++) {
      const params = { model, max_tokens: 64000, thinking: { type: 'adaptive' }, output_config: { effort }, system: [{ type: 'text', text: sys, cache_control: { type: 'ephemeral' } }], tools: TOOLS, messages: conv };
      if (fallback) { params.betas = ['server-side-fallback-2026-07-01']; params.fallbacks = 'default'; }
      const stream = fallback ? cli.beta.messages.stream(params) : cli.messages.stream(params);
      rodando = stream; let bot = null;
      stream.on('text', d => { if (!bot) bot = bolha('bot'); bot.textContent += d; rolar(); });
      stream.on('streamEvent', ev => { if (ev.type === 'content_block_start' && ev.content_block.type === 'tool_use') { bot = null; const t = bolha('tool', '⚙ ' + ev.content_block.name + '…'); t.dataset.id = ev.content_block.id; } });
      let msg;
      try { msg = await stream.finalMessage(); falhasJson = 0; }
      catch (e) { if (stream.aborted || (e && e.name === 'APIUserAbortError')) { bolha('tool', '— parado —'); return; }
        if (e instanceof cli._A.APIError || falhasJson++ >= 2) throw e; bolha('tool err', 'entrada de ferramenta ilegível, repetindo a volta…'); continue; }
      if (msg.stop_reason === 'refusal') { bolha('erro', 'O modelo recusou este pedido.'); conv.push({ role: 'assistant', content: msg.content.length ? msg.content : [{ type: 'text', text: '(recusado)' }] }); return; }
      conv.push({ role: 'assistant', content: msg.content });
      if (msg.stop_reason === 'pause_turn') continue;
      const usos = msg.content.filter(b => b.type === 'tool_use');
      if (!usos.length) return;
      if (msg.stop_reason === 'max_tokens') { bolha('erro', 'A resposta ficou grande demais e foi cortada no meio de uma ferramenta. Peça em partes menores.'); conv.pop(); return; }
      const resultados = [];
      for (const u of usos) {
        const marca = [...document.querySelectorAll('.msg.tool')].find(x => x.dataset.id === u.id);
        const erro = validar(u.name, u.input);
        if (erro) { resultados.push({ type: 'tool_result', tool_use_id: u.id, is_error: true, content: JSON.stringify({ INVALID_JSON: erro + ': ' + JSON.stringify(u.input).slice(0, 400) }) }); marca && (marca.textContent = `⚙ ${u.name}: ${erro}`, marca.classList.add('err')); continue; }
        if (marca) marca.textContent = '⚙ ' + rotulo(u);
        try { const r = await FERR[u.name](u.input); resultados.push({ type: 'tool_result', tool_use_id: u.id, content: r }); }
        catch (e) { resultados.push({ type: 'tool_result', tool_use_id: u.id, is_error: true, content: String(e.message || e) }); marca && (marca.textContent += ' ✘ ' + e.message, marca.classList.add('err')); }
      }
      conv.push({ role: 'user', content: resultados });
    }
    bolha('tool', 'limite de voltas atingido; diga "continue" para seguir.');
  } catch (e) {
    let m = e.message || String(e); if (e.status === 401) m = 'Chave inválida (401). Confira a chave da API.'; else if (e.status === 429) m = 'Limite de uso atingido (429). Espere um pouco.';
    bolha('erro', m);
  } finally { rodando = null; btn.textContent = 'Enviar'; }
}
function rotulo(u) { const i = u.input || {}; switch (u.name) { case 'escrever_arquivo': return `gravando ${i.caminho}`; case 'ler_arquivo': return `lendo ${i.caminho}`; case 'editar_cena': return `cena: ${(i.operacoes || []).map(o => o.op + ' ' + (o.id || (o.objeto && (o.objeto.name || o.objeto.id)) || '')).join(', ').slice(0, 160)}`; case 'executar_js': return 'js: ' + String(i.codigo).slice(0, 80); default: return u.name; } }

// ------------------------------------------------------------------ ferramentas
const limpa = c => { c = String(c || '').replace(/\\/g, '/'); if (c.split('/').includes('..')) throw new Error('caminho com ".." não é permitido'); return c; };
const absoluto = c => { c = limpa(c); return c.startsWith('/') ? c : C.S.dir + c.replace(/^\.\//, ''); };
const errosDepois = async (t0, ms = 1800) => { await new Promise(r => setTimeout(r, ms)); const e = C.S.logs.filter(l => l.t >= t0 && (l.nivel === 'error' || l.nivel === 'warn')); return e.length ? '\nConsole depois da mudança:\n' + e.slice(-12).map(l => `[${l.nivel}] ${l.texto}`).join('\n') : '\nSem erros no console.'; };
const exigeProjeto = () => { if (!C.S.proj || C.S.proj.tipo !== 'projeto') throw new Error('o que está aberto é um exemplo (só leitura). Peça ao usuário para criar um projeto com o botão Novo, ou grave em outro projeto.'); };

// ------------------------------------------------------------------ robô → IA (relatório + fotos agrupadas numa única mensagem/chamada)
const semImagens = v => { try { return JSON.parse(JSON.stringify(v, (k, x) => (k === 'print' || k === 'imagem' || k === 'dataURL') ? undefined : x)); } catch (e) { return v; } };
/** resumo textual/enxuto do relatório do robô (sem base64; as fotos vão como blocos de imagem) */
export function resumoRoboParaIA(rep) {
  return { nota: rep.nota, ok: rep.ok, problemas: rep.problemas, avisos: rep.avisos, zerou: !!(rep.jogo && rep.jogo.zerou), duracao_s: rep.duracao_s, fotos: (rep.fotos || []).length, fotosResumo: rep.fotosResumo,
    mapa: rep.mapa && { alcancaveis: rep.mapa.alcancaveis, nos: rep.mapa.nos, brechas: semImagens(rep.mapa.brechas) },
    jogo: rep.jogo && { visitados: (rep.jogo.visitados || []).length, zerou: rep.jogo.zerou, tempo_s: rep.jogo.tempo_s, distancia_m: rep.jogo.distancia_m, tour: rep.jogo.tour },
    estrutura: semImagens(rep.estrutura), objetos: semImagens(rep.objetos),
    bake: rep.bake && rep.bake.ok ? { arquivo: rep.bake.arquivo, celulas: rep.bake.celulas, bytes: rep.bake.bytes, leve: rep.bake.leve, tempo_s: rep.bake.tempo_s, medias: rep.bake.medias, opcoes: rep.bake.opcoes } : undefined,
    multiplayer: rep.multiplayer && { entrou: rep.multiplayer.entrou, problemas: rep.multiplayer.problemas },
    ui: rep.ui && { elementos: rep.ui.elementos.length, problemas: rep.ui.problemas }, fps: rep.fps, erros: rep.erros, resumo: rep.texto };
}
function legendaFoto(f) {
  const cab = `[foto #${f.n} · grupo=${f.grupo} · ${f.rotulo || f.tipo}${f.onde ? ' · local ' + f.onde : ''}${f.objeto ? ' · objeto ' + f.objeto : ''}${f.resultado ? ' · resultado: ' + f.resultado : ''}]`;
  const er = f.erro ? ` ERRO DETECTADO PELO ROBÔ: [${f.erro.codigo}] (${f.erro.tipo}, gravidade ${f.erro.gravidade}) ${f.erro.descricao}` : ' (sem erro detectado nesta foto)';
  const ac = (f.achados || []).length ? ' Achados: ' + f.achados.map(a => `[${a.codigo}] ${a.descricao}`).join(' | ') : '';
  return cab + er + ac;
}
/** monta o conteúdo (blocos de texto + imagens) de UMA mensagem de usuário com relatório + todas as fotos agrupadas */
export function montarMensagemRobo(rep) {
  if (rep.prancha && rep.analise) return [{ type: 'text', text: `O robô jogou, percorreu o mapa, testou interface, sons e desempenho, e juntou tudo NESTA imagem única. Os números das fotos são os mesmos no mapa, na imagem e no texto. Olhe a imagem inteira, julgue também o que ele não sabe medir e corrija TODOS os problemas de uma vez (cena/scripts). Se precisar ampliar uma foto, use ver_foto_robo com o número dela.\n\n${rep.analise}` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: rep.prancha.split(',')[1] } }];
  const todas = rep.fotos || [], fotos = todas.filter(f => f && f.imagem);
  const resumo = resumoRoboParaIA(rep); let txt = JSON.stringify(resumo, null, 1); if (txt.length > 28000) txt = txt.slice(0, 28000) + '…(cortado)';
  const content = [{ type: 'text', text: `O robô de testes jogou o jogo, percorreu o mapa, fotografou e diagnosticou os problemas sozinho. RELATÓRIO + FOTOS AGRUPADAS (${fotos.length} imagens${todas.length > fotos.length ? `; ${todas.length - fotos.length} sem imagem por limite` : ''}) estão nesta única mensagem. Cada foto vem logo depois da legenda com grupo, lugar/posição, objeto e o tipo de erro/achado detectado pelo próprio robô. Analise as fotos junto com o relatório, encontre as causas e corrija TODOS os problemas de uma vez no projeto (cena/scripts/arquivos do projeto), sem pedir novas fotos antes de tentar; depois rode o robô de novo se precisar. Em CADA foto, verifique se o objeto/efeito/água/poça/lago é condizente com o que foi proposto criar (formato orgânico/natural, bordas, escala, material, iluminação): água ou poça quadrada/retangular é erro e deve virar forma orgânica (água com params.forma:'organico'; poça com shape F.disc + noise). Verifique também se o objetivo final só libera depois de cumprir a cadeia de etapas (Goal com params.requer).\n\n${txt}` }];
  for (const f of fotos) { content.push({ type: 'text', text: legendaFoto(f) }); content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: String(f.imagem).split(',')[1] || '' } }); }
  return content;
}
/** botão "Corrigir tudo com IA": envia relatório + fotos numa única chamada (uma mensagem de usuário) ao assistente */
export async function corrigirComRobo(rep) {
  const r = rep || C.S.ultimoRobo; if (!r) throw new Error('rode o robô primeiro');
  if (rodando) { try { rodando.abort(); } catch (e) { } for (let i = 0; i < 20 && rodando; i++) await new Promise(q => setTimeout(q, 50)); }
  let cli; try { cli = await sdk(); } catch (e) { bolha('erro', e.message); throw e; }
  const content = montarMensagemRobo(r), fotos = (r.fotos || []).filter(f => f && f.imagem);
  const ub = bolha('user', `Relatório do robô (nota ${r.nota}/100, ${(r.problemas || []).length} problema(s)) + ${r.prancha ? 'imagem única com ' + fotos.length : fotos.length} foto(s) para corrigir tudo numa única vez.`);
  for (const f of r.prancha ? [{ imagem: r.prancha, n: 0, rotulo: 'prancha do robô' }] : fotos) { const i = document.createElement('img'); i.src = f.imagem; i.title = `#${f.n} ${f.rotulo || ''}`; i.style.cssText = 'max-width:120px;max-height:84px;border-radius:4px;margin:3px 3px 0 0;border:1px solid #444'; ub.append(i); }
  conv.push({ role: 'user', content });
  await laco(cli);
}

const FERR = {
  async listar_arquivos({ pasta = '' }) { const l = await C.api('/api/arquivos?dir=' + encodeURIComponent(absoluto(pasta || '.').replace(/\/\.$/, '/'))); return l.map(f => (f.dir ? f.path + '/' : `${f.path}  (${f.size} B)`)).join('\n') || '(vazio)'; },
  async ler_arquivo({ caminho, de_linha, linhas }) { let t = await C.api('/api/arquivo?path=' + encodeURIComponent(absoluto(caminho)) + '&t=' + Date.now()); if (typeof t !== 'string') t = JSON.stringify(t, null, 2);
    let L = t.split('\n'); const ini = Math.max(1, de_linha || 1); const n = linhas || (L.length > 1500 && !de_linha ? 1500 : L.length); const corte = L.slice(ini - 1, ini - 1 + n);
    return (ini > 1 || corte.length < L.length ? `(linhas ${ini}–${ini + corte.length - 1} de ${L.length})\n` : '') + corte.join('\n'); },
  async escrever_arquivo({ caminho, conteudo }) { exigeProjeto(); const c = limpa(caminho); if (c.startsWith('/')) throw new Error('use caminho relativo ao projeto');
    const p = C.S.dir + c.replace(/^\.\//, ''); if (p.endsWith('.json')) { try { JSON.parse(conteudo); } catch (e) { throw new Error('JSON inválido: ' + e.message); } }
    const t0 = Date.now(); await C.api('/api/arquivo?path=' + encodeURIComponent(p), { method: 'PUT', body: conteudo }); C.atividade('IA gravou ' + c);
    if (c === 'scene.json') { await C.lerCena(); C.renderHier(); C.renderInsp(); }
    return `gravado ${c} (${conteudo.length} caracteres).` + await errosDepois(t0, /\.(js|html)$/.test(c) ? 3500 : 1800); },
  async editar_cena({ operacoes }) { exigeProjeto(); const S = C.S; if (!S.scene) await C.lerCena(); if (!S.scene) throw new Error('o projeto não tem scene.json');
    S.scene.objects = S.scene.objects || []; const feitos = []; const ids = new Set(); const walk = l => l.forEach(o => { ids.add(o.id); o.children && walk(o.children); }); walk(S.scene.objects);
    const achar = (id, l = S.scene.objects) => { for (const o of l) { if (o.id === id) return { o, l }; if (o.children) { const r = achar(id, o.children); if (r) return r; } } return null; };
    for (const op of operacoes) {
      if (op.op === 'adicionar') { const o = op.objeto; if (!o || !o.type) throw new Error('adicionar: objeto sem type'); if (!o.id) { let b = String(o.name || o.type).toLowerCase().replace(/[^\w]+/g, '_'), i = 1, id = b; while (ids.has(id)) id = b + '_' + (++i); o.id = id; } if (ids.has(o.id) && achar(o.id)) throw new Error('id repetido: ' + o.id); ids.add(o.id);
        let alvo = S.scene.objects; if (op.dentro) { const p = achar(op.dentro); if (!p) throw new Error('não achei o pai ' + op.dentro); alvo = p.o.children || (p.o.children = []); }
        alvo.push(o); feitos.push('+' + o.id); }
      else if (op.op === 'alterar') { const r = achar(op.id); if (!r) throw new Error('não achei o id ' + op.id); const c = { ...(op.campos || {}) }; if (c.params && r.o.params) { c.params = { ...r.o.params, ...c.params }; } Object.assign(r.o, c); for (const [k, v] of Object.entries(r.o)) if (v === null) delete r.o[k]; feitos.push('~' + op.id); }
      else if (op.op === 'remover') { const r = achar(op.id); if (!r) throw new Error('não achei o id ' + op.id); r.l.splice(r.l.indexOf(r.o), 1); feitos.push('-' + op.id); }
      else if (op.op === 'cena') { const c = { ...(op.campos || {}) }; delete c.objects; Object.assign(S.scene, c); feitos.push('cena'); }
      else throw new Error('operação desconhecida: ' + op.op);
    }
    const t0 = Date.now(); await C.salvarCena(true); C.renderHier(); C.renderInsp(); C.atividade('IA: ' + feitos.join(' ').slice(0, 80));
    return `ok: ${feitos.join(', ')} (cena com ${S.scene.objects.length} objetos na raiz).` + await errosDepois(t0, 1500); },
  async executar_js({ codigo }) { const c = /\breturn\b/.test(codigo) || codigo.includes(';') ? codigo : 'return ' + codigo; const r = await C.pedir('eval', { code: c }, 'eval', 20000); return String(r.result ?? 'undefined').slice(0, 12000); },
  async ver_tela() { const shot = await C.pedir('shot', { width: 1024 }, 'shot', 10000); let desc = ''; try { desc = await C.pedir('describe', {}, 'describe', 8000); } catch (e) { }
    if (shot.error) return 'não consegui capturar a tela: ' + shot.error + '\n' + desc;
    return [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: shot.data.split(',')[1] } }, { type: 'text', text: String(desc || '').slice(0, 8000) }]; },
  async ler_console({ quantas = 40 }) { const L = C.S.logs.slice(-Math.min(200, quantas)); const e = L.filter(l => l.nivel === 'error' || l.nivel === 'warn'), o = L.filter(l => !(l.nivel === 'error' || l.nivel === 'warn')); return [...e, ...o].map(l => `[${l.nivel}] ${l.texto}`).join('\n') || '(console vazio)'; },
  async rodar_robo({ multiplayer = false, tempo_max_s = 240, assar_luz = false }) { C.abaAtiva('robo'); const rep = await C.rodarRobo({ multiplayer, tempoMax: tempo_max_s, bake: assar_luz }); C.ultimoRobo = C.S.ultimoRobo = rep; C.abaAtiva('ia');
    if (rep && rep.bake && rep.bake.ok && rep.bake.dados && C.S.proj && C.S.proj.tipo === 'projeto') { try { const arq = rep.bake.arquivo || 'scripts/bake-luz.json'; await C.api('/api/arquivo?path=' + encodeURIComponent(C.S.dir + arq.replace(/^\.?\//, '')), { method: 'PUT', body: JSON.stringify(rep.bake.dados) }); delete rep.bake.dados; } catch (e) { } }
    if (!rep.fotos || !rep.fotos.length) return 'O robô não gerou fotos nesta rodada. Relatório:\n' + JSON.stringify(resumoRoboParaIA(rep)).slice(0, 26000);
    return montarMensagemRobo(rep); },
  async ver_foto_robo({ numeros }) { const r = C.S.ultimoRobo; if (!r) throw new Error('rode rodar_robo primeiro'); const out = []; for (const n of [].concat(numeros).slice(0, 4)) { const f = (r.fotos || []).find(x => x.n === +n); if (!f || !f.imagem) { out.push({ type: 'text', text: `não há foto #${n}` }); continue; } out.push({ type: 'text', text: legendaFoto(f) }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: f.imagem.split(',')[1] } }); } return out; },
  async escanear_fotos({ nome, modo = 'fast' }) { exigeProjeto(); const f = C.S.iaFotos; if (!f || !f.length) throw new Error('nenhuma foto anexada na conversa. Peça ao usuário para anexar fotos (📎).');
    const { ir, arquivo } = await C.escanear(f, { nome, modo }); const r = C.resumoScan(ir);
    return `scan gravado em ${arquivo}. Piso ${r.piso}, ${r.paredes} paredes, ${r.aberturas} portas/janelas, objetos: ${r.objetos.join(', ')}.\nUse {"type":"scan","id":"scan_${nome}","params":{"src":"${arquivo}"},"position":[0,0,0]} na cena. O ambiente é colocado com o canto/centro do piso na posição dada; cada móvel vira objeto com colisão.`; },
};

// ------------------------------------------------------------------ início
export function iniciarIA(ctx) {
  C = ctx;
  $('#iaKey').value = localStorage.getItem('nexo-ia-key') || '';
  const mdl = localStorage.getItem('nexo-ia-model'); if (mdl) $('#iaModel').value = mdl;
  $('#iaModel').addEventListener('change', e => localStorage.setItem('nexo-ia-model', e.target.value.trim()));
  $('#iaForm').addEventListener('submit', ev => { ev.preventDefault(); enviar(); });
  $('#iaIn').addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); enviar(); } });
  $('#iaLimpar').addEventListener('click', () => { if (rodando) rodando.abort(); conv = []; msgs().innerHTML = ''; sistema = null; bolha('tool', 'conversa nova'); });
  $('#iaFotos').addEventListener('change', ev => { anexos.push(...ev.target.files); ev.target.value = ''; const box = $('#iaAnexos'); box.innerHTML = ''; for (const f of anexos) { const i = document.createElement('img'); i.src = URL.createObjectURL(f); box.append(i); } });
  bolha('tool', 'Peça um jogo ou uma mudança. A IA lê a documentação da engine (AGENTS.md e skills/), grava os arquivos do projeto e você vê tudo surgir no jogo ao lado. Anexe fotos (📎) para recriar um ambiente real com o scanner.');
}

/** para testes automáticos: troca o cliente da API por um simulado */
export const __teste = { setClient(c) { client = c; client._k = $('#iaKey').value.trim(); }, ferramentas: FERR, conv: () => conv };
