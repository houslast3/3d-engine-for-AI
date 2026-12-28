/*! Nexo · ROBÔ DE TESTES — joga o jogo sozinho, anda pelo mapa inteiro, fotografa e diz o que está quebrado.
 *
 *    const r = await game.robo()                 // tudo: mapa, jogar, fotos, interface, erros (multiplayer se o jogo usar)
 *    const r = await game.robo({ jogar: false }) // só análise (rápido)
 *    r.prancha  → UMA imagem (dataURL) com mapa numerado, erros, telas com interface, lugares e objetos · r.analise → Markdown curto com o que corrigir
 *    console.log(r.texto)                        // relatório completo; r.ok, r.nota (0–100), r.problemas[], r.fotos[]
 *    No Nexo Studio: botão “Robô” (mostra o relatório, as fotos agrupadas e um botão para mandar tudo à IA de uma vez).
 *    Na URL do jogo: ?robo  (roda sozinho ao abrir e mostra o relatório na tela)
 *
 *  O que ele verifica:
 *   1. MAPA (grade 2.5D com andares, degraus e quedas, feita com a física do jogo):
 *      áreas alcançáveis a pé a partir do início · recursos/NPCs/chefes/objetivo alcançáveis · brechas para cair
 *      do mapa (bordas sem chão) · lugares presos (cercados) · objetos enterrados/flutuando · colisores invisíveis no caminho.
 *   2. JOGABILIDADE (anda de verdade, com a mesma física do jogador): visita tudo em ordem (recursos → conversas/interações →
 *      bombas/demolições → torneio pelo mapa inteiro → chefes → objetivo), abre portas, conversa, coleta, luta com chefes (tiros),
 *      detecta travadas, quedas, mortes, inimigos que não tomam dano ou não morrem, casas que não desabam, e verifica se dá
 *      para ZERAR (chegar no objetivo) e quanto tempo leva × tempo estimado (spec.meta.tempo, minutos).
 *   3. FOTOS + DETECÇÃO PRÓPRIA (sem depender de print/console): o robô tira fotos com a câmera posicionada em cada problema
 *      de estrutura/mapa, de cada objeto criado (bbox, pose, enquadramento) e dos lugares por onde anda. Cada foto leva
 *      grupo, objeto, posição e o erro/achado detectado pelo próprio robô (geometria + análise dos pixels: tela preta,
 *      sem contraste, estourada, escura, objeto sem destaque do fundo). Tudo vai agrupado em r.fotos para a IA corrigir
 *      numa única chamada (o Studio já monta a mensagem com todas as fotos e o relatório).
 *   4. INTERFACE: todos os botões/links visíveis? cobertos por outra coisa? clicáveis? menu de pausa funciona? HUD aparece?
 *   5. ERROS: exceções, erros de console, avisos da engine e fps (mínimo/médio) durante o teste.
 *   6. MULTIPLAYER (o.multiplayer ou spec.multiplayer): abre um 2º jogador numa janela interna, entram na mesma sala,
 *      confere se um vê o outro, se a posição sincroniza e o tempo de resposta.
 */
import { THREE } from './core.js';
import { WEAPONS } from './combat.js';
import { capturarPagina, montarPrancha, montarAnalise, agrupar } from './prancha.js';

const V3 = THREE.Vector3, sleep = ms => new Promise(r => setTimeout(r, ms));
const fmt = v => (Math.round(v * 10) / 10).toFixed(1), P = v => `(${fmt(v.x)}, ${fmt(v.y)}, ${fmt(v.z)})`;
const PA = a => P({ x: a[0], y: a[1], z: a[2] });
let DEBUG = false; const dbg = (...a) => { if (DEBUG) console.log('[robo]', ...a); };
const frames = async n => { for (let i = 0; i < n; i++) await new Promise(q => requestAnimationFrame(q)); };

// ----------------------------------------------------------------------------- fotos + detecção própria (pixels e geometria)
/** captura game.renderer.domElement num canvas 2D reduzido (igual ao Studio em live.js) */
function capturarCanvas(game, w = 768) {
  try { const src = game.renderer.domElement; if (!src || !src.width || !src.height) return null;
    // desenha e copia na mesma tarefa: o canvas WebGPU fica vazio depois de apresentado (dava foto preta conforme a ordem dos callbacks)
    try { if (game._render && game.ready) game._render(); } catch (e) { }
    const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * src.height / src.width);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c;
  } catch (e) { return null; }
}
const capturarUmaVez = (game, w) => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => res(capturarCanvas(game, w)))));
/** quadro 100% preto costuma ser captura antes da hora (canvas recém-redimensionado, shader compilando): tenta de novo antes de acusar */
async function capturarDepoisDoRender(game, w = 768) { let c = null; for (let i = 0; i < 5; i++) { c = await capturarUmaVez(game, w); if (!c || analisarCanvas(c).luz_media > 0.4) break; await sleep(150 + i * 150); } return c; }

/** análise de pixels do próprio robô: luz média, contraste, % escura/estourada, saturação, cores únicas e
 *  (opcional) a região do objeto x fundo ao redor — para dizer se o objeto se destaca do cenário. */
function analisarCanvas(c, reg = null) {
  const aw = 64, ah = Math.max(2, Math.round(64 * c.height / c.width));
  const t = document.createElement('canvas'); t.width = aw; t.height = ah; const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, aw, ah);
  const d = x.getImageData(0, 0, aw, ah).data, n = aw * ah; let sum = 0, sum2 = 0, escuros = 0, estourados = 0, sat = 0; const cores = new Set();
  for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2], y = 0.2126 * r + 0.7152 * g + 0.0722 * b; sum += y; sum2 += y * y;
    if (y < 10) escuros++; if (y > 246) estourados++; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); sat += mx ? (mx - mn) / mx : 0; cores.add((r >> 4 << 8) | (g >> 4 << 4) | (b >> 4)); }
  const media = sum / n, desvio = Math.sqrt(Math.max(0, sum2 / n - media * media));
  const out = { luz_media: +media.toFixed(1), contraste: +desvio.toFixed(1), escuro_pct: +(escuros / n * 100).toFixed(1), estourado_pct: +(estourados / n * 100).toFixed(1), saturacao: +(sat / n).toFixed(2), cores: cores.size, regiao: null };
  if (reg) { try {
    const W = c.width, H = c.height, b = { x0: Math.max(0, Math.floor(reg.x0 * W)), y0: Math.max(0, Math.floor(reg.y0 * H)), x1: Math.min(W - 1, Math.ceil(reg.x1 * W)), y1: Math.min(H - 1, Math.ceil(reg.y1 * H)) };
    if (b.x1 - b.x0 >= 4 && b.y1 - b.y0 >= 4) { const img = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
      const lum = (xx, yy) => { const i = (yy * W + xx) * 4; return 0.2126 * img[i] + 0.7152 * img[i + 1] + 0.0722 * img[i + 2]; };
      let s = 0, s2 = 0, m = 0; const sx = Math.max(1, Math.floor((b.x1 - b.x0) / 24)), sy = Math.max(1, Math.floor((b.y1 - b.y0) / 24));
      for (let yy = b.y0; yy <= b.y1; yy += sy) for (let xx = b.x0; xx <= b.x1; xx += sx) { const y = lum(xx, yy); s += y; s2 += y * y; m++; }
      const dl = s / m, dc = Math.sqrt(Math.max(0, s2 / m - dl * dl));
      const dx = Math.max(4, Math.round((b.x1 - b.x0) * 0.22)), dy = Math.max(4, Math.round((b.y1 - b.y0) * 0.22)); let fs = 0, f2 = 0, fn = 0;
      const fx = Math.max(1, Math.floor((b.x1 - b.x0 + 2 * dx) / 28)), fy = Math.max(1, Math.floor((b.y1 - b.y0 + 2 * dy) / 28));
      for (let yy = Math.max(0, b.y0 - dy); yy <= Math.min(H - 1, b.y1 + dy); yy += fy) for (let xx = Math.max(0, b.x0 - dx); xx <= Math.min(W - 1, b.x1 + dx); xx += fx) { if (xx >= b.x0 && xx <= b.x1 && yy >= b.y0 && yy <= b.y1) continue; const y = lum(xx, yy); fs += y; f2 += y * y; fn++; }
      const fl = fn ? fs / fn : 0, fc = fn ? Math.sqrt(Math.max(0, f2 / fn - fl * fl)) : 0;
      out.regiao = { luz: +dl.toFixed(1), contraste: +dc.toFixed(1), fundo_luz: +fl.toFixed(1), fundo_contraste: +fc.toFixed(1), destaca: !(dc < 2.4 && fc < 14 && Math.abs(dl - fl) < 5) };
    } } catch (e) { } }
  return out;
}
/** diagnóstico visual pelo próprio robô (não usa console/print): códigos e gravidade.
 *  Em cena noturna (hora do dia < 6 ou > 20), limiares mais baixos: escuro é o normal, só acusa tela preta de verdade. */
function diagnosticarVisual(a, noite = false) {
  const e = []; if (!a) return e;
  const pretaLuz = noite ? 1.5 : 5, pretaEsc = noite ? 97 : 98.5;
  if (a.luz_media < pretaLuz || a.escuro_pct > pretaEsc) e.push({ codigo: 'VIS_TELA_PRETA', tipo: 'visual', gravidade: 2, descricao: `tela praticamente preta (luz média ${a.luz_media}, ${a.escuro_pct}% dos pixels escuros) - câmera dentro de geometria, sem luz ou nada visível na cena` });
  else if (a.luz_media < (noite ? 4 : 10)) e.push({ codigo: 'VIS_ESCURA', tipo: 'visual', gravidade: 1, descricao: `cena muito escura (luz média ${a.luz_media}, contraste ${a.contraste}) - difícil de enxergar` });
  if (noite ? a.contraste < 1.5 || a.cores < 5 : a.contraste < 4 || a.cores < 10) e.push({ codigo: 'VIS_SEM_DETALHE', tipo: 'visual', gravidade: 2, descricao: `imagem sem contraste/detalhe (contraste ${a.contraste}, só ${a.cores} cores) - tela em branco, textura não carregou ou algo cobrindo a câmera` });
  if (a.estourado_pct > 45) e.push({ codigo: 'VIS_ESTOURADA', tipo: 'visual', gravidade: 1, descricao: `imagem estourada (${a.estourado_pct}% dos pixels quase brancos) - luz/exposure/brilho altos demais` });
  return e;
}

/** livro de fotos da rodada: limites por grupo (erro > objeto > jogo > local), pedidos de foto (tirados com a câmera
 *  posicionada no lugar do problema) e análise automática de cada imagem. */
class Fotos {
  constructor(game, o) { this.g = game; this.o = o; this.list = []; this.byKey = new Map(); this.pendentes = [];
    // por padrão o robô tira fotos e inspeciona objetos, efeitos e água/poças (use { fotos: false } para desligar)
    this.ativo = o.fotos !== false;
    this.lim = { erro: o.maxFotosErro ?? 16, objeto: o.maxFotosObjeto ?? 34, jogo: o.maxFotosJogo ?? 8, local: o.maxFotosLocal ?? 6, tela: 6 }; }
  cont(grupo) { return this.list.filter(f => f.grupo === grupo).length + this.pendentes.filter(p => (p.info.grupo || 'erro') === grupo).length; }
  pode(grupo) { if (!this.ativo) return false; const total = this.o.maxFotos ?? 64; return (this.list.length + this.pendentes.length) < total && this.cont(grupo) < (this.lim[grupo] ?? 8); }
  pedir(game, key, info) { if (this.byKey.has(key) || this.pendentes.some(p => p.key === key)) return key; const grupo = (info && info.grupo) || 'erro'; if (!this.pode(grupo)) return null; this.pendentes.push({ game: game || this.g, key, info }); return key; }
  /** registra um canvas já capturado: analisa, decide erro visual e guarda a foto em base64 (JPEG) */
  adicionar(key, info, canvas) {
    if (this.byKey.has(key)) return this.byKey.get(key);
    const regiao = info.regiao || null; const analise = analisarCanvas(canvas, regiao);
    const hora = this.g && this.g.spec && this.g.spec.environment && this.g.spec.environment.time;
    const noite = typeof hora === 'number' && (hora < 6 || hora > 20);
    const visuais = diagnosticarVisual(analise, noite);
    const achados = [...(info.achados || [])]; let erro = info.erro || null;
    // erro visual forte em foto de lugar/objeto vira o erro principal da foto (o robô achou sozinho, sem console)
    if (!erro && (info.grupo === 'local' || info.grupo === 'objeto')) { const forte = visuais.find(v => v.codigo === 'VIS_TELA_PRETA' || v.codigo === 'VIS_SEM_DETALHE' || v.codigo === 'VIS_ESTOURADA'); if (forte && forte.gravidade >= 2) erro = { ...forte }; }
    for (const v of visuais) { if (v.gravidade < 2 && !achados.some(a => a.codigo === v.codigo)) achados.push(v); }
    if (analise.regiao && !analise.regiao.destaca && info.grupo === 'objeto' && !achados.some(a => a.codigo === 'OBJ_POUCO_VISIVEL'))
      achados.push({ codigo: 'OBJ_POUCO_VISIVEL', tipo: 'objeto', gravidade: 1, descricao: `objeto com pouco destaque em relação ao fundo (luz ${analise.regiao.luz} × fundo ${analise.regiao.fundo_luz}; contraste ${analise.regiao.contraste} × fundo ${analise.regiao.fundo_contraste}) - pode estar pequeno, apagado, transparente ou da cor do cenário` });
    // foto nítida para análise por IA: JPEG 0,9 e largura padrão 768 px
    const f = { n: 0, chave: key, grupo: info.grupo || 'erro', tipo: info.tipo || 'geral', rotulo: info.rotulo || key, objeto: info.objeto || null, onde: info.onde || null, pos: info.pos || null, erro, achados, visuais, analise, regiao, imagem: canvas.toDataURL('image/jpeg', this.o.qualidadeFoto ?? 0.9) };
    if (info.resultado) f.resultado = info.resultado;
    this.list.push(f); this.byKey.set(key, f); return f;
  }
  /** tira os pedidos de foto pendentes: posiciona a câmera orbitando o ponto do problema (ou a vista atual se não houver posição) */
  async capturarPendentes(pose) {
    if (!this.ativo) { this.pendentes.length = 0; return; }
    dbg('capturarPendentes: pedidos =', this.pendentes.length);
    while (this.pendentes.length) { const r = this.pendentes.shift(); if (this.byKey.has(r.key)) continue; if (!this.pode(r.info.grupo || 'erro')) continue;
      let canvas = null; const info = r.info; dbg('pendente', r.key, 'pos', JSON.stringify(info.pos));
      if (info.pos && info.pos.length === 3) { const alvo = [info.pos[0], info.pos[1] + (info.alvoY ?? 0.9), info.pos[2]]; const raio = info.raio ?? 2.2;
        const olhar = melhorOlhar(this.g, alvo, raio, info.direcao, info.ignorar); dbg(' olhar', JSON.stringify(olhar.olho), 'oculto', olhar.oculto); await pose.olhar(alvo, info.olho || olhar.olho); dbg(' olhou'); canvas = await pose.foto(this.o.larguraFoto ?? 768); dbg(' foto', !!canvas); }
      else { await frames(2); canvas = await capturarDepoisDoRender(this.g, this.o.larguraFoto ?? 768); }
      if (canvas) this.adicionar(r.key, info, canvas);
    }
  }
  /** agrupa e numera: erros primeiro, depois objetos criados, momentos de jogo e lugares percorridos */
  finalizar() {
    const peso = f => f.grupo === 'erro' || f.erro ? 0 : f.grupo === 'tela' ? 1 : f.grupo === 'local' ? 2 : f.grupo === 'jogo' ? 3 : 4;
    let lista = this.list.slice().sort((a, b) => peso(a) - peso(b)); const max = this.o.maxFotos ?? 64; if (lista.length > max) lista = lista.slice(0, max);
    lista.forEach((f, i) => f.n = i + 1); this.list = lista; return lista;
  }
  resumo() { const por = {}; for (const f of this.list) { const g = por[f.grupo] || (por[f.grupo] = { total: 0, com_erro: 0 }); g.total++; if (f.erro || f.achados.some(a => a.gravidade >= 2)) g.com_erro++; } return { total: this.list.length, por_grupo: por }; }
}

