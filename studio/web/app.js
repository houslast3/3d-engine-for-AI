// Nexo Studio — editor web. Fala com o servidor Rust (/api/*) e com o jogo no iframe (postMessage, nexo/live.js).
import { iniciarIA, corrigirComRobo } from '/studio/ia.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v); } for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) e.append(k.nodeType ? k : String(k)); return e; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const r3 = v => Math.round(v * 1000) / 1000;

async function api(url, o = {}) {
  if (o.json !== undefined) { o.body = JSON.stringify(o.json); o.headers = { 'content-type': 'application/json', ...(o.headers || {}) }; if (!o.method) o.method = 'POST'; }
  const r = await fetch(url, o); const ct = r.headers.get('content-type') || '';
  const d = ct.includes('json') ? await r.json() : ct.startsWith('text') ? await r.text() : await r.blob();
  if (!r.ok) throw new Error((d && d.erro) || d || r.statusText); return d;
}
export const toast = (t, ms = 2600) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), ms); };

// ------------------------------------------------------------------ estado
const S = {
  projetos: [], proj: null, dir: '/projetos/', scene: null, sceneText: '', sel: null, entidades: [], modo: 'play', ferramenta: 'translate',
  arquivos: [], aberto: null, tipos: [], sons: [], info: {}, pronto: false, salvando: 0, proprias: new Map(), logs: [],
};
window.S = S;
const frame = $('#jogo');
const enviar = (m) => { try { frame.contentWindow.postMessage(m, '*'); } catch (e) { } };
const pendentes = new Map(); let nPed = 0;
/** pede algo ao jogo e espera a resposta (eval, shot, describe, robo) */
export function pedir(cmd, extra = {}, tipo = cmd, ms = 30000) {
  return new Promise((res, rej) => { const id = ++nPed; const t = setTimeout(() => { pendentes.delete(id); rej(new Error('o jogo não respondeu (' + cmd + ')')); }, ms); pendentes.set(id, { tipo, res: v => { clearTimeout(t); res(v); } }); enviar({ cmd, id, ...extra }); });
}
const resolver = (tipo, id, v) => { for (const [k, p] of pendentes) if (p.tipo === tipo && (id === undefined || id === k)) { pendentes.delete(k); p.res(v); return true; } return false; };

// ------------------------------------------------------------------ console
const cons = $('#console'); let nErr = 0;
export function log(texto, nivel = 'log') {
  S.logs.push({ t: Date.now(), nivel, texto: String(texto).slice(0, 2000) }); if (S.logs.length > 400) S.logs.shift();
  const d = el('div', { class: nivel }, texto); cons.append(d); if (cons.children.length > 800) cons.firstChild.remove(); cons.scrollTop = cons.scrollHeight;
  if (nivel === 'error') { nErr++; $('#nErr').textContent = nErr; $('#nErr').classList.add('on'); }
}
$('#evalForm').addEventListener('submit', async ev => { ev.preventDefault(); const code = $('#evalIn').value.trim(); if (!code) return; log('› ' + code, 'info'); $('#evalIn').value = '';
  const c = /^(return|const|let|var|if|for|await|game\.\w+\s*=)/.test(code) || code.includes(';') ? code : 'return ' + code;
  try { const r = await pedir('eval', { code: c }); log(r.result ?? 'undefined', String(r.result).startsWith('ERRO') ? 'error' : 'res'); } catch (e) { log(e.message, 'error'); } });

// ------------------------------------------------------------------ atividade ao vivo (arquivos mudando)
function atividade(t) { const a = $('#atividade'); a.textContent = t; a.classList.add('on'); clearTimeout(atividade.t); atividade.t = setTimeout(() => a.classList.remove('on'), 3500); }

// ------------------------------------------------------------------ projetos
async function carregarProjetos(escolher) {
  S.projetos = await api('/api/projetos');
  const sel = $('#proj'); sel.innerHTML = '';
  const g1 = el('optgroup', { label: 'Projetos' }), g2 = el('optgroup', { label: 'Exemplos (só leitura da cena)' });
  for (const p of S.projetos) (p.tipo === 'projeto' ? g1 : g2).append(el('option', { value: p.caminho }, p.titulo || p.nome));
  if (g1.children.length) sel.append(g1); sel.append(g2);
  const alvo = escolher || new URLSearchParams(location.search).get('p') || localStorage.getItem('nexo-studio-proj') || (S.projetos[0] && S.projetos[0].caminho);
  if (alvo) { sel.value = alvo; await abrirProjeto(alvo); }
}
$('#proj').addEventListener('change', e => abrirProjeto(e.target.value));

let sse = null;
async function abrirProjeto(caminho) {
  const p = S.projetos.find(x => x.caminho === caminho) || { caminho, tipo: caminho.endsWith('.html') ? 'exemplo' : 'projeto', titulo: caminho };
  S.proj = p; S.dir = caminho.endsWith('/') ? caminho : caminho.slice(0, caminho.lastIndexOf('/') + 1);
  localStorage.setItem('nexo-studio-proj', caminho); history.replaceState(null, '', '?p=' + encodeURIComponent(caminho));
  S.sel = null; S.entidades = []; S.pronto = false; S.scene = null; S.sceneText = '';
  if (p.tipo === 'projeto') await lerCena();
  frame.src = caminho + (caminho.includes('?') ? '&' : '?') + 'studio';
  renderHier(); renderInsp(); await listarArquivos();
  if (sse) sse.close();
  sse = new EventSource('/api/events?dir=' + encodeURIComponent(S.dir));
  sse.addEventListener('file', ev => { const { path } = JSON.parse(ev.data); arquivoMudou(path); });
  document.title = (p.titulo || 'Nexo') + ' — Nexo Studio';
}

async function lerCena() {
  try { const t = await api('/api/arquivo?path=' + encodeURIComponent(S.dir + 'scene.json') + '&t=' + Date.now()); const txt = typeof t === 'string' ? t : JSON.stringify(t, null, 2); S.sceneText = txt; S.scene = typeof t === 'string' ? JSON.parse(t) : t; }
  catch (e) { S.scene = null; }
}

