/*! Nexo · áudio: SoundEngine (vendor/som/sound-engine.js) + catálogo sintetizado (sons.js). Sem arquivos, sem servidor, funciona offline e no APK.
 *
 *  game.audio.play('explosion', { position, volume, pitch, range })   → nome da engine (step, door, hit…) ou id do catálogo ('door-knock')
 *  game.audio.passo('madeira', { volume })                            → passo do piso: piso madeira pedra metal grama terra neve agua
 *  game.audio.ambience('rain', 0.5) / stopAmbience('rain')            → laço contínuo (wind rain night hum ocean fire city cave forest waterfall ou id)
 *  game.audio.music('calm' | 'tense' | 'adventure' | 'dark' | 'happy') → música generativa · stopMusic()
 *  game.audio.motor(dono, { position, rpm, volume })                  → motor contínuo: chame enquanto estiver ligado; para sozinho
 *  game.audio.registrar('meu-som', { d: 1, f: (m, r) => { … } })       → som próprio do jogo (kit em sons.js)
 *  game.audio.engine                                                  → a SoundEngine inteira (createDelay, createSequencer, note…); destino: game.audio.bus.sfx
 *
 *  Sons gravados do jogo: arquivos em sons/ listados em sons/sons.json ({ "meu-id": "arquivo.wav" }) tocam pelo id, se o id não for do catálogo.
 *  Canais: master, sfx, music, ambience. Sinal: vozes → canal → abafador (água) → master da SoundEngine (EQ, compressor, limiter). */
import { novoNucleo } from './nucleo.js';
import { THREE, clamp, clamp01 } from './core.js';
import { SoundEngine, RECEITAS, APELIDOS, AMBIENTES, renderizar, registrarSom, tomadas } from './sons.js';
export { registrarSom };

const PISOS = { piso: 'footstep', madeira: 'footstep-wood', pedra: 'footstep-stone', metal: 'footstep-metal', grama: 'footstep-grass', terra: 'footstep-dirt', neve: 'footstep-snow', agua: 'footstep-water' };
const BASICOS = ['footstep', 'ui-click', 'ui-hover', 'punch', 'wood-thud', 'door-creak', 'door-slam', 'pickup'];
const ALCANCE = { explosion: 70, collapse: 60, thunder: 400, 'thunder-close': 400, 'thunder-far': 600, gunshot: 45, 'glass-shatter': 20, 'metal-hit': 20, bell: 30, 'zombie-groan': 14, 'gull-cry': 40 }; // metros de volume cheio ≈ alcance/5; some em 5× o alcance
const MAX_VOZES = 40, MAX_HRTF = 12, SONS_ARQ = /\.(mp3|ogg|wav|m4a)$/i;
const _p = new THREE.Vector3(), _c = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

// sons sintetizados ficam guardados no aparelho (PCM 16 bits na Cache API): da 2ª abertura em diante não gastam CPU. Mudou a receita → sintetiza de novo.
const CACHE = 'nexo-sons-6', marca = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
let NS = null, NB = null; const ponte = n => { /* memória do núcleo para converter som (SIMD): cresce só quando preciso */ if (!NS) NS = novoNucleo(); if (!NS) return null; if (!NB || NB.n < n) NB = { n, i: NS.memoria(n * 2), f: NS.memoria(n * 4) }; return NB; };
async function guardado(id, k, taxa, faz) { let c = null, url = ''; try { if (globalThis.caches) { c = await caches.open(CACHE); url = `${location.origin}/__sons/${id}~${k}~${taxa}~${marca(String(RECEITAS[id].f) + RECEITAS[id].d + (RECEITAS[id].grave || '') + (RECEITAS[id].soco || '') + (RECEITAS[id].estalo || ''))}`; const r = await c.match(url); if (r) { const b = await r.arrayBuffer(), [ch, n] = new Uint32Array(b, 0, 2), I = new Int16Array(b, 8), o = new AudioBuffer({ numberOfChannels: ch, length: n, sampleRate: taxa }); const B = ponte(n); for (let j = 0; j < ch; j++) { if (B) { new Int16Array(NS.memory.buffer, B.i, n).set(I.subarray(j * n, j * n + n)); NS.som_abre(B.i, B.f, n); o.copyToChannel(new Float32Array(NS.memory.buffer, B.f, n), j); continue; } const d = o.getChannelData(j); for (let i = 0, q = j * n; i < n; i++) d[i] = I[q + i] / 32767; } return o; } } } catch (e) { c = null; }
  const o = await faz(); if (c && o && o.sampleRate === taxa) try { const ch = o.numberOfChannels, n = o.length, b = new ArrayBuffer(8 + ch * n * 2); new Uint32Array(b, 0, 2).set([ch, n]); const I = new Int16Array(b, 8); const B = ponte(n); for (let j = 0; j < ch; j++) { const d = o.getChannelData(j); if (B) { new Float32Array(NS.memory.buffer, B.f, n).set(d); NS.som_fecha(B.f, B.i, n); I.set(new Int16Array(NS.memory.buffer, B.i, n), j * n); continue; } for (let i = 0, q = j * n; i < n; i++) I[q + i] = Math.max(-1, Math.min(1, d[i])) * 32767; } c.put(url, new Response(b)).catch(() => { }); } catch (e) { } return o; }