/** escolhe um olho (câmera) em volta do alvo que não esteja bloqueado por outro colisor; devolve também quem bloqueia */
function tamanhoCol(c) { const b = c && (c.aabb || (c.obb && c.obb.aabb)); return b ? Math.max(b.max.x - b.min.x, b.max.z - b.min.z) : 0; }
function melhorOlhar(game, centro, raio, direcao, ignorar) {
  const c = { x: centro[0], y: centro[1], z: centro[2] }; const pref = direcao ? Math.atan2(direcao[0], direcao[1]) : Math.atan2(game.player.position.x - c.x, game.player.position.z - c.z);
  const dist = Math.min(32, Math.max(3.0, raio * 2.2 + 1.8)); let oculto = null;
  for (let i = 0; i < 8; i++) { const ang = pref + i * Math.PI / 4, dx = Math.sin(ang), dz = Math.cos(ang);
    const gy = game.physics.groundAt(c.x + dx * dist, c.z + dz * dist); let ey = c.y + Math.max(0.6, raio * 0.22); if (gy !== null) ey = Math.max(ey, gy + 1.5); ey = Math.min(ey, c.y + raio + 5);
    const olho = [c.x + dx * dist, ey, c.z + dz * dist]; const ox = c.x - olho[0], oy = c.y - olho[1], oz = c.z - olho[2], L = Math.hypot(ox, oy, oz) || 1;
    let hit = null; try { hit = game.physics.raycast(new V3(olho[0], olho[1], olho[2]), new V3(ox / L, oy / L, oz / L), Math.max(0.5, L - raio * 0.6), col => col.owner !== ignorar && !(col.owner && col.owner.character) && !(col.owner && col.trigger) && tamanhoCol(col) < 90); } catch (e) { }
    if (!hit) return { alvo: [c.x, c.y, c.z], olho, dist, oculto: null };
    if (!oculto) oculto = (hit.owner && hit.owner.name) || 'estrutura';
  }
  // tudo tapado (cômodo pequeno, canto): usa a direção com mais espaço livre a partir do objeto, sem atravessar parede nem telhado
  let melhor = null; for (let i = 0; i < 16; i++) { const ang = pref + i * Math.PI / 8; for (const el of [0.25, 0.6, 1.0]) { const d = new V3(Math.sin(ang) * Math.cos(el), Math.sin(el), Math.cos(ang) * Math.cos(el)); let h = null; try { h = game.physics.raycast(new V3(c.x, c.y + 0.15, c.z), d, dist, col => col.owner !== ignorar && !(col.owner && col.owner.character) && !col.trigger); } catch (e) { } const L = h ? h.distance : dist; if (!melhor || L > melhor.L + 0.2) melhor = { L, d }; } }
  const L = Math.max(0.7, melhor.L * 0.88), d = melhor.d; return { alvo: [c.x, c.y, c.z], olho: [c.x + d.x * L, c.y + 0.15 + d.y * L, c.z + d.z * L], dist: L, oculto: L < Math.min(1.2, raio) ? oculto : null };
}

/** câmera de fotos: põe o jogador em modo orbitar (a física dele para e ele não se mexe), mira o alvo e depois restaura tudo */
class Pose {
  constructor(game) { this.g = game; this.pl = game.player; this.on = false; this.prev = null; }
  async abrir() { dbg('pose.abrir mode', this.pl.mode); if (this.on) return; const pl = this.pl;
    this.prev = { mode: pl.mode, yaw: pl.yaw, pitch: pl.pitch, camYaw: pl.camYaw, camPitch: pl.camPitch, target: pl.orbitTarget.clone(), dist: pl.orbitDist };
    if (pl.mode !== 'orbit') pl.setMode('orbit'); this.on = true; await frames(1); dbg('pose.aberta'); }
  async olhar(alvo, olho) { await this.abrir(); const pl = this.pl, dx = olho[0] - alvo[0], dy = olho[1] - alvo[1], dz = olho[2] - alvo[2], d = Math.hypot(dx, dy, dz) || 1;
    pl.orbitTarget.set(alvo[0], alvo[1], alvo[2]); pl.orbitDist = d; pl.camYaw = Math.atan2(dx, dz); pl.camPitch = Math.max(-1.2, Math.min(1.2, Math.asin(Math.max(-0.97, Math.min(0.97, -dy / d))))); await frames(2); }
  async foto(w = 768) { return capturarDepoisDoRender(this.g, w); }
  async fechar() { if (!this.on) return; const pl = this.pl, p = this.prev; pl.setMode(p.mode); pl.yaw = p.yaw; pl.pitch = p.pitch; pl.camYaw = p.camYaw; pl.camPitch = p.camPitch; pl.orbitTarget.copy(p.target); pl.orbitDist = p.dist; this.on = false; await frames(1); }
}

const erroFoto = (codigo, tipo, descricao, gravidade = 2, extra = {}) => ({ codigo, tipo, gravidade, descricao, registrado: true, ...extra });
/** info padronizada de foto de problema (estrutura/mapa/travada): pos = ponto que a câmera deve mostrar */
function infoFoto(tipo, objeto, pos, codigo, descricao, extra = {}) {
  const { erroTipo, rotulo, alvoY, raio, direcao, ignorar, posFoto, ...rest } = extra;
  const p = posFoto || pos; const arr = p && p.isVector3 ? p.toArray() : (Array.isArray(p) ? p.slice() : null);
  return { grupo: 'erro', tipo, objeto, onde: arr ? PA(arr) : '', pos: arr, rotulo: rotulo || `${tipo}: ${objeto}`, alvoY, raio, direcao, ignorar, erro: erroFoto(codigo, erroTipo || 'estrutura', descricao), ...rest };
}
function itemErro(tipo, objeto, pos, codigo, problema, print) { return { tipo, objeto, onde: P(pos), pos: pos.isVector3 ? pos.toArray() : (pos || null), codigo, problema, print }; }

// ----------------------------------------------------------------------------- grade 2.5D
/** portão feito pelo próprio jogo (sem o script Door): abre por regra do jogo, então conta como passagem */
const ehPortao = e => e._portao ?? (e._portao = !e.structure && /^(port[ãa]o|porteira|cancela|gate)(\s|_|-|$)/i.test(e.name || ''));
class Grid {
  constructor(game, o) {
    this.g = game; const ph = game.physics, pl = game.player.position;
    // limites: área pedida, ou colisores estáticos (sem os gigantes), ou terreno em volta do jogador
    let box = new THREE.Box3();
    if (o.area) box.set(new V3(o.area[0], -50, o.area[1]), new V3(o.area[2], 80, o.area[3]));
    else { for (const c of ph.statics) { const b = c.obb ? c.obb.aabb : c.aabb; if (!b) continue; const s = b.getSize(new V3()); if (s.x > 400 || s.z > 400) continue; box.union(b); }
      const R = o.raio ?? 70; const around = new THREE.Box3(new V3(pl.x - R, -50, pl.z - R), new V3(pl.x + R, 80, pl.z + R));
      if (box.isEmpty()) box = around; else { box.expandByScalar(4); box.intersect(around.union(box.clone().intersect(around))); if (ph.ground) box.union(new THREE.Box3(new V3(pl.x - 25, -50, pl.z - 25), new V3(pl.x + 25, 80, pl.z + 25))); } }
    const ext = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
    this.cs = o.celula ?? Math.max(0.5, Math.min(0.75, ext / 340)) /* maior que isso uma porta de 0,95 m some da grade */; this.x0 = box.min.x; this.z0 = box.min.z;
    this.nx = Math.max(2, Math.ceil((box.max.x - box.min.x) / this.cs)); this.nz = Math.max(2, Math.ceil((box.max.z - box.min.z) / this.cs));
    this.top = Math.min(box.max.y + 3, 60); // andares por coluna: prédio alto precisa de mais que 3 (senão tudo abaixo do 3º teto parecia "sem chão")
    let baixo = Infinity; for (const c of ph.statics) { const b = c.obb ? c.obb.aabb : c.aabb; if (b && b.max.y > -40 && b.min.x < box.max.x && b.max.x > box.min.x && b.min.z < box.max.z && b.max.z > box.min.z) baixo = Math.min(baixo, b.min.y); } this.K = o.andares ?? Math.max(3, Math.min(12, Math.ceil((this.top - Math.max(-40, Math.min(baixo, pl.y))) / 2.6) + 1)); this.step = o.degrau ?? 0.5; { const v = this.g.player.o.jump ?? 4.8, g = Math.abs(ph.gravity) || 9.8; this.jump = o.pulo ?? Math.max(this.step, Math.min(1.6, v * v / (2 * g) * 0.92)); } /* altura que o pulo deste jogo alcança */ this.drop = o.queda ?? 4.5; this.h = 1.65; this.r = 0.3;
    const N = this.nx * this.nz * this.K; this.y = new Float32Array(N).fill(NaN); this.free = new Uint8Array(N); this.ox = new Float32Array(N); this.oz = new Float32Array(N); this._viz = new Array(N); this.voidCol = new Uint8Array(this.nx * this.nz);
    // portas e corpos dinâmicos não contam como parede (o robô abre/empurra)
    this.filter = c => { if (!c || c.body || c.trigger || c.enabled === false) return false; const e = c.owner; if (e && e.getScript && (e.getScript('Door') || e.type === 'door')) return false; if (e && e.character) return false; if (e && ehPortao(e)) return false; if (c.block && c.block.kind === 'rubble') return false; return true; }; // entulho abre com bomba: conta como porta
  }
  idx(i, j, k) { return (j * this.nx + i) * this.K + k; }
  center(i, j) { return new V3(this.x0 + (i + 0.5) * this.cs, 0, this.z0 + (j + 0.5) * this.cs); }
  cellOf(p) { return [Math.floor((p.x - this.x0) / this.cs), Math.floor((p.z - this.z0) / this.cs)]; }
  inside(i, j) { return i >= 0 && j >= 0 && i < this.nx && j < this.nz; }
  /** cabe a cápsula do jogador em pé em (x, fy, z)? nada de parede entre fy+degrau e fy+altura */
  _cabe(x, fy, z) { const q = this._q || (this._q = new THREE.Box3()), tmp = this._t || (this._t = new V3());
    q.min.set(x - this.r, fy + 0.4, z - this.r); q.max.set(x + this.r, fy + this.h, z + this.r);
    for (const s of this.g.physics.query(q)) { if (!this.filter(s)) continue; if (!s.obb) return false; const p = s.obb.closest(tmp.set(x, Math.min(Math.max(fy + 0.9, s.obb.aabb.min.y), fy + this.h - 0.05), z), new V3()); if (Math.hypot(p.x - x, p.z - z) < this.r && p.y > fy + 0.4 && p.y < fy + this.h) return false; }
    return true; }
  /** parede entre dois pontos vizinhos? (células maiores que o corpo deixavam passar paredes finas e quinas de porta) */
  _parede(a, b) { const ph = this.g.physics, y0 = Math.max(a.y, b.y), q = this._q || (this._q = new THREE.Box3());
    q.min.set(Math.min(a.x, b.x) - 0.2, y0 + 0.5, Math.min(a.z, b.z) - 0.2); q.max.set(Math.max(a.x, b.x) + 0.2, y0 + 1.4, Math.max(a.z, b.z) + 0.2); if (!ph.query(q).some(this.filter)) return false;
    const d = new V3(b.x - a.x, 0, b.z - a.z), L = d.length(); if (L < 1e-3) return false; d.divideScalar(L);
    for (const h of [0.55, 1.35]) for (const s of [-0.18, 0.18]) if (ph.raycast(new V3(a.x - d.z * s, y0 + h, a.z + d.x * s), d, L, this.filter)) return true; return false; } // duas alturas: uma só passava pela fresta entre a parede de um andar e a do outro
  async build(progress) {
    const ph = this.g.physics, down = new V3(0, -1, 0), desl = this.cs * 0.36;
    const bottom = -40; let t0 = performance.now();
    for (let j = 0; j < this.nz; j++) {
      for (let i = 0; i < this.nx; i++) { const c = this.center(i, j); let y0 = this.top, k = 0;
        while (k < this.K) { const o = new V3(c.x, y0, c.z), h = ph.raycast(o, down, y0 - bottom, this.filter); if (!h) break;
          if (h.normal && h.normal.y > 0.55) { const fy = h.point.y; this.y[this.idx(i, j, k)] = fy;
            const n = this.idx(i, j, k); let ok = this._cabe(c.x, fy, c.z);
            // vão estreito (porta de 1 m) raramente cai no centro da célula: procura um ponto livre ao lado, no mesmo piso
            if (!ok) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const x = c.x + dx * desl, z = c.z + dz * desl; if (!this._cabe(x, fy, z)) continue;
              const g = ph.raycast(new V3(x, fy + 0.5, z), down, 1, this.filter); if (!g || Math.abs(g.point.y - fy) > 0.25) continue; ok = true; this.ox[n] = x - c.x; this.oz[n] = z - c.z; break; }
            this.free[n] = ok ? 1 : 0; k++; }
          // abaixo do chão/terreno não existe andar (o raycast pontual pegaria o mesmo terreno de novo a cada 0,45 m)
          const noChao = !h.collider || h.owner === 'ground'; y0 = h.point.y - 0.45; if (noChao || y0 < bottom + 1) break; }
        if (k === 0) this.voidCol[j * this.nx + i] = 1; }
      if (performance.now() - t0 > 30) { progress && progress({ etapa: 'mapa', pct: Math.round(j / this.nz * 100) }); await sleep(0); t0 = performance.now(); }
    }
  }
  /** remapeia depois que o cenário mudou (explosão abriu buraco, quebrou degraus) */
  async refazer(inicio) { this.y.fill(NaN); this.free.fill(0); this.ox.fill(0); this.oz.fill(0); this.voidCol.fill(0); this._viz = new Array(this.y.length); await this.build(); const s = this.nodeAt(inicio, 3, 3); if (s >= 0 && this._D) { const D = this.dijkstra(s); this._D.dist.set(D.dist); this._D.prev.set(D.prev); } }
  /** vizinhos de um nó: [nó, custo, tipo] tipo: 0 andar, 1 pulo, 2 queda */
  nbrs(n) { return this._viz[n] || (this._viz[n] = [...this._nbrs(n)]); }
  *_nbrs(n) { const K = this.K, aqui = this.pos(n), k = n % K, cell = (n - k) / K, i = cell % this.nx, j = (cell - i) / this.nx, ya = this.y[n];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const ni = i + di, nj = j + dj; if (!this.inside(ni, nj)) continue;
      let teto = false; // já há um piso nesta coluna na altura do pé ou abaixo: não dá para cair através dele
      for (let kk = 0; kk < K; kk++) { const m = this.idx(ni, nj, kk), yb = this.y[m]; if (isNaN(yb)) break; const dy = yb - ya; if (dy >= this.h) continue; if (teto) break; teto = true; /* piso, degrau ou lance de escada na altura do corpo: nem atravessa nem passa por baixo */ if (dy > this.jump || !this.free[m]) continue;
        if (this._parede(aqui, this.pos(m))) continue;
        if (di && dj) { const a = this._near(i + di, j, ya), b = this._near(i, j + dj, ya); if (a < 0 || b < 0) continue; }
        const d = (di && dj ? 1.414 : 1) * this.cs;
        if (dy <= this.step && dy >= -this.step) yield [m, d, 0]; else if (dy > 0 && dy <= this.jump) yield [m, d + 2, 1]; else if (dy < 0 && -dy <= this.drop) yield [m, d + 0.5, 2]; } }
  }
  _near(i, j, y) { if (!this.inside(i, j)) return -1; for (let k = 0; k < this.K; k++) { const m = this.idx(i, j, k); if (this.free[m] && Math.abs(this.y[m] - y) <= this.jump) return m; } return -1; }
  /** nó livre mais perto; primeiro no mesmo andar (senão um item sobre o móvel era ligado ao andar de baixo) */
  nodeAt(p, maxDy = 2.5, rad = 2, dist = null) { const n = maxDy > 1.5 ? this._nodeAt(p, 1.5, rad, dist) : -1; return n >= 0 ? n : this._nodeAt(p, maxDy, rad, dist); }
  _nodeAt(p, maxDy, rad, dist) { const [ci, cj] = this.cellOf(p); let best = -1, bd = Infinity;
    for (let r = 0; r <= Math.ceil(rad / this.cs); r++) { for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const i = ci + di, j = cj + dj; if (!this.inside(i, j)) continue;
      for (let k = 0; k < this.K; k++) { const m = this.idx(i, j, k), y = this.y[m]; if (isNaN(y) || !this.free[m] || dist && !isFinite(dist[m])) continue; const dy = Math.abs(y - p.y); if (dy > maxDy) continue; const c = this.center(i, j), d = Math.hypot(c.x - p.x, c.z - p.z) + dy * 0.5; if (d < bd) { bd = d; best = m; } } }
      if (best >= 0) return best; } return -1; }
  pos(n) { const k = n % this.K, cell = (n - k) / this.K, i = cell % this.nx, j = (cell - i) / this.nx, c = this.center(i, j); c.x += this.ox[n]; c.z += this.oz[n]; c.y = this.y[n]; c.justo = !!(this.ox[n] || this.oz[n]); return c; }
  /** Dijkstra a partir de um nó: dist (Float32Array) e prev */
  dijkstra(src, destino = -1) { const N = this.y.length, dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), heap = [];
    const push = (n, d) => { heap.push([d, n]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    dist[src] = 0; push(src, 0);
    while (heap.length) { const [d, n] = pop(); if (d > dist[n]) continue; if (n === destino) break; for (const [m, c] of this.nbrs(n)) { const nd = d + c; if (nd < dist[m]) { dist[m] = nd; prev[m] = n; push(m, nd); } } }
    return { dist, prev }; }
  pathTo(D, n) { if (!isFinite(D.dist[n])) return null; const out = []; for (let c = n; c >= 0; c = D.prev[c]) out.unshift(c); return out; }
}