async function arquivoMudou(path) {
  const rel = path.slice(S.dir.length);
  const meu = S.proprias.get(path); if (meu && Date.now() - meu < 1500) { S.proprias.delete(path); } else atividade('✎ ' + rel + ' mudou');
  if (/scene\.json$/.test(path) && path === S.dir + 'scene.json') { await lerCena(); renderHier(); if (!document.activeElement || !$('#insp').contains(document.activeElement)) renderInsp(); flashHier(); }
  if (S.aberto && S.aberto.path === path && !S.aberto.sujo) abrirArquivo(path, true);
  listarArquivosDepois();
}
let tArq = 0; const listarArquivosDepois = () => { clearTimeout(tArq); tArq = setTimeout(listarArquivos, 400); };

// ------------------------------------------------------------------ cena (scene.json) — fonte da verdade dos projetos
const objetos = () => (S.scene && S.scene.objects) || [];
function acharObj(id, lista = objetos(), pai = null) { for (const o of lista) { if (o.id === id) return { o, lista, pai }; if (o.children) { const r = acharObj(id, o.children, o); if (r) return r; } } return null; }
function idNovo(base) { base = String(base || 'obj').replace(/[^\w-]/g, '').toLowerCase() || 'obj'; const ids = new Set(); const walk = l => l.forEach(o => { ids.add(o.id); o.children && walk(o.children); }); walk(objetos()); let i = 1, id = base; while (ids.has(id)) id = base + '_' + (++i); return id; }
let tSalvar = 0;
export function salvarCena(agora = false) {
  if (!S.scene) return Promise.resolve();
  clearTimeout(tSalvar);
  const go = async () => { const path = S.dir + 'scene.json'; S.proprias.set(path, Date.now()); const txt = JSON.stringify(S.scene, null, 2); S.sceneText = txt;
    try { await api('/api/arquivo?path=' + encodeURIComponent(path), { method: 'PUT', body: txt }); } catch (e) { log('salvar cena: ' + e.message, 'error'); toast('Erro ao salvar: ' + e.message); } };
  if (agora) return go();
  return new Promise(r => { tSalvar = setTimeout(() => go().then(r), 250); });
}

// ------------------------------------------------------------------ hierarquia
function renderHier() {
  const h = $('#hier'); h.innerHTML = ''; const f = $('#filtro').value.trim().toLowerCase();
  let n = 0;
  const linha = (id, nome, tipo, nivel, extra = '') => { n++; if (f && !(`${nome} ${tipo} ${id}`.toLowerCase().includes(f))) return;
    h.append(el('div', { class: 'item' + (S.sel === id ? ' sel' : '') + extra, 'data-id': id, style: `padding-left:${10 + nivel * 14}px`, onclick: () => selecionar(id, true) }, nome || id || '(sem nome)', el('span', { class: 't' }, tipo))); };
  if (S.scene) { const walk = (l, nv) => l.forEach(o => { linha(o.id, o.name || o.id, o.type, nv); if (o.children) walk(o.children, nv + 1); }); walk(objetos(), 0); }
  else for (const e of S.entidades) linha(e.id || e.name, e.name, e.type, 0);
  $('#nObj').textContent = n ? `(${n})` : '';
  if (!n) h.append(el('div', { class: 'item dir' }, S.pronto ? 'cena vazia' : 'carregando…'));
}
$('#filtro').addEventListener('input', renderHier);
function flashHier() { const s = $('#hier .item.sel'); if (s) { s.classList.remove('flash'); void s.offsetWidth; s.classList.add('flash'); } }

function selecionar(id, avisarJogo) {
  S.sel = id || null; renderHier(); renderInsp(); atualizaSomAlvo();
  if (avisarJogo) { if (S.modo !== 'edit' && id) setModo('edit'); enviar({ cmd: 'select', id: S.scene ? id : null, name: S.scene ? undefined : id }); }
}

// ------------------------------------------------------------------ inspetor
function renderInsp() {
  const box = $('#insp'); box.innerHTML = '';
  if (!S.sel) { box.append(el('p', { class: 'muted' }, 'Clique num objeto na cena (modo Editar) ou na lista.'), S.scene ? el('div', { class: 'acoes' }, el('button', { onclick: () => dialogoAdicionar() }, '＋ Adicionar objeto'), el('button', { onclick: () => editarCenaGlobal() }, 'Ambiente / jogador / UI')) : null); return; }
  if (!S.scene) { const e = S.entidades.find(x => (x.id || x.name) === S.sel);
    box.append(el('h3', {}, e ? e.name : S.sel), el('div', { class: 'tipo' }, e ? e.type : ''), el('div', { class: 'aviso' }, 'Este é um exemplo montado em código (HTML). Para editar e salvar posições, crie um projeto (Novo) — a cena fica em scene.json.'));
    if (e) box.append(el('div', { class: 'campo' }, el('span', {}, 'posição'), el('code', {}, e.position.join(', '))), el('div', { class: 'campo' }, el('span', {}, 'scripts'), el('code', {}, (e.scripts || []).join(', ') || '—')));
    return; }
  const r = acharObj(S.sel); if (!r) { box.append(el('p', { class: 'muted' }, 'Objeto não está na cena salva (' + S.sel + ').')); return; }
  const o = r.o;
  const nome = el('input', { type: 'text', value: o.name || '' }); nome.addEventListener('change', () => { o.name = nome.value; salvarCena(); renderHier(); });
  box.append(el('h3', {}, o.name || o.id), el('div', { class: 'tipo' }, `${o.type}  ·  id: ${o.id}`));
  box.append(el('div', { class: 'campo' }, el('span', {}, 'nome'), nome));
  const vec = (rot, chave, def) => { const v = (o[chave] ?? def).slice ? [...(Array.isArray(o[chave]) ? o[chave] : (typeof o[chave] === 'number' ? [o[chave], o[chave], o[chave]] : def))] : def;
    const g = el('div', { class: 'v3' }); ['x', 'y', 'z'].forEach((a, i) => { const inp = el('input', { type: 'number', step: chave === 'rotation' ? 5 : 0.1, value: r3(v[i] ?? def[i]) });
      inp.addEventListener('change', () => { const atual = Array.isArray(o[chave]) ? [...o[chave]] : (typeof o[chave] === 'number' ? [o[chave], o[chave], o[chave]] : [...def]); atual[i] = parseFloat(inp.value) || 0; o[chave] = atual; salvarCena(); });
      g.append(el('label', {}, el('i', {}, a), inp)); });
    box.append(el('div', { class: 'campo' }, el('span', {}, rot), g)); };
  vec('posição', 'position', [0, 0, 0]); vec('rotação (graus)', 'rotation', [0, 0, 0]); vec('escala', 'scale', [1, 1, 1]);
  const jsonCampo = (rot, chave, linhas = 5, def) => { const ta = el('textarea', { rows: linhas, spellcheck: 'false' }); ta.value = o[chave] === undefined ? (def ?? '') : JSON.stringify(o[chave], null, 1);
    const aplica = () => { const t = ta.value.trim(); try { if (!t) delete o[chave]; else o[chave] = JSON.parse(t); ta.classList.remove('bad'); salvarCena(); } catch (e) { ta.classList.add('bad'); toast('JSON inválido em ' + rot); } };
    ta.addEventListener('change', aplica); ta.addEventListener('keydown', ev => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); aplica(); } });
    box.append(el('div', { class: 'campo' }, el('span', {}, rot), ta)); };
  jsonCampo('parâmetros', 'params', 6); jsonCampo('scripts', 'scripts', 3); jsonCampo('tags', 'tags', 1);
  const som = el('input', { type: 'text', value: o.som3d ? (typeof o.som3d === 'string' ? o.som3d : JSON.stringify(o.som3d)) : '', placeholder: 'ex.: fire  (aba Sons 3D)' });
  som.addEventListener('change', () => { const v = som.value.trim(); if (!v) delete o.som3d; else { try { o.som3d = v.startsWith('{') || v.startsWith('[') ? JSON.parse(v) : v; } catch (e) { o.som3d = v; } } salvarCena(); });
  box.append(el('div', { class: 'campo' }, el('span', {}, 'som 3D'), som));
  box.append(el('div', { class: 'acoes' },
    el('button', { onclick: () => enviar({ cmd: 'focus' }) }, 'Focar'),
    el('button', { onclick: () => duplicar(o, r.lista) }, 'Duplicar'),
    el('button', { onclick: () => apagar(o, r.lista) }, 'Apagar'),
    el('button', { onclick: () => editarJSON(o) }, 'JSON completo')));
}

