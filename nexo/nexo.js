/*! Nexo 1.0 — engine 3D para jogos no navegador, pensada para ser escrita por IA.
 *  import { Nexo } from './nexo/nexo.js';  const game = await Nexo.create({ title: 'Meu jogo', scene: 'cena.json' });
 *  Guia completo: NEXO.md (cole no prompt da IA). Three.js r180 · WebGPU com alternativa WebGL2. */
import { THREE, TSL, VERSION, PI, TAU, deg, clamp, clamp01, lerp, Emitter, warn, WARNINGS, rng, reseed, deepMerge, isObj, uid, damp, DETAIL } from './core.js';
import * as Core from './core.js';
import { texture, registerTexture, textureNames, setTextureQuality, textTexture, texturasProntas } from './textures.js';
import { instalarCompilador } from './compilador.js';
import { material, registerMaterial, materialNames, glowMaterial, PRESETS as MATERIALS, updateAnimated, animatedTexture, registerAnimatedTexture, animatedNames, setAnimWasm } from './materials.js';
import * as Geo from './geometry.js';
import * as Builder from './builder.js';
import { PREFABS, registerPrefab, prefabNames } from './props.js';
import * as Complex from './complex.js';
import { ROOM_TYPES, FURNISH } from './complex.js';
import { Character, randomCharacter, jointPoints, SKIN_TONES, HAIR_COLORS } from './character.js';
import { carregarHumano, tracosHumanos } from './makehuman.js';
import { Physics } from './physics.js';
import { Input, Script, SCRIPTS, registerScript, Entity, StateMachine, Timeline, Inventory, Quests, Save, NavGrid } from './game.js';
import { Player } from './controllers.js';
import { createRenderer, Environment, LightPool, Post, TIME_PRESETS } from './render.js';
import { FX, EMITTERS } from './fx.js';
import { Audio, pisoDe } from './audio.js';
import { UI, kbd, PERFIS } from './ui.js';
import { spawn, validateScene, preloadScripts, TYPES, applyTransform } from './scene.js';
import { F, D, P, S, Shape, setForgeGame, noise3, fbm3 } from './forge.js';
import { G, Rig } from './generators.js';
import { installDynamics, Group } from './dynamics.js';
import { installHands, installWorld } from './drive.js';
import { Agua } from './agua.js';
import { Filtros } from './filtros.js';
import { installCameraFx, CONFIG_DEFAULTS, LOOK_NAMES } from './camfx.js';
import { Design, design, V } from './variants.js';
import { installDeform } from './deform.js';
import { installSom3d, SONS } from './som3d.js';
import { registrarSom, SoundEngine, APELIDOS, AMBIENTES } from './sons.js';
import { installLegendas } from './legendas.js';
import { installScan, scanToScene } from './scan.js';
import { installRobo, runRobo } from './robo.js';
import { installBake } from './bake.js'; // bake: luz assada experimental
import { installLive } from './live.js';
import { registerObjectType } from './scene.js';
import './lugares.js';
import { Model, registerModifier, MODIFIERS } from './forge.js';
import { Cloth } from './cloth.js';
import { Grass } from './nature.js';
import { SPRITES } from './fx.js';
import { Device, autoQuality } from './device.js';
import { loadCullWasm } from './cullwasm.js';
import { Net } from './net.js';
import { installLobby } from './lobby.js';
import { installCombat } from './combat.js';
import { installDestruct } from './destruct.js';
import { installAnima } from './anima.js';
import { installExplosao, TIPOS_EXPLOSAO } from './explosao.js';
import { installDemolicao } from './demolicao.js';
import { installCamadas } from './camadas.js';
import { installCinema } from './cinema.js';
import { installCidade } from './cidade.js';
import { installCidadePronta } from './cidade-pronta.js';
import { installPista } from './pista.js';
import { carregaNucleo } from './nucleo.js';
import { installCeus } from './ceus.js';
import { installVegetacao } from './vegetacao.js';
// tipo de cena "biome": o módulo (e a BIOMA vendorizada) só é baixado se a cena usar, e um erro nele nunca derruba a engine
registerObjectType('biome', (game, s) => { const group = new THREE.Group(); group.name = s.name || 'bioma';
  game._pending.push(import('./biome.js').then(m => m.fillBiome(game, s, group)).catch(e => warn('bioma "' + (s.name || s.id) + '" não carregou: ' + e.message)));
  return { object: group, collider: 'none' }; });

const SPEC_KEYS = new Set(['id', 'name', 'type', 'position', 'rotation', 'scale', 'material', 'collider', 'physics', 'scripts', 'tags', 'children', 'visible', 'castShadow', 'receiveShadow', 'cull', 'interact', 'build']);
/** separa chaves de objeto das de parâmetros: add.box({ size, position, material }) → { type, position, material, params:{ size } } */
function toSpec(type, o = {}) {
  const s = { type, params: { ...(o.params || {}) } };
  for (const [k, v] of Object.entries(o)) { if (k === 'params') continue; if (SPEC_KEYS.has(k)) s[k] = v; else s.params[k] = v; }
  if (!s.position && (s.params.x !== undefined || s.params.z !== undefined)) { s.position = [s.params.x || 0, s.params.y || 0, s.params.z || 0]; delete s.params.x; delete s.params.z; delete s.params.y; }
  if (s.params.rot !== undefined && !s.rotation) { s.rotation = [0, s.params.rot, 0]; delete s.params.rot; }
  return s;
}
const DEFAULTS = {
  title: 'Nexo', subtitle: '', seed: 1, quality: null,
  environment: { time: 15.5, clouds: 0.4 }, post: {},
  player: { mode: 'fps', position: [0, 0, 8], yaw: 0 },
  ui: { menu: true, hud: { crosshair: true, health: false, stamina: false, minimap: false, fps: false } },
  audio: {}, objects: [],
};
const SETTINGS_KEY = 'nexo:settings';