// ----------------------------------------------------------------------------- alvos do jogo
function classify(e) {
  const s = n => e.getScript && e.getScript(n), tags = e.tags || new Set(), hp = s('Health');
  if (s('Goal')) return 'objetivo';
  if (e.structure && (tags.has('demolir') || (e.structure.p && e.structure.p.demolir))) return 'demolir'; // estrutura que o jogo manda destruir com bombas
  if (hp && (tags.has('boss') || tags.has('chefe') || (hp.params.max >= 300))) return 'chefe';
  if (s('Pickup')) return 'recurso';
  if (s('NPC')) return 'personagem';
  if (hp && (tags.has('inimigo') || tags.has('enemy'))) return 'inimigo';
  if (s('Note')) return 'bilhete';
  if (s('Interactable')) return 'interação';
  if (s('Door')) return 'porta';
  if (s('Vehicle') || s('Airplane')) return 'veículo';
  if (s('Trigger') && s('Trigger').params.event && s('Trigger').params.event !== 'trigger') return 'gatilho';
  return null;
}

// ----------------------------------------------------------------------------- estrutura: portas, escadas e paredes
/** tenta abrir cada porta de verdade (onInteract) e confere se abriu, se o colisor liberou passagem e se não há
 *  objeto físico colado na abertura atrapalhando quem for entrar. Portas trancadas de propósito (locked + chave) não
 *  são erro. Devolve a porta ao estado original no fim para não atrapalhar a etapa de "jogar". */
async function auditPortas(game, targets, takeShot) {
  const out = []; if (game.state !== 'playing') game.play();
  for (const t of targets) { if (t.tipo !== 'porta') continue; const e = t.e, d = e.getScript && e.getScript('Door'); if (!d || !e.alive) continue;
    if (d.params.locked) continue; // trancada com chave: comportamento esperado, não estrutural
    const wasOpen = d.open, pos = e.object.getWorldPosition(new V3()); const fwd = new V3(0, 0, 1).applyQuaternion(e.object.getWorldQuaternion(new THREE.Quaternion()));
    const noDoor = c => !c || c.owner !== e;
    const snap = (codigo, msg) => takeShot(game, 'porta:' + e.id + ':' + codigo, infoFoto('porta', e.name, pos, codigo, msg, { rotulo: `Porta: ${e.name}`, posFoto: pos }));
    try {
      if (!d.open) { try { d.onInteract(); } catch (er) { const msg = 'erro ao interagir: ' + (er.message || er); out.push(itemErro('porta', e.name, pos, 'PORTA_ERRO', msg, snap('PORTA_ERRO', msg))); continue; } }
      // espera em quadros (não em segundos): a porta abre em ~0,5 s de simulação; em máquina lenta o tempo real não ajuda
      let ok = false; for (let i = 0; i < 90; i++) { await frames(1); if (d.open && d.k > 0.85) { ok = true; break; } if (!d.open) break; if (game.state !== 'playing') { try { game.play(); } catch (er) { } } }
      if (!ok) { const msg = d.open ? 'porta marca aberta mas não termina de girar (animação/colisão travada)' : 'porta não abriu depois de interagir (emperrada ou script quebrado)'; out.push(itemErro('porta', e.name, pos, 'PORTA_NAO_ABRE', msg, snap('PORTA_NAO_ABRE', msg))); continue; }
      // colisor da própria porta ainda bloqueando a passagem (não desativou)?
      const h1 = game.physics.raycast(pos.clone().setY(pos.y + 1), fwd, 0.4, noDoor), h2 = game.physics.raycast(pos.clone().setY(pos.y + 1), fwd.clone().negate(), 0.4, noDoor);
      if (h1 || h2) { const msg = 'porta abriu mas o colisor ainda bloqueia a passagem'; out.push(itemErro('porta', e.name, pos, 'PORTA_BLOQUEIA', msg, snap('PORTA_BLOQUEIA', msg))); continue; }
      // objeto físico bem na frente da abertura, atrapalhando a entrada
      const b1 = game.physics.raycast(pos.clone().setY(pos.y + 1), fwd, 1.1, noDoor), b2 = game.physics.raycast(pos.clone().setY(pos.y + 1), fwd.clone().negate(), 1.1, noDoor);
      if (b1 || b2) { const msg = 'objeto físico na frente da porta atrapalha quem for entrar'; out.push(itemErro('porta', e.name, pos, 'PORTA_OBSTRUIDA', msg, snap('PORTA_OBSTRUIDA', msg))); }
    } finally { if (d.open !== wasOpen) { try { d.onInteract(); } catch (er) { } } }
  }
  return out;
}
/** escadas sem colisão (o chão dos degraus deixa atravessar): só dá para checar quando o criador do jogo nomeou a
 *  entidade com "escada"/"stair" - a maioria das escadas vem embutida em prédios (builder.js) sem entidade própria,
 *  essas são cobertas pela heurística de desnível em auditEstrutura. */
function auditEscadasAtravessam(game, takeShot) { const out = [];
  for (const e of game.entities) { if (!e.alive) continue; const nm = e.name || ''; if (!/escada|stair/i.test(nm)) continue;
    let box; try { box = new THREE.Box3().setFromObject(e.object); } catch (er) { continue; } if (box.isEmpty()) continue;
    const temColisor = game.physics.statics.some(c => c.owner === e && c.obb && box.intersectsBox(c.obb.aabb));
    if (!temColisor) { const c = box.getCenter(new V3()), raio = Math.max(1, box.getSize(new V3()).length() / 2), msg = 'escada sem colisão própria: dá para atravessar os degraus a pé';
      const tok = takeShot(game, 'esc-sem-col:' + e.id, infoFoto('escada', e.name, c, 'ESCADA_SEM_COLISAO', msg, { rotulo: `Escada sem colisão: ${e.name}`, raio, ignorar: e })); out.push(itemErro('escada', e.name, c, 'ESCADA_SEM_COLISAO', msg, tok)); } }
  return out;
}
/** heurística baseada só na grade 2.5D (sem metadados de "quarto"/"parede" em builder.js/complex.js - é só geometria):
 *  entre uma célula alcançável e a vizinha mais próxima em y, se o desnível é grande demais para andar/pular
 *  (> grid.jump) é provável escada quebrada perto dali; se o desnível é pequeno mas a vizinha continua inalcançável
 *  e há colisão sólida real entre as duas (não é vazio - isso já vira "brecha"), é provável parede sem porta/abertura. */
function auditEstruturaGrid(game, grid, D, takeShot, targets = []) {
  const escadas = [], paredes = []; if (!D) return { escadas, paredes };
  const doors = [...game.entities].filter(e => e.alive && e.getScript && e.getScript('Door'));
  const stairs = [...game.entities].filter(e => e.alive && /escada|stair|degrau/i.test(e.name || ''));
  const near = (list, p, r) => { let best = null, bd = Infinity; for (const e of list) { let q; try { q = e.object.getWorldPosition(new V3()); } catch (er) { continue; } const d = q.distanceTo(p); if (d < r && d < bd) { bd = d; best = e; } } return best; };
  const seenEsc = new Set(), seenPar = new Set();
  // área fechada só é erro se algo do jogo ficou preso nela (prédio de cenário é fechado de propósito)
  const isolados = targets.filter(t => !t.alcancavel && t.tipo !== 'veículo').slice(0, 12).map(t => grid.nodeAt(t.pos, 3, 2.5)).filter(n => n >= 0).map(n => grid.dijkstra(n).dist);
  for (let n = 0; n < grid.y.length; n++) { if (isNaN(grid.y[n]) || !grid.free[n] || !isFinite(D.dist[n])) continue;
    const k = n % grid.K, cell = (n - k) / grid.K, i = cell % grid.nx, j = (cell - i) / grid.nx, here = grid.pos(n);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + di, nj = j + dj; if (!grid.inside(ni, nj)) continue;
      let outro = null; for (let kk = 0; kk < grid.K; kk++) { const m = grid.idx(ni, nj, kk); if (isNaN(grid.y[m]) || !grid.free[m]) continue; if (!outro || Math.abs(grid.y[m] - here.y) < Math.abs(outro.y - here.y)) outro = { m, y: grid.y[m] }; }
      if (!outro) continue; // vazio ali: já reportado como brecha
      const dy = outro.y - here.y;
      const meio = grid.center(ni, nj); meio.y = outro.y;
      if (dy > grid.jump && dy <= 6) { if (isFinite(D.dist[outro.m])) continue; // chega-se lá por outro caminho: é só a borda do piso
        // só quando há uma escada/rampa nomeada por perto: degrau alto no meio de uma escada.
        // Entre andares/pés-direitos a diferença vertical entre colunas vizinhas é normal (laje sobre parede/sofá) - não acusar.
        const esc = near(stairs, here.clone().lerp(meio, 0.5), 3.5); if (!esc) continue;
        const key = `${Math.round(meio.x / 1.5)},${Math.round(meio.z / 1.5)},${Math.round(meio.y)}`; if (seenEsc.has(key)) continue; seenEsc.add(key);
        if (escadas.length >= 24) continue;
        const problema = `desnível de ${fmt(dy)} m que a escada "${esc.name}" não deixa subir andando (entre ${P(here)} e ${P(meio)})`;
        const tok = takeShot(game, 'esc:' + key, infoFoto('escada', esc.name, meio, 'ESCADA_DESNIVEL', problema, { rotulo: `Escada intransponível: ${esc.name}`, raio: 2.2, alvoY: 0.4, posFoto: meio }));
        escadas.push(itemErro('escada', esc.name, here, 'ESCADA_DESNIVEL', problema, tok)); continue; }
      if (!isFinite(D.dist[outro.m]) && Math.abs(dy) <= grid.jump) { const dir = new V3(di, 0, dj);
        const hit = game.physics.raycast(here.clone().setY(here.y + 1), dir, grid.cs * 1.6, grid.filter);
        if (hit && isolados.some(d => isFinite(d[outro.m])) && !near(doors, meio, 2.5) && paredes.length < 24) { const key = `${Math.round(meio.x / 2)},${Math.round(meio.z / 2)}`; if (!seenPar.has(key)) { seenPar.add(key);
          const problema = `parede sólida entre ${P(here)} e ${P(meio)} sem porta/abertura nas proximidades - área fica inacessível`;
          const tok = takeShot(game, 'par:' + key, infoFoto('parede', (hit.owner && hit.owner.name) || '(estrutura)', meio, 'PAREDE_SEM_ABERTURA', problema, { rotulo: `Parede sem abertura em ${P(meio)}`, raio: 2.2, posFoto: meio }));
          paredes.push(itemErro('parede', (hit.owner && hit.owner.name) || '(estrutura)', here, 'PAREDE_SEM_ABERTURA', problema, tok)); } } } } }
  return { escadas, paredes };
}
/** quando o robô trava tentando chegar num alvo (ex. escada quebrada, porta emperrada), diagnostica a causa mais
 *  provável perto da posição atual para anexar ao relatório antes de teletransportar e continuar o resto do mapa. */
function diagnoseStuck(game, pos, takeShot) {
  let best = null, bd = Infinity;
  for (const e of game.entities) { if (!e.alive) continue; const d = e.getScript && e.getScript('Door'); if (!d) continue;
    const dist = e.object.getWorldPosition(new V3()).distanceTo(pos); if (dist < 3 && dist < bd) { bd = dist;
      best = { tipo: 'porta', objeto: e.name, problema: d.params.locked ? `porta trancada bloqueia o caminho (precisa de "${d.params.key || 'chave'}")` : !d.open ? 'porta não abriu ao tentar interagir - pode estar emperrada ou com script quebrado' : 'porta abriu mas algo ainda bloqueia a passagem' }; } }
  if (!best) { bd = Infinity; for (const e of game.entities) { if (!e.alive || !/escada|stair|degrau/i.test(e.name || '')) continue;
    const dist = e.object.getWorldPosition(new V3()).distanceTo(pos); if (dist < 3.5 && dist < bd) { bd = dist; best = { tipo: 'escada', objeto: e.name, problema: 'robô travou perto desta escada - degraus altos demais ou colisão desalinhada da geometria' }; } } }
  if (!best) best = { tipo: 'parede', objeto: '(estrutura)', problema: 'robô travou sem porta ou escada por perto - possível parede sem abertura ou obstáculo físico no caminho' };
  const codigo = best.tipo === 'escada' ? 'ESCADA_TRAVA' : best.tipo === 'porta' ? 'PORTA_TRAVA' : 'PAREDE_TRAVA';
  const tok = takeShot ? takeShot(game, `stuck:${best.tipo}:${Math.round(pos.x)},${Math.round(pos.z)}`, infoFoto('jogabilidade', best.objeto, pos, codigo, `${best.problema} (robô travou em ${P(pos)} indo para o alvo)`, { erroTipo: 'jogabilidade', rotulo: `Robô travou perto de ${best.objeto} (${best.tipo})`, raio: 3.2, posFoto: pos, alvoY: 1.2 })) : null;
  return { ...best, onde: P(pos), pos: pos.toArray(), codigo, print: tok };
}

// ----------------------------------------------------------------------------- interface
async function testUI(game, o, rep, fotos) {
  const out = rep.ui = { elementos: [], problemas: [] };
  // tela desligada (.nx-screen sem .on) pode estar desbotando por transição: não é a tela ativa, ignora os botões dela
  const vis = el => { const scr = el.closest('.nx-screen'); if (scr && !scr.classList.contains('on')) return false; const st = getComputedStyle(el); if (st.display === 'none' || st.visibility === 'hidden' || +st.opacity < 0.05) return false; for (let p = el.parentElement; p; p = p.parentElement) { if (p.classList && p.classList.contains('nx-screen') && !p.classList.contains('on')) return false; const s = getComputedStyle(p); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; } const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight; };
  const scan = (fase) => { const els = [...document.querySelectorAll('button, a[href], input, select, textarea, [role=button], [onclick], .nx-btn, .btn')].filter(el => !el.closest('.nexo-robo'));
    for (const el of els) { if (!vis(el)) continue; const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, top = document.elementFromPoint(cx, cy);
      const covered = !top || !(el === top || el.contains(top) || top.contains(el)); const pe = getComputedStyle(el).pointerEvents === 'none';
      const fora = r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; const peq = r.width < 24 || r.height < 18;
      const t = (el.innerText || el.value || el.getAttribute('aria-label') || el.title || el.tagName).trim().slice(0, 40);
      const item = { fase, texto: t, visivel: true, coberto: covered, clicavel: !covered && !pe, pequeno: peq, cortado: fora }; out.elementos.push(item);
      if (covered) out.problemas.push(`botão "${t}" (${fase}) está coberto por outro elemento`); if (pe) out.problemas.push(`botão "${t}" (${fase}) não recebe clique (pointer-events: none)`);
      if (fora) out.problemas.push(`botão "${t}" (${fase}) sai da tela`); if (peq && 'ontouchstart' in window) out.problemas.push(`botão "${t}" (${fase}) pequeno demais para toque`); }
    return els.filter(vis); };
  // 1) tela atual (menu principal)
  const now = scan(game.state === 'menu' ? 'menu' : game.state);
  if (game.state === 'menu') { await fotoTela(game, fotos, 'menu', 'Menu principal'); const jogar = now.find(b => /jogar|play|come(c|ç)ar|iniciar|start/i.test(b.innerText || '')); if (!jogar) out.problemas.push('menu principal sem botão "Jogar"'); else { try { jogar.click(); await sleep(300); if (game.state !== 'playing') out.problemas.push('clicar em "' + jogar.innerText.trim() + '" não começou o jogo'); } catch (e) { out.problemas.push('erro ao clicar em Jogar: ' + e.message); } } }
  if (game.state !== 'playing') game.play();
  // 2) HUD pedido na cena
  const hud = (game.spec.ui && game.spec.ui.hud) || {}; await sleep(200);
  if (hud.minimap) { const m = document.querySelector('canvas.nx-mini, .nx-mini'); if (!m || !m.isConnected || (m.width || 0) < 8) out.problemas.push('HUD: minimapa pedido mas não apareceu'); }
  /* a mira só existe em 1ª pessoa e voo; o padrão da engine é ligada, então nos outros modos não é erro */ if (hud.crosshair && /^(fps|fly)$/.test((game.spec.player || {}).mode)) { const c = document.querySelector('.nx-cross, .nx-crosshair'); if (!c || getComputedStyle(c).display === 'none') out.problemas.push('HUD: mira pedida mas não apareceu'); }
  await sleep(500); await fotoTela(game, fotos, 'hud', 'Jogando: HUD');
  // 3) menu de pausa
  if (o.pausa !== false && game.pause) { try { game.pause(); await sleep(550); const els = scan('pausa'); await fotoTela(game, fotos, 'pausa', 'Menu de pausa'); const cont = els.find(b => /continuar|voltar|resume/i.test(b.innerText || ''));
    if (!els.length) out.problemas.push('menu de pausa não mostrou botões'); else if (!cont) out.problemas.push('menu de pausa sem "Continuar"'); else { cont.click(); await sleep(450); if (game.state !== 'playing') out.problemas.push('"Continuar" não voltou ao jogo'); } } catch (e) { out.problemas.push('pausa: ' + e.message); } }
  if (game.state !== 'playing') game.play();
}