function duplicar(o, lista) { const c = JSON.parse(JSON.stringify(o)); const walk = x => { x.id = idNovo(x.id.replace(/_\d+$/, '')); (x.children || []).forEach(walk); }; walk(c); if (Array.isArray(c.position)) c.position = [c.position[0] + 1.5, c.position[1], c.position[2]]; lista.splice(lista.indexOf(o) + 1, 0, c); salvarCena(); selecionar(c.id); setTimeout(() => enviar({ cmd: 'select', id: c.id }), 700); }
function apagar(o, lista) { if (!confirm(`Apagar "${o.name || o.id}"?`)) return; lista.splice(lista.indexOf(o), 1); S.sel = null; salvarCena(); renderHier(); renderInsp(); enviar({ cmd: 'select', id: null }); }

// ------------------------------------------------------------------ diálogos
const dlg = $('#dlg'), dlgForm = $('#dlgForm');
function dialogo(titulo, corpo, botoes) { dlgForm.innerHTML = ''; dlgForm.append(el('h2', {}, titulo), ...[].concat(corpo), el('div', { class: 'fim' }, ...botoes)); dlg.showModal(); }
function editarJSON(o) {
  const ta = el('textarea', { rows: 18, spellcheck: 'false', style: 'width:100%;font:var(--mono)' }); ta.value = JSON.stringify(o, null, 2);
  dialogo('Objeto ' + o.id, ta, [el('button', { value: 'x' }, 'Cancelar'), el('button', { class: 'prim', onclick: ev => { ev.preventDefault(); try { const n = JSON.parse(ta.value); for (const k of Object.keys(o)) delete o[k]; Object.assign(o, n); if (!o.id) o.id = idNovo(o.type); salvarCena(); S.sel = o.id; renderHier(); renderInsp(); dlg.close(); } catch (e) { toast('JSON inválido: ' + e.message); } } }, 'Aplicar')]);
}
function editarCenaGlobal() {
  const c = { ...S.scene }; delete c.objects; const ta = el('textarea', { rows: 20, spellcheck: 'false', style: 'width:100%;font:var(--mono)' }); ta.value = JSON.stringify(c, null, 2);
  dialogo('Cena: ambiente, jogador, interface, pós-processo', [el('p', { class: 'muted' }, 'Tudo da cena menos a lista de objetos.'), ta], [el('button', { value: 'x' }, 'Cancelar'), el('button', { class: 'prim', onclick: ev => { ev.preventDefault(); try { const n = JSON.parse(ta.value); const objs = S.scene.objects; S.scene = { ...n, objects: objs }; salvarCena(); dlg.close(); } catch (e) { toast('JSON inválido: ' + e.message); } } }, 'Aplicar')]);
}
const TIPOS_COMUNS = ['box', 'sphere', 'cylinder', 'plane', 'wall', 'room', 'building', 'stairs', 'character', 'light', 'trigger', 'note', 'sign', 'prefab', 'car', 'animal', 'water', 'effect', 'scatter', 'scan'];
async function dialogoAdicionar() {
  if (!S.scene) return toast('Abra um projeto (exemplos são só leitura).');
  const tipos = S.tipos.length ? S.tipos : TIPOS_COMUNS;
  const grade = el('div', { class: 'tipos' }, ...tipos.map(t => el('button', { onclick: ev => { ev.preventDefault(); dlg.close(); adicionar({ type: t }); } }, t)));
  dialogo('Adicionar objeto', [el('p', { class: 'muted' }, 'Aparece na frente da câmera. Para coisas complexas, peça à IA.'), grade], [el('button', { value: 'x' }, 'Fechar')]);
}
const PADRAO = { box: { params: { size: [1, 1, 1], color: '#b08a5a' } }, sphere: { params: { radius: 0.5, color: '#7aa6c2' } }, cylinder: { params: { radius: 0.4, height: 1.2 } }, light: { params: { kind: 'point', color: '#ffd9a0', intensity: 3, distance: 12 } }, character: { name: 'Pessoa', params: { ai: 'wander', chatter: [['Pessoa', 'Que dia bonito!']] } }, trigger: { params: { size: [2, 2, 2] } }, note: { params: { title: 'Bilhete', text: 'Escreva aqui.' } }, sign: { params: { text: 'Placa' } }, wall: { params: { length: 4, height: 2.8 } }, room: { params: { size: [6, 3, 5] } }, scan: { params: { src: 'scans/sala.json' } } };
export async function pontoNaFrente() {
  try { const r = await pedir('eval', { code: `const d=new THREE.Vector3();game.camera.getWorldDirection(d);d.y=0;d.normalize();const p=game.camera.position.clone().addScaledVector(d,6);let y=0;try{const g=game.physics.groundAt(p.x,p.z);if(g!==null&&isFinite(g))y=g;}catch(e){}return [p.x,y,p.z].map(v=>Math.round(v*100)/100);` }, 'eval', 4000); return JSON.parse(r.result); } catch (e) { return [0, 0, 0]; }
}
export async function adicionar(obj) {
  const o = { id: idNovo(obj.id || obj.type), name: obj.name || obj.type, ...JSON.parse(JSON.stringify(PADRAO[obj.type] || {})), ...obj };
  if (!o.position) o.position = await pontoNaFrente();
  S.scene.objects = S.scene.objects || []; S.scene.objects.push(o); await salvarCena(true); S.sel = o.id; renderHier(); renderInsp();
  setTimeout(() => enviar({ cmd: 'select', id: o.id }), 600); return o;
}
$('#bAdd').addEventListener('click', dialogoAdicionar);

