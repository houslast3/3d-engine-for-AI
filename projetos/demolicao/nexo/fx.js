/*! Nexo · efeitos: partículas em quads voltados à câmera (CPU), emissores com presets, clima (chuva/neve) e explosões. */
import { THREE, TSL, TAU, clamp01, lerp, color } from './core.js';
import { softSprite } from './textures.js';

/** atlas de sprites 4x2: 0 suave, 1 círculo, 2 estrela, 3 faísca, 4 anel, 5 quadrado, 6 fumaça, 7 brilho */
export const SPRITES = { soft: 0, circle: 1, star: 2, spark: 3, ring: 4, square: 5, smoke: 6, flare: 7 };
let ATLAS = null;
function spriteAtlas() {
  if (ATLAS) return ATLAS; const C = 128, cv = document.createElement('canvas'); cv.width = C * 4; cv.height = C * 2; const g = cv.getContext('2d');
  const cell = (i, f) => { g.save(); g.translate((i % 4) * C + C / 2, Math.floor(i / 4) * C + C / 2); f(g); g.restore(); };
  const radial = (r, stops) => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); for (const [o, c] of stops) gr.addColorStop(o, c); return gr; };
  cell(0, g => { g.fillStyle = radial(60, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-64, -64, 128, 128); });
  cell(1, g => { g.fillStyle = radial(46, [[0, '#fff'], [0.85, '#fff'], [1, 'rgba(255,255,255,0)']]); g.beginPath(); g.arc(0, 0, 46, 0, 7); g.fill(); });
  cell(2, g => { g.fillStyle = radial(60, [[0, '#fff'], [0.5, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]); g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 20 : 58, a = i / 10 * Math.PI * 2 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
  cell(3, g => { g.fillStyle = radial(18, [[0, '#fff'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-64, -64, 128, 128); g.globalCompositeOperation = 'lighter'; for (const [w, h] of [[120, 6], [6, 120]]) { const gr = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-w / 2, -h / 2, w, h); } });
  cell(4, g => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.shadowColor = '#fff'; g.shadowBlur = 10; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.stroke(); });
  cell(5, g => { g.fillStyle = '#fff'; g.fillRect(-40, -40, 80, 80); });
  cell(6, g => { for (let i = 0; i < 14; i++) { const a = Math.random() * 7, r = Math.random() * 26, x = Math.cos(a) * r, y = Math.sin(a) * r; const gr = g.createRadialGradient(x, y, 0, x, y, 34); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-64, -64, 128, 128); } });
  cell(7, g => { g.fillStyle = radial(62, [[0, 'rgba(255,255,255,1)'], [0.12, 'rgba(255,255,255,0.8)'], [0.3, 'rgba(255,255,255,0.2)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-64, -64, 128, 128); g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.stroke(); });
  ATLAS = new THREE.CanvasTexture(cv); ATLAS.colorSpace = THREE.SRGBColorSpace; return ATLAS;
}
/** alfa de cada sprite do atlas (128×128 por célula) + alfa médio — usado para "revelar" as fotos de partículas iguais às reais */
let SPR_ALFA = null;
function spriteAlfa() {
  if (SPR_ALFA) return SPR_ALFA; const cv = spriteAtlas().image, d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, cel = [], media = [];
  for (let i = 0; i < 8; i++) { const a = new Float32Array(128 * 128), ox = (i % 4) * 128, oy = Math.floor(i / 4) * 128; let soma = 0;
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const v = d[((oy + y) * cv.width + ox + x) * 4 + 3] / 255; a[y * 128 + x] = v; soma += v; }
    cel.push(a); media.push(soma / (128 * 128)); }
  return (SPR_ALFA = { cel, media });
}
const parseStop = c => Array.isArray(c) ? c : (() => { const k = color(c); return [k.r, k.g, k.b, 1]; })();

// luz da cena para partículas "materiais" (fumaça, vapor, chuva…): sem isso ficavam brancas à noite (e a exposição noturna ~2× as
// estourava). Atualizada por FX.setLuz(env) a cada quadro. LUZ_CHUVA tem piso para a chuva continuar visível.
let LUZ = null, LUZ_CHUVA = null;
class Quads {
  /** lit: false (brilha sozinho: fogo, faíscas) · true (recebe luz: fumaça, vapor) · 'chuva' (recebe luz com piso) */
  constructor(scene, n, additive, order, fog = false, lit = false, tex = null, cols = 4, rows = 2) {
    const { attribute, texture, uv, vec4 } = TSL; this.cols = cols; this.rows = rows; this.n = n; this.k = 0; this.pos = new Float32Array(n * 12); this.col = new Float32Array(n * 16);
    const uvs = this.uvs = new Float32Array(n * 8), idx = new Uint32Array(n * 6);
    for (let i = 0; i < n; i++) { uvs.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); }
    const g = this.geo = new THREE.BufferGeometry(); this.pa = new THREE.BufferAttribute(this.pos, 3); this.ca = new THREE.BufferAttribute(this.col, 4); this.pa.setUsage(THREE.DynamicDrawUsage); this.ca.setUsage(THREE.DynamicDrawUsage);
    const nrm = new Float32Array(n * 12); for (let i = 0; i < n * 4; i++) nrm[i * 3 + 1] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('position', this.pa); g.setAttribute('color', this.ca); this.ua = new THREE.BufferAttribute(uvs, 2); this.ua.setUsage(THREE.DynamicDrawUsage); g.setAttribute('uv', this.ua); g.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }); m.forceSinglePass = true; m.fog = fog;
    if (!LUZ) { LUZ = TSL.uniform(new THREE.Color(1, 1, 1)); LUZ_CHUVA = TSL.uniform(new THREE.Color(1, 1, 1)); }
    const c = attribute('color', 'vec4'), t = texture(tex || spriteAtlas(), uv()); void softSprite;
    // some suave a menos de ~1,6 m da câmera (partícula "encostada" na lente lavava a tela de branco)
    const perto = TSL.smoothstep(0.25, 1.6, TSL.positionView.z.negate());
    const rgb0 = tex ? c.rgb.mul(t.rgb) : c.rgb, rgb = lit === 'chuva' ? rgb0.mul(LUZ_CHUVA) : lit ? rgb0.mul(LUZ) : rgb0; // fotos: a cor vem da textura
    // fotos: some nas bordas de cada célula do atlas (nenhum quadro de foto mostra a borda do retângulo)
    let alfa = c.a.mul(t.a).mul(perto); if (tex) { const l = TSL.fract(uv().mul(TSL.vec2(cols, rows))), bx = l.x.min(l.x.oneMinus()), by = l.y.min(l.y.oneMinus()); alfa = alfa.mul(TSL.smoothstep(0.01, 0.06, bx.min(by))); }
    m.colorNode = vec4(rgb, alfa); m.userData.noGBuffer = true;
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.name = 'particulas'; this.mesh.userData.helper = true; scene.add(this.mesh); this.r = new THREE.Vector3(); this.u = new THREE.Vector3();
  }
  begin(camera) { this.cam = camera; this.r.setFromMatrixColumn(camera.matrixWorld, 0); this.u.setFromMatrixColumn(camera.matrixWorld, 1); this.k = 0; }
  _uv(k, sp) { const C = this.cols, Rw = this.rows, u0 = (sp % C) / C, v1 = 1 - Math.floor(sp / C) / Rw, u1 = u0 + 1 / C, v0 = v1 - 1 / Rw, o = k * 8, U = this.uvs; U[o] = u0; U[o + 1] = v0; U[o + 2] = u1; U[o + 3] = v0; U[o + 4] = u1; U[o + 5] = v1; U[o + 6] = u0; U[o + 7] = v1; }
  put(x, y, z, sx, sy, r, g, b, a, rot = 0, sp = 0) {
    if (this.k >= this.n) return; const k = this.k++, p = this.pos, c = this.col, cr = Math.cos(rot), sr = Math.sin(rot); this._uv(k, sp);
    const Rx = this.r.x * cr + this.u.x * sr, Ry = this.r.y * cr + this.u.y * sr, Rz = this.r.z * cr + this.u.z * sr, Ux = this.u.x * cr - this.r.x * sr, Uy = this.u.y * cr - this.r.y * sr, Uz = this.u.z * cr - this.r.z * sr;
    const rx = Rx * sx, ry = Ry * sx, rz = Rz * sx, ux = Ux * sy, uy = Uy * sy, uz = Uz * sy, o = k * 12;
    p[o] = x - rx - ux; p[o + 1] = y - ry - uy; p[o + 2] = z - rz - uz; p[o + 3] = x + rx - ux; p[o + 4] = y + ry - uy; p[o + 5] = z + rz - uz; p[o + 6] = x + rx + ux; p[o + 7] = y + ry + uy; p[o + 8] = z + rz + uz; p[o + 9] = x - rx + ux; p[o + 10] = y - ry + uy; p[o + 11] = z - rz + uz;
    for (let j = 0; j < 4; j++) { const q = k * 16 + j * 4; c[q] = r; c[q + 1] = g; c[q + 2] = b; c[q + 3] = a; }
  }
  /** segmento A→B sempre de frente para a câmera (chuva, faíscas rápidas) */
  seg(ax, ay, az, bx, by, bz, w, r, g, b, a, sp = 0) {
    if (this.k >= this.n) return; this._uv(this.k, sp); const k = this.k++, p = this.pos, c = this.col, cp = this.cam.position, dx = bx - ax, dy = by - ay, dz = bz - az, vx = cp.x - ax, vy = cp.y - ay, vz = cp.z - az;
    let sx = dy * vz - dz * vy, sy = dz * vx - dx * vz, sz = dx * vy - dy * vx; const l = w / (Math.hypot(sx, sy, sz) || 1), o = k * 12; sx *= l; sy *= l; sz *= l;
    p[o] = ax - sx; p[o + 1] = ay - sy; p[o + 2] = az - sz; p[o + 3] = ax + sx; p[o + 4] = ay + sy; p[o + 5] = az + sz; p[o + 6] = bx + sx; p[o + 7] = by + sy; p[o + 8] = bz + sz; p[o + 9] = bx - sx; p[o + 10] = by - sy; p[o + 11] = bz - sz;
    for (let j = 0; j < 4; j++) { const q = k * 16 + j * 4; c[q] = r; c[q + 1] = g; c[q + 2] = b; c[q + 3] = a; }
  }
  end() { this.mesh.visible = this.k > 0; this.geo.setDrawRange(0, Math.max(1, this.k) * 6); this.pa.needsUpdate = true; this.ca.needsUpdate = true; this.ua.needsUpdate = true; }
}

/** presets de emissor: rate (part./s), life [min,max], size [ini,fim], speed, spread, gravity, colors [ini,fim], additive, drag, rise */
export const EMITTERS = {
  fire: { rate: 70, life: [0.4, 0.9], size: [0.22, 0.05], vel: [0, 1.4, 0], spread: 0.25, jitter: 0.12, gravity: 0.6, colors: [[3.2, 1.4, 0.35, 0.9], [1.6, 0.25, 0.04, 0]], additive: true, light: { color: 0xff8a3a, intensity: 6, distance: 7, flicker: 'fire' }, child: 'smoke', childRate: 0.18 },
  torch: { rate: 40, life: [0.3, 0.6], size: [0.1, 0.03], vel: [0, 1.0, 0], spread: 0.05, jitter: 0.05, gravity: 0.4, colors: [[3.2, 1.6, 0.4, 0.9], [1.6, 0.3, 0.05, 0]], additive: true, light: { color: 0xffa04a, intensity: 3, distance: 5, flicker: 'candle' } },
  candle: { rate: 18, life: [0.25, 0.4], size: [0.035, 0.01], vel: [0, 0.35, 0], spread: 0.005, jitter: 0.01, colors: [[3, 1.7, 0.6, 0.95], [1.5, 0.5, 0.1, 0]], additive: true, light: { color: 0xffb060, intensity: 0.8, distance: 3, flicker: 'candle' } },
  smoke: { rate: 10, life: [2.5, 4.5], size: [0.3, 1.4], vel: [0, 0.6, 0], spread: 0.2, jitter: 0.15, wind: 1, colors: [[0.25, 0.24, 0.23, 0.35], [0.4, 0.4, 0.4, 0]], additive: false, drag: 0.4, rotate: 0.6, sprite: 'smoke' },
  steam: { rate: 14, life: [1.5, 2.5], size: [0.15, 0.8], vel: [0, 0.8, 0], spread: 0.1, jitter: 0.1, wind: 0.6, colors: [[0.9, 0.9, 0.92, 0.25], [1, 1, 1, 0]], additive: false, drag: 0.3, rotate: 0.4, sprite: 'smoke' },
  sparks: { rate: 30, life: [0.4, 1.0], size: [0.025, 0.01], vel: [0, 2.5, 0], spread: 1.6, gravity: -9, colors: [[4, 2.4, 0.6, 1], [2, 0.5, 0.05, 0]], additive: true, streak: 0.05, bounce: true },
  dust: { rate: 6, life: [5, 9], size: [0.02, 0.02], vel: [0, 0.02, 0], spread: 0.05, jitter: 0.06, box: [8, 3, 8], colors: [[0.8, 0.75, 0.65, 0.0], [0.8, 0.75, 0.65, 0]], peak: 0.35, additive: true, wind: 0.2 },
  magic: { rate: 60, life: [0.6, 1.4], size: [0.08, 0.0], vel: [0, 0.8, 0], spread: 0.8, jitter: 0.3, gravity: 0.2, colors: [[0.6, 1.6, 3.2, 1], [1.6, 0.4, 3.0, 0]], additive: true, swirl: 3, light: { color: 0x6aa0ff, intensity: 3, distance: 5, flicker: 'pulse' } },
  fountain: { rate: 120, life: [1.0, 1.6], size: [0.04, 0.02], vel: [0, 5, 0], spread: 0.35, gravity: -9.8, colors: [[0.7, 0.85, 1, 0.6], [0.8, 0.9, 1, 0]], additive: true, streak: 0.04 },
  leaves: { rate: 2, life: [6, 10], size: [0.06, 0.06], vel: [0, -0.4, 0], spread: 0.3, box: [10, 1, 10], offsetY: 6, wind: 1.2, colors: [[0.6, 0.4, 0.1, 0.9], [0.5, 0.3, 0.1, 0.9]], additive: false, rotate: 3, flutter: 1 },
  explosion: { burst: 140, life: [0.4, 1.2], size: [0.5, 1.8], vel: [0, 2, 0], spread: 6, drag: 2.2, gravity: 0.5, colors: [[4, 2, 0.6, 1], [0.3, 0.25, 0.22, 0]], additive: false, sub: null, light: { color: 0xffa050, intensity: 40, distance: 18 }, lightLife: 0.35, child: 'sparks', childBurst: 40 },
  hit: { burst: 16, life: [0.15, 0.35], size: [0.05, 0.01], vel: [0, 1, 0], spread: 3, gravity: -6, colors: [[3, 2.5, 1.5, 1], [1, 0.4, 0.1, 0]], additive: true, streak: 0.03 },
  blood: { burst: 24, life: [0.3, 0.7], size: [0.04, 0.02], vel: [0, 1.5, 0], spread: 2.5, gravity: -9, colors: [[0.5, 0.02, 0.02, 1], [0.3, 0.01, 0.01, 0]], additive: false },
  // --- novos (formas, gradientes de várias cores, forças, subemissores) ---
  stars: { burst: 40, life: [0.5, 1.1], size: [0.12, 0.2, 0], shape: 'sphere', radius: 0.2, radial: true, speed: 3, drag: 2, colors: ['#ffffff', [3, 2.6, 0.8, 1], [2, 0.6, 1.8, 0]], sprite: 'star', rotate: 4 },
  shockwave: { burst: 1, life: [0.45, 0.45], size: [0.2, 9], colors: [[2, 1.8, 1.5, 0.9], [1, 0.8, 0.6, 0]], sprite: 'ring' },
  flare: { burst: 1, life: [0.35, 0.35], size: [0.5, 5, 0], colors: [[4, 3, 2, 1], [3, 1.2, 0.3, 0]], sprite: 'flare' },
  fireworks: { burst: 1, life: [1.1, 1.1], size: [0.08, 0.05], vel: [0, 18, 0], gravity: -9.8, colors: [[3, 2.5, 1.5, 1], [3, 2, 1, 1]], streak: 0.03, sprite: 'spark', sub: { type: 'stars', count: 60 } },
  confetti: { burst: 80, life: [2, 3.5], size: [0.06, 0.06], vel: [0, 5, 0], spread: 4, gravity: -3, drag: 1.2, colors: [[1, 0.3, 0.4, 1], [0.3, 0.6, 1, 1], [1, 0.9, 0.2, 1], [0.4, 1, 0.5, 1], [1, 1, 1, 1]], pickColor: true, additive: false, sprite: 'square', rotate: 8, flutter: 1, collide: 0.1 },
  fireflies: { rate: 4, life: [4, 7], size: [0.04, 0.04], shape: 'box', size3: [10, 2, 10], vel: [0, 0.1, 0], colors: [[1.6, 3, 0.6, 0], [1.6, 3, 0.6, 1], [1.6, 3, 0.6, 0]], turbulence: 1.2, sprite: 'flare' },
  portal: { rate: 90, life: [0.8, 1.4], size: [0.08, 0.02], shape: 'ring', radius: 1.2, vortex: 4, attract: 1.2, colors: [[0.6, 1.4, 3.5, 1], [2.4, 0.5, 3, 0]], sprite: 'spark', glow: 1.3 },
  splash: { burst: 50, life: [0.5, 0.9], size: [0.05, 0.02], shape: 'disc', radius: 0.2, vel: [0, 3.5, 0], spread: 2.2, gravity: -9.8, colors: [[0.8, 0.9, 1, 0.8], [0.8, 0.9, 1, 0]], streak: 0.03, collide: 0.2 },
  waterfall: { rate: 160, life: [0.8, 1.3], size: [0.08, 0.2], shape: 'line', radius: 1, vel: [0, -1, 1.2], spread: 0.2, gravity: -9.8, colors: [[0.8, 0.9, 1, 0.5], [0.9, 0.95, 1, 0]], sprite: 'smoke', additive: false, sub: { type: 'mist', count: 1 } },
  mist: { burst: 1, life: [1, 2], size: [0.4, 1.2], vel: [0, 0.4, 0], spread: 0.6, colors: [[0.9, 0.95, 1, 0.25], [1, 1, 1, 0]], sprite: 'smoke', additive: false },
  heal: { rate: 30, life: [0.8, 1.2], size: [0.1, 0.0], shape: 'ring', radius: 0.5, vel: [0, 1.2, 0], colors: [[0.5, 3, 0.8, 1], [0.3, 2, 1, 0]], sprite: 'star', rotate: 2 },
  electric: { rate: 40, life: [0.05, 0.12], size: [0.03, 0.01], shape: 'sphere', radius: 0.4, surface: true, colors: [[1.5, 2.5, 4, 1], [1, 1.5, 4, 0]], streak: 0.08, vel: [0, 0, 0], spread: 6, sprite: 'spark', light: { color: 0x88aaff, intensity: 2, distance: 4, flicker: 'fire' } },
  debris: { burst: 30, life: [0.8, 1.6], size: [0.05, 0.03], vel: [0, 3, 0], spread: 4, gravity: -9.8, colors: [[0.35, 0.3, 0.26, 1], [0.3, 0.27, 0.24, 1]], additive: false, sprite: 'square', rotate: 6, collide: 0.3 },
  pickup: { burst: 30, life: [0.4, 0.8], size: [0.06, 0], vel: [0, 1.5, 0], spread: 1.5, gravity: -1, colors: [[3, 2.6, 0.8, 1], [2, 1.2, 0.2, 0]], additive: true, swirl: 4 },
};

/** explosão realista em camadas: clarão, bola de fogo, jatos de chama, fumaça escura que sobe, poeira no chão, brasas e estilhaços.
 *  Usada por game.explode() — cada camada é um emitter próprio (mesmos sprites/partículas da Nexo, sem shader novo). */
export function explosionFX(fx, P, scale = 1) {
  const pos = Array.isArray(P) ? P : P.toArray(), s = Math.max(0.35, scale), up = [pos[0], pos[1] + 0.3 * s, pos[2]];
  // clarão curto + luz quente que ilumina a vegetação por um instante (sem estourar a tela)
  fx.burst('flare', pos, { scale: 0.48 * Math.sqrt(s) });
  // bola de fogo: núcleo amarelo-alaranjado → laranja → vermelho → fumaça
  fx.custom({ burst: Math.round(38 * s), position: pos, life: [0.15, 0.42], size: [0.26 * s, 1.3 * s, 0], vel: [0, 0.8, 0], spread: 3.0 * s, jitter: 0.22 * s, drag: 3.8, gravity: 0.9, rotate: 2, sprite: 'smoke', additive: true,
    light: { color: 0xff9a4a, intensity: 55, distance: 24, flicker: 'fire' }, lightLife: 0.42,
    colors: [[2.6, 1.7, 0.65, 1], [2.2, 0.85, 0.16, 0.95], [0.8, 0.16, 0.03, 0.5], [0.04, 0.03, 0.03, 0]] });
  // jatos de fogo longos em direções aleatórias (línguas alongadas pelo streak)
  fx.custom({ burst: Math.round(22 * s), position: pos, life: [0.2, 0.55], size: [0.34 * s, 0.05, 0], shape: 'sphere', radius: 0.45 * s, radial: true, speed: 6.5 * Math.sqrt(s) + 3, drag: 2.9, gravity: 1.4, sprite: 'smoke', additive: true,
    colors: [[2.4, 0.95, 0.2, 0.9], [1.6, 0.4, 0.05, 0.7], [0.42, 0.06, 0.02, 0.25], [0.035, 0.028, 0.028, 0]] });
  // fumaça escura: rolos que sobem, expandem e somem devagar (a base ainda iluminada pelo fogo)
  fx.custom({ burst: Math.round(20 * s), position: up, life: [1.6, 3.6], size: [0.4 * s, 2.2 * s, 0], vel: [0, 0.85, 0], spread: 2.0 * s, jitter: 0.7 * s, drag: 1.25, wind: 0.9, rotate: 0.7, gravity: 0.3, sprite: 'smoke',
    colors: [[0.085, 0.05, 0.032, 0.55], [0.022, 0.02, 0.02, 0.5], [0.016, 0.016, 0.018, 0.3], [0.018, 0.018, 0.022, 0]] });
  // poeira/terra levantada em anel junto ao chão
  fx.custom({ burst: Math.round(18 * s), position: [pos[0], pos[1] - 0.55 * s, pos[2]], life: [0.9, 2.1], size: [0.4 * s, 1.9 * s, 0], shape: 'disc', radius: 1.4 * s, radial: true, speed: 5.2 * Math.sqrt(s) + 1.4, drag: 2.5, gravity: 0.18, wind: 0.5, sprite: 'smoke',
    colors: [[0.085, 0.06, 0.04, 0.36], [0.03, 0.027, 0.024, 0.28], [0.02, 0.02, 0.022, 0]] });
  // estilhaços (quadradinhos escuros que saltam e quicam) e uma onda de choque baixa e discreta
  fx.burst('debris', pos, { scale: 1.05 * s });
  fx.custom({ burst: 1, position: [pos[0], pos[1] - 0.2, pos[2]], life: [0.32, 0.32], size: [0.3 * s, 4.2 * s, 0], colors: [[0.95, 0.78, 0.55, 0.28], [0.6, 0.45, 0.3, 0]], sprite: 'ring', additive: true });
  // brasas e faíscas em traço voando longe
  fx.custom({ burst: Math.round(26 * s), position: pos, life: [0.45, 1.1], size: [0.03, 0.012], vel: [0, 3.4, 0], spread: 7.5, gravity: -9.6, drag: 0.35, bounce: true, collide: 0.3, streak: 0.05, additive: true,
    colors: [[2.4, 1.25, 0.32, 1], [1.6, 0.42, 0.06, 0.9], [0.35, 0.05, 0.015, 0]] });
}

/** um passo de física de uma partícula (usado pelo jogo E pela geração das fotos, para a foto ser igual à partícula real) */
function passo(q, P, dt, t, W, G, foto = false) {
  q.v.y += (P.gravity ?? 0) * dt; if (P.drag) q.v.multiplyScalar(Math.max(0, 1 - P.drag * dt)); if (P.wind && W) q.v.addScaledVector(W, P.wind * dt * 0.5);
  if (P.swirl) { const a = P.swirl * dt; const x = q.v.x * Math.cos(a) - q.v.z * Math.sin(a); q.v.z = q.v.x * Math.sin(a) + q.v.z * Math.cos(a); q.v.x = x; }
  if (P.vortex) { const dx = q.p.x - q.e.pos.x, dz = q.p.z - q.e.pos.z, L = Math.hypot(dx, dz) || 1; q.v.x += (-dz / L * P.vortex - dx / L * P.vortex * 0.3) * dt; q.v.z += (dx / L * P.vortex - dz / L * P.vortex * 0.3) * dt; }
  if (P.attract) { q.v.x += (q.e.pos.x - q.p.x) * P.attract * dt; q.v.y += (q.e.pos.y - q.p.y) * P.attract * dt; q.v.z += (q.e.pos.z - q.p.z) * P.attract * dt; }
  if (P.turbulence) { const T = P.turbulence, f = P.turbFreq ?? 1.5; q.v.x += Math.sin(q.p.y * f * 2.1 + t * 1.7 + q.seed) * T * dt; q.v.y += Math.sin(q.p.z * f * 1.7 + t * 1.3 + q.seed * 2) * T * dt * 0.5; q.v.z += Math.cos(q.p.x * f * 1.9 + t * 1.5 + q.seed) * T * dt; }
  if (P.flutter) { q.v.x += Math.sin(t * 3 + q.seed) * dt; q.v.z += Math.cos(t * 2.3 + q.seed) * dt; }
  q.p.addScaledVector(q.v, dt);
  if (P.bounce && q.p.y < (foto ? q.e.pos.y - 0.05 : 0)) { q.p.y = foto ? q.e.pos.y - 0.05 : 0; q.v.y *= -0.4; q.v.x *= 0.6; q.v.z *= 0.6; }
  if (P.collide) { const gy = foto ? q.e.pos.y - 0.05 : G ? (G(q.p.x, q.p.z) ?? 0) : 0; if (q.p.y < gy) { q.p.y = gy; q.v.y *= -(P.collide === true ? 0.35 : P.collide); q.v.x *= 0.7; q.v.z *= 0.7; } }
  q.rot += q.rv * dt;
}
/** cor e tamanho de uma partícula na idade relativa k (0..1) */
function corTam(q, P, k) {
  const C = q.pc ? [q.pc, [q.pc[0], q.pc[1], q.pc[2], 0]] : P.colors, tint = q.e.tint; let r, g, b, a;
  { const f = k * (C.length - 1), i = Math.min(C.length - 2, Math.floor(f)), u = f - i, c0 = C[i], c1 = C[i + 1]; r = lerp(c0[0], c1[0], u); g = lerp(c0[1], c1[1], u); b = lerp(c0[2], c1[2], u); a = lerp(c0[3] ?? 1, c1[3] ?? 1, u); }
  if (P.peak) a = Math.sin(k * Math.PI) * P.peak; if (tint) { r *= tint.r; g *= tint.g; b *= tint.b; } if (P.glow) { r *= P.glow; g *= P.glow; b *= P.glow; }
  const S = q.size, sz = S.length > 2 ? (k < 0.5 ? lerp(S[0], S[1], k * 2) : lerp(S[1], S[2], k * 2 - 1)) : lerp(S[0], S[1], k);
  return [r, g, b, a, sz];
}

// ---------------------------------------------------------------------------------------------
//  FOTOS DE PARTÍCULAS ("fotos à distância"): cada tipo de emissor é simulado UMA vez fora da tela e desenhado em 8 quadros de
//  64 px num atlas 1024² (32 fotos). Longe, o emissor não simula nada: vira 1–2 quads tocando os quadros em loop (com fusão entre
//  quadros). Na faixa de transição a taxa real cai e a foto aparece — perto só existem as partículas reais.
// ---------------------------------------------------------------------------------------------
const FOTO_PX = 64, FOTO_Q = 8, FOTO_COLS = 16;
class Fotos {
  constructor() { this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = FOTO_PX * FOTO_COLS; this.g = this.cv.getContext('2d'); this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter; /* sem mipmap: um quadro não vaza no vizinho do atlas */ this.mapa = new Map(); this.livre = 0; this.fila = []; }
  chave(e) { if (e._fotoK) return e._fotoK; const P = e.P; e._fotoK = JSON.stringify([P.colors, P.size, P.life, P.vel, P.spread, P.jitter, P.box, P.shape, P.radius, P.angle, P.radial, P.speed, P.gravity, P.drag, P.swirl, P.vortex, P.attract, P.turbulence, P.sprite, P.additive, P.streak, P.peak, P.glow, e.rate, Math.round(e.scale * 4) / 4, e.tint ? [e.tint.r, e.tint.g, e.tint.b] : 0]); return e._fotoK; }
  pegar(e) { const k = this.chave(e), f = this.mapa.get(k); if (f) return f.pronta ? f : null; if (this.livre >= (FOTO_COLS * FOTO_COLS) / FOTO_Q) return null; this.mapa.set(k, { pronta: false }); this.fila.push([k, e]); return null; }
  /** gera no máximo uma foto por quadro (≈2–6 ms numa CPU de celular) */
  gerar(fx) { const it = this.fila.shift(); if (!it) return false; const [k, e] = it, f = this.mapa.get(k); try { Object.assign(f, this._simular(fx, e), { pronta: true }); } catch (err) { console.warn('[Nexo] foto de partícula:', err.message); this.mapa.delete(k); } return true; }
  _simular(fx, e) {
    const P = e.P, fake = { P, pos: new THREE.Vector3(), scale: e.scale, rate: e.rate, tint: e.tint, owner: null }, arr = [], dt = 1 / 30, vida = P.life[1] || 1, T = Math.min(2.4, Math.max(0.8, vida)), W = new THREE.Vector3(0.6, 0, 0.25);
    let t = 0, acc = 0; const taxa = e.rate * Math.max(0.3, e.scale), quadros = [];
    const sim = d => { acc += d * taxa; while (acc >= 1) { acc -= 1; fx._spawn(fake, null, arr); } for (let i = arr.length - 1; i >= 0; i--) { const q = arr[i]; q.age += d; if (q.age >= q.life) { arr.splice(i, 1); continue; } passo(q, P, d, t, W, null, true); } t += d; };
    for (let s = 0; s < vida + 0.2; s += dt) sim(dt); // aquece: o emissor já está "rodando" quando a foto começa
    for (let fq = 0; fq < FOTO_Q; fq++) { const L = []; for (const q of arr) { const [r, g, b, a, sz] = corTam(q, P, q.age / q.life); if (a > 0.003 && sz > 0) L.push([q.p.x, q.p.y, q.p.z, sz, r, g, b, a, q.v.x, q.v.y, q.sp]); } quadros.push(L); for (let s = 0; s < T / FOTO_Q; s += dt) sim(dt); }
    // enquadramento: caixa de todos os quadros (vista de lado; ainda é um billboard virado para a câmera)
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const L of quadros) for (const p of L) { const ex = P.streak ? -p[8] * P.streak : 0, ey = P.streak ? -p[9] * P.streak : 0;
      x0 = Math.min(x0, p[0] - p[3], p[0] + ex - p[3]); x1 = Math.max(x1, p[0] + p[3], p[0] + ex + p[3]); y0 = Math.min(y0, p[1] - p[3], p[1] + ey - p[3]); y1 = Math.max(y1, p[1] + p[3], p[1] + ey + p[3]); }
    if (!isFinite(x0)) { x0 = y0 = -0.5; x1 = y1 = 0.5; } const lado = Math.max(x1 - x0, y1 - y0, 0.1) * FOTO_PX / (FOTO_PX - 4), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, kpx = FOTO_PX / lado, add = P.additive !== false;
    // "revela" cada quadro em ponto flutuante com o MESMO sprite, tamanho e cor das partículas reais: aditivo soma luz linear;
    // normal compõe "por cima" na ordem de desenho. Partícula menor que 1 px vira um ponto com a mesma energia (fica pequena, não borrão).
    const S = spriteAlfa(), N = FOTO_PX, NN = N * N, bufs = [];
    for (const L of quadros) { const R = new Float32Array(NN), G = new Float32Array(NN), B = new Float32Array(NN), A = new Float32Array(NN);
      const depo = (ix, iy, w, p) => { if (ix < 1 || iy < 1 || ix >= N - 1 || iy >= N - 1 || w <= 0) return; /* borda de 1 px sempre vazia */ const o = iy * N + ix;
        if (add) { const k = w * p[7]; R[o] += p[4] * k; G[o] += p[5] * k; B[o] += p[6] * k; A[o] = 1; }
        else { const al = Math.min(1, w * p[7]), u = 1 - al; R[o] = R[o] * u + p[4] * al; G[o] = G[o] * u + p[5] * al; B[o] = B[o] * u + p[6] * al; A[o] = A[o] * u + al; } };
      for (const p of L) { const sp = p[10], cel = S.cel[sp] || S.cel[0], X = N / 2 + (p[0] - cx) * kpx, Y = N / 2 - (p[1] - cy) * kpx, r = p[3] * kpx;
        if (P.streak) { const ex = -p[8] * P.streak * kpx, ey = p[9] * P.streak * kpx, len2 = ex * ex + ey * ey;
          if (r < 0.7 && len2 < 1) { const ix = Math.floor(X), iy = Math.floor(Y); depo(ix, iy, S.media[sp] * Math.max(4 * r * r, 2 * r * Math.sqrt(len2)), p); continue; }
          const a0 = Math.floor(Math.min(X, X + ex) - r - 1), a1 = Math.ceil(Math.max(X, X + ex) + r + 1), b0 = Math.floor(Math.min(Y, Y + ey) - r - 1), b1 = Math.ceil(Math.max(Y, Y + ey) + r + 1), rr = Math.max(r, 0.5);
          for (let iy = Math.max(0, b0); iy < Math.min(N, b1); iy++) for (let ix = Math.max(0, a0); ix < Math.min(N, a1); ix++) {
            const dx = ix + 0.5 - X, dy = iy + 0.5 - Y, tt = len2 > 1e-6 ? Math.min(1, Math.max(0, (dx * ex + dy * ey) / len2)) : 0, lx = dx - ex * tt, ly = dy - ey * tt, sd = (lx * -ey + ly * ex) / (Math.sqrt(len2) || 1);
            const u = len2 > 1e-6 ? sd / rr * 0.5 + 0.5 : Math.hypot(lx, ly) / rr * 0.5 + 0.5; if (u < 0 || u > 1) continue; depo(ix, iy, cel[Math.min(127, (tt * 127) | 0) * 128 + Math.min(127, (u * 127) | 0)] * Math.min(1, rr / Math.max(r, 1e-3)) * (r < 0.5 ? r / 0.5 : 1), p); }
          continue; }
        if (r < 0.7) { // menor que um pixel: deposita a energia da área (bilinear) — continua do tamanho certo
          const e = S.media[sp] * 4 * r * r, fx = X - 0.5, fy = Y - 0.5, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy;
          depo(ix, iy, e * (1 - u) * (1 - v), p); depo(ix + 1, iy, e * u * (1 - v), p); depo(ix, iy + 1, e * (1 - u) * v, p); depo(ix + 1, iy + 1, e * u * v, p); continue; }
        for (let iy = Math.max(0, Math.floor(Y - r)); iy < Math.min(N, Math.ceil(Y + r)); iy++) for (let ix = Math.max(0, Math.floor(X - r)); ix < Math.min(N, Math.ceil(X + r)); ix++) {
          const u = ((ix + 0.5 - X) / r) * 0.5 + 0.5, v = ((iy + 0.5 - Y) / r) * 0.5 + 0.5; if (u < 0 || u >= 1 || v < 0 || v >= 1) continue; depo(ix, iy, cel[((v * 128) | 0) * 128 + ((u * 128) | 0)], p); } }
      bufs.push([R, G, B, A]); }
    // normaliza pela luz máxima (vale para todos os quadros) e grava em sRGB (a textura é decodificada para linear na GPU)
    let kMax = 1e-4; for (const [R, G, B, A] of bufs) for (let o = 0; o < NN; o++) { if (!A[o]) continue; const d = add ? 1 : A[o]; kMax = Math.max(kMax, R[o] / d, G[o] / d, B[o] / d); }
    if (!add) kMax = Math.max(1, kMax); const enc = v => { v = Math.min(1, Math.max(0, v / kMax)); return Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255); };
    const slot = this.livre++, img = this.g.createImageData(N, N), D = img.data;
    bufs.forEach(([R, G, B, A], fq) => { const id = slot * FOTO_Q + fq, ox = (id % FOTO_COLS) * N, oy = Math.floor(id / FOTO_COLS) * N;
      for (let o = 0; o < NN; o++) { const d = add ? 1 : (A[o] || 1), q = o * 4; D[q] = enc(R[o] / d); D[q + 1] = enc(G[o] / d); D[q + 2] = enc(B[o] / d); D[q + 3] = add ? 255 : Math.round(Math.min(1, A[o]) * 255); }
      this.g.putImageData(img, ox, oy); });
    this.tex.needsUpdate = true;
    return { slot, lado, cx, cy, add, k: kMax, T };
  }
}