export class Audio {
  constructor() {
    this.ctx = null; this.engine = null; this.vol = { master: 0.8, sfx: 1, music: 0.5, ambience: 0.7 }; this.muted = false; this.loops = {}; this.buffers = new Map();
    this.listener = { pos: new THREE.Vector3(), fwd: new THREE.Vector3(0, 0, -1) }; this.pasta = 'sons/'; this.vozes = new Set(); this.motores = new Map(); this._interior = 0;
    this._sons = new Map(); this._pend = new Map(); this._fila = []; this._ativos = 0; this._ult = new Map(); this._lista = null; this.taxa = 44100;
  }
  // ------------------------------------------------------------------ sons prontos (sintetizados uma vez)
  registrar(id, receita) { registrarSom(id, receita); for (const k of [...this._sons.keys()]) if (k === id || k.startsWith(id + '~')) this._sons.delete(k); return this; }
  existe(id) { return !!(RECEITAS[id] || APELIDOS[id] || AMBIENTES[id]); }
  async _arquivos() { return this._lista ||= fetch(this.pasta + 'sons.json').then(r => r.ok ? r.json() : {}).catch(() => ({})); }
  /** AudioBuffer da tomada k de um id (sintetiza ou lê de sons/) → Promise<AudioBuffer|null>. Não precisa de gesto do usuário. */
  carregar(id, k = 1) {
    const key = k > 1 ? `${id}~${k}` : id; if (this._sons.has(key)) return Promise.resolve(this._sons.get(key)); if (this._pend.has(key)) return this._pend.get(key);
    const p = this._vez(async () => {
      try {
        if (RECEITAS[id]) return await guardado(id, k, this.taxa, () => renderizar(id, { seed: k, sampleRate: this.taxa }));
        const f = (await this._arquivos())[id]; if (!f) { console.warn(`[Nexo] som desconhecido: "${id}". Catálogo: ${Object.keys(RECEITAS).join(', ')}`); return null; }
        const r = await fetch(this.pasta + f); if (!r.ok) throw new Error('HTTP ' + r.status); return await new OfflineAudioContext(1, 1, this.taxa).decodeAudioData(await r.arrayBuffer());
      } catch (e) { console.warn(`[Nexo] som "${id}": ${e.message}`); return null; }
    }).then(b => { this._sons.set(key, b); this._pend.delete(key); return b; });
    this._pend.set(key, p); return p;
  }
  /** no máximo 3 sínteses ao mesmo tempo: não disputa CPU com o carregamento do jogo */
  _vez(fn) { return new Promise((ok, no) => { this._fila.push(() => fn().then(ok, no)); this._gira(); }); }
  _gira() { while (this._ativos < (this.ctx ? 1 : 3) && this._fila.length) { this._ativos++; this._fila.shift()().finally(async () => { /* com o jogo rodando, um som por quadro: nunca vários no mesmo */ if (this.ctx && !document.hidden) await new Promise(r => requestAnimationFrame(r)); this._ativos--; this._gira(); }); } }
  _id(nome) { return APELIDOS[nome] ? APELIDOS[nome][0] : AMBIENTES[nome] ? AMBIENTES[nome][0] : nome; }
  /** prepara sons antes de usar (nomes ou ids) */
  preload(nomes) { return Promise.all([].concat(nomes).flatMap(n => { const id = this._id(n); return Array.from({ length: tomadas(id) }, (_, i) => this.carregar(id, i + 1)); })); }
  /** espera os sons pedidos até aqui (o carregamento chama antes de abrir o jogo): sintetizar com o jogo rodando travava quadros no PC */
  async prontos(max = 25000, aviso) { const fim = performance.now() + max; while (this._pend.size && performance.now() < fim) { if (aviso) aviso(this._pend.size); await new Promise(r => setTimeout(r, 60)); } return !this._pend.size; }
  /** o carregamento do jogo chama: básicos + todo som citado na cena */
  preparar(texto = '') { const ids = new Set(BASICOS); for (const id of [...Object.keys(RECEITAS), ...Object.keys(APELIDOS), ...Object.keys(AMBIENTES)]) if (texto.includes(`"${id}"`)) ids.add(this._id(id)); return this.preload([...ids]); }