$('#bNovo').addEventListener('click', async () => {
  const modelos = await api('/api/modelos'); let esc = 1;
  const nome = el('input', { value: 'meu-jogo', required: true });
  const opcs = el('div', { class: 'opcs' }, ...modelos.map(m => el('button', { class: 'opc' + (m.id === 1 ? ' on' : ''), onclick: ev => { ev.preventDefault(); esc = m.id; $$('.opc', dlgForm).forEach(b => b.classList.remove('on')); ev.currentTarget.classList.add('on'); } }, m.nome, el('small', {}, m.descricao))));
  dialogo('Novo projeto', [el('label', {}, 'Nome', nome), el('label', {}, 'Modelo'), opcs], [el('button', { value: 'x' }, 'Cancelar'), el('button', { class: 'prim', onclick: async ev => { ev.preventDefault();
    try { const r = await api('/api/projetos', { json: { nome: nome.value, modelo: esc } }); dlg.close(); toast('Projeto criado'); await carregarProjetos(r.caminho); } catch (e) { toast(e.message); } } }, 'Criar')]);
});

// ------------------------------------------------------------------ modos / ferramentas
function setModo(m) { S.modo = m; $$('#modo button').forEach(b => b.classList.toggle('on', b.dataset.m === m)); enviar({ cmd: 'mode', mode: m }); $('#ferr').style.opacity = m === 'edit' ? 1 : 0.4;
  const d = $('#dica'); d.textContent = m === 'edit' ? 'Editar: botão direito gira · rodinha aproxima · clique seleciona · arraste o gizmo · W/E/R ferramentas · F foca' : ''; d.classList.toggle('on', m === 'edit'); }