export class FX {
  constructor(scene, lights) {
    this.scene = scene; this.lights = lights; this.add = new Quads(scene, 3000, true, 8); this.alpha = new Quads(scene, 1200, false, 6, true, true); this.weather = new Quads(scene, 6000, true, 3, false, 'chuva');
    this.fotos = new Fotos(); this.fotoAdd = new Quads(scene, 600, true, 8, false, false, this.fotos.tex, FOTO_COLS, FOTO_COLS); this.fotoAlpha = new Quads(scene, 600, false, 6, true, true, this.fotos.tex, FOTO_COLS, FOTO_COLS);
    this.modoFotos = false; this.soFotos = false; this.taxa = 1; this.chuvaK = 1;
    this.emitters = []; this.parts = []; this.wind = new THREE.Vector3(1.2, 0, 0.5); this.rain = 0; this.snow = 0; this.drops = []; this.flakes = []; this.t = 0; this.tmpLights = [];
  }
  /** emit(tipo | opções, { position:[x,y,z] | object, scale, rate, burst, color, duration, offset }) → emissor (com .stop()) */
  emit(type, o = {}) {
    const P = typeof type === 'string' ? EMITTERS[type] : type; if (!P) { console.warn('[Nexo] efeito desconhecido: ' + type + '. Disponíveis: ' + Object.keys(EMITTERS).join(', ')); return null; }
    const PP = { ...P, ...(o.override || {}) }; if (PP.colors) PP.colors = PP.colors.map(parseStop); if (!PP.colors) PP.colors = [[1, 1, 1, 1], [1, 1, 1, 0]]; if (!PP.life) PP.life = [0.6, 1.2]; if (!PP.size) PP.size = [0.1, 0];
    const e = { P: PP, pos: new THREE.Vector3(...(o.position || [0, 0, 0])), object: o.object || null, offset: new THREE.Vector3(...(o.offset || [0, 0, 0])), scale: o.scale ?? 1, rate: (o.rate ?? P.rate ?? 0), acc: 0, life: o.duration ?? (P.burst ? 0.05 : Infinity), owner: o.owner, alive: true, semCorte: !!(o.semCorte || o.alcance === false), tint: o.color ? color(o.color) : null };
    e.stop = () => { e.alive = false; if (e.light) this.lights.remove(e.light); };
    if (P.light && o.light !== false) e.light = this.lights.add({ ...P.light, position: e.pos.toArray(), intensity: P.light.intensity * (o.lightScale ?? e.scale), owner: o.owner }), e.lightLife = P.lightLife;
    if (P.burst && !this._longe(e, this._cam)) for (let i = 0; i < (o.burst ?? P.burst) * Math.max(0.3, e.scale); i++) this._spawn(e);
    this.emitters.push(e); return e;
  }
  burst(type, position, o = {}) { return this.emit(type, { ...o, position, duration: 0.01 }); }
  stopOwner(owner) { for (const e of this.emitters) if (e.owner === owner) e.stop(); }
  _spawn(e, at, dest) {
    const P = e.P, s = e.scale, sp = (P.spread ?? 0.2), j = P.jitter ?? 0, box = P.box, R = (P.radius ?? 0.5) * s, rnd = Math.random;
    const p = at ? at.clone() : e.pos.clone(); let v = new THREE.Vector3(...(P.vel || [0, 0, 0])).multiplyScalar(s > 1 ? Math.sqrt(s) : s), out = null;
    switch (P.shape) {
      case 'sphere': { out = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(); p.addScaledVector(out, R * (P.surface ? 1 : Math.cbrt(rnd()))); break; }
      case 'box': { const b = P.size3 || [R * 2, R * 2, R * 2]; p.add(new THREE.Vector3((rnd() - 0.5) * b[0], (rnd() - 0.5) * b[1], (rnd() - 0.5) * b[2])); break; }
      case 'ring': case 'disc': { const a = rnd() * TAU, r = P.shape === 'ring' ? R : R * Math.sqrt(rnd()); out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); p.addScaledVector(out, r); break; }
      case 'line': p.x += (rnd() - 0.5) * R * 2; break;
      case 'cone': { const ang = (P.angle ?? 25) * Math.PI / 180, a = rnd() * TAU, t = Math.acos(1 - rnd() * (1 - Math.cos(ang))), d = new THREE.Vector3(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)), base = v.clone().normalize(); if (base.lengthSq() < 1e-6) base.set(0, 1, 0); d.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), base)); v = d.multiplyScalar(v.length() || (P.speed ?? 2)); break; }
      default: if (box) p.add(new THREE.Vector3((rnd() - 0.5) * box[0], (rnd() - 0.5) * box[1] + (P.offsetY || 0), (rnd() - 0.5) * box[2]).multiplyScalar(s)); else p.add(new THREE.Vector3((rnd() - 0.5) * j, (rnd() - 0.5) * j * 0.3, (rnd() - 0.5) * j).multiplyScalar(s));
    }
    if (out && P.radial) v.addScaledVector(out, (P.speed ?? 2) * s);
    if (P.shape !== 'cone') v.add(new THREE.Vector3((rnd() - 0.5) * sp, (rnd() - 0.5) * sp * (P.burst ? 1 : 0.3), (rnd() - 0.5) * sp));
    if (P.burst && sp > 2 && !P.shape) { const d = new THREE.Vector3(rnd() - 0.5, rnd() * 0.8 - 0.1, rnd() - 0.5).normalize(); v.addScaledVector(d, sp * rnd()); }
    const life = lerp(P.life[0], P.life[1], rnd()), sz = P.size;
    (dest || this.parts).push({ e, p, v, life, age: 0, size: sz.length > 2 ? [sz[0] * s, sz[1] * s, sz[2] * s] : [sz[0] * s, sz[1] * s], rot: rnd() * TAU, rv: (rnd() - 0.5) * (P.rotate || 0) * 2, add: P.additive !== false, seed: rnd() * 100, sp: P.sprite !== undefined ? (typeof P.sprite === 'number' ? P.sprite : SPRITES[P.sprite] ?? 0) : 0, pc: P.pickColor ? P.colors[Math.floor(rnd() * P.colors.length)] : null });
  }
  /** emissor livre em uma chamada: fx.custom({ position, rate, burst, life, size:[a,b,c], colors:['#fff','#f80',[0.2,0.2,0.2,0]], sprite:'star',
   *  shape:'sphere'|'box'|'cone'|'ring'|'disc'|'line', radius, angle, radial, speed, vel, gravity, drag, wind, swirl, vortex, attract, turbulence, collide, sub:{ type, count } }) */
  custom(o = {}) { const { position, object, scale, duration, color: c, ...P } = o; return this.emit({ rate: 30, life: [0.6, 1.2], size: [0.1, 0], colors: [[1, 1, 1, 1], [1, 1, 1, 0]], ...P }, { position, object, scale, duration, color: c }); }
  /** rastro curto entre dois pontos (tiros, faíscas rápidas) */
  trail(a, b, w = 0.04, c = [3, 2.2, 1.2]) { (this.trails = this.trails || []).push({ a: a.clone(), b: b.clone(), w, c: parseStop(c), age: 0, life: 0.12 }); }
  setRain(v) { this.rain = clamp01(v); return this; }
  setSnow(v) { this.snow = clamp01(v); return this; }
  /** luz ambiente para as partículas que recebem luz: (céu × intensidade + sol/lua × intensidade × 0,35) relativo ao meio-dia */
  setLuz(env) { if (!LUZ || !env || !env.hemi || !env.sun) return; const h = env.hemi, s = env.sun, k = 1 / 2.37;
    const r = (h.color.r * h.intensity + s.color.r * s.intensity * 0.35) * k, g = (h.color.g * h.intensity + s.color.g * s.intensity * 0.35) * k, b = (h.color.b * h.intensity + s.color.b * s.intensity * 0.35) * k;
    const cl = v => Math.min(1.15, Math.max(0.05, v)); LUZ.value.setRGB(cl(r), cl(g), cl(b)); const ch = v => Math.min(1, Math.max(0.22, v)); LUZ_CHUVA.value.setRGB(ch(r * 1.6), ch(g * 1.6), ch(b * 1.6)); }
  /** emissor fora do alcance? (alcance definido pelo jogo pela qualidade; efeitos grandes — scale > 1 — valem de mais longe; e.semCorte nunca) */
  _longe(e, camera) { if (!camera || !this.alcance || e.semCorte) return false; const a = this.alcance * Math.max(1, e.scale); return e.pos.distanceToSquared(camera.position) > a * a; }
  update(dt, camera) {
    this._cam = camera; this.t += dt; const W = this.wind, t = this.t, fotosVis = [];
    for (const e of this.emitters) {
      if (e.object) { e.object.updateMatrixWorld(); e.pos.copy(e.offset).applyMatrix4(e.object.matrixWorld); }
      if (e.light) { e.light.position.copy(e.pos); if (e.lightLife !== undefined) { e.lightLife -= dt; e.light.intensity *= 0.9; if (e.lightLife <= 0) { this.lights.remove(e.light); e.light = null; } } }
      if (!e.alive) continue; e.life -= dt; if (e.life <= 0 && !e.P.burst) { e.stop(); continue; } if (e.P.burst && e.life <= 0) { e.alive = false; continue; }
      // fotos à distância: faixa de transição 60–85% do alcance (taxa real cai, foto aparece); além disso só a foto (até 3× o alcance)
      let taxaK = this.taxa;
      if (e.rate > 0 && this.modoFotos && !e.semCorte && camera && this.alcance) { const A = this.alcance * Math.max(1, e.scale), d = e.pos.distanceTo(camera.position);
        const f = this.soFotos ? 1 : clamp01((d - A * 0.6) / (A * 0.25)); e._fotoF = 0;
        if (f > 0 && d < A * 3) { const ft = this.fotos.pegar(e); if (ft) { e._fotoF = f; e._foto = ft; fotosVis.push(e); taxaK *= 1 - f; } else if (d > A) { e.acc = 0; continue; } }
        else if (d >= A * 3) { e.acc = 0; continue; } }
      // longe da câmera (além de this.alcance × escala do efeito) o emissor não gera partículas novas: as que já existem terminam a vida
      else if (e.rate > 0 && this._longe(e, camera)) { e.acc = 0; continue; }
      if (e.rate > 0 && taxaK > 0.001) { e.acc += dt * e.rate * taxaK * Math.max(0.3, e.scale); while (e.acc >= 1) { e.acc -= 1; this._spawn(e); if (e.P.child && Math.random() < (e.P.childRate || 0)) this._childSpawn(e); } }
    }
    this.emitters = this.emitters.filter(e => e.alive || e.light);
    this.add.begin(camera); this.alpha.begin(camera);
    const keep = [], G = this.ground, subs = [];
    for (const q of this.parts) {
      q.age += dt; const P = q.e.P; if (q.age >= q.life) { if (P.sub && subs.length < 200) subs.push(q); continue; } keep.push(q); const k = q.age / q.life;
      passo(q, P, dt, t, W, G);
      const [r, g, b, a, sz] = corTam(q, P, k), Q = q.add ? this.add : this.alpha;
      if (P.streak) Q.seg(q.p.x, q.p.y, q.p.z, q.p.x - q.v.x * P.streak, q.p.y - q.v.y * P.streak, q.p.z - q.v.z * P.streak, sz, r, g, b, a, q.sp); else Q.put(q.p.x, q.p.y, q.p.z, sz, sz, r, g, b, a, q.rot, q.sp);
    }
    for (const q of subs) { const sub = q.e.P.sub, S = typeof sub.type === 'string' ? EMITTERS[sub.type] : sub.type; if (!S) continue; const fake = { P: { ...S, colors: (S.colors || [[1, 1, 1, 1], [1, 1, 1, 0]]).map(parseStop) }, pos: q.p.clone(), scale: q.e.scale, owner: q.e.owner }; for (let i = 0; i < (sub.count ?? 6); i++) this._spawn(fake, q.p); }
    if (this.trails) { for (const tr of this.trails) { tr.age += dt; const f = 1 - tr.age / tr.life; if (f <= 0) continue; this.add.seg(tr.a.x, tr.a.y, tr.a.z, tr.b.x, tr.b.y, tr.b.z, tr.w, tr.c[0], tr.c[1], tr.c[2], (tr.c[3] ?? 1) * f, 0); } this.trails = this.trails.filter(tr => tr.age < tr.life); }
    this.parts = keep; this.add.end(); this.alpha.end();
    this.fotos.gerar(this);
    this.fotoAdd.begin(camera); this.fotoAlpha.begin(camera);
    for (const e of fotosVis) { const F = e._foto, Q = F.add ? this.fotoAdd : this.fotoAlpha, a = e._fotoF, s = F.lado / 2, ft = (t / F.T) * FOTO_Q + (e._fs ?? (e._fs = Math.random() * FOTO_Q)), i0 = Math.floor(ft) % FOTO_Q, i1 = (i0 + 1) % FOTO_Q, u = ft - Math.floor(ft), K = F.k;
      Q.put(e.pos.x + F.cx, e.pos.y + F.cy, e.pos.z, s, s, K, K, K, a * (1 - u), 0, F.slot * FOTO_Q + i0); Q.put(e.pos.x + F.cx, e.pos.y + F.cy, e.pos.z, s, s, K, K, K, a * u, 0, F.slot * FOTO_Q + i1); }
    this.fotoAdd.end(); this.fotoAlpha.end();
    this._weather(dt, camera);
  }
  _childSpawn(e) { const c = EMITTERS[e.P.child]; if (!c) return; const fake = { P: { ...c, colors: c.colors.map(parseStop) }, pos: e.pos.clone().add(new THREE.Vector3(0, 0.4 * e.scale, 0)), scale: e.scale, owner: e.owner }; this._spawn(fake); }
  _weather(dt, camera) {
    const Q = this.weather; Q.begin(camera); const cp = camera.position; if (this.submerso) { Q.end(); return; } // debaixo d'água não chove
    const W = this.waters || [], naAgua = (x, y, z) => { for (const w of W) if (y < w.level && x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1) return true; return false; };
    const nRain = Math.round(this.rain * 4000 * (this.chuvaK ?? 1)), nSnow = Math.round(this.snow * 3000 * (this.chuvaK ?? 1));
    while (this.drops.length < nRain) this.drops.push(this._drop(cp, true)); this.drops.length = Math.min(this.drops.length, nRain);
    for (const d of this.drops) { d.y -= 14 * dt; d.x += this.wind.x * dt; d.z += this.wind.z * dt; if (d.y < cp.y - 6 || Math.abs(d.x - cp.x) > 18 || Math.abs(d.z - cp.z) > 18) Object.assign(d, this._drop(cp, false));
      if ((this.ground && d.y < this.ground(d.x, d.z)) || (W.length && naAgua(d.x, d.y, d.z))) Object.assign(d, this._drop(cp, false)); // a gota morre na superfície da água
      Q.seg(d.x, d.y, d.z, d.x - this.wind.x * 0.03, d.y + 0.45, d.z - this.wind.z * 0.03, 0.006, 0.55, 0.6, 0.7, 0.35); }
    while (this.flakes.length < nSnow) this.flakes.push(this._drop(cp, true)); this.flakes.length = Math.min(this.flakes.length, nSnow);
    for (const d of this.flakes) { d.y -= 1.1 * dt; d.x += (this.wind.x * 0.4 + Math.sin(this.t + d.s) * 0.4) * dt; d.z += (this.wind.z * 0.4 + Math.cos(this.t * 0.8 + d.s) * 0.4) * dt; if (d.y < cp.y - 6 || Math.abs(d.x - cp.x) > 18 || Math.abs(d.z - cp.z) > 18) Object.assign(d, this._drop(cp, false)); Q.put(d.x, d.y, d.z, 0.03, 0.03, 0.9, 0.92, 1, 0.8); }
    Q.end();
  }
  _drop(cp, any) { return { x: cp.x + (Math.random() - 0.5) * 36, y: any ? cp.y + Math.random() * 14 - 4 : cp.y + 10 + Math.random() * 4, z: cp.z + (Math.random() - 0.5) * 36, s: Math.random() * 100 }; }
  clear() { for (const e of this.emitters) e.stop(); this.emitters = []; this.parts = []; }
}