  // ------------------------------------------------------------------ saída
  /** precisa de um gesto do usuário (clique/tecla) — a engine chama no "Jogar" */
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return this; }
    let c; try { c = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: this.leve ? 0.12 : 'interactive' }); } catch (e) { console.warn('[Nexo] áudio indisponível: ' + e.message); return this; }
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000; this.lp.Q.value = 0.5; // debaixo d'água fecha: tudo fica abafado
    this.bus = {}; for (const k of ['sfx', 'music', 'ambience']) this.bus[k] = c.createGain();
    this.abafa = c.createBiquadFilter(); this.abafa.type = 'lowpass'; this.abafa.frequency.value = 20000; // chuva/vento ouvidos de dentro de casa
    this.bus.sfx.connect(this.lp); this.bus.music.connect(this.lp); this.bus.ambience.connect(this.abafa).connect(this.lp);
    this.envio = c.createGain(); this.applyVolumes();
    // CELULAR (this.leve): só toca o que já está gravado. Sem reverb ao vivo (o eco já vem gravado em cada som), sem HRTF, sem equalizador e sem
    // limitador em AudioWorklet: tudo isso roda em tempo real e, com a CPU cheia, faltava áudio e chiava. Fica 1 compressor nativo como proteção.
    if (this.leve) { const m = this.mestre = c.createGain(), k = c.createDynamicsCompressor(); k.threshold.value = -9; k.knee.value = 6; k.ratio.value = 12; k.attack.value = 0.002; k.release.value = 0.16; this.lp.connect(m).connect(k).connect(c.destination); m.gain.value = 0; this.engine = new SoundEngine(c); this.pronto = Promise.resolve(this.engine); this.applyVolumes(); }
    // a SoundEngine termina de abrir (worklet do limiter) alguns ms depois; os canais acima já existem e aceitam conexões
    else this.pronto = SoundEngine.create({ context: c }).catch(() => new SoundEngine(c)).then(E => { if (this.ctx !== c) return; this.engine = E; E.master.setDrive(-4); E.master.setVolume(this.muted ? 0 : Math.sqrt(this.vol.master));
      this.reverb = E.createReverb({ duration: 1.7, decay: 2.8, damping: 0.65, predelay: 0.012, dry: 0, wet: 0.22 }); this.envio.connect(this.reverb.input); this.reverb.output.connect(this.bus.sfx); this.lp.connect(E.input); this.interior(this._interior, true); });
    if (this._sub) this.submerso(true); this.preload(BASICOS);
    this._vis = () => { if (!this.ctx) return; if (document.hidden) { if (this.ctx.state === 'running') { this._pausado = true; this.ctx.suspend(); } } else if (this._pausado) { this._pausado = false; this.ctx.resume(); } };
    document.addEventListener('visibilitychange', this._vis); return this;
  }
  applyVolumes() { if (!this.ctx) return; const t = this.ctx.currentTime; if (this.mestre) this.mestre.gain.setTargetAtTime(this.muted ? 0 : Math.sqrt(this.vol.master) * 0.62, t, 0.02); else if (this.engine) this.engine.master.setVolume(this.muted ? 0 : Math.sqrt(this.vol.master)); for (const k of ['sfx', 'music', 'ambience']) this.bus[k].gain.setTargetAtTime(this.vol[k] * (k === 'ambience' ? 1 - 0.45 * this._interior : 1), t, 0.02); }
  setVolume(ch, v) { this.vol[ch] = clamp01(v); this.applyVolumes(); return this; }
  mute(m = !this.muted) { this.muted = m; this.applyVolumes(); return this.muted; }
  setListener(pos, fwd) {
    const L = this.listener; L.pos.copy(pos); L.fwd.copy(fwd); const l = this.ctx && this.ctx.listener; if (!l) return;
    if (l.positionX) { l.positionX.value = pos.x; l.positionY.value = pos.y; l.positionZ.value = pos.z; l.forwardX.value = fwd.x; l.forwardY.value = fwd.y; l.forwardZ.value = fwd.z; } else { l.setPosition(pos.x, pos.y, pos.z); l.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0); }
    if (this.motores.size) this._motores();
  }
  /** som submerso: abafa tudo (passa-baixa ~520 Hz com leve ressonância) */
  submerso(on) { this._sub = !!on; if (!this.ctx) return; const t = this.ctx.currentTime; this.lp.frequency.cancelScheduledValues(t); this.lp.frequency.setTargetAtTime(on ? 520 : 20000, t, on ? 0.06 : 0.15); this.lp.Q.setTargetAtTime(on ? 3.2 : 0.5, t, 0.1); }
  /** k = 0 ao ar livre … 1 dentro de casa/caverna: ambiente externo abafado e mais baixo, mais reverb nos efeitos. O jogo detecta sozinho pelo teto. */
  interior(k, ja) { k = clamp01(k); if (!ja && Math.abs(k - this._interior) < 0.02) return; this._interior = k; if (!this.engine) return; this.abafa.frequency.setTargetAtTime(20000 * Math.pow(0.045, k), this.ctx.currentTime, 0.35); if (this.reverb) this.reverb.set({ wet: 0.1 + 0.32 * k }); this.applyVolumes(); }
  /** atenuação: inteiro até `ref` metros, cai com a distância e zera em `max` */
  _ganho(d, ref, max) { return d >= max ? 0 : (1 / (1 + Math.pow(Math.max(0, d - ref) / (ref * 1.6 + 0.6), 1.35))) * (1 - Math.pow(d / max, 3)); }
  /** cadeia de saída de uma voz: ganho → (ar) → (panner 3D) → canal + reverb. Devolve { entrada, mover, volume, soltar } */
  _saida(o = {}) {
    const c = this.ctx, g = c.createGain(), nos = [g], bus = this.bus[o.bus] || this.bus.sfx, vol = o.volume ?? 1; let fim = g, pan = null, ar = null, rev = null; const pos = o.position ? new THREE.Vector3() : null, ref = o.ref ?? (o.range ?? 12) / 5, max = o.max ?? (o.range ?? 12) * 5;
    const S = { entrada: g, vol, pos, calar: false };
    if (pos) { ar = c.createBiquadFilter(); ar.type = 'lowpass'; ar.Q.value = 0.3; pan = c.createPanner(); pan.panningModel = !this.leve && this._hrtf < MAX_HRTF ? 'HRTF' : 'equalpower'; S.hrtf = pan.panningModel === 'HRTF'; if (S.hrtf) this._hrtf++; pan.rolloffFactor = 0; g.connect(ar).connect(pan); nos.push(ar, pan); fim = pan; }
    fim.connect(bus); if (!this.leve && o.reverb !== false && bus === this.bus.sfx) { rev = c.createGain(); rev.gain.value = typeof o.reverb === 'number' ? o.reverb : 1; fim.connect(rev); rev.connect(this.envio); nos.push(rev); }
    S.mover = (p, ja) => { if (!pos) { ja ? g.gain.value = S.vol : g.gain.setTargetAtTime(S.vol, c.currentTime, 0.04); return S.vol; } if (p) pos.copy(Array.isArray(p) ? _p.fromArray(p) : p); const d = pos.distanceTo(this.listener.pos), k = S.vol * this._ganho(d, ref, max), f = Math.max(900, 20000 * Math.exp(-d / 55)), t = c.currentTime;
      if (ja) { g.gain.value = k; ar.frequency.value = f; pan.positionX.value = pos.x; pan.positionY.value = pos.y; pan.positionZ.value = pos.z; } else { g.gain.setTargetAtTime(k, t, 0.05); ar.frequency.setTargetAtTime(f, t, 0.1); pan.positionX.setTargetAtTime(pos.x, t, 0.03); pan.positionY.setTargetAtTime(pos.y, t, 0.03); pan.positionZ.setTargetAtTime(pos.z, t, 0.03); } return k; };
    S.soltar = () => { if (S.solto) return; S.solto = true; if (S.hrtf) this._hrtf--; for (const n of nos) n.disconnect(); };
    S.mover(o.position, true); return S;
  }
  _hrtf = 0;
  /** toca um AudioBuffer com posição/canal/volume → { stop, volume, taxa, mover, onended } */
  _tocar(b, o = {}) {
    const E = this.engine; if (!E) return null; const S = this._saida(o);
    const v = E.play(b, { loop: !!o.loop, rate: o.rate ?? 1, destination: S.entrada, time: o.delay ? this.ctx.currentTime + o.delay : undefined });
    const h = { S, v, prio: o.loop || o.prio ? 1 : 0, stop: (f = 0.04) => v.stop(f), volume(x) { S.vol = x; S.mover(); }, taxa: (r, s = 0.05) => v.sources[0].playbackRate.setTargetAtTime(r, this.ctx.currentTime, s), mover: p => S.mover(p), onended: null };
    v.onended = () => { S.soltar(); this.vozes.delete(h); if (h.onended) h.onended(); }; this.vozes.add(h); return h;
  }
  /** efeito pontual: nome da engine, id do catálogo, id de sons/sons.json ou caminho de arquivo. o = { position, volume, pitch|rate, range, delay, exact, reverb, bus } */
  play(nome, o = {}) {
    if (!this.ctx || this.muted || !nome) return; if (SONS_ARQ.test(nome)) return this.file(nome, o);
    const m = APELIDOS[nome], id = m ? m[0] : AMBIENTES[nome] ? AMBIENTES[nome][0] : nome, t = performance.now(), n = tomadas(id); if (o.range === undefined && ALCANCE[id]) o = { ...o, range: ALCANCE[id] };
    // o mesmo som várias vezes no mesmo instante (desabamento, tiros em leque) só soma volume e estoura: 3 em 40 ms bastam
    const u = this._ult.get(id) || [0, 0]; if (t - u[0] < 40) { if (++u[1] > 3) return; } else { u[0] = t; u[1] = 1; } this._ult.set(id, u);
    if (o.position && !o.delay) { const d = (Array.isArray(o.position) ? _p.fromArray(o.position) : _p.copy(o.position)).distanceTo(this.listener.pos); if (d >= (o.range ?? 12) * 5) return; } // longe demais para ouvir
    const vivos = []; for (let k = 1; k <= n; k++) { const key = k > 1 ? `${id}~${k}` : id; if (this._sons.has(key)) { const b = this._sons.get(key); if (b) vivos.push(b); } else this.carregar(id, k); }
    const go = b => { if (this.vozes.size >= (this.leve ? 14 : MAX_VOZES)) { let v = null; for (const h of this.vozes) if (!h.prio) { v = h; break; } if (!v) return; v.stop(0.02); this.vozes.delete(v); }
      return this._tocar(b, { ...o, volume: (o.volume ?? 1) * (m ? m[1] : 0.8), rate: (o.pitch ?? o.rate ?? 1) * (m ? m[2] : 1) * (o.freq && id === 'beep' ? o.freq / 880 : 1) * (o.exact ? 1 : 0.96 + Math.random() * 0.08) }); };
    if (vivos.length && this.engine) return go(vivos[Math.floor(Math.random() * vivos.length)]);
    Promise.all([this.carregar(id), this.pronto]).then(([b]) => { if (b && this.ctx && performance.now() - t < 700) go(b); }); // 1ª vez: toca se ficar pronto a tempo
  }
  /** passo no piso indicado (ou no nome de material/tipo de chão: 'planks', 'grass', 'marble'…) */
  passo(piso, o = {}) { const id = PISOS[piso] || PISOS[pisoDe(piso)]; return this.play(id, { ...o, volume: (o.volume ?? 1) * 0.5 }); }

  // ------------------------------------------------------------------ ambientes
  /** laço de fundo: 'wind' 'rain' 'night' 'hum' 'ocean' 'fire' 'city' 'cave' 'forest' 'waterfall', id do catálogo ou de sons/sons.json */
  ambience(nome, volume = 0.5) {
    if (!this.ctx) return; const m = AMBIENTES[nome], id = m ? m[0] : nome, alvo = volume * (m ? m[1] : 0.6); let L = this.loops[nome];
    if (L) { L.alvo = alvo; if (L.g) L.g.gain.setTargetAtTime(alvo, this.ctx.currentTime, 0.5); return; }
    L = this.loops[nome] = { alvo };
    Promise.all([this.carregar(id), this.pronto]).then(([b]) => { if (!b || this.loops[nome] !== L || !this.ctx) return; const c = this.ctx, g = L.g = c.createGain(), s = L.s = c.createBufferSource(); g.gain.value = 0; g.gain.setTargetAtTime(L.alvo, c.currentTime, 0.9);
      s.buffer = b; s.loop = true; s.connect(g).connect(this.bus.ambience); s.start(0, Math.random() * b.duration); });
  }
  stopAmbience(nome) { const L = this.loops[nome]; if (!L) return; delete this.loops[nome]; if (!L.g) return; const t = this.ctx.currentTime; L.g.gain.cancelScheduledValues(t); L.g.gain.setTargetAtTime(0, t, 0.4); L.s.onended = () => L.g.disconnect(); L.s.stop(t + 2.5); }

  // ------------------------------------------------------------------ motores (carro, avião…)
  motor(dono, { position, rpm = 1, volume = 0.4, som = 'motor' } = {}) {
    if (!this.ctx || this.muted) return; let M = this.motores.get(dono);
    if (!M) { M = { h: null, t: 0 }; this.motores.set(dono, M); Promise.all([this.carregar(som), this.pronto]).then(([b]) => { if (b && this.ctx && this.motores.get(dono) === M) { M.h = this._tocar(b, { loop: true, volume: 0, position: M.p || [0, 0, 0], range: 16, rate: M.rpm }); } }); }
    M.t = performance.now(); M.rpm = clamp(rpm, 0.3, 4); M.p = position && position.isVector3 ? (M.v3 ||= new THREE.Vector3()).copy(position) : position; if (M.h) { M.h.S.vol = volume; M.h.mover(M.p); M.h.taxa(M.rpm, 0.12); }
  }
  _motores() { const t = performance.now(); for (const [d, M] of this.motores) if (t - M.t > 350) { if (M.h) M.h.stop(0.5); this.motores.delete(d); } }

  // ------------------------------------------------------------------ música generativa (sequenciador da SoundEngine)
  /** mood: 'calm' | 'tense' | 'adventure' | 'dark' | 'happy'. o = { bpm, root (nota MIDI), volume } */
  music(mood = 'calm', o = {}) {
    if (!this.ctx) return; this.stopMusic(); this.mood = mood; const pedido = this._pedMus = {}; this.pronto.then(() => { if (this._pedMus === pedido && this.engine) this._musica(mood, o); });
  }
  _musica(mood, o) {
    const E = this.engine, c = this.ctx, M = MUSICAS[mood] || MUSICAS.calm, bpm = o.bpm ?? M.bpm, raiz = o.root ?? M.raiz, tempo = 60 / bpm, hz = n => 440 * Math.pow(2, (n - 69) / 12), g = c.createGain(); g.gain.value = o.volume ?? 1;
    const eco = E.createDelay({ mode: 'pingpong', time: tempo * 0.75, feedback: 0.32, dry: 1, wet: 0.22 }), sala = E.createReverb({ duration: 2.8, decay: 2.4, damping: 0.6, dry: 1, wet: 0.35 }); eco.output.connect(sala.input); sala.output.connect(g); g.connect(this.bus.music);
    const grau = i => raiz + M.escala[((i % M.escala.length) + M.escala.length) % M.escala.length] + 12 * Math.floor(i / M.escala.length); let ult = M.escala.length, compasso = 0;
    const seq = E.createSequencer({ bpm, steps: 16, division: 4, onStep: (p, time) => {
      const ac = M.acordes[compasso % M.acordes.length], frase = compasso % 8;
      if (p === 0) { for (const [k, i] of [0, 2, 4].entries()) E.note({ time, frequency: hz(grau(ac + i)), wave: M.pad, attack: tempo * 0.8, decay: tempo, sustain: 0.8, release: tempo * 1.6, duration: tempo * 3.6, level: M.nPad, cutoff: M.corte, vibrato: { cents: 6, rate: 0.35 + k * 0.13 }, pan: (k - 1) * 0.5, destination: sala.input }); }
      if (M.baixo.includes(p)) E.note({ time, frequency: hz(grau(ac) - 24), wave: 'triangle', attack: 0.01, decay: 0.25, sustain: 0.5, release: 0.25, duration: tempo * 0.7, level: 0.16, cutoff: 700, destination: g });
      if (p % M.grade === 0 && Math.random() < M.dens && !(frase === 7 && p > 8)) { // melodia: passos curtos em torno da última nota; no tempo forte cai no acorde
        ult = p % 8 === 0 ? ac + [0, 2, 4][Math.floor(Math.random() * 3)] + M.escala.length : clamp(ult + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)], 2, M.escala.length * 2 + 2);
        E.note({ time, frequency: hz(grau(ult)), wave: M.lead, attack: 0.008, decay: 0.3, sustain: 0.25, release: 0.5, duration: tempo * (Math.random() < 0.3 ? 1 : 0.45), level: M.nLead, cutoff: 3200, pan: Math.random() * 0.6 - 0.3, destination: eco.input }); }
      if (M.arpejo) E.note({ time, frequency: hz(grau(ac + [0, 2, 4, 7][p % 4]) + 12), wave: 'square', attack: 0.004, decay: 0.09, sustain: 0.1, release: 0.08, duration: 0.09, level: p % 4 ? 0.014 : 0.022, cutoff: 1500, destination: eco.input });
      for (const [som, passos, level] of M.bateria) if (passos.includes(p)) E.drum(som, { time, level, destination: g });
      if (p === 15) compasso++; } });
    seq.start(); this._mus = { seq, g, efeitos: [eco, sala] };
  }
  stopMusic() { this._pedMus = null; const m = this._mus; if (!m) return; this._mus = null; m.seq.stop(); m.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.35); setTimeout(() => { for (const e of m.efeitos) e.dispose(); m.g.disconnect(); }, 2500); }

  // ------------------------------------------------------------------ arquivos e fontes
  /** toca um arquivo de áudio (com cache). o = { loop, start, end, rate, … } → Promise<AudioBufferSourceNode|null> */
  async file(url, o = {}) {
    if (!this.ctx) return null; let b = this.buffers.get(url); if (!b) { try { const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); b = await this.ctx.decodeAudioData(await r.arrayBuffer()); this.buffers.set(url, b); } catch (e) { console.warn('[Nexo] não consegui tocar ' + url + ': ' + e.message); return null; } }
    if (!this.ctx) return null; const S = this._saida(o), s = this.ctx.createBufferSource(), ini = o.start ?? 0, fim = o.end ?? b.duration; s.buffer = b; s.loop = !!o.loop; s.playbackRate.value = o.rate ?? 1; if (s.loop) { s.loopStart = ini; s.loopEnd = fim; }
    s.connect(S.entrada); s.addEventListener('ended', () => S.soltar()); s.saida = S; s.start(this.ctx.currentTime + (o.delay || 0), ini, s.loop ? undefined : Math.max(0.01, fim - ini)); return s;
  }
  /** fonte presa a um objeto: { src:'coin'|'arquivo.mp3', object, position, loop, start, end, volume, distance (m), rate, autoplay:true, interval (repetir) } */
  source(o = {}) {
    const A = this, S = { ...o, playing: false, node: null, timer: null, _n: 0,
      play() { if (!A.ctx) { S._pending = true; return S; } S.stop(); S.playing = true; const n = S._n, pos = () => S.object ? S.object.getWorldPosition(new THREE.Vector3()) : S.position;
        if (SONS_ARQ.test(S.src || '')) A.file(S.src, { position: pos(), volume: S.volume ?? 1, loop: !!S.loop, start: S.start, end: S.end, rate: S.rate, range: S.distance }).then(x => { if (!x) return; if (S._n !== n || !S.playing) { x.stop(); return; } S.node = x; if (S.loop && S.object) S.timer = setInterval(() => x.saida.mover(pos()), 120); x.onended = () => { if (!S.loop) S.playing = false; }; });
        else { const go = () => { if (!S.playing) return; A.play(S.src, { position: pos(), volume: S.volume ?? 1, range: S.distance, rate: S.rate }); if (S.loop || S.interval) S.timer = setTimeout(go, (S.interval ?? 1) * 1000); }; go(); }
        return S; },
      stop() { S._n++; S.playing = false; clearTimeout(S.timer); clearInterval(S.timer); if (S.node) { try { S.node.stop(); } catch (e) { } S.node = null; } return S; } };
    if (o.autoplay !== false) { if (A.ctx) S.play(); else S._pending = true; } (A.sources = A.sources || []).push(S); return S;
  }
  /** chamado pela engine quando o áudio é liberado (primeiro clique) */
  resumePending() { for (const s of this.sources || []) if (s._pending) { s._pending = false; s.play(); } }
  dispose() { this.stopMusic(); for (const s of this.sources || []) s.stop(); for (const k of Object.keys(this.loops)) this.stopAmbience(k); if (this._vis) document.removeEventListener('visibilitychange', this._vis); if (this.engine) this.engine.stopAll(); if (this.ctx) this.ctx.close(); this.ctx = this.engine = null; }
}