$$('#modo button').forEach(b => b.addEventListener('click', () => setModo(b.dataset.m)));
function setFerr(t) { S.ferramenta = t; $$('#ferr button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); enviar({ cmd: 'tool', tool: t, snap: $('#snap').checked ? 0.5 : 0 }); }
$$('#ferr button').forEach(b => b.addEventListener('click', () => setFerr(b.dataset.t)));
$('#snap').addEventListener('change', () => setFerr(S.ferramenta));
$('#bRecarregar').addEventListener('click', () => enviar({ cmd: 'reload' }));
$('#bAba').addEventListener('click', () => window.open(S.proj.caminho, '_blank'));
addEventListener('keydown', ev => {
  const emCampo = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (ev.key === 'F5') { ev.preventDefault(); setModo('play'); frame.focus(); }
  else if (ev.key === 'F6') { ev.preventDefault(); setModo('edit'); }
  else if (!emCampo && S.modo === 'edit' && !ev.ctrlKey) { const k = ev.key.toLowerCase(); if (k === 'w') setFerr('translate'); else if (k === 'e') setFerr('rotate'); else if (k === 'r') setFerr('scale'); else if (k === 'f') enviar({ cmd: 'focus' }); else if (k === 'delete' && S.sel && S.scene) { const r = acharObj(S.sel); if (r) apagar(r.o, r.lista); } }
});

// ------------------------------------------------------------------ mensagens do jogo
addEventListener('message', ev => { const m = ev.data; if (!m || m.nexo !== 1 || ev.source !== frame.contentWindow) return;
  switch (m.type) {
    case 'ready': S.pronto = true; log(`▶ ${m.title || 'jogo'} pronto (${m.backend || ''})`, 'info'); enviar({ cmd: 'types' }); setModo(S.modo); setFerr(S.ferramenta); if (S.sel) enviar({ cmd: 'select', id: S.sel }); renderHier(); break;
    case 'entities': S.entidades = m.list || []; if (!S.scene) renderHier(); break;
    case 'types': S.tipos = m.list || []; if (m.sons && m.sons.length && !S.sons.length) S.sonsJogo = m.sons; break;
    case 'pick': if ((m.id || m.name) !== S.sel) { S.sel = S.scene ? m.id : (m.id || m.name); renderHier(); renderInsp(); atualizaSomAlvo(); const it = $('#hier .item.sel'); it && it.scrollIntoView({ block: 'nearest' }); } break;
    case 'moved': { if (!S.scene) { log(`(exemplo) ${m.name} movido para ${m.position.join(', ')} — não é salvo`, 'warn'); break; }
      const r = acharObj(m.id); if (!r) break; const o = r.o; o.position = m.position; const rot = m.rotation.map(a => Math.round(a * 10) / 10);
      if (rot.some(a => a !== 0) || o.rotation !== undefined) o.rotation = rot; if (m.scale.some(s => Math.abs(s - 1) > 1e-4) || o.scale !== undefined) o.scale = m.scale;
      salvarCena(); renderInsp(); break; }
    case 'log': log(m.text, m.level); break;
    case 'state': if (m.mode && m.mode !== S.modo) { S.modo = m.mode; $$('#modo button').forEach(b => b.classList.toggle('on', b.dataset.m === m.mode)); } break;
    case 'eval': resolver('eval', m.id, m); break;
    case 'shot': resolver('shot', m.id, m); break;
    case 'describe': resolver('describe', undefined, m.text); break;
    case 'robo-progress': roboProgresso(m); break;
    case 'robo': resolver('robo', undefined, m.report); break;
  }
});

// ------------------------------------------------------------------ arquivos + editor de código
async function listarArquivos() {
  if (!S.proj) return; const box = $('#arqs');
  let lista = []; try { lista = await api('/api/arquivos?dir=' + encodeURIComponent(S.dir)); } catch (e) { }
  if (S.proj.tipo === 'exemplo') { const nome = S.proj.caminho.split('/').pop(); lista = lista.filter(f => f.path === nome || f.path.startsWith('scripts/') || f.path === 'scripts'); }
  S.arquivos = lista; box.innerHTML = '';
  for (const f of lista) { const nivel = f.path.split('/').length - 1; const nome = f.path.split('/').pop();
    box.append(el('div', { class: 'item' + (f.dir ? ' dir' : '') + (S.aberto && S.aberto.path === S.dir + f.path ? ' sel' : ''), style: `padding-left:${10 + nivel * 12}px`, title: f.path, onclick: f.dir ? null : () => abrirArquivo(S.dir + f.path) }, (f.dir ? '▸ ' : '') + nome, f.dir ? '' : el('span', { class: 't' }, f.size > 1024 ? Math.round(f.size / 1024) + ' KB' : f.size + ' B'))); }
}
const TEXTO = /\.(json|js|mjs|html|css|md|txt|glsl|wgsl)$/i;
async function abrirArquivo(path, silencioso) {
  if (!TEXTO.test(path)) { window.open(path, '_blank'); return; }
  if (!silencioso && S.aberto && S.aberto.sujo && !confirm('Descartar alterações em ' + S.aberto.path + '?')) return;
  const t = await api('/api/arquivo?path=' + encodeURIComponent(path) + '&t=' + Date.now()); const txt = typeof t === 'string' ? t : JSON.stringify(t, null, 2);
  const cod = $('#cod'); const pos = cod.selectionStart, sc = cod.scrollTop;
  cod.value = txt; S.aberto = { path, sujo: false }; $('#codNome').textContent = path; $('#arqAtual').textContent = '· ' + path.split('/').pop(); $('#bSalvar').disabled = true;
  if (silencioso) { cod.selectionStart = cod.selectionEnd = Math.min(pos, txt.length); cod.scrollTop = sc; } else abaAtiva('codigo');
  listarArquivos();
}
$('#cod').addEventListener('input', () => { if (S.aberto) { S.aberto.sujo = true; $('#bSalvar').disabled = false; } });
$('#cod').addEventListener('keydown', ev => { if (ev.key === 'Tab') { ev.preventDefault(); const c = ev.target, s = c.selectionStart; c.setRangeText('  ', s, c.selectionEnd, 'end'); c.dispatchEvent(new Event('input')); } if ((ev.ctrlKey || ev.metaKey) && ev.key === 's') { ev.preventDefault(); salvarArquivo(); } });
$('#bSalvar').addEventListener('click', salvarArquivo);
async function salvarArquivo() {
  if (!S.aberto) return; const { path } = S.aberto; const txt = $('#cod').value;
  if (path.endsWith('.json')) { try { JSON.parse(txt); } catch (e) { return toast('JSON inválido: ' + e.message); } }
  S.proprias.set(path, Date.now());
  try { await api('/api/arquivo?path=' + encodeURIComponent(path), { method: 'PUT', body: txt }); S.aberto.sujo = false; $('#bSalvar').disabled = true; toast('Salvo'); if (path === S.dir + 'scene.json') { await lerCena(); renderHier(); renderInsp(); } } catch (e) { toast('Erro: ' + e.message); }
}
$('#bNovoArq').addEventListener('click', () => { if (S.proj.tipo !== 'projeto') return toast('Crie um projeto para adicionar arquivos.');
  const n = el('input', { value: 'scripts/MeuScript.js' });
  dialogo('Novo arquivo', el('label', {}, 'Caminho dentro do projeto', n), [el('button', { value: 'x' }, 'Cancelar'), el('button', { class: 'prim', onclick: async ev => { ev.preventDefault(); const p = S.dir + n.value.replace(/^\/+/, '');
    const corpo = p.endsWith('.js') ? `// ${n.value}: script do Nexo. Anexe em "scripts" no inspetor: ["${n.value.split('/').pop().replace('.js', '')}"]\nexport default {\n  params: {},\n  start() {},\n  update(dt) {},\n  onInteract(player) { this.game.toast('Olá!'); },\n};\n` : '';
    await api('/api/arquivo?path=' + encodeURIComponent(p), { method: 'PUT', body: corpo }); dlg.close(); abrirArquivo(p); } }, 'Criar')]); });

// ------------------------------------------------------------------ abas
function abaAtiva(a) { $$('#abas [data-aba]').forEach(b => b.classList.toggle('on', b.dataset.aba === a)); $$('.aba').forEach(x => x.classList.toggle('on', x.id === 'aba-' + a)); if (a === 'console') { nErr = 0; $('#nErr').classList.remove('on'); } if (a === 'sons') carregarSons(); }
$$('#abas [data-aba]').forEach(b => b.addEventListener('click', () => abaAtiva(b.dataset.aba)));
$('#bMax').addEventListener('click', () => $('#baixo').classList.toggle('max'));

// ------------------------------------------------------------------ robô
let roboRodando = false;
function roboProgresso(m) { $('#roboProg i').style.width = (m.pct ?? 0) + '%'; $('#roboFase').textContent = (m.etapa || '') + (m.alvo ? ' → ' + m.alvo : '') + (m.pct !== undefined ? ` ${m.pct}%` : ''); }
export async function rodarRobo(opts = {}) {
  if (roboRodando) throw new Error('o robô já está rodando');
  roboRodando = true; $('#roboRodar').disabled = true; $('#roboRel').innerHTML = '<p class="muted">rodando…</p>'; roboProgresso({ pct: 0, etapa: 'começando' });
  if (S.modo !== 'play') setModo('play');
  const o = { mostrar: false, interface: $('#roboUi').checked, multiplayer: $('#roboMp').checked, bake: !!($('#roboBake') && $('#roboBake').checked), tempoMax: +$('#roboTempo').value || 240, ...opts };
  try { const rep = await pedir('robo', { options: o }, 'robo', (o.tempoMax + 180) * 1000); if (rep && rep.bake && rep.bake.ok && rep.bake.dados) await salvarBake(rep); mostrarRelatorio(rep); return rep; }
  finally { roboRodando = false; $('#roboRodar').disabled = false; }
}
$('#roboRodar').addEventListener('click', () => rodarRobo().catch(e => { $('#roboRel').innerHTML = `<p class="p">${esc(e.message)}</p>`; }));
// luz assada (bake): grava o resultado do robô em scripts/bake-luz.json; o jogo carrega sozinho e reduz custos em tempo real
async function salvarBake(rep) {
  const b = rep.bake; if (!b || !b.dados) return;
  if (!S.proj || S.proj.tipo !== 'projeto') return; // exemplo só-leitura: só mostra no relatório
  const arq = b.arquivo || 'scripts/bake-luz.json'; const path = S.dir + arq.replace(/^\.?\//, '');
  try { await api('/api/arquivo?path=' + encodeURIComponent(path), { method: 'PUT', body: JSON.stringify(b.dados) }); S.proprias.set(path, Date.now()); delete b.dados;
    atividade('Luz assada salva em ' + arq); toast(`Luz assada salva em ${arq} (${b.celulas} células)`); }
  catch (e) { log('bake: ' + e.message, 'error'); toast('Erro ao salvar luz assada: ' + e.message, 4000); }
}
function mostrarRelatorio(rep) {
  if (rep && rep.bake && rep.bake.ok) { const b = rep.bake; toast(`Luz assada: ${b.celulas} células (${Math.round((b.bytes || 0) / 1024)} KB)`); }
  const box = $('#roboRel'); box.innerHTML = '';
  if (!rep) { box.textContent = 'sem relatório'; return; }
  box.append(el('div', { class: 'nota' }, el('b', { class: rep.ok ? 'ok' : 'ruim' }, (rep.nota ?? '?') + '/100'), el('span', {}, rep.ok ? 'sem problemas graves' : `${(rep.problemas || []).length} problema(s)`), el('span', { class: 'muted' }, rep.jogo && rep.jogo.zerou ? 'zerou ✔' : 'não zerou')));
  if (rep.prancha) box.append(el('img', { src: rep.prancha, title: 'Tudo que o robô viu, numa imagem só (clique para ampliar)', style: 'display:block;width:100%;cursor:zoom-in;margin:8px 0', onclick: () => fetch(rep.prancha).then(r => r.blob()).then(b => window.open(URL.createObjectURL(b), '_blank')) }));
  if ((rep.fotos || []).length) {
    const bt = el('button', { class: 'prim', title: 'Manda o relatório + todas as fotos agrupadas numa única mensagem/chamada para a IA corrigir tudo de uma vez', onclick: async () => { abaAtiva('ia'); try { await corrigirComRobo(rep); } catch (e) { toast('IA: ' + e.message, 4000); } } }, 'Corrigir tudo com IA');
    box.append(el('div', { class: 'robo-acoes' }, bt, el('span', { class: 'muted' }, `${rep.fotos.length} foto(s) agrupadas — ${Object.entries((rep.fotosResumo && rep.fotosResumo.por_grupo) || {}).map(([k, v]) => `${k}: ${v.total}`).join(', ')}`)));
    box.append(el('div', { class: 'robo-fotos' }, ...rep.fotos.map(f => el('figure', { class: f.erro ? 'err' : '', title: `#${f.n} ${f.rotulo || ''}${f.onde ? ' em ' + f.onde : ''}` }, el('img', { src: f.imagem, loading: 'lazy', onclick: () => window.open(f.imagem, '_blank') }), el('figcaption', {}, `#${f.n} ${f.grupo}${f.erro ? ' · ' + f.erro.codigo : (f.achados && f.achados.length ? ' · ' + f.achados[0].codigo : '')}`), el('div', { class: 'lbl' }, `${f.rotulo || ''}${f.onde ? ' — ' + f.onde : ''}${f.erro ? ' — ' + f.erro.descricao : ''}`)))));
  }
  if ((rep.problemas || []).length) box.append(el('h4', {}, 'Problemas'), el('ul', {}, ...rep.problemas.map(p => el('li', { class: 'p', onclick: () => irPara(p) }, typeof p === 'string' ? p : p.msg || JSON.stringify(p)))));
  if ((rep.avisos || []).length) box.append(el('h4', {}, 'Avisos'), el('ul', {}, ...rep.avisos.map(p => el('li', { class: 'a', onclick: () => irPara(p) }, typeof p === 'string' ? p : p.msg || JSON.stringify(p)))));
  box.append(el('pre', {}, rep.texto || JSON.stringify(rep, null, 2)));
  $('#roboProg i').style.width = '100%'; $('#roboFase').textContent = 'pronto';
}
function irPara(p) { const pos = p && (p.pos || p.position); if (!pos) return; setModo('edit'); enviar({ cmd: 'eval', id: 0, code: `game.camera.position.set(${pos[0] + 6},${pos[1] + 6},${pos[2] + 6});game.camera.lookAt(${pos[0]},${pos[1]},${pos[2]});if(game.player.orbitTarget)game.player.orbitTarget.set(${pos[0]},${pos[1]},${pos[2]});` }); }

// ------------------------------------------------------------------ scanner de fotos
let fotosScan = [];
const drop = $('#scanDrop');
drop.addEventListener('dragover', ev => { ev.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', ev => { ev.preventDefault(); drop.classList.remove('over'); setFotos([...ev.dataTransfer.files].filter(f => f.type.startsWith('image/'))); });
$('#scanFotos').addEventListener('change', ev => setFotos([...ev.target.files]));
function setFotos(fs) { fotosScan = fs; $('#scanIr').disabled = !fs.length; const g = el('div', { class: 'fotos' }, ...fs.map(f => el('img', { src: URL.createObjectURL(f) }))); drop.querySelector('.fotos')?.remove(); drop.append(g); }
export async function escanear(fotos, { nome = 'sala', modo = 'fast' } = {}) {
  const fd = new FormData(); for (const f of fotos) fd.append('files', f, f.name || 'foto.jpg'); fd.append('mode', modo); fd.append('name', nome); if (S.proj && S.proj.tipo === 'projeto') fd.append('dir', S.dir);
  const ir = await api('/api/scan', { method: 'POST', body: fd });
  const slug = nome.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return { ir, arquivo: 'scans/' + slug + '.json' };
}
$('#scanIr').addEventListener('click', async () => {
  const nome = $('#scanNome').value.trim() || 'sala'; $('#scanIr').disabled = true; $('#scanStatus').textContent = 'analisando fotos… (a primeira vez baixa os modelos)';
  const t0 = performance.now();
  try { const { ir, arquivo } = await escanear(fotosScan, { nome, modo: $('#scanModo').value }); $('#scanStatus').textContent = `pronto em ${((performance.now() - t0) / 1000).toFixed(1)} s`; mostrarScan(ir, arquivo, nome); }
  catch (e) { $('#scanStatus').textContent = ''; $('#scanRes').innerHTML = `<p class="p" style="color:var(--err)">${esc(e.message)}</p>`; }
  finally { $('#scanIr').disabled = false; }
});
function resumoScan(ir) { const a = ir.architecture || {}; const objs = (ir.objects || []).filter(o => o.visible !== false); return { paredes: (a.walls || []).length, aberturas: (a.walls || []).reduce((n, w) => n + (w.openings || []).length, 0), piso: a.floor ? (a.floor.size_wd || []).map(r3).join(' × ') + ' m' : '?', objetos: objs.map(o => o.label_pt || o.label) }; }
function mostrarScan(ir, arquivo, nome) {
  const r = resumoScan(ir), box = $('#scanRes'); box.innerHTML = '';
  box.append(el('div', {}, `Piso ${r.piso} · ${r.paredes} paredes · ${r.aberturas} portas/janelas · ${r.objetos.length} objetos`), el('div', { class: 'tags' }, ...r.objetos.map(o => el('span', {}, o))));
  const pode = S.proj && S.proj.tipo === 'projeto';
  box.append(el('div', { class: 'acoes' },
    el('button', { class: 'prim', disabled: !pode, onclick: async () => { await adicionar({ type: 'scan', id: 'scan_' + nome, name: 'Ambiente: ' + nome, params: { src: arquivo } }); toast('Ambiente adicionado à cena'); } }, 'Adicionar à cena'),
    el('button', { onclick: () => { abaAtiva('ia'); const ta = $('#iaIn'); ta.value = `Usei o scanner nas fotos e salvei ${arquivo} (${r.objetos.length} objetos: ${r.objetos.join(', ')}). Coloque esse ambiente na cena com {type:'scan', params:{src:'${arquivo}'}} e monte um jogo nele.`; ta.focus(); } }, 'Pedir para a IA montar'),
    el('button', { onclick: () => dialogo('scene_ir', el('pre', {}, JSON.stringify(ir, null, 1).slice(0, 20000)), [el('button', { value: 'x' }, 'Fechar')]) }, 'Ver dados')));
  if (!pode) box.append(el('div', { class: 'aviso' }, 'Abra um projeto para salvar o ambiente escaneado.'));
}
api('/api/scanner').then(r => { if (!r.ok) $('#scanStatus').textContent = 'scanner indisponível: precisa de Python + dependências (modulos/scanner)'; }).catch(() => { });

// ------------------------------------------------------------------ sons 3D (catálogo sintetizado da engine: nexo/sons.js)
let somAudio = null, somMod = null, somCtx = null;
async function carregarSons() {
  if (S.sons.length) return renderSons();
  try { somMod = await import('/nexo/sons.js'); S.sons = Object.entries(somMod.RECEITAS).map(([id, r]) => ({ id, name: id.replace(/-/g, ' '), category: r.grupo || 'jogo', group: r.laco ? 'laço' : 'efeito', duration: r.d })); S.musicas = []; } catch (e) { $('#sons').textContent = 'catálogo de sons indisponível: ' + e.message; return; }
  try {
    const custom = await fetch('/studio/custom_sons.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : []);
    S.customSons = new Map(custom.map(p => [p.id, p]));
    S.sons = [...S.sons, ...custom];
  } catch (e) { S.customSons = new Map(); }
  renderSons();
}
function atualizaSomAlvo() { const a = $('#somAlvo'); const o = S.scene && S.sel && acharObj(S.sel); a.textContent = o ? 'anexar em: ' + (o.o.name || o.o.id) : 'selecione um objeto para anexar som 3D'; }
function renderSons() {
  const f = $('#somFiltro').value.toLowerCase(), box = $('#sons'); box.innerHTML = '';
  for (const p of S.sons) { if (f && !`${p.id} ${p.name} ${p.category} ${p.group}`.toLowerCase().includes(f)) continue;
    box.append(el('div', { class: 'som' }, el('button', { title: 'Ouvir', onclick: () => tocar(p.id) }, '▶'), el('div', { class: 'n', title: p.id }, p.name, el('small', {}, `${p.id} · ${p.category} · ${p.duration.toFixed(1)} s`)),
      el('button', { title: 'Anexar ao objeto selecionado como som 3D em loop', onclick: () => anexarSom(p.id) }, '＋'))); }
}
$('#somFiltro').addEventListener('input', renderSons);
async function tocar(id) {
 if (somAudio) { try { somAudio.pause ? somAudio.pause() : somAudio.stop(); } catch (e) { } somAudio = null; }
 const custom = S.customSons && S.customSons.get(id);
 try {
  if (custom && custom.file) { somAudio = new Audio(`/projetos/teste-studio/sons/${encodeURIComponent(custom.file)}`); await somAudio.play(); return; }
  somCtx = somCtx || new AudioContext(); await somCtx.resume();
  const s = somCtx.createBufferSource(), g = somCtx.createGain(); g.gain.value = 0.6; s.buffer = await somMod.renderizar(id, { seed: +$('#somSeed').value || 1 }); s.connect(g).connect(somCtx.destination); s.start(); somAudio = s;
 } catch (e) { toast(e.message); }
}
function anexarSom(id) { if (!S.scene) return toast('Abra um projeto.'); const r = S.sel && acharObj(S.sel); if (!r) return toast('Selecione um objeto na cena.');
  const o = r.o; const atual = o.som3d ? [].concat(o.som3d) : []; if (!atual.some(x => (x.id || x) === id)) atual.push(id); o.som3d = atual.length === 1 ? atual[0] : atual; salvarCena(); renderInsp(); toast(`som "${id}" preso em ${o.name || o.id}`); }
$('#somAssar').addEventListener('click', () => toast('Não precisa mais: a engine sintetiza os sons dentro do jogo, também offline e no APK.'));

// lista de falas para dublar: cena (lines/chatter/NPC) + scripts (fala/conversa/say)
$('#falasLista').addEventListener('click', async () => { if (!S.scene) return toast('Abra um projeto.');
  const falas = new Map(); const add = (quem, txt) => { if (typeof txt === 'string' && txt.trim()) falas.set(quem + '|' + txt, { personagem: quem, texto: txt, arquivo: '' }); };
  const walk = l => l.forEach(o => { const p = o.params || {}, nome = o.name || o.id; (p.lines || p.dialogue || []).forEach(t => add(nome, typeof t === 'string' ? t : t.text)); (p.chatter || []).forEach(c => Array.isArray(c) && add(c[0], c[1]));
    (o.scripts || []).forEach(sc => { if (sc && sc.name === 'NPC') (sc.params.lines || []).forEach(t => add(sc.params.name || nome, typeof t === 'string' ? t : t.text)); if (sc && sc.name === 'Chatter') (sc.params.lines || []).forEach(c => add(c[0], c[1])); }); o.children && walk(o.children); });
  walk(objetos());
  for (const f of S.arquivos.filter(f => /\.(js|html)$/.test(f.path))) { try { const t = await api('/api/arquivo?path=' + encodeURIComponent(S.dir + f.path));
    for (const m of String(t).matchAll(/\[\s*(?:\w+|'([^']+)'|"([^"]+)")\s*,\s*(['"`])((?:(?!\3).)+)\3\s*\]/g)) add(m[1] || m[2] || '?', m[4]);
    for (const m of String(t).matchAll(/(?:fala|say)\(\s*(?:\w+|'([^']+)')?\s*,?\s*(['"`])((?:(?!\2).)+)\2/g)) add(m[1] || '?', m[3]); } catch (e) { } }
  if (!falas.size) return toast('Nenhuma fala encontrada.');
  const lista = [...falas.values()];
  await api('/api/arquivo?path=' + encodeURIComponent(S.dir + 'vozes/falas.json'), { method: 'PUT', body: JSON.stringify({ como_usar: 'Grave ou gere cada fala, salve em vozes/ e crie vozes/vozes.json no formato { "Personagem|texto": "arquivo.mp3" }.', falas: lista }, null, 2) });
  toast(`${lista.length} falas em vozes/falas.json`); });

// ------------------------------------------------------------------ Exportar para web
$('#bExportar').addEventListener('click', () => {
  if (!S.proj || S.proj.tipo !== 'projeto') return toast('O export é gerado de um projeto (crie um com Novo).');
  const nome = S.dir.replace(/^\/projetos\//, '').replace(/\/$/, '') || 'projeto';
  const saida = el('div', { class: 'muted', style: 'white-space:pre-wrap;user-select:text' }, `Gera ${nome}/export/ com tudo o que o jogo precisa: index.html, cena, scripts, sons, engine (nexo/), jogar.bat e servidor.mjs.`);
  const extra = el('div', { style: 'margin-top:8px' });
  dialogo('Exportar jogo para web', [
    el('p', { class: 'muted' }, 'Envie todo o conteúdo da pasta export/ para qualquer servidor estático (GitHub Pages, Netlify, Vercel, Nginx, hospedagem). Para jogar no seu PC, dê dois cliques em jogar.bat.'),
    saida, extra,
  ], [
    el('button', { value: 'x' }, 'Fechar'),
    el('button', { class: 'prim', onclick: async ev => {
      ev.preventDefault(); const b = ev.currentTarget; b.disabled = true; saida.textContent = 'Exportando (copiando engine, gravando sons)…'; extra.innerHTML = '';
      try {
        const r = await api('/api/export', { json: { dir: S.dir } });
        saida.textContent = `Pronto: ${r.pasta}\n${r.arquivos} arquivos · ${r.sons} sons gravados\n\nJogar local: dois cliques em ${r.bat}\nPublicar: envie todo o conteúdo de ${r.pasta} para o servidor.`;
        extra.append(el('a', { href: r.url, target: '_blank', rel: 'noopener', style: 'color:#6cf' }, 'Abrir o jogo exportado no navegador ↗'));
        toast('Pasta export/ gerada');
      } catch (e) { saida.textContent = 'Erro: ' + e.message; }
      b.disabled = false;
    } }, 'Exportar')]);
});

// ------------------------------------------------------------------ APK
$('#bApk').addEventListener('click', () => {
  if (!S.proj || S.proj.tipo !== 'projeto') return toast('O APK é gerado de um projeto (crie um com Novo).');
  const nome = el('input', { value: (S.scene && S.scene.title) || 'Jogo' }), pacote = el('input', { placeholder: 'com.nexo.meujogo (automático)' }), ret = el('input', { type: 'checkbox' });
  const saida = el('pre', {}, '');
  dialogo('Gerar APK Android', [el('label', {}, 'Nome do app', nome), el('label', {}, 'Pacote', pacote), el('label', { class: 'chk' }, ret, ' tela em pé (retrato)'), el('p', { class: 'muted' }, 'Precisa do Android SDK e JDK 17 instalados. O APK abre o jogo offline; se der erro no celular, a mensagem aparece na tela (e em chrome://inspect com o cabo).'), saida],
    [el('button', { value: 'x' }, 'Fechar'), el('button', { class: 'prim', onclick: async ev => { ev.preventDefault(); ev.currentTarget.disabled = true;
      try { await api('/api/apk', { json: { dir: S.dir, nome: nome.value, pacote: pacote.value.trim(), retrato: ret.checked } }); } catch (e) { saida.textContent = e.message; return; }
      const tick = async () => { const r = await api('/api/apk/log'); saida.textContent = r.log.join('\n'); saida.scrollTop = 1e9; if (r.ocupado) setTimeout(tick, 1000); };
      tick(); } }, 'Gerar')]);
});

// ------------------------------------------------------------------ início
(async () => {
  try { S.info = await api('/api/info'); if (S.info.lan && S.info.lan[0]) $('#lan').textContent = S.info.lan[0].replace('http://', ''); } catch (e) { }
  await carregarProjetos();
  iniciarIA({ S, api, log, toast, pedir, enviar, salvarCena, lerCena, adicionar, rodarRobo, escanear, abaAtiva, renderHier, renderInsp, resumoScan, atividade });
})();
