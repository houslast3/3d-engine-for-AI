/*! Nexo · sons 3D presos a objetos (panner HRTF da Web Audio + catálogo sintetizado em sons.js).
 *
 *    porta.som3d('door-creak')                          // toca uma vez e segue o objeto
 *    fogueira.som3d('fire', { loop: true, radius: 12 }) // ambiente contínuo preso ao objeto
 *    game.som3d('explosion', [10, 0, 4])                // toca num ponto do mundo
 *    { "type": "effect", "params": { "effect": "fire" }, "som3d": { "id": "fire", "loop": true, "radius": 12 } }   // no scene.json
 *
 *  Opções: loop, radius (some nessa distância, m), volume, pitch, offset [x,y,z], reverb (0..1 | false), autoplay.
 *  Laços fora do raio param de verdade (não gastam CPU) e voltam quando o jogador se aproxima. */
import { THREE, warn } from './core.js';
import { Entity } from './game.js';
import { listaDeSons } from './sons.js';
/** entidade.som3d('fire', { loop:true }) → som preso a ela */
Entity.prototype.som3d = function (id, o = {}) { return this.game.sons3d.attach(this, id, o); };
/** ids do catálogo (para o editor e a IA) */
export const SONS = listaDeSons();

export function installSom3d(game) {
  const A = game.audio, vivos = new Set(), _w = new THREE.Vector3(), _o = new THREE.Vector3();
  const S = game.sons3d = {
    get engine() { return A.engine; },
    /** ids disponíveis (inclui os registrados pelo jogo) */
    list: () => listaDeSons(),
    async init() { if (!A.ctx) A.init(); await A.pronto; return A.engine; },
    /** prende um som a um objeto/entidade/ponto → { play, stop, setVolume, setPitch, dispose } */
    attach(alvo, id, o = {}) {
      const obj = alvo && alvo.object ? alvo.object : Array.isArray(alvo) ? { position: new THREE.Vector3(...alvo) } : alvo && alvo.isVector3 ? { position: alvo.clone() } : alvo || game.camera;
      const raio = o.maxDistance ?? o.radius ?? 60, ref = o.refDistance ?? (o.radius ? o.radius / 6 : 2);
      const onde = () => { if (obj.getWorldPosition) { obj.getWorldPosition(_w); if (o.offset) _w.add(_o.fromArray(o.offset)); } else { _w.copy(obj.position); if (o.offset) _w.add(_o.fromArray(o.offset)); } return _w; };
      const h = { id, sound: null, dead: false, tocando: false, _o: o,
        play() { if (h.dead) return h; h.tocando = true; vivos.add(h); h._liga(); return h; },
        stop() { h.tocando = false; h._desliga(); return h; },
        setVolume(v) { o.volume = v; if (h.sound) h.sound.volume(v * (o.gain ?? 1)); return h; }, setPitch(p) { o.pitch = p; if (h.sound) h.sound.taxa(p); return h; },
        dispose() { h.dead = true; h.tocando = false; vivos.delete(h); h._desliga(); },
        _desliga() { const s = h.sound; h.sound = null; if (s) { s.onended = null; s.stop(0.12); } },
        _liga() { if (h.sound || h._esp || !A.ctx) return; if (o.loop && onde().distanceTo(A.listener.pos) > raio * 1.05) return; h._esp = true;
          Promise.all([A.carregar(id), A.pronto]).then(([b]) => { h._esp = false; if (!b) { h.dead = true; vivos.delete(h); return; } if (h.dead || !h.tocando || !A.engine) return; if (A.muted && !o.loop) { h.dispose(); return; }
            h.sound = A._tocar(b, { loop: !!o.loop, position: onde(), volume: (o.volume ?? 1) * (o.gain ?? 1), rate: o.pitch ?? 1, ref, max: raio, reverb: o.reverb, prio: 1 });
            h.sound.onended = () => { h.sound = null; if (!o.loop) { h.tocando = false; vivos.delete(h); if (o.disposeOnEnd !== false) h.dispose(); if (o.onEnd) o.onEnd(); } }; }).catch(e => { h._esp = false; warn('som3d "' + id + '": ' + e.message); }); },
        _passo() { if (!h.tocando) return; const longe = o.loop && onde().distanceTo(A.listener.pos) > raio * 1.15; if (longe) h._desliga(); else if (h.sound) h.sound.mover(onde()); else h._liga(); } };
      if (o.autoplay !== false) h.play(); game.emit('som3d', { id, target: obj, loop: !!o.loop }); return h;
    },
    /** prepara ids (evita atraso na 1ª vez) */
    preload: ids => A.preload(ids),
  };
  let q = 0; game.updaters.push(() => { if (++q % 3 || !A.ctx) return; for (const h of vivos) h._passo(); }); // 20×/s basta: o panner suaviza
  game.som3d = (id, where, o = {}) => S.attach(where ?? game.camera, id, o);
  // destrava o áudio no primeiro gesto (navegadores exigem)
  const destrava = () => { S.init(); }; for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, destrava, { once: true, capture: true });
  return S;
}