// ----------------------------------------------------------------------------- multiplayer
async function testMultiplayer(game, o, rep) {
  const M = rep.multiplayer = { testado: true, problemas: [] }; const room = 'robo-' + Math.random().toString(36).slice(2, 7);
  const fr = document.createElement('iframe'); fr.className = 'nexo-robo'; const u = new URL(location.href); u.searchParams.delete('robo'); u.searchParams.delete('studio'); u.searchParams.set('robo-cliente', '1');
  fr.src = u.href; fr.style.cssText = 'position:fixed;right:8px;bottom:8px;width:320px;height:200px;z-index:99;border:2px solid #4fc3ff;border-radius:6px;background:#000'; document.body.appendChild(fr);
  try { let g2 = null; for (let i = 0; i < 120 && !(g2 = fr.contentWindow && fr.contentWindow.game && fr.contentWindow.game.ready && fr.contentWindow.game); i++) await sleep(250);
    if (!g2) { M.problemas.push('o 2º jogador não carregou o jogo em 30 s'); return; }
    if (game.state === 'ended') { game.state = 'paused'; game.play(); await sleep(200); } // o robô venceu antes: jogo encerrado não envia posição
    g2.play(); const t0 = performance.now(); const A = game.multiplayer({ room, name: 'Robô A' }), B = g2.multiplayer({ room, name: 'Robô B' });
    for (let i = 0; i < 40 && !(A.players.size && B.players.size); i++) await sleep(150);
    M.entrou = A.players.size > 0 && B.players.size > 0; M.tempoEntrada_ms = Math.round(performance.now() - t0); if (!M.entrou) { M.problemas.push('os dois jogadores não se viram na sala (servidor /__net/room ativo? abra pelo Nexo Studio)'); return; }
    // sincronização de posição: move B e vê se A enxerga
    const p0 = g2.player.position.clone(); g2.player.teleport([p0.x + 3, p0.y, p0.z + 2]); let ok = false, t1 = performance.now();
    for (let i = 0; i < 30; i++) { await sleep(100); const r = [...A.players.values()][0]; if (r && r.entity && r.entity.object.position.distanceTo(g2.player.position) < 1.2) { ok = true; break; } }
    M.posicaoSincroniza = ok; M.latenciaPosicao_ms = ok ? Math.round(performance.now() - t1) : null; if (!ok) M.problemas.push('a posição do 2º jogador não chegou no 1º em 3 s');
    // eco de mensagem
    let pong = null; A.on('robo-pong', () => { pong = performance.now(); }); B.on('robo-ping', (d, from) => B.send('robo-pong', {}, from)); const t2 = performance.now(); A.send('robo-ping', {});
    for (let i = 0; i < 30 && !pong; i++) await sleep(50); M.ida_e_volta_ms = pong ? Math.round(pong - t2) : null; if (!pong) M.problemas.push('mensagem entre jogadores não teve resposta');
    // avatar remoto visível na cena
    const r = [...A.players.values()][0]; M.avatarVisivel = !!(r && r.entity && r.entity.object.visible); if (!M.avatarVisivel) M.problemas.push('avatar do outro jogador não aparece');
    try { A.leave && A.leave(); B.leave && B.leave(); } catch (e) { }
  } finally { if (!o.manterCliente) fr.remove(); }
}

// ----------------------------------------------------------------------------- lugares (tour do mapa) + objetos criados
/** cobre o mapa andando: escolhe até N células alcançáveis espalhadas (farthest-point) para o robô visitar a pé */
function montarTour(grid, D, inicio, o) {
  if (!D || o.tour === false) return { pontos: [], todos: null, cs: 0 };
  const cs = Math.max(6, o.tourCelula ?? 16); const todos = new Map();
  for (let n = 0; n < grid.y.length; n++) { if (!isFinite(D.dist[n]) || !grid.free[n]) continue; const p = grid.pos(n), key = Math.floor(p.x / cs) + ',' + Math.floor(p.z / cs); if (!todos.has(key)) todos.set(key, { n, p }); }
  const cand = [...todos.values()], maxPts = Math.max(0, o.tourPontos ?? 12), picked = [];
  if (cand.length && maxPts) { let b = cand[0]; for (const c of cand) if (D.dist[c.n] > D.dist[b.n]) b = c; picked.push(b);
    while (picked.length < Math.min(maxPts, cand.length)) { let best = null, bd = -1; for (const c of cand) { let md = Infinity; for (const p of picked) { const d = Math.hypot(c.p.x - p.p.x, c.p.z - p.p.z); if (d < md) md = d; } if (md > bd) { bd = md; best = c; } } if (!best || bd < cs * 0.9) break; picked.push(best); } }
  const ord = [], pool = picked.slice(); let cur = inicio || grid.pos(0);
  while (pool.length) { pool.sort((a, b) => Math.hypot(a.p.x - cur.x, a.p.z - cur.z) - Math.hypot(b.p.x - cur.x, b.p.z - cur.z)); const c = pool.shift(); ord.push({ pos: new V3(c.p.x, c.p.y, c.p.z), x: c.p.x, z: c.p.z }); cur = c.p; }
  return { pontos: ord, todos, cs };
}
/** tira uma foto da vista atual (câmera normal do jogador) e registra no livro */
async function fotoAtual(game, fotos, key, info, w) {
  if (fotos.byKey.has(key) || !fotos.pode(info.grupo || 'local')) return null;
  // durante o passeio o jogo roda em resolução baixa; a foto é renderizada em resolução cheia
  const pr = game._roboPR, R = game.renderer; let trocou = false;
  try { game._roboFotoAte = performance.now() + 3000; } catch (e) { }
  try { if (pr && pr.foto && R && R.setPixelRatio && pr.jogo && pr.jogo < pr.foto) { R.setPixelRatio(pr.foto); trocou = true; } } catch (e) { }
  await frames(2); const canvas = await capturarDepoisDoRender(game, w || fotos.o.larguraFoto || 768);
  if (trocou) { try { R.setPixelRatio(pr.jogo); await frames(1); } catch (e) { } }
  try { game._roboFotoAte = Math.max(game._roboFotoAte || 0, performance.now() + 2500); } catch (e) { }
  if (!canvas) return null;
  return fotos.adicionar(key, info, canvas);
}
/** foto da página inteira: jogo + interface HTML (menu, HUD, pausa) */
async function fotoTela(game, fotos, key, rotulo) {
  if (!fotos || !fotos.pode('tela')) return null; const pr = game._roboPR, R = game.renderer; try { game._roboFotoAte = performance.now() + 3000; if (pr) R.setPixelRatio(pr.foto); } catch (e) { }
  await frames(2); const q = await capturarDepoisDoRender(game, 960); try { if (pr) R.setPixelRatio(pr.jogo); } catch (e) { }
  const c = await capturarPagina(q, 960, game.renderer.domElement); return fotos.adicionar('tela:' + key, { grupo: 'tela', tipo: 'interface', rotulo: rotulo + (c.comInterface ? '' : ' (só o 3D: a interface não pôde ser copiada)') }, c);
}
/** sons citados na cena que não existem no catálogo nem em sons/sons.json */
async function testSons(game, rep) {
  const A = game.audio, ids = new Map(); if (!A || !A.existe) return; const anota = (v, onde) => { for (const x of [].concat(v)) { const id = x && typeof x === 'object' ? x.id : x; if (typeof id === 'string' && id && !/[./]/.test(id)) ids.set(id, onde); } };
  const anda = (o, nome) => { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) { if (k === 'ambience' || k === 'som3d' || k === 'sound') anota(v === true ? [] : v, nome); if (v && typeof v === 'object') anda(v, v.id || nome); } }; anda(game.spec, 'cena');
  const arq = await A._arquivos(); let n = 0; for (const [id, onde] of ids) { n++; if (!A.existe(id) && !arq[id]) rep.problemas.push(`som "${id}" (em ${onde}): SOM_DESCONHECIDO - não existe no catálogo nem em sons/sons.json`); } rep.sons = { citados: n };
}
/** detecção geométrica própria do robô para objetos criados: sem geometria, enterrado, flutuando sem apoio, dentro
 *  de parede, personagem sem corpo/invisível, perdido fora do mundo. Devolve lista de achados com código/gravidade. */
function diagnosticarObjeto(game, e, box, c, size) {
  const out = [], tags = e.tags || new Set(), S = n => e.getScript && e.getScript(n), tp = e.type || '';
  if ((tp === 'character' || tp === 'npc' || e.character) && !(e.character && e.character.root && e.character.root.children && e.character.root.children.length))
    out.push({ codigo: 'CHAR_SEM_CORPO', tipo: 'objeto', gravidade: 2, descricao: 'personagem sem corpo/malha (character.root vazio ou ausente) - não aparece no jogo' });
  else if (e.character && e.character.root && e.character.root.visible === false) out.push({ codigo: 'CHAR_INVISIVEL', tipo: 'objeto', gravidade: 2, descricao: 'personagem invisível (character.root.visible = false)' });
  if (box.min.y < -60) out.push({ codigo: 'OBJ_PERDIDO', tipo: 'objeto', gravidade: 2, descricao: `objeto muito abaixo do mundo (y=${fmt(box.min.y)}) - provavelmente caiu para fora do mapa` });
  const ph = game.physics, gy = ph.groundAt(c.x, c.z);
  if (e.character && !e.character.action) { const p = e.object.getWorldPosition(new V3()); let h = null; try { h = ph.raycast(p.clone().setY(p.y + 0.6), new V3(0, -1, 0), 0.58, col => !col.trigger && !col.body && col.owner !== e && !(col.owner && col.owner.character)); } catch (er) { }
    const topo = Math.max(h ? h.point.y : -1e9, gy !== null && gy < p.y + 0.6 ? gy : -1e9); if (topo > p.y + 0.05) out.push({ codigo: 'PES_ENTERRADOS', tipo: 'objeto', gravidade: 2, descricao: `os pés estão ${fmt((topo - p.y) * 100)} cm abaixo do piso (y do personagem ${p.y.toFixed(2)}, piso ${topo.toFixed(2)})` }); }
  // enterrado de verdade: a origem também está abaixo do chão, ou boa parte da altura (galho baixo e estaca passam um pouco do nível e são normais)
  const oy = e.object.getWorldPosition(new V3()).y; if (gy !== null && box.min.y < gy - 0.9 && (oy < gy - 0.5 || gy - box.min.y > size.y * 0.4) && !tags.has('subterraneo') && !tags.has('enterrado')) out.push({ codigo: 'OBJ_ENTERRADO', tipo: 'objeto', gravidade: 2, descricao: `base do objeto está ${fmt(gy - box.min.y)} m abaixo do terreno (enterrado; centro em ${P(c)})` });
  // realismo de forma: água/lago retangular e poça em forma de caixa parecem placas, não água de verdade
  if (tp === 'water') { const prm = (e.spec && e.spec.params) || {}; const org = prm.forma === 'organico' || prm.forma === 'organic' || prm.organico || prm.organic || (e.object.userData && e.object.userData.organico);
    if (!org) out.push({ codigo: 'AGUA_RETANGULAR', tipo: 'objeto', gravidade: 2, descricao: `água/lago "${e.name || e.id}" com formato retangular plano (parece uma placa quadrada) - use params.forma:"organico" (contorno irregular) e esconda as bordas com margem/vegetação` }); }
  if (['box', 'plane', 'cylinder'].includes(tp) && size.y <= 0.06 && Math.max(size.x, size.z) >= 0.8) { const m = e.object.material, mo = m && m.userData && m.userData.opts || {}; const glossy = m && ((m.roughness !== undefined && m.roughness <= 0.12) || (mo.roughness ?? 1) <= 0.12); const nm = String(e.name || '').toLowerCase();
    if (glossy && /po[cç]a|puddle|lago|água|agua|water|espelho/.test(nm)) out.push({ codigo: 'POCA_QUADRADA', tipo: 'objeto', gravidade: 2, descricao: `"${e.name}" é uma superfície de água/poça com formato de caixa retangular - use uma forma orgânica (shape com F.disc + noise) para parecer água de verdade` }); }
  const move = ['Bob', 'Oscillate', 'MovingPlatform', 'Float', 'Girar', 'Spin', 'Orbit'].some(n => S(n)); const chao = ['prefab', 'prop', 'pickup', 'item', 'chest', 'crate', 'weapon', 'furniture', 'animal', 'car', 'vehicle', 'character', 'npc', 'shape'];
  if (gy !== null && !move && chao.includes(tp) && !tags.has('flutuante') && !tags.has('aereo') && !tags.has('lampada') && !tags.has('pendurado') && box.min.y > gy + 1.1) {
    let hit = null; try { hit = ph.raycast(c.clone().setY(box.min.y + 0.25), new V3(0, -1, 0), 1.2, col => col.owner !== e && !(col.owner && (col.owner.character || col.owner.trigger)) && tamanhoCol(col) < 80); } catch (er) { }
    if (!hit) out.push({ codigo: 'OBJ_FLUTUANDO', tipo: 'objeto', gravidade: 1, descricao: `objeto ${fmt(box.min.y - gy)} m acima do chão e sem apoio embaixo (flutuando)` });
  }
  // dentro de parede/colisor alheio: amostra o centro e o terço inferior (ignora o próprio objeto, portas, gigantes e terreno)
  const dentroPermitido = ['character', 'npc', 'door', 'pickup', 'item', 'chest', 'crate', 'weapon', 'vehicle', 'car', 'animal', 'prefab', 'prop'];
  if (dentroPermitido.includes(tp) && !['parede', 'decor', 'decorativo', 'moldura', 'embutido', 'no_parede', 'decor_parede'].some(t => tags.has(t))) {
    const pontos = [new V3(c.x, c.y, c.z), new V3(c.x, box.min.y + Math.min(1.2, size.y * 0.35), c.z)]; let dentro = null;
    for (const p of pontos) { const q = new THREE.Box3(new V3(p.x - 0.12, p.y - 0.12, p.z - 0.12), new V3(p.x + 0.12, p.y + 0.12, p.z + 0.12));
      for (const col of ph.query(q)) { if (!col || col.trigger || col.body || col.owner === e || (col.owner && col.owner.character) || col.enabled === false) continue; const b = col.aabb || (col.obb && col.obb.aabb); if (!b || (b.max.x - b.min.x) > 80 || (b.max.z - b.min.z) > 80) continue; if (col.owner && col.owner.getScript && col.owner.getScript('Door')) continue;
        const tip = col.owner && (col.owner.type || '');
        if (tip && ['prefab', 'prop', 'item', 'pickup', 'furniture', 'character', 'npc', 'animal', 'vehicle', 'car', 'weapon', 'chest', 'crate', 'door', 'decor', 'decorativo', 'terrain'].includes(tip)) continue; // móveis/objetos pequenos e terreno não são "parede"
        const bw = b.max.x - b.min.x, bh = b.max.y - b.min.y, bd = b.max.z - b.min.z;
        const estrutural = !col.owner || ['building', 'room', 'facility', 'complex', 'house', 'tower', 'wall', 'parede', 'estrutura', 'structure', 'floor', 'laje', 'platform', 'shape'].includes(tip) || (bh >= 1.5 && Math.max(bw, bd) >= 0.6);
        if (!estrutural) continue;
        let ok = false; try { ok = col.obb && col.obb.closest ? col.obb.closest(p, new V3()).distanceTo(p) < 0.02 : (p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z); } catch (er) { }
        if (ok) { dentro = (col.owner && col.owner.name) || 'estático'; break; } }
      if (dentro) break; }
    if (dentro) out.push({ codigo: 'OBJ_DENTRO_PAREDE', tipo: 'objeto', gravidade: (tp === 'character' || tp === 'npc' || tp === 'door') ? 2 : 1, descricao: `parte do objeto está dentro do colisor de "${dentro}" - pode ficar preso, atravessado ou invisível` });
  }
  return out;
}
/** fotografa e diagnostica os objetos criados (casas, construções, personagens, bichos, veículos, itens, props...).
 *  Usa diversidade (um por tipo+modelo primeiro) e depois completa até o limite de fotos de objeto. */