export class Game extends Emitter {
  constructor(opts = {}) {
    super(); this.opts = opts; this.entities = []; this.byId = new Map(); this.characters = []; this.mixers = []; this._pending = []; this.state = 'loading'; this.score = 0; this.vars = {}; this.time = 0; this.frame = 0;
    this.stateData = { collected: new Set() }; this.state_ = this.stateData;
    const self = this;
    // ---- API de criação: game.add.box({...}), game.add.prefab('tree', {...}), game.build.room({...})
    const mk = type => (o = {}) => self.spawn(toSpec(type, o));
    this.add = { box: mk('box'), sphere: mk('sphere'), cylinder: mk('cylinder'), cone: mk('cone'), capsule: mk('capsule'), plane: mk('plane'), torus: mk('torus'),
      prefab: (name, o = {}) => self.spawn(toSpec('prefab', { ...o, params: { ...(o.params || {}), prefab: name } })), character: mk('character'), light: mk('light'), effect: (kind, o = {}) => self.spawn(toSpec('effect', { ...o, effect: kind })),
      terrain: mk('terrain'), water: mk('water'), sign: mk('sign'), note: mk('note'), trigger: mk('trigger'), model: (url, o = {}) => self.spawn(toSpec('model', { ...o, url })), empty: mk('empty'),
      /** malha pronta (geometria + material) como entidade */
      mesh: (geometry, mat, o = {}) => { const m = new THREE.Mesh(geometry, typeof mat === 'string' || !mat ? material(mat || 'default', { vc: false }) : mat); m.castShadow = m.receiveShadow = true; return self.wrap(m, o); },
      /** grupo de instâncias (milhares de cópias baratas): add.instances('rock', [{position, rotation, scale, color}], { material }) */
      instances: (geoOrPrefab, items, o = {}) => { let geo = geoOrPrefab, mat = o.material || 'default'; if (typeof geoOrPrefab === 'string') { const k = new Geo.Kit(), P = PREFABS[geoOrPrefab]; P.build(k, { ...P.params, ...(o.params || {}) }, rng(1)); const grp = k.build(); const ms = []; grp.traverse(x => x.isMesh && ms.push(x)); const g2 = new THREE.Group(); for (const m of ms) g2.add(Geo.instanced(m.geometry, m.material, items)); return self.wrap(g2, { name: geoOrPrefab + ' ×' + items.length, collider: 'none', ...o }); } return self.wrap(Geo.instanced(geo, mat, items), { collider: 'none', ...o }); },
    };
    const bk = type => (o = {}) => self.spawn(toSpec(type, o));
    this.build = { wall: bk('wall'), walls: bk('walls'), room: bk('room'), building: bk('building'), house: (o = {}) => bk('building')({ floors: 1, roof: 'gable', ...o }), roof: bk('roof'), stairs: bk('stairs'), slab: bk('slab'),
      /** objeto composto livre: build.kit(k => { k.box('wood', 1, 1, 1, 0, 0.5, 0); }, { position }) */
      kit: (fn, o = {}) => self.spawn({ ...toSpec('kit', o), build: fn }), snap: Builder.snap, layout: Builder.layout,
      facility: bk('facility'), road: bk('road'), fence: bk('fenceRect'), scatter: bk('scatter') };
  }
  // ===================================================================================== inicialização
  async init() {
    const o = this.opts; let sceneSpec = {};
    if (typeof o.scene === 'string') { const r = await fetch(o.scene, { cache: 'no-store' }); if (!r.ok) throw new Error(`[Nexo] não consegui ler a cena "${o.scene}" (${r.status})`); sceneSpec = await r.json(); this.sceneUrl = o.scene; }
    else if (isObj(o.scene)) sceneSpec = o.scene;
    const top = { ...o }; delete top.scene; delete top.build; delete top.container;
    const spec = this.spec = deepMerge(deepMerge(DEFAULTS, sceneSpec), top);
    if (typeof spec.environment.time === 'string') spec.environment.time = TIME_PRESETS[spec.environment.time] ?? 15;
    if (o.time !== undefined) spec.environment.time = typeof o.time === 'string' ? TIME_PRESETS[o.time] ?? 15 : o.time;
    const v = validateScene(spec); if (!v.ok) { const e = new Error('[Nexo] cena inválida:\n- ' + v.errors.join('\n- ')); e.errors = v.errors; throw e; } v.warnings.forEach(warn);
    reseed(spec.seed ?? 1); this.rng = rng(spec.seed ?? 1);
    this.settings = { quality: typeof spec.quality === 'number' ? spec.quality : autoQuality().level, master: 0.8, music: 0.5, sfx: 1, ambience: 0.7, sensitivity: 1, fov: 72, invertY: false, showFps: !!(spec.ui.hud && spec.ui.hud.fps), bloom: spec.post.bloom !== false, ao: spec.post.ao !== false,
      particulas: 'fotos', arvores: 'medio', resolucao: 0, fpsMax: 0, sombras: true, opacBotoes: 1 };
    let salvo = {}; try { salvo = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); } catch (e) { }
    // celular sem configuração salva: começa no perfil sugerido para o aparelho (Leve em aparelho fraco, Equilíbrio nos outros)
    const toque = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent), aq = autoQuality();
    this._perfilSugerido = !toque ? null : (aq.level <= 0 || (aq.mem || 4) <= 6) ? 'leve' : 'equilibrio';
    if (toque && salvo.particulas === undefined) Object.assign(this.settings, PERFIS[this._perfilSugerido]);
    if (toque && spec.celular) Object.assign(this.settings, spec.celular); // cena: "celular": { fpsMax: 60, resolucao: 0.5 } = ajustes próprios do jogo no toque
    Object.assign(this.settings, salvo); if (toque && spec.celular && spec.celular.resolucaoMax) this.settings.resolucao = Math.min(this.settings.resolucao || spec.celular.resolucaoMax, spec.celular.resolucaoMax); if (spec.post.ao === false) this.settings.ao = false; // a cena que desliga a AO vence o que ficou salvo de outro jogo
    if (spec.quality !== null && spec.quality !== undefined && o.quality !== undefined) this.settings.quality = o.quality;
    { const qu = new URLSearchParams(location.search).get('qualidade'); if (qu !== null && /^[012]$/.test(qu)) this.settings.quality = +qu; } // ?qualidade=0|1|2 força (testes)
    setTextureQuality(this.settings.texturas ?? this.settings.quality); DETAIL.geo = this.settings.quality <= 0 ? 0.5 : 1; this.quality = this.quality || { grass: [0.4, 0.75, 1][Math.max(0, Math.min(2, this.settings.quality))] }; // densidade da grama por qualidade
    // ---- UI + renderer
    const ui = this.ui = new UI(o.container || document.body, { theme: spec.ui.theme });
    if (toque && !this.settings.preJogoOk && !/[?&](robo|nopre|qualidade=)/.test(location.search) && spec.ui.preJogo !== false) {
      let aparelho = ''; try { const N = globalThis.NexoNative; if (N && N.info) { const i = JSON.parse(N.info()); aparelho = `${i.maker} ${i.model} · ${Math.round(i.ramGB)} GB`; } } catch (e) { }
      if (!aparelho) aparelho = `${aq.cores || '?'} núcleos · ${aq.mem || '?'} GB${aq.gpu ? ' · ' + aq.gpu.replace(/^ANGLE \(|\)$/g, '').slice(0, 40) : ''}`;
      try { const N = globalThis.NexoNative; if (N && N.ready) N.ready(); } catch (e) { } // APK: some a camada nativa para a tela aparecer
      await ui.preJogo(this.settings, () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch (e) { } }, { aparelho, sugeridoNome: { leve: 'Leve', equilibrio: 'Equilíbrio' }[this._perfilSugerido] });
      try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch (e) { }
      setTextureQuality(this.settings.texturas ?? this.settings.quality); DETAIL.geo = this.settings.quality <= 0 ? 0.5 : 1; this.quality.grass = [0.4, 0.75, 1][Math.max(0, Math.min(2, this.settings.quality))];
    }
    ui.loading(0.03, 'Preparando o renderizador', spec.title);
    const renderer = this.renderer = await createRenderer(ui.canvas, { antialias: !(/[?&]semaa/.test(location.search) || (toque && spec.celular && spec.celular.antialias === false && !/[?&]comaa/.test(location.search))), webgl: o.webgl ?? new URLSearchParams(location.search).has('webgl'), webgpu: o.webgpu, toneMapping: spec.post.toneMapping });
    if (this.settings.quality > 1 && (!renderer.isGPU || ((renderer.gpuLimits || {}).maxSampledTexturesPerShaderStage || 16) < 24)) this.settings.quality = 1; // WebGL/aparelhos com poucas texturas por shader
    if (renderer.domElement !== ui.canvas) ui.canvas = renderer.domElement;
    this.backend = renderer.isGPU ? 'WebGPU' : 'WebGL2'; this.compilador = instalarCompilador(renderer);
    this.filtros = new Filtros(this);
    const scene = this.scene = new THREE.Scene(); const cam = this.camera = new THREE.PerspectiveCamera(this.settings.fov, 1, 0.05, 1500); cam.rotation.order = 'YXZ'; scene.add(cam);
    ui.loading(0.1, 'Céu, sol e atmosfera');
    await Promise.all([Core.nextFrame(), carregaNucleo()]);
    this.env = new Environment(scene, renderer, { ...spec.environment, quality: this.settings.quality, cullBase: spec.cullDistance ?? [70, 130, 220][Math.max(0, Math.min(2, this.settings.quality | 0))] });
    this.lights = new LightPool(scene, { points: [3, 8, 12][this.settings.quality], spots: [2, 4, 5][this.settings.quality], pointShadows: Math.min(1, this.settings.quality), spotShadows: [0, 2, 2][this.settings.quality] /* limite de 16 samplers por shader no WebGPU */ });
    this.physics = new Physics(spec.physics || {}); this.fx = new FX(scene, this.lights); this.audio = new Audio(); this.audio.leve = toque || /[?&]somleve/.test(location.search); this.input = new Input(ui.canvas, { bindings: spec.bindings });
    this.timeline = new Timeline(); setForgeGame(this); this.device = new Device(this); this.net = new Net(this); this.cloths = []; this.grasses = []; this.updaters = []; this.cameraFx = []; installDynamics(this); installDeform(this); installCameraFx(this); this.agua = new Agua(this); installWorld(this); installHands(this); installSom3d(this); installLegendas(this); installScan(this); installRobo(this); installBake(this); installLive(this); this.inventory = new Inventory(); this.quests = new Quests(); this.nav = new NavGrid(this.physics); installLobby(this); installCombat(this); installExplosao(this); installCamadas(this); installCeus(this); installCidade(this); installCidadePronta(this); installPista(this); installCinema(this); installVegetacao(this); installDemolicao(this); installDestruct(this); installAnima(this);
    if (spec.environment.rain) this.fx.setRain(spec.environment.rain); if (spec.environment.snow) this.fx.setSnow(spec.environment.snow); if (spec.environment.wind) this.fx.wind.set(spec.environment.wind[0], 0, spec.environment.wind[1] ?? 0);
    this.input.sensitivity = this.settings.sensitivity; this.input.invertY = this.settings.invertY;
    await carregarHumano(); // corpo do MakeHuman (4 MB, uma vez): precisa estar pronto antes do 1º personagem
    this.audio.preparar(JSON.stringify(spec)); // sintetiza em segundo plano os sons citados na cena (não precisa de clique)
    this.player = new Player(this, spec.player);
    // ---- mundo (núcleo WebAssembly de culling/LOD dos biomas: filtro por distância direto no buffer da GPU)
    this._cullWasm = await loadCullWasm(); setAnimWasm(this._cullWasm);
    ui.loading(0.22, 'Texturas e scripts');
    this.scriptBase = o.scripts || (this.sceneUrl ? new URL('scripts/', new URL(this.sceneUrl, location.href)).href : './scripts/');
    await preloadScripts(spec, this.scriptBase);
    await Core.nextFrame();
    ui.loading(0.35, 'Construindo o mundo');
    const objs = spec.objects || []; for (let i = 0; i < objs.length; i++) { this.spawn(objs[i]); if (i % 12 === 11) { ui.loading(0.35 + 0.35 * i / objs.length, 'Construindo o mundo'); await Core.nextFrame(); } }
    if (o.build) { ui.loading(0.72, 'Montando a cena'); await o.build(this); }
    await Promise.all(this._pending); this._pending = [];
    for (const q of spec.quests || []) this.quests.add(q);
    if (this.spawnPoint && !(spec.player && spec.player.position && sceneSpec.player && sceneSpec.player.position)) this.player.teleport(this.spawnPoint.position, this.spawnPoint.yaw);
    if (spec.nav) this.nav.build(spec.nav === true ? {} : spec.nav);
    // ---- luz assada (bake, experimental): se existir scripts/bake-luz.json, aplica e (modo leve) desliga custos em tempo real
    ui.loading(0.78, 'Luz assada');
    try { if (this.bake && await this.bake.carregar() && this.bake.leve) { const op = this.bake.opcoes || {}; if (op.ao === false) this.settings.ao = false; if (op.sombras === false) { renderer.shadowMap.enabled = false; if (this.env && this.env.sun) this.env.sun.castShadow = false; for (const l of [...this.lights.points, ...this.lights.spots]) l.castShadow = false; } } } catch (e) { warn('luz assada: ' + (e.message || e)); }
    try { this.agua.montarPocas(); } catch (e) { console.warn('[Nexo] poças:', e); }
    // ---- pós-processamento
    ui.loading(0.8, 'Compilando shaders');
    this.post = new Post(renderer, scene, cam);
    if (this.settings.quality >= 1 && spec.post.enabled !== false) { try { await this.post.init({ ...spec.post, bloom: this.settings.bloom, ao: this.settings.ao, ssr: (this.bake && this.bake.ativo && this.bake.leve && this.bake.opcoes && this.bake.opcoes.ssr === false) ? false : (spec.post.ssr ?? (this.settings.quality >= 2 && renderer.isGPU)) }); } catch (e) { warn('pós-processamento indisponível: ' + e.message); this.post.ok = false; } }
    this._resize = () => this.resize(); this.ro = new ResizeObserver(this._resize); this.ro.observe(ui.root); this.pixelScale = 1; this.resize();
    this.player.update(0, false); this.env.follow(this.player.position); this.lights.update(0, cam.position);
    this._aplicarParticulas(); this._arvK = { perto: 0.55, medio: 1, longe: 1.45 }[this.settings.arvores] ?? 1; if (this.settings.sombras === false) this._aplicarSombras(); this._nativoHz();
    if (this.settings.opacBotoes !== undefined && this.settings.opacBotoes !== 1) ui.root.style.setProperty('--nx-opac', this.settings.opacBotoes);
    this.ready = true; for (const e of this.entities) for (const s of e.scripts) e._start(s);
    this._bindUI(); this._liveLink();
    if (this.audio.prontos) await this.audio.prontos(25000, n => ui.loading(0.89, `Preparando sons (só na 1ª vez) · ${n}`));
    if (!/[?&]nowarm/.test(location.search)) { ui.loading(0.9, 'Preparando shaders'); await Core.nextFrame(); await this._warmup(); }
    ui.loading(1, 'Pronto');
    this.last = performance.now(); renderer.setAnimationLoop(() => this._tick());
    this._sincrono = /[?&]sincrono/.test(location.search); if (/[?&]diag/.test(location.search)) this.compilador.tardios = [];
    this._fluxoShaders();
    if (spec.ui.menu === false) { ui.hideScreens(); this.play(); } else this.mainMenu();
    // "multiplayer": true | "sala" | { room, name, avatar } na cena → entra na sala sozinho (o robô usa a própria sala)
    const mp = this.spec && this.spec.multiplayer; if (mp && !mp.lobby && !/[?&]robo-cliente/.test(location.search)) { try { this.multiplayer(mp === true ? {} : mp); } catch (e) { warn('multiplayer: ' + e.message); } }
    this.emit('ready', this); if (o.onReady) o.onReady(this);
    return this;
  }
  // ===================================================================================== entidades
  spawn(spec) { const e = spawn(this, spec); if (e && this.ready) { for (const s of e.scripts) e._start(s); this._postDirty = true; } return e; }
  /** embrulha um Object3D qualquer como entidade (com colisor automático) */
  wrap(object, o = {}) { const e = new Entity(this, object, { name: o.name || object.name, type: o.type || 'mesh', tags: o.tags, ...(o.id ? { id: o.id } : {}) }); applyTransform(object, o); (o.parent || this.scene).add(object); object.updateMatrixWorld(true); if (o.collider !== 'none') e.colliders = this.physics.addObject(object, e, { auto: true }); for (const s of o.scripts || []) e.addScript(typeof s === 'string' ? s : s.name, s.params); this._addEntity(e); if (this.ready) for (const s of e.scripts) e._start(s); return e; }
  _addEntity(e) { this.entities.push(e); this.byId.set(e.id, e); this._postDirty = true; }
  _removeEntity(e) { this.entities = this.entities.filter(x => x !== e); this.byId.delete(e.id); this.characters = this.characters.filter(x => x !== e); this.mixers = this.mixers.filter(x => x !== e); }
  /** find('id') · find('Nome') · find('#tag') */
  find(q) { if (q instanceof Entity) return q; if (this.byId.has(q)) return this.byId.get(q); if (typeof q === 'string' && q.startsWith('#')) return this.entities.find(e => e.tags.has(q.slice(1))) || null; return this.entities.find(e => e.name === q) || null; }
  findAll(q) { if (typeof q === 'string' && q.startsWith('#')) return this.entities.filter(e => e.tags.has(q.slice(1))); if (typeof q === 'function') return this.entities.filter(q); return this.entities.filter(e => e.name === q || e.type === q); }
  destroy(q) { const e = this.find(q); if (e) e.destroy(); }
  /** encaixa b em a pelos soquetes (ver Kit.socket) */
  join(a, sa, b, sb, opts) { a = this.find(a); b = this.find(b); const ok = Builder.joinSockets(a.object, sa, b.object, sb, opts); if (ok) b.syncColliders(); return ok; }
  /** apoia uma entidade sobre o que estiver abaixo dela (raio para baixo) */
  placeOnGround(q, offset = 0) { const e = this.find(q); if (!e) return; const p = e.object.position, hit = this.physics.raycast(new THREE.Vector3(p.x, p.y + 50, p.z), new THREE.Vector3(0, -1, 0), 200, c => c.owner !== e); if (hit) { p.y = hit.point.y + offset; e.syncColliders(); } return e; }
  // ===================================================================================== estados
  mainMenu() {
    const s = this.spec, ui = this.ui, m = s.ui.menu === true ? {} : (s.ui.menu || {}); this.state = 'menu'; this.input.unlock(); ui.showHUD(false);
    // tela de salas: "multiplayer": { "lobby": true, "game": "zumbi", "max": 4 } — salas da rede + criar sala + jogar sozinho
    const mp = s.multiplayer; if (mp && mp.lobby && !/[?&]robo-cliente/.test(location.search)) { if (this.room) return this.play();
      return this.lobby({ ...mp, keys: m.keys }).then(r => { this.play(); if (r.mode === 'multi') { this.room = this.multiplayer({ room: r.room, server: r.server, name: r.name, meta: r.meta, avatar: mp.avatar }); this.emit('room', this.room); } else this.emit('solo', {}); }); }
    const items = m.items ? m.items.map(it => ({ label: it.label, action: () => this.emit(it.event || 'menu', it) })) : [
      { label: 'Jogar', action: () => this.play() },
      ...(Save.has('auto') && s.ui.save !== false ? [{ label: 'Continuar', action: () => { this.play(); this.load('auto'); } }] : []),
      { label: 'Opções', action: () => this.options(() => this.mainMenu()) },
      ...(s.ui.credits ? [{ label: 'Créditos', action: () => { ui.menu('credits', { title: 'Créditos', subtitle: s.ui.credits, items: [{ label: 'Voltar', action: () => this.mainMenu() }] }); ui.show('credits'); } }] : []),
    ];
    const keys = m.keys || (this.player.mode === 'orbit' ? [['Arrastar', 'girar'], ['Botão dir.', 'mover'], ['Roda', 'zoom']] : [['W A S D', 'andar'], ['Mouse', 'olhar'], ['Shift', 'correr'], ['Espaço', 'pular'], ['E', 'usar'], ['Esc', 'pausa']]);
    ui.menu('main', { title: s.title, subtitle: s.subtitle, items, keys, foot: m.foot ?? `${this.backend} · Nexo ${VERSION}` }); ui.show('main');
  }
  options(back) { this.ui.options(this.settings, (k, v) => this.applySetting(k, v), back, { filtros: this.filtros }); }
  _salvaSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch (e) { } }
  /** modos de partícula: todas · fotos (longe vira foto animada) · eco (metade + fotos) · so-fotos (até perto é foto: o mais leve) */
  _aplicarParticulas() { const m = this.settings.particulas || 'todas', f = this.fx; f.modoFotos = m !== 'todas'; f.soFotos = m === 'so-fotos'; f.taxa = m === 'eco' ? 0.5 : 1; f.chuvaK = m === 'eco' || m === 'so-fotos' ? 0.45 : 1; }
  _aplicarSombras() { const on = this.settings.sombras !== false, L = [this.env && this.env.sun, ...(this.lights.points || []), ...(this.lights.spots || [])]; if (!this.renderer.shadowMap.enabled) return;
    // com o jogo rodando nunca volta castShadow para false: o three descarta o mapa e, ao religar, quebra o pós-processamento. Desligar = intensidade 0 e mapa parado.
    for (const l of L) { if (!l) continue; if (l.userData._sh === undefined) l.userData._sh = l.castShadow; if (!l.userData._sh) continue; if (!this.ready) { l.castShadow = on; continue; } if (on) l.castShadow = true; l.shadow.intensity = on ? 1 : 0; l.shadow.needsUpdate = on; } }
  /** APK: pede ao Android a taxa da tela igual ao limite de FPS (60 Hz em vez de 120 = metade do trabalho da GPU e toque mais estável) */
  _nativoHz() { try { const N = globalThis.NexoNative; if (N && N.refresh) N.refresh(+this.settings.fpsMax || 0); if (N && N.alvoFps) { N.alvoFps(+this.settings.fpsMax || 60); N.desempenho(true); } } catch (e) { } }
  applySetting(k, v) {
    this.settings[k] = v; localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    if (k === 'sensitivity') this.input.sensitivity = v; if (k === 'invertY') this.input.invertY = v; if (k === 'fov') { this.camera.fov = v; this.camera.updateProjectionMatrix(); }
    if (['master', 'music', 'sfx', 'ambience'].includes(k)) this.audio.setVolume(k, v);
    if (k === 'bloom' || k === 'ao') { if (this.post && this.post.ok) this.post.set({ [k]: v }); }
    if (!this.ready) return; // tela "Antes de jogar": só grava; o carregamento aplica
    if ((k === 'filtros' || k === 'lut' || k === 'lutForca' || k.startsWith('f_')) && this.filtros) this.filtros.atualiza();
    if (k === 'resolucao') this.resize();
    if (k === 'fpsMax') this._nativoHz();
    if (k === 'particulas') this._aplicarParticulas();
    if (k === 'arvores') this._arvK = { perto: 0.55, medio: 1, longe: 1.45 }[v] ?? 1;
    if (k === 'sombras') this._aplicarSombras();
    if (k === 'opacBotoes') { this.ui.root.style.setProperty('--nx-opac', v); try { const L = JSON.parse(localStorage.getItem('nexo:layout') || '{}'); L._opac = v; localStorage.setItem('nexo:layout', JSON.stringify(L)); } catch (e) { } }
    if (k === 'texturas' && !arguments[2]) this.ui.toast('Texturas: vale ao reiniciar o jogo');
    // qualidade muda luzes, sombras e pós = todos os shaders. Recompilar com o jogo rodando trava tudo por vários segundos:
    // salva (já salvo acima) e reinicia, para o carregamento pré-compilar tudo de novo atrás da tela de "Preparando shaders"
    if (k === 'quality' && !arguments[2]) { this.ui.toast('Reiniciando para aplicar a qualidade…'); try { this.save('auto'); } catch (e) { } setTimeout(() => location.reload(), 400); }
  }
  play() { this.env && (this.env.fatias = true); /* com o jogo rodando, o céu é repintado em fatias */
    const s = this.spec, ui = this.ui; ui.hideScreens(); ui.showHUD(true); this.audio.init(); this.audio.resumePending(); this.audio.setVolume('master', this.settings.master); this.audio.setVolume('music', this.settings.music); this.audio.setVolume('sfx', this.settings.sfx); this.audio.setVolume('ambience', this.settings.ambience);
    if (!this.started) { this.started = true; if (s.audio.music) this.audio.music(s.audio.music); for (const a of [].concat(s.audio.ambience || [])) this.audio.ambience(a, 0.5); if (this.fx.rain > 0) this.audio.ambience('rain', 0.35 + 0.3 * this.fx.rain); if (s.ui.intro) setTimeout(() => ui.toast(s.ui.intro, 6), 600); this.emit('start', {}); }
    this.state = 'playing'; if (this.player.mode !== 'orbit') this.input.lock(); ui.canvas.focus(); ui.touchControls(this.input.touch && this.player.mode !== 'orbit', this.input); if (!this._jogou) { this._jogou = true; this.emit('play', {}); } /* uma vez só, com o jogo já rodando; resume = toda vez */ this.emit('resume', {});
  }
  pause() {
    if (this.state !== 'playing') return; this.state = 'paused'; this.input.unlock(); this.emit('pause', {});
    this.ui.menu('pause', { title: 'Pausa', items: [{ label: 'Continuar', action: () => this.play() }, { label: 'Opções', action: () => this.options(() => { this.ui.show('pause'); }) }, ...(this.spec.ui.save !== false ? [{ label: 'Salvar', action: () => { this.save('auto'); this.ui.toast('Jogo salvo.'); } }] : []), { label: 'Menu principal', action: () => this.mainMenu() }] }); this.ui.show('pause');
  }
  win(o = {}) { this._end(true, o); } lose(o = {}) { this._end(false, o); }
  _end(win, o) { if (this.state === 'ended') return; this.state = 'ended'; this.input.unlock(); this.audio.play(win ? 'success' : 'error'); this.emit(win ? 'win' : 'lose', o); this.ui.end({ win, title: o.title, text: o.text, items: o.items || [{ label: 'Jogar de novo', action: () => location.reload() }, { label: 'Menu principal', action: () => location.reload() }] }); }
  read(o) { this.input.unlock(); this.audio.play('click'); this.ui.read(o, () => { this.emit('read', o); if (this.state === 'playing') this.input.lock(); }); }
  async say(lines) { this.input.unlock(); const r = await this.ui.conversation(Array.isArray(lines) ? lines : [lines]); if (this.state === 'playing') this.input.lock(); return r; }
  toast(t, s) { this.ui.toast(t, s); return this; }
  /** texto do objetivo no canto. Com missões na cena, vale até a etapa mudar (depois volta o texto da missão) */ objective(text) { const q = this.quests && this.quests.current(); this._objManual = text ? { text, etapa: q && q.step } : null; this.ui.objective(text); return this; }
  // ===================================================================================== tempo
  /** tecido com física: bandeira, cortina, toalha caindo sobre a mesa (ver cloth.js) */
  cloth(o = {}) { const c = new Cloth(this, o); this.cloths.push(c); return c; }
  /** grama densa com vento (ver nature.js) */
  grass(o = {}) { const g = new Grass(this, o); this.grasses.push(g); return g; }
  /** gera objetos periodicamente: spawner({ every:1, max:20, make: (i) => G.cup().at(0,4,0).spawn({ physics:{ breakable:true } }) }) */
  spawner(o = {}) { const list = []; let i = 0; const h = this.every(o.every ?? 1, () => { if (o.until && o.until()) return; const e = o.make(i++); if (!e) return; list.push(e); while (list.length > (o.max ?? 30)) { const x = list.shift(); if (x.alive) x.destroy(); } }); return { list, stop: () => h.cancel() }; }
  after(s, fn) { return this.timeline.after(s, fn); } every(s, fn) { return this.timeline.every(s, fn); } tween(obj, props, secs, easing) { return this.timeline.tween(obj, props, secs, easing); }
  setTime(h) { this.env.setTime(h); return this; } setClouds(c) { this.env.setClouds(c); return this; }
  setWeather(o = {}) { if (o.rain !== undefined) { this.fx.setRain(o.rain); if (this.audio.ctx) o.rain > 0 ? this.audio.ambience('rain', 0.35 + 0.3 * o.rain) : this.audio.stopAmbience('rain'); } if (o.snow !== undefined) this.fx.setSnow(o.snow); if (o.clouds !== undefined) this.env.setClouds(o.clouds); if (o.fog !== undefined) this.env.setFog(o.fog); if (o.wind) this.fx.wind.set(o.wind[0], 0, o.wind[1] ?? 0); return this; }
  teleport(p, yaw) { this.player.teleport(p, yaw); return this; }
  // ===================================================================================== salvar
  save(slot = 'auto') { const P = this.player; return Save.write(slot, { player: { position: P.position.toArray(), yaw: P.yaw, health: P.health }, inventory: this.inventory.toJSON(), quests: this.quests.toJSON(), vars: this.vars, score: this.score, collected: [...this.stateData.collected], time: this.env.time }); }
  load(slot = 'auto') { const d = Save.read(slot); if (!d) return false; this.player.teleport(d.player.position); this.player.yaw = d.player.yaw; this.player.health = d.player.health; this.inventory.fromJSON(d.inventory); this.quests.fromJSON(d.quests); this.vars = d.vars || {}; this.score = d.score || 0; for (const id of d.collected || []) { this.stateData.collected.add(id); const e = this.byId.get(id); if (e) e.destroy(); } if (d.time !== undefined) this.env.setTime(d.time); this.emit('load', d); return true; }
  // ===================================================================================== laço
  resize() { const r = this.renderer, w = this.ui.root.clientWidth || innerWidth, h = this.ui.root.clientHeight || innerHeight, dpr = Math.min(devicePixelRatio || 1, 2), q = this.settings.quality; const leveBake = !!(this.bake && this.bake.ativo && this.bake.leve);
    // "Resolução" (Opções): fração dos pixels REAIS da tela (celular 2,6× → 65% ≈ 1,7×); Auto = regra antiga por qualidade (1×/1,15×/1,5×)
    const res = +this.settings.resolucao || 0, natDpr = devicePixelRatio || 1;
    if (res > 0) r.setPixelRatio(Math.max(0.6, Math.min(natDpr, natDpr * res) * Math.max(0.8, this.pixelScale))); else r.setPixelRatio(Math.max(leveBake ? 0.75 : 0.7, Math.min(dpr, [1, 1.15, 1.5][q]) * this.pixelScale)); r.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  _tick() {
    // limite de FPS (Opções): tela de 120 Hz num celular fraco desenhava o dobro de quadros, esquentava e baixava a resolução
    { const fm = +this.settings.fpsMax || 0; if (fm > 0 && this.state === 'playing') { const n = performance.now(), alvo = 1000 / fm; if (n - (this._ultQ || 0) < alvo - 2.5) return; this._ultQ = n; } }
    const now = performance.now(), rdt = this._fixedDt || Math.min(0.05, (now - this.last) / 1000), dt = rdt * (this.timeScale ?? 1); this.last = now; this.frame++; this.realDt = rdt;
    // texturas animadas: só redesenha as usadas por malhas visíveis perto (game._animDist: 40/80/120 m pela qualidade; recalculado a cada 30 quadros)
    if (this.frame % 30 === 0 || !this._animVivas) { const v = this._animVivas = new Set(), cp = this.camera.position, wp = this._animWp || (this._animWp = new THREE.Vector3());
      this.scene.traverseVisible(o => { const m = o.isMesh && o.material; const T = m && (m.userData ? m.userData.animTex : null); if (T && !v.has(T) && o.getWorldPosition(wp).distanceTo(cp) < (this._animDist ?? 80)) v.add(T); }); }
    updateAnimated(this._fixedDt ? this.time : now / 1000, this._animVivas);
    const playing = this.state === 'playing' && !this.ui.blocking && !this.cinema, sim = this.state === 'playing' || this.state === 'menu', I = this.input;
    if (this.state === 'playing' && I.pressed('pause') && !this.ui.blocking) this.pause();
    if (sim) {
      this.time += dt; this.timeline.update(dt);
      for (const e of this.entities) { if (!e.alive) continue; for (const s of e.scripts) if (s.enabled && s.update && s._started) { try { s.update(dt); } catch (err) { s.enabled = false; console.error(`[Nexo] script ${s.name} em "${e.name}" desativado após erro:`, err); } } }
      this.physics.step(dt);
      for (const f of this.updaters) f(dt); for (const c of this.cloths) c.update(dt); for (const gr of this.grasses) gr.update(dt);
      for (const e of this.characters) { if (!e.alive) continue; if (!e.selfMove && !e.getScript('Agent') && e.ctrl) e.move(null, dt); const far = e.object.position.distanceToSquared(this.camera.position) > 3600; const hid = !e.object.visible, every = hid ? 8 : far ? 4 : 1; if (this.frame % every === 0) e.character.update(dt * every); if (this.frame % 15 === 0 && e.character.lod) { const L = this.lodDistance ?? (this.settings.quality <= 0 ? 12 : 18); e.character.lod(e.object.position.distanceToSquared(this.camera.position) > L * L ? 1 : 0); } }
      for (const e of this.mixers) e.mixer.update(dt);
      for (const e of this.entities) for (const s of e.scripts) if (s.enabled && s.lateUpdate) s.lateUpdate(dt);
      if (this.state === 'menu' && this.player.mode !== 'orbit') this._menuCamera(dt); else this.player.update(dt, playing);
      this.physics.updateTriggers([{ id: 'player', position: this.player.position, height: this.player.ctrl.height, entity: this.player }, ...this.characters.map(c => ({ id: c.id, position: c.object.position, height: 1.7, entity: c }))]);
      if (playing) this._interaction(I);
      if (playing && I.pressed('flashlight') && this.spec.player.flashlight !== false) { this.player.flashlight(!this.player.flashOn); this.audio.play('click'); }
      if (playing && I.pressed('camera') && this.spec.player.switchCamera) { this.player.setMode(this.player.mode === 'fps' ? 'third' : 'fps'); }
      this.emit('update', { dt, time: this.time });
    }
    this.env.update(dt); this.env.follow(this.player.mode === 'orbit' ? this.player.orbitTarget : this.player.position);
    if (this.bake && this.bake.ativo) this.bake.update(rdt); // bake: aplica luz/reflexos assados
    this.lights.update(dt, this.camera.position); this.fx.setLuz(this.env); this.fx.update(dt, this.camera);
    // sombra do sol em cache: redesenha a cada 2 quadros (3 na qualidade baixa) ou quando o recorte de sombra andou
    { const sun = this.env.sun; if (sun && sun.castShadow) { const s = sun.shadow; s.autoUpdate = false; const p = sun.target.position, k = this.settings.quality <= 0 ? 3 : 2;
      if (!this._sunP || this._sunP.distanceToSquared(p) > 0.25 || this.frame % k === 0 || this.recording) { s.needsUpdate = s.intensity > 0; (this._sunP ||= new THREE.Vector3()).copy(p); } } }
    if (this.audio.ctx) this.audio.setListener(this.camera.position, new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion));
    if (this.frame % 30 === 0) this._cull(); else if (this.frame % 30 === 15 && this.audio.ctx && this.state === 'playing') this._interiorSom();
    this._emParalelo(() => { for (const f of this.cameraFx) f(rdt, true); });
    this._render();
    for (const f of this.cameraFx) f(rdt, false);
    this._hud(dt);
    // APK: tempo real gasto no quadro → núcleo nativo pede mais clock antes de cair (a cada 4 quadros)
    if ((this.frame & 3) === 0) { const N = globalThis.NexoNative; if (N && N.quadro) N.quadro(performance.now() - now); }
    I.endFrame();
  }
  /** Quadro de aquecimento no carregamento: a engine só cria o shader (e o de sombra) de um objeto na 1ª vez que ele é
   *  desenhado, e no Windows (D3D11) cada um leva 0,5–1,5 s → objetos escondidos por distância/andar travavam o jogo ao
   *  aparecer. Aqui tudo é desenhado uma vez, visível, sem recorte e com todas as luzes de sombra ligadas, pelo MESMO
   *  caminho do jogo (pós-processamento + sombras), para que os shaders saiam compatíveis. Depois o estado é restaurado. */
  /** compila os shaders de `obj` (default: a cena) sem travar a thread principal (createRenderPipelineAsync). Obs.: apontar para o
   *  alvo/MRT do pós dobrou as pipelines (medido) — fica no alvo padrão; o render de aquecimento cobre o resto. */
  async _compilarAsync(obj) { const r = this.renderer, sp = this.post && this.post.ok && this.settings.quality >= 1 && this.post.scenePass;
    const rt0 = r.getRenderTarget(), mrt0 = r.getMRT ? r.getMRT() : null;
    void sp; try { await r.compileAsync(obj, this.camera, obj === this.scene ? null : this.scene); }
    catch (e) { warn('compileAsync: ' + e.message); }
    finally { r.setRenderTarget(rt0); if (r.setMRT) r.setMRT(mrt0); } }
  /** compila em segundo plano os objetos que o aquecimento deixou de fora (longe do início), do mais perto da câmera para o mais longe;
   *  cada objeto aparece só quando os shaders dele estão prontos (nunca compila no meio do jogo travando um quadro). */
  async _fluxoShaders() { const f = this._filaShader; if (!f || !f.length) return; const t0 = performance.now(), r = this.renderer, n0 = f.length;
    while (f.length && !this._destroyed) { const cp = this.camera.position; f.sort((a, b) => a.userData._semShader.distanceToSquared(cp) - b.userData._semShader.distanceToSquared(cp));
      const lote = f.splice(0, 6), ps = [];
      for (const o of lote) { const fc = []; o.visible = true; o.traverse(c => { fc.push([c, c.frustumCulled]); c.frustumCulled = false; });
        try { ps.push(r.compileAsync(o, this.camera, this.scene)); } catch (e) { warn('fluxo de shaders: ' + e.message); }
        o.visible = false; for (const [c, v] of fc) c.frustumCulled = v; }
      try { await Promise.all(ps); } catch (e) { warn('fluxo de shaders: ' + e.message); }
      for (const o of lote) { delete o.userData._semShader; o.visible = true; const e = o.userData.entity; if (e) { e._autoR = undefined; e._culled = false; } }
      this._postDirty = true; await Core.nextFrame(); }
    this.fluxoShadersMs = Math.round(performance.now() - t0); if (n0) console.info(`[Nexo] fluxo de shaders: ${n0} objetos compilados em segundo plano em ${(this.fluxoShadersMs / 1000).toFixed(1)} s`); }
  async _warmup() {
    const t0 = performance.now(), saved = [], lights = [];
    // ---- fluxo de shaders: só o que está perto do início (jogador + câmera do menu) compila agora; o resto fica escondido e compila
    // em segundo plano, do mais perto para o mais longe (_fluxoShaders). Mapa com centenas de materiais carregava em 70 s → segundos.
    const fila = this._filaShader = [], q = Math.max(0, Math.min(2, this.settings.quality | 0)), raio = (this.spec.cullDistance ?? [70, 130, 220][q]) * 0.8;
    if (/[?&]compileasync/.test(location.search) && this.backend === 'WebGPU' && this.renderer.compileAsync && this.spec.shaderStream !== false && !/[?&](semcompile|semfluxo)/.test(location.search)) {
      const pts = [this.player.position.clone(), this.camera.position.clone()], bb = new THREE.Box3(), sp = new THREE.Sphere();
      for (const o of this.scene.children) { if (!o.visible || o.isLight || o.isCamera || o.userData.helper) continue; const e = o.userData.entity, t = e && e.type;
        if (t === 'terrain' || t === 'water' || t === 'biome' || t === 'grass' || t === 'scatter' || t === 'sky' || t === 'character' || (e && e.cull === -1)) continue;
        bb.setFromObject(o); if (bb.isEmpty()) continue; bb.getBoundingSphere(sp); if (sp.radius > 60) continue;
        if (Math.min(pts[0].distanceTo(sp.center), pts[1].distanceTo(sp.center)) - sp.radius <= raio) continue;
        o.visible = false; o.userData._semShader = sp.center.clone(); fila.push(o); } }
    // malhas instanciadas com 0 instâncias visíveis no início (biomas/LOD ainda longe) também passam pelo aquecimento com 1 instância:
    // assim o shader delas já é compilado e não trava vários segundos quando a primeira árvore distante aparece.
    // Luzes ficam como estão de verdade: o shader de cada material depende do conjunto de luzes acesas; acender uma luz escondida aqui fazia
    // TODOS os shaders serem compilados de novo no 1º quadro do jogo (~10 s congelado depois do "Jogar").
    const mostra = (o, vis) => { const v = vis && o.visible; saved.push([o, o.visible, o.frustumCulled, o.isInstancedMesh && o.count === 0 ? 0 : undefined]); if (o.isLight) o.visible = v; else { o.visible = true; o.frustumCulled = false; } if (o.isInstancedMesh && o.count === 0) o.count = 1; for (const c of o.children) mostra(c, v); };
    saved.push([this.scene, this.scene.visible, this.scene.frustumCulled]); for (const c of this.scene.children) if (!c.userData._semShader) mostra(c, this.scene.visible);
    for (const l of [...this.lights.points, ...this.lights.spots]) { lights.push([l, l.intensity]); l.intensity = Math.max(l.intensity, 1e-3); if (l.castShadow) l.shadow.needsUpdate = true; }
    const sun = this.env.sun; if (sun && sun.castShadow) sun.shadow.needsUpdate = true;
    // DESLIGADO por padrão (só com ?compileasync): no three r180 o compileAsync deixou a cena PRETA no WebGL2 e em GPUs reais com WebGPU
    // compileAsync usa createRenderPipelineAsync: os shaders compilam em paralelo SEM travar o navegador (o render síncrono abaixo
    // compilava tudo de uma vez na thread principal → "trava ao iniciar"). Depois o render só aquece sombras/pós com tudo pronto.
    if (/[?&]compileasync/.test(location.search) && this.backend === 'WebGPU' && this.renderer.compileAsync && !/[?&]semcompile/.test(location.search)) await this._compilarAsync(this.scene);
    // 1º quadro só PEDE os shaders (compilam em paralelo, sem travar a tela de carregamento); o 2º desenha de verdade com tudo pronto
    await texturasProntas();
    if (!/[?&]sincrono/.test(location.search)) try { const C = this.compilador; C.paralelo(() => { for (const f of this.cameraFx) f(0, true); this._render(); for (const f of this.cameraFx) f(0, false); }); const n = C.pendentes; if (n) { const vig = setInterval(() => this.ui.loading(0.9 + 0.09 * (1 - C.pendentes / n), 'Preparando shaders'), 200); try { if (!await C.pronto()) warn('alguns shaders demoraram demais para compilar'); } finally { clearInterval(vig); } }
      for (const l of [...this.lights.points, ...this.lights.spots]) if (l.castShadow) l.shadow.needsUpdate = true; if (sun && sun.castShadow) sun.shadow.needsUpdate = true;
    } catch (e) { warn('compilação paralela: ' + e.message); }
    this.warmupCompileMs = Math.round(performance.now() - t0);
    try { this._render(); const dev = this.renderer.backend && this.renderer.backend.device; if (dev) await Promise.race([dev.queue.onSubmittedWorkDone(), new Promise(r => setTimeout(r, 60000))]); }
    catch (e) { warn('aquecimento de shaders falhou: ' + e.message); }
    finally { for (const [o, v, f, c] of saved) { o.visible = v; o.frustumCulled = f; if (c !== undefined) o.count = c; } for (const [l, i] of lights) l.intensity = i; }
    // estabiliza: a GPU ainda termina trabalho de fundo (pipelines/sombras/texturas) depois do aquecimento — se o jogo começar agora,
    // o primeiro segundo jogável congela. Renderiza quadros reais na tela de carregamento até 4 seguidos saírem em < 70 ms (máx. 12 s).
    try { const dev = this.renderer.backend && this.renderer.backend.device; let bons = 0; const fim = performance.now() + 12000;
      while (bons < 4 && performance.now() < fim) { const a = performance.now(); this._render(); if (dev) await dev.queue.onSubmittedWorkDone(); await Core.nextFrame(); bons = performance.now() - a < 70 ? bons + 1 : 0; } } catch (e) { warn('estabilizar: ' + e.message); }
    this.warmupMs = Math.round(performance.now() - t0);
  }
  _menuCamera(dt) { const c = this.camera, m = this.spec.ui.menuCamera, t = this.time * 0.05; if (m && m.position) { c.position.set(m.position[0] + Math.sin(t) * 1.2, m.position[1], m.position[2] + Math.cos(t * 0.7) * 0.8); c.lookAt(...(m.target || [0, 1, 0])); return; } const p = this.player.position, r = 11; c.position.set(p.x + Math.sin(t) * r, p.y + 4.2, p.z + Math.cos(t) * r); c.lookAt(p.x, p.y + 1.2, p.z); }
  _render() {
    // objetos de topo invisíveis (zumbis/andares escondidos pelo culling) não recalculam matrizes de mundo: cada zumbi tem ~44 ossos/peças
    for (const c of this.scene.children) c.matrixWorldAutoUpdate = c.visible;
    const usePost = this.post && this.post.ok && this.settings.quality >= 1;
    // objetos postos direto na cena (sem entidade) também precisam ser vistos: sem isso toda partícula virava parede para a AO (retângulos escuros)
    { const n = this.scene.children.length; if (n !== this._nCena) { this._nCena = n; this._postDirty = true; } }
    if (usePost && this._postDirty) { this.post.scan(); this._postDirty = false; }
    if (this.post) this.post.setActive(usePost);
    // matrizes de mundo uma vez por quadro: sem isso cada passe (sombra do sol, spots, pós) percorre a cena inteira de novo
    this.scene.updateMatrixWorld(); this.scene.matrixWorldAutoUpdate = false;
    // em jogo, shader novo compila em segundo plano: o objeto aparece alguns quadros depois em vez de congelar tudo (gravação de vídeo: espera)
    try { const des = () => { if (usePost) this.post.render(); else this.renderer.render(this.scene, this.camera); }; this._emParalelo(() => { if (this.filtros && this.filtros.ativo) this.filtros.render(des, usePost); else des(); }); }
    catch (err) { if (usePost) { console.warn('[Nexo] pós-processamento falhou, renderizando direto:', err); this.post.ok = false; this.post.setActive(false); } else throw err; }
    finally { this.scene.matrixWorldAutoUpdate = true; }
  }
  /** piso sob um ponto (madeira, pedra, grama…) pelo material desenhado ali; guarda por célula de 1,5 m → game.audio.passo(piso) */
  pisoEm(p) {
    const o = new THREE.Vector3(p.x, p.y + 0.35, p.z), h = this.physics.raycast(o, new THREE.Vector3(0, -1, 0), 0.8, c => !c.trigger && c.owner !== this.player);
    if (!h || h.owner === 'ground' || !h.owner || !h.owner.object) { const t = this._chao === undefined ? (this._chao = this.entities.find(e => e.type === 'terrain') || null) : this._chao, M = t && t.spec && t.spec.params && t.spec.params.materials; return t ? pisoDe((M && M.low) || 'grass') : 'piso'; }
    const e = h.owner, k = Math.round(p.x / 1.5) + ',' + Math.round(p.y) + ',' + Math.round(p.z / 1.5), C = e._pisos || (e._pisos = new Map()); if (C.has(k)) return C.get(k);
    const rc = this._rcPiso || (this._rcPiso = new THREE.Raycaster()); rc.set(o, new THREE.Vector3(0, -1, 0)); rc.far = 1; let nome = '';
    try { const x = rc.intersectObject(e.object, true).find(i => i.object.visible && !i.object.userData.helper); if (x) { const m = Array.isArray(x.object.material) ? x.object.material[x.face ? x.face.materialIndex : 0] : x.object.material; nome = (m && ((m.userData && m.userData.preset) || m.name)) || ''; } } catch (err) { }
    const r = pisoDe(nome); if (C.size > 400) C.clear(); C.set(k, r); return r;
  }
  _emParalelo(fn) { return this.state !== 'loading' && !this.recording && !this._fixedDt && !this._sincrono ? this.compilador.paralelo(fn) : fn(); }
  /** dentro de casa? raios para cima e para os lados altos: teto em volta = ambiente externo abafado e mais reverb (game.audio.interior) */
  _interiorSom() { const p = this.camera.position, o = this._ivO || (this._ivO = new THREE.Vector3()), D = this._ivD || (this._ivD = [[0, 1, 0], [0.6, 0.8, 0], [-0.6, 0.8, 0], [0, 0.8, 0.6], [0, 0.8, -0.6]].map(v => new THREE.Vector3(...v))); let n = 0; o.copy(p); for (const d of D) if (this.physics.raycast(o, d, 14, c => !c.trigger && c.owner !== this.player)) n++; this.audio.interior(n >= 5 ? 1 : n === 4 ? 0.7 : 0); }
  _interaction(I) {
    const cam = this.camera, cp = cam.position, fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), P = this.player.mode === 'fps' ? cp : this.player.position.clone().setY(this.player.position.y + 1.2);
    let best = null, bs = -1;
    for (const e of this.entities) { if (!e.alive || !e.object.visible) continue; const label = e.interactLabel; if (!label) continue; const wp = e.object.getWorldPosition(new THREE.Vector3()); if (e.data.interact && e.data.interact.position) wp.copy(new THREE.Vector3(...e.data.interact.position).applyMatrix4(e.object.matrixWorld));
      if (e.type === 'door') { wp.add(new THREE.Vector3(0, 1, 0)); const d0 = e.object.userData.door; if (d0) wp.add(new THREE.Vector3(d0.dir * d0.width / 2, 0, 0).applyQuaternion(e.object.getWorldQuaternion(new THREE.Quaternion()))); }
      const d = wp.distanceTo(P), r = e.data.interactRange ?? 2.4; if (d > r) continue; const dir = wp.clone().sub(cp).normalize(), dot = this.player.mode === 'fps' ? dir.dot(fwd) : 1; if (dot < 0.55) continue; const sc = dot * 2 - d / r; if (sc > bs) { bs = sc; best = { e, label }; } }
    this.focus = best ? best.e : null; this.ui.prompt(best ? `${kbd('E')} ${best.label}` : ''); this.ui.crosshair(this.spec.ui.hud.crosshair !== false && (this.player.mode === 'fps' || this.player.mode === 'fly'), !!best);
    if (best && I.pressed('use')) best.e.interact(this.player);
  }
  /** CULLING POR DISTÂNCIA (automático, a cada 30 quadros): renderiza só o que está perto da câmera.
   *  Alcance base pela qualidade — baixa 70 m · média 130 m · alta 220 m (scene.json "cullDistance": n troca) — mais 3× o raio do
   *  objeto (prédios e montanhas aparecem de mais longe). Se o fps ficar < 38 o alcance encolhe sozinho até 50%; volta com fps > 55.
   *  Fica de fora: terreno, água, biomas (têm LOD próprio), grama, objetos com raio > 60 m e entidades com "cull": false.
   *  "cull": n numa entidade fixa o alcance dela (escalado pela qualidade). "autoCull": false na cena desliga o automático.
   *  O mesmo alcance (menor) vale para partículas (game.fx.alcance) e texturas animadas (game._animDist). */
  _cull() { const cp = this.camera.position, q = Math.max(0, Math.min(2, this.settings.quality | 0)), auto = this.spec.autoCull !== false;
    // adaptativo suave: só encolhe depois de 2 leituras ruins seguidas, em passos pequenos e com piso 0,72 — o encolhimento brusco (até 0,5)
    // fazia objetos distantes sumirem e reaparecerem ("pop") a cada queda de fps.
    const f = this.fps; if (f > 0 && this.state === 'playing') { const k = this._cullK ?? 1;
      if (f < 33) { this._cullLow = (this._cullLow || 0) + 1; if (this._cullLow >= 2) { this._cullK = Math.max(0.84, k * 0.94); this._cullLow = 0; } }
      else { this._cullLow = 0; if (f > 54) this._cullK = Math.min(1, k * 1.03); } }
    const K = this._cullK ?? 1, fd = this.scene.fog ? this.scene.fog.density : 0, fogHide = fd > 0 ? 1.99 / fd : 1e9, base = Math.min((this.spec.cullDistance ?? [70, 130, 220][q]) * K, fogHide * 0.98), esc = [0.65, 1, 1.3][q] * K;
    this.fx.alcance = [45, 90, 150][q] * K; this._animDist = [40, 80, 120][q] * K;
    const cam = this.camera, alt = (this.renderer.domElement && this.renderer.domElement.height) || 720, pxPorM = alt / 2 / Math.tan((cam.fov || 72) * Math.PI / 360), fpx = this.fps || 60, pesado = this._pxK = lerp(this._pxK ?? 1, fpx < 32 ? 2 : fpx < 50 ? 1.5 : 1, 0.25), minPx = [5, 3.5, 2.5][q] * pesado;
    const bb = this._cullBox || (this._cullBox = new THREE.Box3()), sp = this._cullSph || (this._cullSph = new THREE.Sphere()), c = this._cullV || (this._cullV = new THREE.Vector3());
    for (const e of this.entities) { let lim = e.cull; if (lim === false || lim < 0 || e.object.userData._semShader) continue;
      if (lim) lim *= esc; else { if (!auto) continue;
        if (e._autoR === undefined) { const t = e.type; e._autoR = -1;
          if (t !== 'terrain' && t !== 'water' && t !== 'biome' && t !== 'grass' && t !== 'scatter' && t !== 'sky' && e.object.visible) { bb.setFromObject(e.object);
            if (!bb.isEmpty()) { bb.getBoundingSphere(sp); if (sp.radius <= 60) { e._autoR = sp.radius; e._autoOff = sp.center.clone().sub(e.object.getWorldPosition(c)); } } } }
        if (e._autoR < 0) continue; lim = base + e._autoR * 3; }
      e.object.getWorldPosition(c); if (e._autoOff) c.add(e._autoOff);
      const dist = c.distanceTo(cp), longe = dist > lim;
      if (longe && e.object.visible) { e.object.visible = false; e._culled = true; } else if (!longe && e._culled) { e.object.visible = true; e._culled = false; }
      if (!longe && e.object.visible) this._cullPecas(e, cp, pxPorM, minPx); } }
  /** corte por tamanho na tela: peça (até 4 m) cujo raio ocupa menos de minPx pixels não é desenhada — numa cidade eram 40% dos draw calls.
   *  Mede cada peça pela própria posição e só volta com 30% de folga (não pisca). Corpo dos personagens e peças do LOD deles ficam de fora. */
  _cullPecas(e, cp, pxPorM, minPx) {
    if (e._pecas === undefined) { const l = [], ch = e.character, fora = ch ? new Set([ch.mesh, ...(ch.lod && !ch.baked ? (ch.lod(1), ch.lod(0), ch._small || []) : [])]) : null;
      e.object.updateMatrixWorld(true); e.object.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.geometry || (fora && fora.has(o))) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const b = o.geometry.boundingSphere, s = o.matrixWorld.getMaxScaleOnAxis(); if (b && b.radius * s < 4) l.push(o); }); e._pecas = l.length ? l : null; }
    if (!e._pecas) return; const v = this._cullV2 || (this._cullV2 = new THREE.Vector3());
    for (const o of e._pecas) { const b = o.geometry.boundingSphere; if (!b) continue; const off = o.userData._lodOff, r = b.radius * o.matrixWorld.getMaxScaleOnAxis(), px = r * pxPorM / Math.max(0.1, v.copy(b.center).applyMatrix4(o.matrixWorld).distanceTo(cp) - r);
      if (off) { if (px > minPx * 1.3) { o.visible = true; o.userData._lodOff = false; } } else if (o.visible && px < minPx) { o.visible = false; o.userData._lodOff = true; } } }
  _hud(dt) {
    this._fa = (this._fa || 0) + dt; this._fn = (this._fn || 0) + 1; this._ht = (this._ht || 0) + dt; if (this._ht < 0.25) return;
    const fps = Math.round(this._fn / this._fa); this.fps = fps; this._fa = this._fn = this._ht = 0; const ui = this.ui, h = this.spec.ui.hud || {}, info = this.renderer.info;
    ui.setStats(this.settings.showFps ? `<b>${fps}</b> fps · ${this.backend} · ${Math.round((info.render.triangles || 0) / 1000)}k tri · ${info.render.drawCalls ?? info.render.calls ?? 0} draws${WARNINGS.length ? ` · ${WARNINGS.length} avisos` : ''}` : '');
    if (this.state === 'playing') {
      ui.meters({ health: h.health ? this.player.health / this.player.maxHealth : null, stamina: h.stamina ? this.player.stamina : null });
      const q = this.quests.current(); const om = this._objManual, manual = om && (!q || om.etapa === q.step) ? om.text : null; ui.objective(this._objText ?? manual ?? (q ? q.text : ''), q && q.quest.title ? q.quest.title : 'Objetivo'); if (h.score) ui.setScore(this.score);
      const inv = this.inventory.list(); if (h.inventory !== false && inv.length) ui.inventory(inv); else ui.inventory([]);
      if (h.minimap) this._minimap();
      // resolução adaptativa (bake leve: piso 0,85 e teto 1,25 para não ficar pixelado; só desce a 0,75 em aparelho bem fraco, < 22 fps)
      const leveBake = !!(this.bake && this.bake.ativo && this.bake.leve), piso = leveBake ? (fps < 22 ? 0.75 : 0.85) : 0.72, teto = leveBake ? 1.25 : 1;
      if (fps < 27 && this.pixelScale > piso) { this._slow = (this._slow || 0) + 1; if (this._slow > 8) { this.pixelScale = Math.max(piso, this.pixelScale * 0.9); this.resize(); this._slow = 0; } } else if (fps > 40 && this.pixelScale < teto) { this._fast = (this._fast || 0) + 1; if (this._fast > 20) { this.pixelScale = Math.min(teto, this.pixelScale * 1.08); this.resize(); this._fast = 0; } } else { this._slow = 0; this._fast = 0; }
    }
  }
  /** minimapa: mapa de CAMINHO em quadrados (onde dá para andar, água, encosta/obstáculo), feito uma vez por bloco de 32×32 células
   *  e guardado como imagem — por quadro só desenha as imagens giradas + marcadores (antes: um ponto por colisor, todo quadro). */
  _mapaCelula(x, z, perto) { const ph = this.physics, h = ph.groundAt(x, z) ?? 0, cs = this._mm.cs;
    const w = this.agua && this.agua.em ? this.agua.em(x, z) : null; if (w && h < (w.level ?? w.y ?? 0) - 0.25) return 3;
    const hx = ph.groundAt(x + cs, z) ?? h, hz = ph.groundAt(x, z + cs) ?? h; if (Math.max(Math.abs(hx - h), Math.abs(hz - h)) > cs * 0.85) return 2;
    for (const b of perto) if (x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z && b.max.y > h + 0.45 && b.min.y < h + 1.7) return 2;
    return 1; }
  _mapaBloco(ti, tj) { const M = this._mm, N = 32, cs = M.cs, x0 = ti * N * cs, z0 = tj * N * cs, px = M.px, cv = document.createElement('canvas'); cv.width = cv.height = N * px; const g = cv.getContext('2d');
    const perto = []; for (const c of this.physics.statics) { if (c.enabled === false) continue; const b = c.obb ? c.obb.aabb : c.aabb; if (!b || b.max.x < x0 || b.min.x > x0 + N * cs || b.max.z < z0 || b.min.z > z0 + N * cs) continue; if (b.max.x - b.min.x > N * cs * 4 && b.max.z - b.min.z > N * cs * 4) continue; perto.push(b); }
    // andável = claro e contínuo (o caminho), obstáculo/encosta = escuro, água = azul; linhas finas marcam os quadrados
    const COR = [null, 'rgba(214,206,186,.5)', 'rgba(40,30,24,.78)', 'rgba(70,140,210,.8)'];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = this._mapaCelula(x0 + (i + 0.5) * cs, z0 + (j + 0.5) * cs, perto); if (!k) continue; g.fillStyle = COR[k]; g.fillRect(i * px, j * px, px, px); }
    g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= N; i += 2) { g.moveTo(i * px, 0); g.lineTo(i * px, N * px); g.moveTo(0, i * px); g.lineTo(N * px, i * px); } g.stroke();
    return cv; }
  _minimap() { const P = this.player.position, R = this.spec.ui.hud.minimapRange ?? 40, H = this.spec.ui.hud;
    const M = this._mm || (this._mm = { cs: H.minimapCell ?? (R <= 20 ? 1 : 2), px: 4, blocos: new Map(), fila: 0 }), N = 32, tam = N * M.cs;
    // blocos que cobrem o raio do mapa: gera no máximo 1 por quadro (≈1000 consultas de altura), do mais perto para o mais longe
    const ti0 = Math.floor((P.x - R * 1.5) / tam), ti1 = Math.floor((P.x + R * 1.5) / tam), tj0 = Math.floor((P.z - R * 1.5) / tam), tj1 = Math.floor((P.z + R * 1.5) / tam);
    let gerou = false; const pend = [];
    for (let tj = tj0; tj <= tj1; tj++) for (let ti = ti0; ti <= ti1; ti++) if (!M.blocos.has(ti + ',' + tj)) pend.push([ti, tj, (ti + 0.5) * tam - P.x, (tj + 0.5) * tam - P.z]);
    if (pend.length) { pend.sort((a, b) => a[2] * a[2] + a[3] * a[3] - b[2] * b[2] - b[3] * b[3]); const [ti, tj] = pend[0]; M.blocos.set(ti + ',' + tj, this._mapaBloco(ti, tj)); gerou = true; }
    if (M.blocos.size > 160) for (const k of [...M.blocos.keys()].slice(0, 40)) M.blocos.delete(k);
    void gerou;
    const S0 = this.ui.root.classList.contains('nx-toque') ? 110 : 150;
    this.ui.minimap((g, S) => { g.fillStyle = 'rgba(8,11,16,.62)'; g.fillRect(0, 0, S, S); const k = S / (R * 2), yaw = this.player.yaw;
      g.save(); g.translate(S / 2, S / 2); g.rotate(yaw); g.scale(k, k); g.translate(-P.x, -P.z); g.imageSmoothingEnabled = false;
      for (let tj = tj0; tj <= tj1; tj++) for (let ti = ti0; ti <= ti1; ti++) { const cv = M.blocos.get(ti + ',' + tj); if (cv) g.drawImage(cv, ti * tam, tj * tam, tam, tam); }
      g.restore();
      const tr = (x, z) => { const dx = (x - P.x), dz = (z - P.z), c = Math.cos(yaw), s = Math.sin(yaw); return [S / 2 + (dx * c - dz * s) * k, S / 2 + (dx * s + dz * c) * k]; };
      for (const e of this.entities) { if (!e.alive) continue; const col = e.getScript('Pickup') ? '#ffd35a' : e.character ? '#7ab8ff' : e.getScript('Goal') ? '#6aff8a' : null; if (!col) continue; const [x, z] = tr(e.object.position.x, e.object.position.z); if (x < -4 || z < -4 || x > S + 4 || z > S + 4) continue; g.fillStyle = col; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1; g.beginPath(); g.arc(x, z, 3.2, 0, TAU); g.fill(); g.stroke(); }
      g.fillStyle = '#ffb057'; g.beginPath(); g.moveTo(S / 2, S / 2 - 6); g.lineTo(S / 2 - 4, S / 2 + 4); g.lineTo(S / 2 + 4, S / 2 + 4); g.fill(); }, S0); }
  _bindUI() {
    const ui = this.ui; ui.on('pausar', () => { if (this.state === 'playing') this.pause(); }); ui.on('editarLayout', () => ui.editarLayout(() => this.options(() => { if (this.state === 'paused') this.ui.show('pause'); else this.mainMenu(); })));
    ui.on('click', () => this.audio.play('click')); ui.on('hover', () => this.audio.play('hover'));
    ui.on('modal', on => { if (on) this.input.unlock(); });
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && this.state === 'playing' && !this.cinema && !this.recording && !this.cinemaMode && !ui.blocking && !this.input.touch && this.player.mode !== 'orbit') this.pause(); });
    ui.canvas.addEventListener('click', () => { if (this.state === 'playing' && !this.input.locked && !ui.blocking && this.player.mode !== 'orbit') this.input.lock(); });
    this.inventory.on('change', () => { });
  }
  // ===================================================================================== editor ao vivo
  _liveLink() {
    const live = this.opts.live ?? new URLSearchParams(location.search).has('live'); if (!live) return; const base = typeof live === 'string' ? live : '';
    this._liveBase = base;
    let rev = null; const poll = async () => { try { const r = await fetch(base + '/__nexo/rev', { cache: 'no-store' }); const n = +(await r.text()); if (rev !== null && n !== rev) { await this.reloadScene(base + '/__nexo/scene.json'); this._sendMeshes(); } if (this._derived && this._derived.length) { const d = this._derived.splice(0); fetch(base + '/__nexo/derived', { method: 'POST', body: JSON.stringify(d) }).catch(() => { }); } rev = n; const c = await (await fetch(base + '/__nexo/cmd', { cache: 'no-store' })).json(); for (const m of c) this._editorCmd(m); } catch (e) { } this._live = setTimeout(poll, 400); }; poll();
    fetch(base + '/__nexo/catalog', { method: 'POST', body: JSON.stringify(catalog()) }).catch(() => { });
    setTimeout(() => this._sendMeshes(), 300);
    const send = (level, args) => { try { fetch(base + '/__nexo/log', { method: 'POST', body: JSON.stringify({ level, text: args.map(a => a instanceof Error ? a.stack || a.message : typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ') }) }); } catch (e) { } };
    for (const lv of ['log', 'warn', 'error']) { const orig = console[lv].bind(console); console[lv] = (...a) => { orig(...a); send(lv, a); }; }
    addEventListener('error', e => send('error', [e.message + ' @ ' + e.filename + ':' + e.lineno]));
  }
  /** envia ao editor as malhas (espaço local de cada entidade com id) que mudaram desde o último envio */
  /** comandos vindos do editor (prévia de som, corte de seção, câmera) */
  _editorCmd(m) { try {
    if (m.op === 'sound') { if (this._preview) this._preview.stop(); this.audio.init(); this._preview = this.audio.source({ ...m, position: m.position || this.camera.position.toArray().map(v => v), autoplay: true }); }
    else if (m.op === 'stopSound') { if (this._preview) this._preview.stop(); for (const s of this.audio.sources || []) s.stop(); }
    else if (m.op === 'section') this.cutAbove(m.y);
    else if (m.op === 'teleport') this.player.teleport(m.position);
  } catch (e) { console.warn('[Nexo] comando do editor: ' + e.message); } }
  /** esconde tudo acima de y (ver dentro de cômodos); cutAbove(null) mostra de novo */
  cutAbove(y = null) { this.scene.traverse(o => { if (!o.isMesh || o.userData.helper) return; if (o.userData._cutVis === undefined) o.userData._cutVis = o.visible; if (y === null) { o.visible = o.userData._cutVis; return; } if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); o.visible = o.userData._cutVis && b.min.y < y; }); return this; }
  _sendMeshes() { if (this._liveBase === undefined) return; try { const buf = this.exportMeshes(true); if (buf) fetch(this._liveBase + '/__nexo/meshes', { method: 'POST', body: buf }).catch(() => { }); } catch (e) { console.warn('[Nexo] exportMeshes: ' + e.message); } }
  /** malhas simplificadas para o editor: ArrayBuffer [u32 tamanho do JSON][JSON][pad][f32 posições][u8 cores] */
  exportMeshes(onlyChanged = false) {
    const hashes = this._meshHash || (this._meshHash = new Map()), list = [], posArr = [], colArr = [], inv = new THREE.Matrix4(), m = new THREE.Matrix4(), v = new THREE.Vector3(), c = new THREE.Color(), vc = new THREE.Color();
    const avg = this._texAvg || (this._texAvg = new WeakMap()), texColor = t => { if (!t || !t.image) return null; if (avg.has(t)) return avg.get(t); let out = null; const d = t.image.data; if (d && d.length >= 4) { let r = 0, g = 0, b = 0, n = 0; const step = Math.max(4, (d.length / 4 / 2048 | 0) * 4); for (let i = 0; i < d.length; i += step) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } const k = d instanceof Uint8Array || d instanceof Uint8ClampedArray ? 255 : 1; out = new THREE.Color().setRGB(r / n / k, g / n / k, b / n / k, THREE.SRGBColorSpace); } avg.set(t, out); return out; };
    const sig = e => JSON.stringify({ ...e.spec, position: 0, rotation: 0, scale: 0, children: 0 });
    let total = 0;
    for (const e of this.entities) {
      if (!e.spec || !e.spec.id || !e.alive) continue; const h = sig(e); if (onlyChanged && hashes.get(e.spec.id) === h) continue; hashes.set(e.spec.id, h);
      const o = e.object; o.updateMatrixWorld(true); inv.copy(o.matrixWorld).invert(); const start = total;
      o.traverse(ch => {
        if (!ch.isMesh || ch.userData.helper) return; for (let p = ch; p && p !== o.parent; p = p.parent) { if (!p.visible) return; if (p !== o && p.userData.entity && p.userData.entity.spec && p.userData.entity !== e) return; }
        const g = ch.geometry, P = g && g.attributes.position; if (!P) return; const C = g.attributes.color, idx = g.index, mats = Array.isArray(ch.material) ? ch.material : [ch.material];
        m.multiplyMatrices(inv, ch.matrixWorld); const nTri = (idx ? idx.count : P.count) / 3 | 0, stride = Math.max(1, Math.ceil(nTri / 150000));
        const groups = g.groups && g.groups.length ? g.groups : [{ start: 0, count: idx ? idx.count : P.count, materialIndex: 0 }];
        for (const gr of groups) { const mat = mats[gr.materialIndex || 0] || mats[0]; if (!mat || mat.visible === false) continue; const base = (mat.color ? mat.color.clone() : new THREE.Color(1, 1, 1)); const tc = texColor(mat.map || ch.userData.previewTex); if (tc) base.multiply(tc); const useVC = mat.vertexColors && C; if (mat.emissive && mat.emissiveIntensity > 0.5 && mat.emissive.getHex()) base.lerp(mat.emissive, 0.5);
          for (let t = gr.start / 3 | 0, end = (gr.start + gr.count) / 3 | 0; t < end; t += stride) for (let k = 0; k < 3; k++) { const i = idx ? idx.getX(t * 3 + k) : t * 3 + k; v.fromBufferAttribute(P, i).applyMatrix4(m); posArr.push(v.x, v.y, v.z); c.copy(base); if (useVC) c.multiply(vc.fromBufferAttribute(C, i)); c.convertLinearToSRGB(); colArr.push(Math.min(255, c.r * 255) | 0, Math.min(255, c.g * 255) | 0, Math.min(255, c.b * 255) | 0); total++; } }
      });
      list.push({ id: e.spec.id, start, count: total - start });
    }
    if (!list.length) return null;
    const json = new TextEncoder().encode(JSON.stringify({ entities: list, full: !onlyChanged })), pad = (4 - (json.length + 4) % 4) % 4, buf = new ArrayBuffer(4 + json.length + pad + total * 12 + total * 3), dv = new DataView(buf);
    dv.setUint32(0, json.length, true); new Uint8Array(buf, 4, json.length).set(json); new Float32Array(buf, 4 + json.length + pad, total * 3).set(posArr); new Uint8Array(buf, 4 + json.length + pad + total * 12, total * 3).set(colArr); return buf;
  }
  /** recarrega objetos e ambiente a partir de um spec novo (mantém o jogador onde está).
   *  Incremental: objetos com o mesmo id cujo spec só mudou na posição/rotação/escala são apenas movidos. */
  async reloadScene(src) {
    const spec = typeof src === 'string' ? await (await fetch(src, { cache: 'no-store' })).json() : JSON.parse(JSON.stringify(src));
    const v = validateScene(spec); if (!v.ok) { console.error('[Nexo] cena inválida:\n- ' + v.errors.join('\n- ')); return; }
    const key = s => JSON.stringify({ ...s, position: 0, rotation: 0, scale: 0 }), old = new Map(), keep = new Map();
    for (const e of this.entities) if (e.spec && !e.parent && e.spec.id && e.alive) old.set(e.spec.id, e);
    const scriptsChanged = JSON.stringify(spec.scriptSources || {}) !== JSON.stringify(this.spec.scriptSources || {}) || spec._scriptsRev !== this.spec._scriptsRev;
    if (!scriptsChanged) for (const o of spec.objects || []) { const e = o.id && old.get(o.id); if (e && o.type !== 'spawn' && key(e.spec) === key(o)) keep.set(e, o); }
    for (const e of this.entities.slice()) if (e.alive && e.spec && !e.parent && !keep.has(e)) e.destroy();
    for (const e of this.entities.slice()) if (e.alive && e.type === 'door' && !this.entities.some(k => keep.has(k) && (k.data.doors || []).includes(e))) e.destroy();
    for (const [e, o] of keep) { applyTransform(e.object, o); e.spec = o; e.object.updateMatrixWorld(true); if (e.ctrl) e.ctrl.position.copy(e.object.position); if (e.body) e.body.pos.copy(e.object.position); e.syncColliders(); for (const d of e.data.doors || []) d.syncColliders(); const walk = l => (l || []).forEach(c => { c.syncColliders(); walk(c.children); }); walk(e.children); }
    if (![...keep.keys()].some(e => e.type === 'terrain')) { this.physics.ground = null; this.fx.ground = null; } this.spawnPoint = null;
    if (spec.environment) { const E = spec.environment; Object.assign(this.env.o, E); if (E.time !== undefined) this.env.time = typeof E.time === 'string' ? TIME_PRESETS[E.time] : E.time; this.env.update(0, true); this.setWeather({ rain: E.rain ?? 0, snow: E.snow ?? 0 }); }
    if (spec.post && this.post.ok) this.post.set(spec.post);
    this.spec.objects = spec.objects || []; this.spec.environment = { ...this.spec.environment, ...(spec.environment || {}) };
    this.spec.scriptSources = spec.scriptSources; this.spec._scriptsRev = spec._scriptsRev;
    await preloadScripts(spec, this.scriptBase || './scripts/', scriptsChanged);
    const kept = new Set([...keep.values()]); for (const o of spec.objects || []) if (!kept.has(o)) this.spawn(o); await Promise.all(this._pending); this._pending = [];
    if (this.ready) for (const e of this.entities) for (const s of e.scripts) e._start(s);
    if (spec.nav) this.nav.build(spec.nav === true ? {} : spec.nav);
    this._postDirty = true; this.emit('reload', spec); this.ui.toast('Cena atualizada pelo editor', 1.2);
  }
  // ===================================================================================== inspeção (para IA/editor)
  /** spec atual da cena (posições atualizadas) */
  toJSON() {
    const out = JSON.parse(JSON.stringify({ ...this.spec, objects: [] }, (k, v) => typeof v === 'function' ? undefined : v));
    const ser = e => { if (!e.spec) return null; const s = JSON.parse(JSON.stringify(e.spec, (k, v) => typeof v === 'function' ? undefined : v)); const o = e.object; s.position = o.position.toArray().map(r4); s.rotation = [o.rotation.x, o.rotation.y, o.rotation.z].map(a => r4(a * 180 / PI)); if (o.scale.x !== 1 || o.scale.y !== 1 || o.scale.z !== 1) s.scale = o.scale.toArray().map(r4); if (e.children) s.children = e.children.map(ser).filter(Boolean); return s; };
    out.objects = this.entities.filter(e => e.spec && !e.parent).map(ser).filter(Boolean); return out;
  }
  /** resumo legível da cena: útil para a IA verificar o que criou */
  describe() {
    const types = {}; for (const e of this.entities) types[e.type] = (types[e.type] || 0) + 1; const st = this.stats();
    const lines = [`Nexo ${VERSION} · ${this.backend} · estado: ${this.state} · hora ${this.env.time.toFixed(1)}h · ${st.fps} fps · ${st.triangles} triângulos · ${st.drawCalls} draws`,
      `jogador: modo ${this.player.mode}, posição [${this.player.position.toArray().map(v => v.toFixed(2))}], vida ${this.player.health}`,
      `entidades (${this.entities.length}): ${Object.entries(types).map(([k, v]) => `${k}×${v}`).join(', ')}`,
      `física: ${st.physics.statics} colisores, ${st.physics.bodies} corpos, ${st.physics.triggers} gatilhos · luzes virtuais: ${this.lights.count}`];
    for (const e of this.entities.slice(0, 60)) lines.push(`  - ${e.name} [${e.type}] em (${e.object.position.toArray().map(v => v.toFixed(1))})${e.scripts.length ? ' scripts: ' + e.scripts.map(s => s.name).join(',') : ''}`);
    if (WARNINGS.length) lines.push('avisos:', ...WARNINGS.map(w => '  ! ' + w));
    return lines.join('\n');
  }
  stats() { const i = this.renderer.info.render; return { fps: this.fps || 0, triangles: i.triangles || 0, drawCalls: i.drawCalls ?? i.calls ?? 0, entities: this.entities.length, lights: this.lights.count, physics: this.physics.stats(), shadersPendentes: this._filaShader ? this._filaShader.length : 0, backend: this.backend, quality: this.settings.quality }; }
  /** entidade sob a mira (ou sob o ponto de tela nx, ny em -1..1) */
  pick(nx = 0, ny = 0) { const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(nx, ny), this.camera); const hits = rc.intersectObjects(this.scene.children, true).filter(h => !h.object.userData.helper && h.object.visible); for (const h of hits) { let o = h.object; while (o && !o.userData.entity) o = o.parent; if (o) return { entity: o.userData.entity, point: h.point, distance: h.distance, normal: h.face ? h.face.normal : null }; } return null; }
  raycast(origin, dir, max, filter) { return this.physics.raycast(Array.isArray(origin) ? new THREE.Vector3(...origin) : origin, Array.isArray(dir) ? new THREE.Vector3(...dir) : dir, max, filter); }
  /** desenha os colisores (depuração) */
  debugColliders(on = true) { if (this._dbg) { this.scene.remove(this._dbg); this._dbg = null; } if (!on) return; const g = new THREE.Group(); g.userData.helper = true; const mat = new THREE.LineBasicNodeMaterial({ color: 0x40ff80 }), edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    for (const c of [...this.physics.statics, ...this.physics.triggers]) { if (!c.obb) continue; const l = new THREE.LineSegments(edges, mat); l.position.copy(c.obb.center); l.quaternion.copy(c.obb.quat); l.scale.copy(c.obb.half).multiplyScalar(2); l.userData.helper = true; g.add(l); } this.scene.add(g); this._dbg = g; }
  /** funde malhas estáticas simples que usam o mesmo material (menos draw calls) */
  optimize() { const groups = new Map(); for (const e of this.entities) { if (e.scripts.length || e.body || e.ctrl || !e.object.isMesh || e.object.material.transparent || e.object.children.length) continue; const m = e.object.material; let b = groups.get(m); if (!b) { b = new Geo.Batch(m); b.list = []; groups.set(m, b); } e.object.updateMatrixWorld(); b.add(e.object.geometry, e.object.matrixWorld, 0xffffff); b.list.push(e); }
    let merged = 0; for (const [m, b] of groups) { if (b.list.length < 2) continue; const mesh = new THREE.Mesh(b.build(), m); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'otimizado:' + m.name; mesh.userData.helper = true; this.scene.add(mesh); for (const e of b.list) e.object.visible = false; merged += b.list.length; } this._postDirty = true; return merged; }
  dispose() { this._destroyed = true; clearTimeout(this._live); this.renderer.setAnimationLoop(null); this.ro && this.ro.disconnect(); this.input.dispose(); this.audio.dispose(); this.ui.dispose(); this.renderer.dispose(); }
}
const r4 = v => Math.round(v * 1e4) / 1e4;

/** catálogo de tudo que existe (para montar prompts e validar) */
function catalog() {
  return { types: TYPES, prefabs: Object.fromEntries(Object.entries(PREFABS).map(([k, v]) => [k, v.params])), materials: materialNames(), textures: textureNames(), scripts: Object.fromEntries(Object.entries(SCRIPTS).map(([k, v]) => [k, v.params || {}])), effects: Object.keys(EMITTERS), times: TIME_PRESETS, skins: Object.keys(SKIN_TONES), hairColors: Object.keys(HAIR_COLORS), sounds: [...new Set([...Object.keys(APELIDOS), ...SONS])], ambiences: Object.keys(AMBIENTES), music: ['calm', 'tense', 'adventure', 'dark', 'happy'], cameras: ['fps', 'third', 'top', 'orbit', 'fly', 'none'], roomTypes: ROOM_TYPES, videos: animatedNames(), animate: { scroll: [0.1, 0], wave: 0.02, flow: 0.5, pulse: 1, glow: 1 } };
}

export const Nexo = {
  version: VERSION,
  /** cria o jogo: Nexo.create({ title, scene (objeto ou URL .json), time, player, ui, build: async game => { ... } }) */
  async create(opts = {}) {
    const g = new Game(opts), N = globalThis.NexoNative;
    try { await g.init(); }
    catch (e) { console.error(e); if (g.ui) g.ui.loading(1, 'Erro: ' + e.message); try { N && N.status && N.status('Erro: ' + (e.stack || e.message || e), true); } catch (_) { } throw e; }
    try { N && N.ready && N.ready(); globalThis.__nexoReadySent = true; } catch (_) { } // APK: some a camada de status nativa
    return g;
  },
  validate: validateScene, catalog,
  Script, script: registerScript, prefab: registerPrefab, registerMaterial, registerTexture,
  material, glowMaterial, texture, textTexture, Kit: Geo.Kit, complex: Complex, FURNISH, ROOM_TYPES, animatedTexture, registerAnimatedTexture, geometry: Geo, builder: Builder, Character, randomCharacter, jointPoints,
  StateMachine, Timeline, NavGrid, Save, Entity, Game, Physics, rng, ease: Core.ease, math: { clamp, clamp01, lerp, damp, deg }, noise: { fbm: Core.fbm, vnoise: Core.vnoise, pnoise: Core.pnoise, ridged: Core.ridged, worley: Core.worley },
  THREE, TSL, TIME_PRESETS, EFFECTS: EMITTERS, MATERIALS, PREFABS, SCRIPTS,
  F, D, P, S, G, Shape, Model, Rig, Group, Cloth, Grass, SPRITES, noise3, fbm3, Device, Net, autoQuality,
};
export { THREE, TSL, Script, registerScript, Character, F, D, P, S, G, Shape, Rig, registerModifier, MODIFIERS, Model, CONFIG_DEFAULTS, LOOK_NAMES, Design, design, V, SONS, SONS as ONDA_SOUNDS, registrarSom, SoundEngine, tracosHumanos, scanToScene, runRobo, registerObjectType };
export default Nexo;