const MUSICAS = {
  calm: { bpm: 72, raiz: 57, escala: [0, 2, 4, 7, 9], acordes: [0, 3, 1, 2], pad: 'triangle', lead: 'sine', nPad: 0.05, nLead: 0.07, corte: 1400, dens: 0.4, grade: 2, baixo: [0], bateria: [] },
  tense: { bpm: 96, raiz: 50, escala: [0, 1, 3, 5, 7, 8, 10], acordes: [0, 0, 1, 0], pad: 'sawtooth', lead: 'triangle', nPad: 0.028, nLead: 0.045, corte: 620, dens: 0.3, grade: 4, baixo: [0, 3, 6, 8, 11, 14], bateria: [['zabumba', [0, 6, 8], 0.35], ['hat', [2, 6, 10, 14], 0.22]] },
  adventure: { bpm: 112, raiz: 55, escala: [0, 2, 4, 5, 7, 9, 11], acordes: [0, 4, 5, 3], pad: 'sawtooth', lead: 'triangle', nPad: 0.03, nLead: 0.08, corte: 1700, dens: 0.62, grade: 2, baixo: [0, 6, 8, 14], arpejo: true, bateria: [['kick', [0, 6, 8], 0.5], ['snare', [4, 12], 0.35], ['hat', [0, 2, 4, 6, 8, 10, 12, 14], 0.3]] },
  dark: { bpm: 60, raiz: 45, escala: [0, 1, 3, 5, 7, 8, 11], acordes: [0, 5, 0, 1], pad: 'sawtooth', lead: 'sine', nPad: 0.035, nLead: 0.05, corte: 420, dens: 0.22, grade: 4, baixo: [0, 10], bateria: [['zabumba', [0, 3], 0.4]] },
  happy: { bpm: 120, raiz: 60, escala: [0, 2, 4, 5, 7, 9, 11], acordes: [0, 3, 4, 0], pad: 'triangle', lead: 'triangle', nPad: 0.04, nLead: 0.08, corte: 2200, dens: 0.7, grade: 2, baixo: [0, 4, 8, 12], bateria: [['zabumba', [0, 6, 8], 0.45], ['bacalhau', [4, 12], 0.3], ['triangulo', [2, 10], 0.6], ['trianguloAbafado', [0, 4, 6, 8, 12, 14], 0.6]] },
};
/** nome de material/chão → piso para o som do passo */
export function pisoDe(m = '') { m = String(m).toLowerCase(); return /wood|plank|parquet|madeira|t[áa]bua/.test(m) ? 'madeira' : /metal|steel|iron|rust|diamond|a[çc]o|chrome/.test(m) ? 'metal' : /grass|grama|leaves|foliage|moss/.test(m) ? 'grama' : /dirt|sand|terra|areia|mud|lama/.test(m) ? 'terra' : /snow|neve|ice/.test(m) ? 'neve' : /stone|rock|cobble|brick|marble|pedra|asphalt|gravel|terrazzo|tiles/.test(m) ? 'pedra' : /water|[áa]gua/.test(m) ? 'agua' : 'piso'; }