async function inspecionarObjetos(game, fotos, pose, o, progress) {
  const out = [], pular = new Set(['terrain', 'biome', 'light', 'trigger', 'sound3d', 'scan', 'sky', 'grass', 'scatter']);
  const sim = new Set(['building', 'tower', 'complex', 'prefab', 'prop', 'shape', 'character', 'animal', 'vehicle', 'car', 'door', 'item', 'pickup', 'npc', 'chest', 'crate', 'weapon', 'furniture', 'house', 'facility', 'room', 'stairs', 'water', 'effect']);
  const elegiveis = [];
  for (const e of game.entities) { if (!e.alive || e === game.player || (e.tags && (e.tags.has('entulho') || e.tags.has('nao_inspecionar') || e.tags.has('invisivel')))) continue; const tp = e.type || ''; if (pular.has(tp) || e.object === game.camera) continue;
    const especial = e.structure || e.character || ['Pickup', 'NPC', 'Health', 'Door'].some(n => e.getScript && e.getScript(n)); if (!sim.has(tp) && !especial) continue;
    let box; if (tp === 'effect') { // efeito é um grupo vazio: enquadra a região onde as partículas aparecem
      try { const p = e.object.getWorldPosition(new V3()), sc = Math.max(0.4, (e.spec && e.spec.params && e.spec.params.scale) || 1); box = new THREE.Box3(p.clone().add(new V3(-1.1 * sc, -0.2, -1.1 * sc)), p.clone().add(new V3(1.1 * sc, 2.2 * sc, 1.1 * sc))); } catch (er) { continue; }
    } else { try { box = new THREE.Box3().setFromObject(e.object); } catch (er) { continue; } }
    if (box.isEmpty()) { if (tp === 'effect') continue; out.push({ objeto: e.name, tipo: tp, id: e.id, onde: null, problemas: [{ codigo: 'OBJ_SEM_GEOMETRIA', tipo: 'objeto', gravidade: 2, descricao: 'objeto criado sem geometria visível (bounding box vazia) - nada aparece na cena' }], achados: [] }); continue; }
    const size = box.getSize(new V3()), dim = Math.max(size.x, size.y, size.z);
    if (dim < 0.04 || dim > 170) continue; // minúsculo decorativo ou gigante (céu/terreno)
    elegiveis.push({ e, box, size, dim, efeito: tp === 'effect' });
  }
  const baseNome = n => String(n || '').replace(/[-_\s#]*\d+$/g, '').replace(/\d+/g, '#');
  const peso = e => (e.structure ? 0 : 1) + (e.character || e.type === 'character' || e.type === 'npc' ? 1 : 0) + (e.getScript && e.getScript('Pickup') ? 1 : 0) + (e.getScript && e.getScript('Health') ? 1 : 0) + (e.type === 'shape' ? 0.5 : 0) - (e.type === 'water' ? 3 : 0) - (/po[cç]a|puddle|lago|água|agua|water/i.test(e.name || '') ? 3 : 0);
  const ordenados = elegiveis.slice().sort((a, b) => peso(a.e) - peso(b.e) || String(a.e.name || '').localeCompare(String(b.e.name || '')));
  const grupos = new Set(), escolhidos = [], maxObj = Math.max(0, o.maxFotosObjeto ?? 34);
  for (const c of ordenados) { if (escolhidos.length >= maxObj) break; const g = `${c.e.type}|${baseNome(c.e.name)}`; if (grupos.has(g)) continue; grupos.add(g); escolhidos.push(c); }
  for (const c of ordenados) { if (escolhidos.length >= maxObj) break; if (!escolhidos.includes(c)) escolhidos.push(c); }
  await pose.abrir(); let n = 0, k = 0;
  try {
    for (const { e, box, size, efeito } of escolhidos) { n++; progress && progress({ etapa: 'fotografando objetos', pct: Math.round(n / escolhidos.length * 100), alvo: e.name });
      const c = box.getCenter(new V3()), raio = Math.max(0.35, Math.min(14, size.length() / 2));
      const achados = efeito ? [] : diagnosticarObjeto(game, e, box, c, size);
      const olhar = melhorOlhar(game, [c.x, c.y, c.z], raio, undefined, e);
      if (olhar.oculto) achados.push({ codigo: 'OBJ_OCULTO', tipo: 'objeto', gravidade: 1, descricao: `todas as vistas laterais estão bloqueadas (ex.: por "${olhar.oculto}") - o objeto pode estar dentro de parede/vegetação ou escondido` });
      await pose.olhar(olhar.alvo, olhar.olho); const canvas = await pose.foto(o.larguraFoto ?? 768); if (!canvas) continue;
      // região do objeto na tela (NDC -> pixels) para a análise de destaque x fundo
      let regiao = null; try { const proj = new V3(olhar.alvo[0], olhar.alvo[1], olhar.alvo[2]).project(game.camera); if (proj.z > -1 && proj.z < 1) { const px = proj.x * 0.5 + 0.5, py = -proj.y * 0.5 + 0.5, fov = (game.camera.fov || 55) * Math.PI / 180;
        const rh = Math.max(0.05, Math.min(0.46, (raio / olhar.dist) / Math.tan(fov / 2) * 0.5)), rw = rh * canvas.height / canvas.width; if (px > -0.2 && px < 1.2 && py > -0.2 && py < 1.2) regiao = { x0: px - rw, y0: py - rh, x1: px + rw, y1: py + rh }; } } catch (er) { }
      const key = 'objeto:' + e.id + ':' + (k++); const f = fotos.adicionar(key, { grupo: 'objeto', tipo: e.type || 'objeto', objeto: e.name || e.id, onde: P(c), pos: c.toArray(), rotulo: `${efeito ? 'Efeito' : 'Objeto'} criado: ${e.name} (${e.type || 'objeto'})`, achados, regiao }, canvas);
      out.push({ objeto: e.name, tipo: e.type, id: e.id, onde: P(c), chaveFoto: f ? f.chave : null, problemas: achados.filter(a => a.gravidade >= 2).map(a => (a.registrado = true, a)), achados: achados.filter(a => a.gravidade < 2) });
    }
  } finally { await pose.fechar(); }
  return out;
}

// ----------------------------------------------------------------------------- jogar
async function play(game, o, rep, grid, targets, progress, takeShot, fotos) {
  const I = game.input, pl = game.player, J = rep.jogo = { visitados: [], travadas: [], quedas: [], mortes: 0, mortesLocais: [], zerou: false, tempo_s: 0, distancia_m: 0 };
  const move0 = I.move.bind(I), wantMv = new THREE.Vector2(); let botOn = true;
  I.move = () => botOn ? wantMv.clone() : move0();
  const ts0 = game.timeScale ?? 1, vel = o.velocidade ?? 2.5; game.timeScale = vel; if (pl.mode === 'orbit' || pl.mode === 'none') pl.setMode('third');
  let minY = Infinity; for (const v of grid.y) if (v < minY) minY = v; minY -= 8; let last = pl.position.clone(), deaths = 0;
  game.on('death', ev => { if (ev && ev.player) { deaths++; J.mortes++; J.mortesLocais.push(P(pl.position)); } });
  let won = false; game.on('win', () => { won = true; J.venceu_em = P(pl.position); });
  const autoDialog = setInterval(() => { const u = game.ui; if (u.dlg && u.dlg.style.display === 'block' && u._dlgKey) { if (!u._dlgKey({ code: 'KeyE', key: 'e' })) u._dlgKey({ code: 'Digit1', key: '1' }); } if (u.reader && u.reader.style.display === 'block' && u._readClose) u._readClose(); }, 120);
  // fotos e cobertura: todo o mapa alcançável é dividido em células; o robô marca as células por onde anda
  const ref = targets.find(t => t.alcancavel && t.tipo !== 'veículo' && t.tipo !== 'porta') || null;
  const tourInfo = montarTour(grid, grid._D, ref ? ref.pos : pl.position.clone(), o);
  const buckets = tourInfo.todos, csTour = tourInfo.cs || 16, visitadas = new Set();
  const marcarCobertura = () => { if (!buckets) return; const k = Math.floor(pl.position.x / csTour) + ',' + Math.floor(pl.position.z / csTour); if (buckets.has(k)) visitadas.add(k); };
  J.tour = { pontos: tourInfo.pontos.length, concluidos: 0, total_celulas: buckets ? buckets.size : 0, celula_m: csTour, fotos: 0, cobertura_pct: null };
  const maxLocal = o.maxFotosLocal ?? 6; let lastFotoLocal = null;
  // foto inicial (vista do jogador ao começar) — o detector visual próprio pode apontar tela preta/sem detalhe/estourada
  await frames(2); const fIni = await fotoAtual(game, fotos, 'local:inicio', { grupo: 'local', tipo: 'local', rotulo: 'Início: vista do jogador', onde: P(pl.position), pos: pl.position.toArray() }); if (fIni && maxLocal > 1) { lastFotoLocal = pl.position.clone(); J.tour.fotos++; }
  const t0 = performance.now(); let walked = 0;
  const steer = (to) => { const d = new V3(to.x - pl.position.x, 0, to.z - pl.position.z); const L = d.length(); if (L < 1e-3) { wantMv.set(0, 0); return 0; } d.divideScalar(L);
    const ry = pl.mode === 'third' ? pl.camYaw : pl.yaw, f = new V3(-Math.sin(ry), 0, -Math.cos(ry)), r = new V3(-f.z, 0, f.x); wantMv.set(d.dot(r), d.dot(f)); return L; };
  const tick = () => new Promise(r => requestAnimationFrame(() => r()));
  const openDoorsNear = () => { for (const e of game.entities) { const d = e.getScript && e.getScript('Door'); if (d && !d.open && e.object.getWorldPosition(new V3()).distanceTo(pl.position) < 3) { try { d.onInteract(pl); } catch (er) { } } } };
  // portão trancado e entulho são etapas do jogo: o robô precisa da chave/bomba, como o jogador
  const inv = game.inventory, chavesUsadas = new Set(['Bomba']); for (const e of game.entities) { const d = e.getScript && e.getScript('Door'); if (d && d.params.key) chavesUsadas.add(d.params.key); }
  const caixaP = new THREE.Box3(), noPonto = (p, r = 0.45) => { caixaP.min.set(p.x - r, p.y + 0.15, p.z - r); caixaP.max.set(p.x + r, p.y + 1.6, p.z + r); return game.physics.query(caixaP); };
  const portaDe = c => c.owner && c.owner.alive && c.owner.getScript && c.owner.getScript('Door'), entulhoDe = c => c.block && c.block.kind === 'rubble' && c.block.alive;
  const faltaNoCaminho = path => { const pts = []; path.forEach((p, i) => { if (i) pts.push(path[i - 1].clone().lerp(p, 0.5)); pts.push(p); }); // o ponto médio pega a grade fina que cai entre dois nós
    for (const p of pts) for (const c of noPonto(p, 0.35)) { if (entulhoDe(c) && !inv.has('Bomba')) return { item: 'Bomba', em: 'entulho', onde: P(p) }; const d = portaDe(c); if (d && !d.open && d.params.locked && !(d.params.key && inv.has(d.params.key))) return { item: d.params.key || '(porta sem chave definida)', em: c.owner.name, onde: P(p) }; } return null; };
  let mudou = false; const inicioJogo = pl.position.clone();
  const abrirCaminho = async wp => { let bloco = null;
    for (const p of [pl.position, wp]) for (const c of noPonto(p, 0.6)) { const d = portaDe(c); if (d && !d.open) { const tr = d.params.locked; try { d.onInteract(pl); } catch (er) { } if (tr && d.open) { J.progresso++; (J.abriu = J.abriu || []).push(c.owner.name + ' com ' + d.params.key); } } else if (entulhoDe(c)) bloco = c; }
    if (bloco && inv.has('Bomba')) { const b = bloco.obb.aabb.getCenter(new V3()); inv.remove('Bomba'); game.explode(b, { radius: WEAPONS.bomb.radius, damage: WEAPONS.bomb.damage, force: WEAPONS.bomb.force, playerDamage: 0 }); /* a mesma bomba do jogador */ J.progresso++; (J.abriu = J.abriu || []).push('entulho em ' + P(b) + ' com Bomba'); await sleep(250); mudou = true; return true; } return false; };
  const abreEspaco = item => { if (!inv || !inv.canAdd || inv.canAdd(item) || !chavesUsadas.has(item)) return; const x = inv.list().find(i => !chavesUsadas.has(i.name)); if (x) inv.remove(x.name, x.count); }; // mochila cheia: larga algo, como o jogador faria
  J.progresso = 0;
  let trancado = null, desvios = 0;
  const walk = async (path, label, limitS) => { let quadro = 0; const tl = performance.now(); let wi = 0, stuckT = performance.now(), stuckP = pl.position.clone(), tries = 0;
    while (wi < path.length) { if (game.state === 'ended') return 'fim'; const wp = path[wi], fino = wp.justo || tries > 0 || (path[wi + 1] && path[wi + 1].justo); if (!fino) I.virtual('run'); const L = steer(wp);
      if (wp.y > pl.position.y + 0.55 && pl.ctrl.grounded) I.virtual('jump');
      if (L < (fino ? 0.28 : Math.max(0.45, grid.cs * 0.6))) { wi++; continue; }
      if (quadro++ % 6 === 0 && await abrirCaminho(wp)) { wantMv.set(0, 0); return 'desviou'; }
      await tick(); walked += pl.position.distanceTo(last); last.copy(pl.position); marcarCobertura();
      if (pl.position.y < minY) { const fp = pl.position.clone(); J.quedas.push({ onde: P(fp), indo_para: label }); const qi = J.quedas.length;
        pl.teleport(path[Math.max(0, wi - 1)].clone().setY(path[Math.max(0, wi - 1)].y + 0.2)); marcarCobertura();
        if (qi <= 4) { const fq = await fotoAtual(game, fotos, 'queda:' + qi, { grupo: 'erro', tipo: 'jogabilidade', rotulo: `Jogador caiu do mapa indo para ${label}`, objeto: 'jogador', onde: P(fp), pos: fp.toArray(), erro: erroFoto('JOGADOR_CAIU', 'jogabilidade', `o jogador caiu no vazio em ${P(fp)} indo para "${label}" - borda sem chão/colisão`, 2) }); if (fq) J.quedas[J.quedas.length - 1].chaveFoto = fq.chave; } }
      if (performance.now() - stuckT > 1500 / (game.timeScale || 1) * 2) { if (pl.position.distanceTo(stuckP) < 0.4) { tries++; openDoorsNear(); if (tries === 1 && noPonto(wp, 1).some(c => c.owner && ehPortao(c.owner))) I.virtual('use'); I.virtual('jump'); if (tries < 3 && wi > 0 && path[wi - 1].y <= pl.position.y + 0.5) wi--; /* recua um ponto e entra reto */
          if (tries >= 2 && Math.abs(wp.y - pl.position.y) > 1.5 && desvios < 3) { desvios++; wantMv.set(0, 0); return 'desviou'; } // caiu para outro andar: o plano não vale mais
          const tranca = tries >= 3 && noPonto(pl.position, 0.9).map(portaDe).find(d => d && !d.open && d.params.locked && !(d.params.key && inv.has(d.params.key)));
          if (tranca) { trancado = { item: tranca.params.key || '(porta sem chave definida)', em: tranca.entity.name, onde: P(pl.position) }; wantMv.set(0, 0); return 'trancado'; } // parou num portão sem a chave (ex.: caiu do outro lado): não é defeito, volta depois
          if (tries >= 3) { // travou de verdade: diagnostica a causa (porta/escada/parede), registra com foto posicionada no lugar
            // e teletransporta para o nó de destino para continuar escaneando o resto do mapa numa única rodada -
            // em vez de desistir do alvo, como pedido: o robô nunca para por um erro, só anota e segue em frente.
            const diag = diagnoseStuck(game, pl.position, takeShot); J.travadas.push({ onde: P(pl.position), indo_para: label, causa: diag.problema, codigo: diag.codigo });
            const cat = diag.tipo === 'escada' ? 'escadas' : diag.tipo === 'porta' ? 'portas' : 'paredes'; rep.estrutura[cat].push(diag);
            rep.problemas.push(`${diag.tipo} "${diag.objeto}": ${diag.problema} (travou em ${P(pl.position)} indo para "${label}")`);
            pl.teleport(wp.clone().setY(wp.y + 0.2)); marcarCobertura(); tries = 0; } }
        stuckT = performance.now(); stuckP.copy(pl.position); }
      if ((performance.now() - tl) / 1000 > limitS) return 'tempo'; }
    wantMv.set(0, 0); return 'ok'; };
  // ordem: recursos/interações (vizinho mais próximo) → bombas → demolições → tour do mapa → chefes → objetivo
  const reach = targets.filter(t => t.alcancavel && t.tipo !== 'veículo' && t.tipo !== 'porta'), goals = reach.filter(t => t.tipo === 'objetivo'), bosses = reach.filter(t => t.tipo === 'chefe' || t.tipo === 'inimigo'), demol = reach.filter(t => t.tipo === 'demolir'), gatilhos = reach.filter(t => t.tipo === 'gatilho'), rest = reach.filter(t => !goals.includes(t) && !bosses.includes(t) && !demol.includes(t) && !gatilhos.includes(t)); // gatilho pode encerrar o jogo (saída): só depois de tudo
  const order = []; { let cur = pl.position.clone(); const pool = rest.slice(); while (pool.length) { const custo = t => t.pos.distanceTo(cur) + 5 * Math.abs(t.pos.y - cur.y); /* termina o andar antes de trocar */ pool.sort((a, b) => custo(a) - custo(b)); const n = pool.shift(); order.push(n); cur = n.pos; } } { let cur = order.length ? order[order.length - 1].pos : pl.position.clone(); const pool = demol.slice(); while (pool.length) { pool.sort((a, b) => a.pos.distanceTo(cur) - b.pos.distanceTo(cur)); const n = pool.shift(); order.push(n); cur = n.pos; } } // bombas antes, demolições depois
  { const cur = order.length ? order[order.length - 1].pos : pl.position.clone(); tourInfo.pontos.forEach((p, i) => order.push({ tour: true, idx: i, nome: `tour do mapa ${i + 1}/${tourInfo.pontos.length}`, tipo: 'tour', pos: p.pos, alcancavel: true })); void cur; }
  order.push(...bosses, ...gatilhos, ...goals);
  let n = 0; const adiados = []; let progAntes = 0;
  // avançou (item novo, portão ou entulho aberto): retoma já o que estava bloqueado, do mais perto para o mais longe
  const retomar = () => { if (J.progresso === progAntes) return; progAntes = J.progresso; if (!adiados.length) return; const c = pl.position, custo = t => t.pos.distanceTo(c) + 5 * Math.abs(t.pos.y - c.y), fim = t => t.tour || gatilhos.includes(t) || goals.includes(t) || bosses.includes(t) || demol.includes(t);
    const volta = adiados.splice(0), k = order.findIndex((t, i) => i >= n && fim(t)), resto = order.splice(n, (k < 0 ? order.length : k) - n); /* reordena tudo que falta: termina o andar atual antes de descer */ order.splice(n, 0, ...[...resto, ...volta.filter(t => !fim(t))].sort((a, b) => custo(a) - custo(b))); order.push(...volta.filter(fim)); };
  const tLim = performance.now() + (o.tempoMax ?? 600) * 1000;
  for (const t of order) { n++; if (!t._repete) desvios = 0; t._repete = false; if (performance.now() > tLim) { J.parouPorTempo = true; rep.avisos.push(`teste parou no tempo máximo (${o.tempoMax ?? 600} s) antes de visitar ${order.length - n + 1} alvo(s) (inclui ${t.tour ? 'tour do mapa' : t.tipo + ' "' + t.nome + '"'})`); break; } progress && progress({ etapa: 'jogando', pct: Math.round(n / order.length * 100), alvo: t.nome });
    if (!t.tour && !t.e.alive && t.tipo === 'recurso') { J.visitados.push({ alvo: t.nome, tipo: t.tipo, resultado: 'já coletado' }); continue; } if (game.state === 'ended') break;
    const perto = grid._D ? grid.nodeAt(pl.position, 1.2, 1.5, grid._D.dist) : -1, from = perto >= 0 ? perto : grid.nodeAt(pl.position, 3, 3) /* em cima de um móvel: basta descer */, to = t._no >= 0 ? t._no : grid.nodeAt(t.pos, 3, 2.5); const D = from >= 0 && to >= 0 ? grid.dijkstra(from, to) : null; let nodes = D ? grid.pathTo(D, to) : null; await sleep(0);
    // caiu num lugar sem caminho de volta: anota (o jogador também ficaria preso) e retoma pelo caminho que sai do início
    if (!nodes && to >= 0 && grid._D) { const vindo = grid.pathTo(grid._D, to); if (vindo) { const onde = `${P(pl.position)} até ${t.nome} ${P(grid.pos(to))}`; J.semVolta = J.semVolta || []; if (!J.semVolta.includes(onde)) J.semVolta.push(onde); nodes = vindo.slice(-Math.ceil(12 / grid.cs)); pl.teleport(grid.pos(nodes[0]).setY(grid.y[nodes[0]] + 0.2)); last.copy(pl.position); await frames(2); } }
    const v = { alvo: t.nome, tipo: t.tipo, resultado: '', tempo_s: 0 }; const ts = performance.now();
    if (!nodes && t.alcancavel && !t.tour) { v.resultado = 'ficou para trás (sem volta)'; (J.semVolta = J.semVolta || []).push(`${P(pl.position)} até ${t.nome} ${P(t.pos)}`); J.visitados.push(v); continue; } // dava para chegar no começo; o caminho se perdeu no meio do jogo
    if (!nodes) { v.resultado = 'sem caminho daqui'; J.visitados.push(v); continue; }
    const path = nodes.map(m => grid.pos(m)); path.push(t.pos.clone());
    const falta = faltaNoCaminho(path);
    if (falta) { // ainda não tem a chave/bomba: deixa para depois e volta quando o jogo tiver avançado
      t._falta = falta; adiados.push(t); continue; }
    const dist = nodes.length * grid.cs, lim = dist / 3 + 15; const r = await walk(path, t.nome, lim);
    if (r === 'desviou') { if (mudou) { mudou = false; await grid.refazer(inicioJogo); for (const q of order) q._no = -1; for (const q of adiados) q._no = -1; } order.splice(n, 0, t); t._repete = true; continue; }
    if (r === 'trancado') { t._falta = trancado; adiados.push(t); continue; }
    if (t.tour) { v.resultado = r === 'ok' ? 'caminhou' : r === 'tempo' ? 'não chegou a tempo' : 'jogo terminou';
      if (r === 'ok') { J.tour.concluidos++; const dd = lastFotoLocal ? pl.position.distanceTo(lastFotoLocal) : Infinity; if (J.tour.fotos < maxLocal - 1 && (!lastFotoLocal || dd > 24)) { const fl = await fotoAtual(game, fotos, 'local:tour:' + t.idx, { grupo: 'local', tipo: 'local', rotulo: `Lugar percorrido: ${t.nome} em ${P(pl.position)}`, onde: P(pl.position), pos: pl.position.toArray() }); if (fl) { lastFotoLocal = pl.position.clone(); J.tour.fotos++; } } }
      v.tempo_s = +(((performance.now() - ts) / 1000) * (game.timeScale || 1)).toFixed(1); J.visitados.push(v); await sleep(30); continue; }
    if (r === 'tempo') v.resultado = 'não chegou a tempo';
    else if (r === 'fim') v.resultado = won ? 'ZEROU' : 'jogo terminou';
    else { // chegou: age conforme o tipo
      const e = t.e, S = n => e.getScript && e.getScript(n);
      if (t.tipo === 'recurso') { if (S('Pickup')) abreEspaco(S('Pickup').params.item); for (let i = 0; i < 20 && e.alive; i++) { steer(t.pos); await tick(); } if (e.alive && S('Pickup')) { try { S('Pickup').collect(); } catch (er) { } const inv = game.inventory, it = S('Pickup').params.item; v.resultado = !e.alive ? 'pegou (precisou interagir)' : it && inv && inv.canAdd && !inv.canAdd(it) ? 'pegou? mochila cheia (não coube)' : 'não deu para pegar'; } else v.resultado = 'pegou'; }
      else if (t.tipo === 'chefe' || t.tipo === 'inimigo') {
        const hp = S('Health'), h0 = hp ? hp.hp : 0, tl = performance.now(), durMax = o.tempoLuta ?? 30; let tiroErro = null, tiros = 0;
        const centro = () => { try { const b = new THREE.Box3().setFromObject(e.object); if (!b.isEmpty()) return b.getCenter(new V3()); } catch (er) { } return t.pos.clone(); };
        const mirada = (c) => { const dx = c.x - pl.position.x, dz = c.z - pl.position.z, L = Math.hypot(dx, dz) || 1; pl.yaw = Math.atan2(-dx, -dz); pl.camYaw = pl.yaw; pl.pitch = Math.max(-0.6, Math.min(0.9, Math.atan2(c.y - (pl.position.y + 1.5), L))); pl.camPitch = 0.16; };
        const c0 = centro(); mirada(c0); await frames(2);
        await fotoAtual(game, fotos, 'luta:' + t.nome, { grupo: 'jogo', tipo: 'combate', objeto: e.name, rotulo: `Combate: ${e.name} (antes; vida ${hp ? fmt(hp.hp) : 'sem Health'})`, onde: P(c0), pos: c0.toArray() });
        while (e.alive && hp && !hp.dead && (performance.now() - tl) / 1000 < durMax) { const c = centro(); const eye = pl.position.clone().setY(pl.position.y + 1.5);
          try { game.shoot({ from: eye, to: c, speed: 140, gravity: 0, damage: o.dano ?? 25, force: 4 }); tiros++; } catch (er) { if (!tiroErro) tiroErro = er.message || String(er); } await sleep(160); }
        v.vida_inicial = h0; v.vida_final = hp ? Math.max(0, hp.hp) : null; v.tiros = tiros;
        if (!e.alive || (hp && hp.dead)) { v.resultado = 'derrotado'; await sleep(140); const cAt = centro(); mirada(cAt); await frames(2); const f = await fotoAtual(game, fotos, 'luta_fim:' + t.nome, { grupo: 'jogo', tipo: 'combate', objeto: e.name, rotulo: `Combate: ${e.name} derrotado`, onde: P(cAt), pos: cAt.toArray() }); if (f) v.chaveFoto = f.chave; }
        else { const dur = Math.round((performance.now() - tl) / 1000); let codigo, desc;
          if (!hp) { codigo = 'INIMIGO_SEM_VIDA'; desc = `"${e.name}" está classificado como inimigo/chefe mas não tem o script Health - não dá para derrotá-lo`; v.resultado = 'não pode ser derrotado (sem script Health)'; }
          else if (hp.hp < h0) { codigo = 'INIMIGO_IMORTAVEL'; desc = `"${e.name}" tomou dano (${fmt(h0)} → ${fmt(Math.max(0, hp.hp))}) mas não morreu em ${dur}s de tiros (dano ${o.dano ?? 25} a cada 160 ms; ${tiros} tiros) - vida alta demais, cura/ressurreição ou script Health não aplica a morte`; v.resultado = `tomou dano (${fmt(h0)} → ${fmt(Math.max(0, hp.hp))}) mas não morreu em ${dur}s de tiros`; }
          else { codigo = 'INIMIGO_INVENCIVEL'; desc = `"${e.name}" não tomou nenhum dano em ${dur}s de tiros (${tiros} disparos)${tiroErro ? '; erro ao atirar: ' + tiroErro : ''} - sem hitbox/colisão, imune ou fora de alcance (vida ${fmt(hp.hp)})`; v.resultado = `não tomou dano em ${dur}s de tiros (invencível/sem hitbox)${tiroErro ? '; erro ao atirar: ' + tiroErro : ''}`; }
          v.detalhe = desc; const cAt = centro(); mirada(cAt); await frames(2);
          const f = await fotoAtual(game, fotos, 'luta_erro:' + t.nome, { grupo: 'erro', tipo: 'jogabilidade', objeto: e.name, rotulo: `Inimigo não derrotado: ${e.name}`, onde: P(cAt), pos: cAt.toArray(), erro: erroFoto(codigo, 'jogabilidade', desc, 2) });
          if (f) v.chaveFoto = f.chave; }
      }
      else if (t.tipo === 'demolir') { const st = e.structure, inv = game.inventory, b0 = inv.count('Bomba'), tot = st.blocks.length, tl = performance.now(); let thrown = 0;
        const foco = (pitch) => { const dx = t.center.x - pl.position.x, dz = t.center.z - pl.position.z, L = Math.hypot(dx, dz) || 1; pl.yaw = Math.atan2(-dx, -dz); pl.camYaw = pl.yaw; pl.pitch = pitch ?? 0.02; pl.camPitch = 0.14; };
        foco(0.0); await frames(2);
        await fotoAtual(game, fotos, 'demolir_antes:' + t.nome, { grupo: 'jogo', tipo: 'demolicao', objeto: e.name, rotulo: `Demolição: ${e.name} antes (${tot} blocos, ${b0} bomba(s))`, onde: P(t.center), pos: t.center.toArray() });
        // mira no meio da parede (centro da casa, 1 m de altura) e arremessa uma bomba por vez até desabar ou acabar o estoque
        while (!st.collapsed && (performance.now() - tl) / 1000 < (o.tempoDemolir ?? 60)) {
          if (st._collapsing) { await sleep(300); continue; } if (!inv.has('Bomba')) break;
          foco(-0.04); for (let i = 0; i < 3; i++) await tick(); if (game.weapons && game.weapons.cool > 0) { await sleep(200); continue; }
          try { if (game.throwBomb()) thrown++; } catch (er) { } await sleep(2600 / (game.timeScale || 1) + 400); }
        for (let i = 0; i < 20 && st._collapsing && !st.collapsed; i++) await sleep(200);
        const gone = st.blocks.filter(b => !b.alive).length; v.bombas = thrown; v.blocos_destruidos = `${gone}/${tot}`;
        v.resultado = st.collapsed ? `demolida com ${thrown} bomba(s)` : !thrown && !b0 ? 'chegou sem nenhuma bomba (faltam bombas no caminho antes desta casa)' : !inv.has('Bomba') ? `bombas acabaram e não desabou (${thrown} jogada(s), ${gone}/${tot} blocos destruídos)` : `não desabou em ${o.tempoDemolir ?? 60} s (${thrown} bomba(s), ${gone}/${tot} blocos)`;
        const erroDem = st.collapsed ? null : { codigo: 'DEMOLICAO_FALHOU', tipo: 'jogabilidade', gravidade: 2, descricao: `estrutura "${e.name}" não desabou: ${v.resultado} (${gone}/${tot} blocos destruídos) - veja o desenho da casa, a resistência (weak/collapseMode) e o estoque de bombas`, registrado: true };
        foco(0.02); await frames(2);
        const fDep = await fotoAtual(game, fotos, 'demolir_depois:' + t.nome, { grupo: erroDem ? 'erro' : 'jogo', tipo: 'demolicao', objeto: e.name, rotulo: `Demolição: ${e.name} depois — ${v.resultado}`, onde: P(pl.position), pos: pl.position.toArray(), erro: erroDem, resultado: v.resultado });
        if (fDep) v.chaveFoto = fDep.chave;
      }
      else if (t.tipo === 'objetivo') { for (let i = 0; i < 90 && game.state !== 'ended'; i++) { steer(t.pos); await tick(); } v.resultado = game.state === 'ended' ? 'ZEROU' : 'chegou mas o objetivo não disparou';
        if (game.state !== 'ended') { v.detalhe = `objetivo "${t.nome}" foi alcançado mas o jogo não terminou (script Goal não disparou ou precisa de outra condição)`; v.print = takeShot(game, 'objetivo:' + t.nome, infoFoto('jogabilidade', e.name, pl.position, 'OBJETIVO_NAO_DISPAROU', v.detalhe, { erroTipo: 'jogabilidade', rotulo: `Objetivo não disparou: ${e.name}`, raio: 3.5, alvoY: 1.2 })); } }
      else { const sc = e.scripts.find(s => s.onInteract && s.interactLabel !== null); if (sc) { try { await Promise.race([sc.onInteract(pl), sleep(8000)]); v.resultado = 'interagiu'; } catch (er) { v.resultado = 'erro ao interagir: ' + er.message; } } else v.resultado = 'chegou'; } }
    if (t.tipo === 'recurso' && /^pegou/.test(v.resultado)) J.progresso++; retomar();
    v.tempo_s = +(((performance.now() - ts) / 1000) * (game.timeScale || 1)).toFixed(1); J.visitados.push(v); await sleep(40);
  }
  if (!J.parouPorTempo && game.state !== 'ended') for (const t of adiados) { const f = t._falta, kb = `${f.em} em ${f.onde}|${f.item}`; J.bloqueios = J.bloqueios || {}; (J.bloqueios[kb] = J.bloqueios[kb] || []).push(t.nome); if (!t.tour) J.visitados.push({ alvo: t.nome, tipo: t.tipo, resultado: `bloqueado: falta "${f.item}"` }); }
  clearInterval(autoDialog); botOn = false; I.move = move0; wantMv.set(0, 0); game.timeScale = ts0;
  J.zerou = won; const falt = order.filter(t => !t.tour && t.tipo !== 'objetivo' && t.tipo !== 'gatilho' && !J.visitados.find(v => v.alvo === t.nome));
  if (won && falt.length) J.atalho = `venceu antes de visitar ${falt.length} alvo(s): ${falt.slice(0, 5).map(t => t.nome + (t._falta ? ` (faltava "${t._falta.item}" em ${t._falta.em})` : '')).join(', ')}`; J.tempo_s = +(((performance.now() - t0) / 1000) * vel).toFixed(1); J.distancia_m = Math.round(walked);
  J.tour.total_celulas = buckets ? buckets.size : 0; J.tour.cobertura_pct = buckets && buckets.size ? Math.round(visitadas.size / buckets.size * 100) : null;
}

// ----------------------------------------------------------------------------- principal
export async function runRobo(game, o = {}, progress = null) {
  DEBUG = !!o.debug;
  const rep = { quando: new Date().toISOString(), titulo: game.spec.title || document.title, problemas: [], avisos: [], erros: [] };
  const errs = rep.erros, ce = console.error; console.error = (...a) => { errs.push(a.map(x => (x && x.message) || String(x)).join(' ').slice(0, 300)); ce(...a); };
  const onErr = ev => errs.push(String(ev.message || ev.reason || ev).slice(0, 300)); addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);
  // erros de validação da GPU não passam pelo console da página e costumam deixar a tela preta
  const gpu = game.renderer && game.renderer.backend && game.renderer.backend.device, onGpu = ev => errs.push('GPU: ' + String(ev.error && ev.error.message || ev).replace(/\s+/g, ' ').slice(0, 260)); if (gpu && gpu.addEventListener) gpu.addEventListener('uncapturederror', onGpu);
  const fps = []; let emFotos = false, fotoFim = 0; game._roboFotoAte = 0; const fpsT = setInterval(() => { if (!emFotos && performance.now() > Math.max(fotoFim + 1500, game._roboFotoAte || 0)) fps.push(game.fps || 0); }, 1000); const t0 = performance.now();
  const fotos = new Fotos(game, o), pose = new Pose(game), ctx = game._roboCtx = { grid: null, D: null, trilha: [] }, DE = rep.desempenho = { draws: 0, triangulos: 0, onde: '', travadas: [] };
  // vigia do jogo: caminho percorrido, pior ponto (draw calls) e engasgos com o lugar onde aconteceram
  let vigiando = false, ult = 0, vivo = true; const vigia = () => { if (!vivo) return; const t = performance.now(), d = t - ult; ult = t; if (vigiando && !emFotos && t > (game._roboFotoAte || 0)) { if (d > 180 && d < 5000 && DE.travadas.length < 40) DE.travadas.push({ ms: Math.round(d), onde: P(game.player.position) }); } requestAnimationFrame(vigia); }; requestAnimationFrame(vigia);
  const vigiaT = setInterval(() => { if (!vigiando) return; const p = game.player.position; ctx.trilha.push([p.x, p.z]); const pl = game.player; if (o.imortal !== false && pl.alive && pl.maxHealth && pl.health < pl.maxHealth * 0.4) { pl.health = pl.maxHealth; if (performance.now() - (DE._cura || 0) > 6000) { rep.apuros = rep.apuros || []; rep.apuros.push(P(p)); } DE._cura = performance.now(); } /* continua vivo para testar o resto */ try { const s = game.stats(); if (s.drawCalls > DE.draws && !emFotos) Object.assign(DE, { draws: s.drawCalls, triangulos: s.triangles, onde: P(p), pos: p.clone() }); } catch (e) { } }, 250);
  const takeShot = (g, key, info = {}) => { const r = fotos.pedir(g, key, info); return r ? '@foto:' + r : null; };
  // modo rápido (padrão): anda em resolução menor, mas renderiza as FOTOS em resolução cheia (>=1,5x) para a IA analisar bem; restaura no fim
  let pr0 = null; try { pr0 = game.renderer && game.renderer.getPixelRatio ? game.renderer.getPixelRatio() : null; if (o.rapido !== false && pr0 && game.renderer.setPixelRatio) game.renderer.setPixelRatio(Math.min(pr0, 0.6)); game._roboPR = pr0 ? { full: pr0, foto: Math.max(pr0, 1.5), jogo: Math.min(pr0, 0.6) } : null; } catch (e) { }
  try {
    if (!game.ready) await new Promise(r => game.on('ready', r));
    if (game.live && game.live.mode === 'edit') game.live.setMode('play');
    // 1. interface
    if (o.interface !== false) { progress && progress({ etapa: 'interface' }); try { await testUI(game, o, rep, fotos); } catch (e) { rep.problemas.push('teste de interface falhou: ' + e.message); } }
    if (game.state !== 'playing') game.play();
    await sleep(300); try { await testSons(game, rep); } catch (e) { rep.avisos.push('teste de sons falhou: ' + e.message); }
    // 2. mapa
    progress && progress({ etapa: 'mapa', pct: 0 });
    // raio automático: cobre o alvo mais distante (até 170 m), para nada aparecer como "isolado" só por estar fora da grade
    let raioAuto = 70; if (o.raio === undefined && !o.area) { const p = game.player.position; for (const e of game.entities) { if (!e.alive || !classify(e)) continue; const q = e.object.getWorldPosition(new V3()); raioAuto = Math.max(raioAuto, Math.max(Math.abs(q.x - p.x), Math.abs(q.z - p.z)) + 12); } raioAuto = Math.min(170, raioAuto); }
    const grid = new Grid(game, { raio: raioAuto, ...o }); await grid.build(progress); const start = grid.nodeAt(game.player.position, 3, 3);
    const M = rep.mapa = { celula_m: +grid.cs.toFixed(2), area_m: [Math.round(grid.nx * grid.cs), Math.round(grid.nz * grid.cs)], nos: 0, alcancaveis: 0, brechas: [], presos: [] };
    let D = null; const voa = /^(fly|orbit|none)$/.test((game.spec.player || {}).mode); if (start < 0) { if (!voa) rep.problemas.push('o jogador começa num lugar sem chão/apertado (sem nó de navegação perto)'); } else D = grid.dijkstra(start); grid._D = D; ctx.grid = grid; ctx.D = D; ctx.inicioPos = game.player.position.clone(); rep._inicio = [game.player.position.x, game.player.position.z];
    for (let n = 0; n < grid.y.length; n++) if (!isNaN(grid.y[n]) && grid.free[n]) { M.nos++; if (D && isFinite(D.dist[n])) M.alcancaveis++; }
    // brechas: nó alcançável vizinho de coluna sem chão (dá para cair no vazio)
    if (D) { const seen = new Set(); for (let n = 0; n < grid.y.length; n++) { if (!isFinite(D.dist[n])) continue; const k = n % grid.K, cell = (n - k) / grid.K, i = cell % grid.nx, j = (cell - i) / grid.nx;
      const here = grid.pos(n);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + di, nj = j + dj; if (!grid.inside(ni, nj) || !grid.voidCol[nj * grid.nx + ni]) continue;
        // parede entre o ponto e o vazio? então não é brecha
        const dir = new V3(di, 0, dj); if (game.physics.raycast(here.clone().setY(here.y + 0.6), dir, grid.cs * 1.6, grid.filter) || game.physics.raycast(here.clone().setY(here.y + 1.4), dir, grid.cs * 1.6, grid.filter)) continue; const key = `${Math.round(ni * grid.cs / 4)},${Math.round(nj * grid.cs / 4)}`; if (seen.has(key)) continue; seen.add(key); const c = grid.center(ni, nj); c.y = grid.y[n]; M.brechas.push({ onde: P(c), tipo: 'borda sem chão - dá para cair do mapa', x: c.x, y: c.y, z: c.z }); } } }
    // 3. alvos
    const targets = []; for (const e of game.entities) { if (!e.alive) continue; const tipo = classify(e); if (!tipo) continue; const pos = e.object.getWorldPosition(new V3()); if (tipo !== 'porta') pos.y = Math.max(pos.y - 0.2, pos.y); let center = null;
      if (tipo === 'demolir') { const st = e.structure; center = pos.clone(); const half = Math.max(st.L ?? st.p.w ?? 8, st.D ?? st.p.d ?? 8) / 2, sp = game.player.position;
        const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => new V3(x, 0, z).applyQuaternion(st.root.quaternion)).map(d => center.clone().addScaledVector(d, half + (o.distanciaBomba ?? 7)))
          .sort((a, b) => a.distanceTo(sp) - b.distanceTo(sp));
        let pick = sides[0]; for (const c of sides) { c.y = game.physics.groundAt(c.x, c.z) ?? c.y; const nd = grid.nodeAt(c, 3, 3); if (nd >= 0 && D && isFinite(D.dist[nd])) { pick = c; break; } } pos.copy(pick); }
      let node = D ? grid.nodeAt(pos, 1.5, tipo === 'veículo' ? 5 : 2, D.dist) : -1; /* ao alcance da mão (E) de um ponto alcançável */ if (node < 0) node = grid.nodeAt(pos, 3, tipo === 'veículo' ? 5 : 2.5); // o próprio veículo ocupa o chão em volta do seu centro
      const t = { e, nome: e.name, tipo, pos, center, alcancavel: !!(D && node >= 0 && isFinite(D.dist[node])), distancia_m: D && node >= 0 && isFinite(D.dist[node]) ? Math.round(D.dist[node]) : null, _no: node };
      if (node < 0) { const gy = game.physics.groundAt(pos.x, pos.z); t.motivo = gy !== null && pos.y < gy - 0.3 ? 'enterrado no chão' : 'sem chão livre perto (dentro de parede, flutuando ou fora da área)'; }
      else if (!t.alcancavel) t.motivo = 'área isolada (não dá para chegar a pé)'; targets.push(t); }
    rep.alvos = targets.map(({ e, pos, center, _no, ...t }) => ({ ...t, onde: P(pos) }));
    rep._alvosPos = targets.map(t => ({ x: t.pos.x, z: t.pos.z, ok: t.alcancavel || t.tipo === 'veículo' }));
    let nInalcFoto = 0;
    for (const t of targets) if (!t.alcancavel && t.tipo !== 'veículo') { rep.problemas.push(`${t.tipo} "${t.nome}" inalcançável: ${t.motivo}`); if (nInalcFoto++ < 6) fotos.pedir(game, 'inalc:' + t.nome, infoFoto('jogabilidade', t.nome, t.pos, 'NAV_INALCANCAVEL', `${t.tipo} inalcançável: ${t.motivo}`, { erroTipo: 'jogabilidade', rotulo: `Alvo inalcançável: ${t.nome}`, raio: 2.4, ignorar: t.e })); }
    if (!targets.some(t => t.tipo === 'objetivo') && !/^(fly|orbit|none)$/.test((game.spec.player || {}).mode) && !/\.win\s*\(/.test(String(game.opts && game.opts.build)) /* vence por código */) rep.avisos.push('nenhum objetivo (script Goal) na cena: o robô não tem como "zerar" - adicione { scripts:[{name:"Goal"}] } ou game.win()');
    // cadeia de objetivos: se há recursos/bilhetes/personagens, o Goal precisa de params.requer (senão dá para vencer indo direto ao fim)
    const temEtapas = targets.some(t => ['recurso', 'bilhete', 'personagem', 'interação'].includes(t.tipo));
    if (temEtapas) for (const g of targets.filter(t => t.tipo === 'objetivo')) { const sc = g.e && g.e.scripts && g.e.scripts.find(x => x && x.falta); if (!sc || !sc.params || !sc.params.requer) rep.avisos.push(`objetivo "${g.nome}" sem params.requer: o jogador pode vencer indo direto nele sem cumprir as etapas (fale/colete/leia antes de liberar o Goal)`); }
    if (M.brechas.length) { rep.problemas.push(`${M.brechas.length} brecha(s) no mapa para cair no vazio (ex.: ${M.brechas.slice(0, 3).map(b => b.onde).join(', ')})`); M.brechas.slice(0, 3).forEach((b, i) => fotos.pedir(game, 'brecha:' + i, infoFoto('jogabilidade', 'mapa', new V3(b.x, b.y, b.z), 'MAPA_BRENCHA', `borda sem chão em ${b.onde} - dá para cair do mapa; falta colisão/parede/terreno`, { erroTipo: 'jogabilidade', rotulo: `Brecha no mapa: ${b.onde}`, raio: 2.8, alvoY: 0.2 }))); }
    // 3.5 estrutura: escadas que não levam a lugar nenhum/atravessam, portas que não abrem/ficam bloqueadas,
    // paredes com buraco sem porta ou sólidas sem abertura - tudo numa única varredura, com foto de cada problema.
    rep.estrutura = { escadas: [], portas: [], paredes: [] };
    progress && progress({ etapa: 'estrutura' });
    try {
      const { escadas, paredes } = auditEstruturaGrid(game, grid, D, takeShot, targets);
      rep.estrutura.escadas.push(...escadas, ...auditEscadasAtravessam(game, takeShot)); rep.estrutura.paredes.push(...paredes);
      rep.estrutura.portas.push(...await auditPortas(game, targets, takeShot));
    } catch (e) { rep.avisos.push('auditoria de estrutura falhou: ' + e.message); }
    for (const it of rep.estrutura.escadas) rep.problemas.push(`escada "${it.objeto}": ${it.problema}`);
    for (const it of rep.estrutura.portas) rep.problemas.push(`porta "${it.objeto}": ${it.problema}`);
    for (const it of rep.estrutura.paredes) rep.problemas.push(`parede "${it.objeto}": ${it.problema}`);
    // 3.55 luz assada (bake, experimental): o robô aproveita a grade navegável e calcula sol/sobra, céu, luzes, lanterna e reflexo por célula para o jogo rodar leve
    if (o.bake || o.assarLuz) {
      progress && progress({ etapa: 'assando luz', pct: 0 });
      try {
        const B = await import('./bake.js');
        const bk = await B.computeBake(game, { grid, D, progresso: p => progress && progress(p) });
        rep.bake = { ok: true, arquivo: bk.arquivo, celulas: bk.celulas, bytes: bk.bytes, leve: bk.leve, tempo_s: bk.tempo_s, medias: bk.medias, opcoes: bk.opcoes, dados: bk.dados };
      } catch (e) { rep.avisos.push('luz assada falhou: ' + (e.message || e)); }
    }
    // 3.6 fotos: por padrão o robô fotografa objetos, efeitos e água/poças e entrega tudo pronto para a IA revisar ({ fotos: false } desliga)
    let objetos = [];
    if (fotos.ativo) {
      emFotos = true; progress && progress({ etapa: 'fotografando', pct: 0 });
      try { if (game._roboPR && game.renderer && game.renderer.setPixelRatio) game.renderer.setPixelRatio(game._roboPR.foto); } catch (e) { }
      try { await pose.abrir(); await fotos.capturarPendentes(pose); await pose.fechar(); } catch (e) { rep.avisos.push('fotos dos problemas falharam: ' + (e.message || e)); try { await pose.fechar(); } catch (e2) { } }
      try { objetos = await inspecionarObjetos(game, fotos, pose, o, progress); } catch (e) { rep.avisos.push('inspeção de objetos falhou: ' + (e.message || e)); try { await pose.fechar(); } catch (e2) { } }
      try { if (game._roboPR && game.renderer && game.renderer.setPixelRatio) game.renderer.setPixelRatio(game._roboPR.jogo); } catch (e) { }
      emFotos = false; fotoFim = performance.now();
    }
    // 4. jogar
    if (o.jogar !== false && D) { progress && progress({ etapa: 'jogando', pct: 0 }); vigiando = true; try { await play(game, o, rep, grid, targets, progress, takeShot, fotos); } finally { vigiando = false; }
      const J = rep.jogo;
      // foto final se não zerou (pedida antes de finalizar; vista do jogador no fim do teste)
      if (!J.zerou && !J.parouPorTempo && targets.some(t => t.tipo === 'objetivo')) { const fp = game.player.position.clone(); fotos.pedir(game, 'fim:semzerar', { grupo: 'erro', tipo: 'jogabilidade', objeto: 'objetivo', rotulo: 'Fim do teste: o objetivo não foi concluído', onde: P(fp), erro: erroFoto('OBJETIVO_NAO_ZEROU', 'jogabilidade', `o robô terminou o teste sem vencer o jogo (último ponto: ${P(fp)}) - veja os problemas de objetivo/chegada e o tempo`, 2) }); }
    }
    // 4.4 fps de verdade: velocidade e resolução normais, no início e no ponto mais pesado (jogando, o robô acelera o tempo e a medida não vale)
    /* 'ended' = o robô venceu: também mede (antes pulava e usava os quadros do jogo acelerado, acusando 24 fps à toa) */ if (/^(playing|paused|ended)$/.test(game.state)) { const fimAntes = game.state === 'ended'; progress && progress({ etapa: 'medindo fps' }); try { game.ui.hideScreens(); if (game.ui.reader) game.ui.reader.style.display = 'none'; } catch (e) { } /* a tela de vitória (fundo desfocado) por cima derrubava a medida para 24 fps */ if (game.state !== 'playing') game.play(); const p0 = game.player.position.clone(), pts = [ctx.inicioPos, DE.pos].filter(Boolean); DE.medidas = []; try { if (pr0) game.renderer.setPixelRatio(pr0); } catch (e) { }
      for (const p of pts) { game.player.teleport([p.x, p.y + 0.05, p.z]); game._roboFotoAte = 0; await sleep(2000); let a = []; for (let vez = 0; vez < 6; vez++) { /* deu baixo? logo depois das fotos o navegador fica uns 5 s lento: espera e mede de novo, só acusa o que se repete */ const b = []; let u = performance.now(); const fim = u + 1600; while (performance.now() < fim) { await frames(1); const t = performance.now(); b.push(t - u); u = t; } if (b.length > a.length) a = b; if (a.length > 1.6 * 48) break; await sleep(1800); try { if (pr0) game.renderer.setPixelRatio(pr0); } catch (e) { } } a.sort((x, y) => x - y); let s = {}; try { s = game.stats(); } catch (e) { } DE.medidas.push({ onde: P(p), fps: Math.round(a.length / 1.6), fps_min: Math.round(1000 / Math.max(1, a[Math.floor(a.length * 0.98)])), draws: s.drawCalls, triangulos: s.triangles }); }
      game.player.teleport([p0.x, p0.y, p0.z]); if (fimAntes) game.state = 'ended'; }
    // 4.5 revela fotos pendentes (travadas, objetivo, fim) e finaliza o livro
    if (fotos.ativo) { emFotos = true; progress && progress({ etapa: 'finalizando fotos' });
      try { if (game._roboPR && game.renderer && game.renderer.setPixelRatio) game.renderer.setPixelRatio(game._roboPR.foto); } catch (e) { }
      try { await fotos.capturarPendentes(pose); } catch (e) { rep.avisos.push('últimas fotos falharam: ' + (e.message || e)); try { await pose.fechar(); } catch (e2) { } }
      emFotos = false; fotoFim = performance.now(); }
    const listaFotos = fotos.finalizar();
    preencherPrints(rep, fotos);
    // 5. problemas vindos das fotos (diagnóstico visual próprio) + objetos criados
    rep.objetos = objetos.map(it => { const f = it.chaveFoto ? fotos.byKey.get(it.chaveFoto) : null; return { objeto: it.objeto, tipo: it.tipo, id: it.id, onde: it.onde, foto: f ? f.n : null, problemas: it.problemas || [], achados: it.achados || [] }; });
    for (const it of rep.objetos) for (const pr of it.problemas) rep.problemas.push(`objeto "${it.objeto}" (${it.tipo}): ${pr.codigo} - ${pr.descricao}${it.foto ? ` (foto #${it.foto})` : ''}`);
    for (const f of listaFotos) { const rot = `foto #${f.n} (${f.rotulo}${f.onde ? ' em ' + f.onde : ''})`;
      if (f.erro && !f.erro.registrado) rep.problemas.push(`${rot}: ${f.erro.codigo} - ${f.erro.descricao}`);
      for (const a of f.achados) { if (a.registrado) continue; if (a.gravidade >= 2) rep.problemas.push(`${rot}: ${a.codigo} - ${a.descricao}`); else if (f.grupo === 'objeto' || (f.grupo === 'local' && a.codigo === 'VIS_ESCURA')) rep.avisos.push(`${rot}: ${a.codigo} - ${a.descricao}`); } }
    for (const f of listaFotos) { if (f.erro) delete f.erro.registrado; for (const a of f.achados) delete a.registrado; }
    // 6. resultados do jogo (agora com referência às fotos já numeradas)
    if (rep.jogo) { const J = rep.jogo; for (const v of J.visitados) { if (v.tipo === 'tour') continue; if (!/pegou|derrotado|ZEROU|interagiu|chegou$|já coletado|demolida|^bloqueado|^ficou para trás/.test(v.resultado)) { const f = v.chaveFoto ? fotos.byKey.get(v.chaveFoto) : null; rep.problemas.push(`${v.tipo} "${v.alvo}": ${v.detalhe || v.resultado}${f ? ` (foto #${f.n})` : ''}`); } }
      for (const q of J.quedas) { const f = q.chaveFoto ? fotos.byKey.get(q.chaveFoto) : null; rep.problemas.push(`robô caiu do mapa em ${q.onde} indo para "${q.indo_para}"${f ? ` (foto #${f.n})` : ''}`); }
      for (const v of J.visitados) { if (v.chaveFoto) v.foto = (fotos.byKey.get(v.chaveFoto) || {}).n ?? null; delete v.chaveFoto; } for (const q of J.quedas) { if (q.chaveFoto) q.foto = (fotos.byKey.get(q.chaveFoto) || {}).n ?? null; delete q.chaveFoto; }
      if (J.mortes) rep.avisos.push(`o robô morreu ${J.mortes}× durante o teste${J.mortesLocais.length ? ' (ex.: ' + J.mortesLocais.slice(0, 3).join(', ') + ')' : ''}`);
      if (J.zerou) rep.avisos = rep.avisos.filter(a => !a.startsWith('nenhum objetivo (script Goal)')); // o jogo vence por script próprio
      for (const [kb, al] of Object.entries(J.bloqueios || {})) { const [em, item] = kb.split('|'); rep.problemas.push(`progresso bloqueado: ${em} precisa de "${item}", e o robô não achou esse item antes dali (${al.length} alvo(s) do outro lado: ${al.slice(0, 4).join(', ')})`); }
      if (J.semVolta) rep.avisos.push(`sem volta: a partir de ${J.semVolta.slice(0, 3).join(', ')} não há caminho a pé (só na ida; o jogador pode ficar preso?)`);
      if (J.atalho) rep.avisos.push('atalho: ' + J.atalho + ' - o objetivo final está no caminho? (talvez precise de condição para vencer)');
      const est = game.spec.meta && (game.spec.meta.tempo ?? game.spec.meta.tempoEstimado); if (est) { J.estimado_s = est * 60; J.diferenca = J.tempo_s / J.estimado_s; if (J.zerou && J.tempo_s < J.estimado_s * 0.35) rep.avisos.push(`zerou em ${fmt(J.tempo_s / 60)} min, bem menos que o estimado (${est} min): pode haver atalho/brecha`); if (J.tempo_s > J.estimado_s * 2.5) rep.avisos.push(`levou ${fmt(J.tempo_s / 60)} min, muito mais que o estimado (${est} min)`); }
      if (targets.some(t => t.tipo === 'objetivo') && !J.zerou && !J.parouPorTempo) rep.problemas.push('não foi possível zerar o jogo (o objetivo final não foi alcançado)');
    }
    if (rep.estrutura) { for (const arr of [rep.estrutura.escadas, rep.estrutura.portas, rep.estrutura.paredes]) for (const it of arr) { if (typeof it.print === 'string' && !it.print.startsWith('data:')) { const f = fotos.byKey.get(it.print.replace('@foto:', '')); if (f) { it.foto = f.n; it.print = f.imagem; } else delete it.print; } } }
    // 7. multiplayer
    if (o.multiplayer ?? !!(game.spec.multiplayer || game.spec.net)) { progress && progress({ etapa: 'multiplayer' }); try { await testMultiplayer(game, o, rep); for (const p of rep.multiplayer.problemas) rep.problemas.push('multiplayer: ' + p); } catch (e) { rep.problemas.push('multiplayer: ' + e.message); } }
    if (rep.ui) for (const p of rep.ui.problemas) rep.problemas.push('interface: ' + p);
  } finally {
    vivo = false; clearInterval(vigiaT); clearInterval(fpsT); console.error = ce; removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr); if (gpu && gpu.removeEventListener) gpu.removeEventListener('uncapturederror', onGpu);
    game._roboPR = null; game._roboFotoAte = 0; try { if (pr0 && game.renderer && game.renderer.setPixelRatio) game.renderer.setPixelRatio(pr0); } catch (e) { }
    try { await pose.fechar(); } catch (e) { }
  }
  const W = (await import('./core.js')).WARNINGS || []; rep.avisos.push(...W.slice(0, 20).map(w => 'engine: ' + w));
  for (const e of [...new Set(errs)].slice(0, 15)) rep.problemas.push('erro: ' + e);
  delete DE.pos; delete DE._cura; if (rep.apuros) rep.avisos.push(`perigo: o jogador teria morrido ou quase em ${rep.apuros.length} lugar(es) (${rep.apuros.slice(0, 3).join(', ')}); o robô se curou para terminar o teste`);
  const f = DE.medidas && DE.medidas.length ? DE.medidas.flatMap(m => [m.fps, m.fps_min]) : fps.filter(Boolean); rep.fps = { min: f.length ? Math.min(...f) : 0, medio: DE.medidas && DE.medidas.length ? Math.min(...DE.medidas.map(m => m.fps)) : f.length ? Math.round(f.reduce((a, b) => a + b, 0) / f.length) : 0 }; if (rep.fps.medio && rep.fps.medio < 40) rep.avisos.push(`DESEMPENHO: ${rep.fps.medio} fps no ponto mais pesado (${DE.onde || 'início'})`);
  rep.fotos = fotos.list.map(f => ({ n: f.n, grupo: f.grupo, tipo: f.tipo, rotulo: f.rotulo, objeto: f.objeto, onde: f.onde, pos: f.pos, erro: f.erro, achados: f.achados, analise: f.analise, regiao: f.regiao, imagem: f.imagem }));
  rep.fotosResumo = fotos.resumo();
  { DE.travadas.sort((a, b) => b.ms - a.ms); if (DE.travadas.length && DE.travadas[0].ms > 400) rep.avisos.push(`DESEMPENHO: ${DE.travadas.length} engasgo(s) jogando, o maior de ${DE.travadas[0].ms} ms em ${DE.travadas[0].onde}`); if (DE.draws > 1500) rep.avisos.push(`DESEMPENHO: ${DE.draws} draw calls em ${DE.onde} (ideal até 800)`); }
  rep.duracao_s = +((performance.now() - t0) / 1000).toFixed(1); rep.problemas = [...new Set(rep.problemas)]; rep.avisos = [...new Set(rep.avisos)];
  rep.nota = nota(rep); rep.ok = rep.problemas.length === 0;
  rep.texto = texto(rep); await fecharPrancha(game, rep, o); game.emit('robo', rep); if (o.mostrar !== false) show(rep);
  return rep;
}

/** (re)monta a imagem única e o texto para a IA: rep.prancha (dataURL) e rep.analise (Markdown) */
export async function fecharPrancha(game, rep, o = {}) { rep.analise = montarAnalise(rep); if (o.prancha === false || !(rep.fotos || []).length) return rep; try { const c = await montarPrancha(rep, game._roboCtx || {}, o); rep.prancha = c.toDataURL('image/jpeg', o.qualidadePrancha ?? 0.86); rep.pranchaTam = [c.width, c.height]; } catch (e) { rep.avisos.push('prancha falhou: ' + e.message); } return rep; }
/** interface no tamanho de um celular (quem chama já mudou o tamanho da janela): botões cortados/cobertos + foto, somados ao relatório */
export async function testarCelular(game, rep, o = {}) {
  const fotos = new Fotos(game, {}), r = { titulo: rep.titulo, problemas: [], avisos: [] }; game.resize && game.resize(); await sleep(400);
  try { if (game.state === 'playing') game.pause(); await sleep(500); await testUI(game, { pausa: true }, r, fotos); } catch (e) { r.ui = r.ui || { elementos: [], problemas: [] }; r.ui.problemas.push(e.message); }
  const ja = new Set(rep.problemas); for (const p of (r.ui && r.ui.problemas) || []) { const t = 'interface no celular: ' + p; if (!ja.has('interface: ' + p) && !ja.has(t)) rep.problemas.push(t); }
  for (const f of fotos.list.filter(f => /hud|pausa/.test(f.chave))) rep.fotos.push({ ...f, n: rep.fotos.length + 1, rotulo: 'Celular: ' + f.rotulo });
  rep.problemas = [...new Set(rep.problemas)]; rep.nota = nota(rep); rep.ok = !rep.problemas.length; rep.texto = texto(rep); return fecharPrancha(game, rep, o);
}
/** causas diferentes pesam 8 pontos; repetições da mesma causa pesam 2 */
function nota(rep) { const g = agrupar(rep.problemas); return Math.max(0, 100 - g.length * 8 - (rep.problemas.length - g.length) * 2 - agrupar(rep.avisos).length * 2); }

/** troca tokens '@foto:chave' em campos .print pelo dataURL e número da foto (para itens de estrutura/travada/objetivo) */
function preencherPrints(v, fotos, seen = new Set()) {
  if (!v || typeof v !== 'object' || seen.has(v)) return; seen.add(v);
  if (typeof v.print === 'string' && v.print.startsWith('@foto:')) { const f = fotos.byKey.get(v.print.slice(6)); if (f) { v.print = f.imagem; if (!v.foto) v.foto = f.n; } else delete v.print; }
  for (const k of Object.keys(v)) preencherPrints(v[k], fotos, seen);
}

function texto(r) {
  const L = [`ROBÔ DE TESTES · ${r.titulo} · nota ${r.nota}/100 · ${r.ok ? 'SEM PROBLEMAS' : r.problemas.length + ' problema(s)'}`];
  if (r.mapa) L.push(`mapa: ${r.mapa.alcancaveis}/${r.mapa.nos} pontos alcançáveis (grade de ${r.mapa.celula_m} m, área ${r.mapa.area_m.join('×')} m), ${r.mapa.brechas.length} brecha(s)`);
  if (r.alvos) L.push(`alvos: ${r.alvos.length} (${r.alvos.filter(a => a.alcancavel).length} alcançáveis)`);
  if (r.jogo && r.jogo.visitados) { const J = r.jogo; L.push(`jogou: ${J.visitados.length} alvos, ${J.distancia_m} m, ${fmt(J.tempo_s / 60)} min de jogo${J.estimado_s ? ` (estimado ${fmt(J.estimado_s / 60)} min)` : ''} · ${J.zerou ? 'ZEROU ✓' : 'não zerou'}`);
    if (J.tour && J.tour.total_celulas) L.push(`tour do mapa: ${J.tour.concluidos}/${J.tour.pontos} pontos extras visitados, cobertura caminhada ≈ ${J.tour.cobertura_pct}% das células alcançáveis`); }
  if (r.estrutura) { const tot = r.estrutura.escadas.length + r.estrutura.portas.length + r.estrutura.paredes.length;
    if (tot) { L.push(`estrutura: ${r.estrutura.escadas.length} escada(s), ${r.estrutura.portas.length} porta(s), ${r.estrutura.paredes.length} parede(s) com problema`);
      L.push('', 'ESTRUTURA:'); for (const [cat, arr] of [['escadas', r.estrutura.escadas], ['portas', r.estrutura.portas], ['paredes', r.estrutura.paredes]])
        for (const it of arr) L.push(`  ✗ [${cat}] ${it.objeto} em ${it.onde}: ${it.problema}${it.foto ? ` (foto #${it.foto})` : ''}`); } }
  if (r.bake && r.bake.ok) L.push(`luz assada (experimental): ${r.bake.celulas} célula(s), ${Math.round((r.bake.bytes || 0) / 1024)} KB → ${r.bake.arquivo}${r.bake.leve ? ' · modo leve (sombras/AO em tempo real desligados)' : ''}`);
  if (r.objetos && r.objetos.length) { const comProb = r.objetos.filter(o => (o.problemas || []).length).length, comAch = r.objetos.filter(o => (o.achados || []).length).length;
    L.push(`objetos criados inspecionados: ${r.objetos.length} (${comProb} com problema, ${comAch} com observação)`); for (const o of r.objetos) if ((o.problemas || []).length || (o.achados || []).length) L.push(`  · ${o.objeto} (${o.tipo})${o.foto ? ` foto #${o.foto}` : ''}${o.onde ? ' em ' + o.onde : ''}: ${[...(o.problemas || []), ...(o.achados || [])].map(p => p.codigo + ' - ' + p.descricao).join(' | ')}`); }
  if (r.fotos && r.fotos.length) { const g = r.fotosResumo && r.fotosResumo.por_grupo || {}; L.push(`fotos: ${r.fotos.length} agrupadas (` + Object.entries(g).map(([k, v]) => `${k}: ${v.total}`).join(', ') + ') — cada uma traz lugar/posição e erro/achado detectado pelo robô');
    const comErro = r.fotos.filter(f => f.erro); if (comErro.length) L.push('  erros nas fotos:', ...comErro.map(f => `  #${f.n} [${f.erro.codigo}] ${f.rotulo}${f.onde ? ' em ' + f.onde : ''}: ${f.erro.descricao}`)); }
  if (r.desempenho && r.desempenho.medidas) L.push(...r.desempenho.medidas.map(m => `fps medido em ${m.onde}: ${m.fps} (piores quadros ${m.fps_min}) · ${m.draws} draw calls`));
  if (r.ui) L.push(`interface: ${r.ui.elementos.length} elementos verificados`);
  if (r.multiplayer) L.push(`multiplayer: ${r.multiplayer.entrou ? 'entrou' : 'falhou'}${r.multiplayer.ida_e_volta_ms != null ? `, ida e volta ${r.multiplayer.ida_e_volta_ms} ms` : ''}`);
  L.push(`fps: ${r.fps.medio}, piores quadros ${r.fps.min} · teste levou ${r.duracao_s} s`);
  if (r.problemas.length) L.push('', 'PROBLEMAS:', ...r.problemas.map(p => '  ✗ ' + p));
  if (r.avisos.length) L.push('', 'AVISOS:', ...r.avisos.map(p => '  ! ' + p));
  return L.join('\n');
}
function show(r) { if (window.parent !== window && new URLSearchParams(location.search).has('studio')) return; const d = document.createElement('div'); d.className = 'nexo-robo';
  d.style.cssText = 'position:fixed;inset:auto 12px 12px auto;max-width:min(620px,92vw);max-height:70vh;overflow:auto;background:rgba(10,12,16,.94);color:#e8ecf2;font:12px/1.45 ui-monospace,Consolas,monospace;padding:12px 14px;border-radius:8px;z-index:1000;white-space:pre-wrap;border:1px solid ' + (r.ok ? '#3fb950' : '#f85149');
  d.textContent = r.texto; if (r.prancha) { const i = document.createElement('img'); i.src = r.prancha; i.style.cssText = 'display:block;width:100%;margin:0 0 10px;cursor:zoom-in'; i.onclick = () => window.open('')?.document.write(`<body style="margin:0;background:#0e1217"><img src="${r.prancha}">`); d.prepend(i); } const x = document.createElement('button'); x.textContent = 'fechar'; x.style.cssText = 'position:sticky;float:right;top:0'; x.onclick = () => d.remove(); d.prepend(x); document.body.appendChild(d); }

export function installRobo(game) {
  /** confere em jogo se dá para andar de um ponto até cada alvo (mesma régua do robô): portas contam como abertas.
   *  await game.alcance({ de: [x, y, z] | padrão jogador, ate: [entidade | id | [x, y, z], …], margem: 12 }) → { ok, presos: [{ alvo, onde }], grade } — use depois de gerar um mapa */
  game.alcance = async ({ de, ate = [], margem = 12, ...o } = {}) => { const v = a => a && a.isVector3 ? a.clone() : Array.isArray(a) ? new V3(...a) : null, A = v(de) || game.player.position.clone();
    const L = [].concat(ate).map(t => { const e = typeof t === 'string' ? game.byId.get(t) : t && t.object ? t : null; return { alvo: e ? e.id || e.name : typeof t === 'string' ? t : 'ponto', p: e ? e.object.getWorldPosition(new V3()) : v(t) }; });
    const bx = new THREE.Box3().setFromPoints([A, ...L.filter(t => t.p).map(t => t.p)]).expandByScalar(margem), grid = new Grid(game, { area: [bx.min.x, bx.min.z, bx.max.x, bx.max.z], celula: 0.5, ...o }); await grid.build(); const s = grid.nodeAt(A, 3, 3), D = s >= 0 ? grid.dijkstra(s) : null;
    const presos = L.filter(t => !t.p || !D || grid.nodeAt(t.p, 1.5, 2, D.dist) < 0).map(t => ({ alvo: t.alvo, onde: t.p ? P(t.p) : 'não existe' })); return { ok: !presos.length, presos, grade: grid }; };
  game.robo = (o = {}) => runRobo(game, o, o.progresso || null); game.roboCelular = (rep, o) => testarCelular(game, rep, o);
  const q = new URLSearchParams(location.search); if (q.has('robo')) game.on('ready', () => setTimeout(() => game.robo({ multiplayer: q.get('robo') === 'mp' ? true : undefined }).then(r => console.log(r.texto)), 800));
}
// diagnóstico/testes: grade interna acessível a sondas automatizadas
export { Grid };
