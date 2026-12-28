/*! Nexo · núcleo: RNG com semente, ruído, matemática, eventos, avisos. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
export { THREE, TSL };

export const VERSION = '1.0.0';
export const PI = Math.PI, TAU = Math.PI * 2, DEG = Math.PI / 180;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => (v - a) / (b - a);
export const remap = (v, a, b, c, d) => c + (d - c) * ((v - a) / (b - a));
export const smoothstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const deg = d => (d || 0) * DEG;
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const wrapAngle = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
export const dampAngle = (a, b, lambda, dt) => a + wrapAngle(b - a) * (1 - Math.exp(-lambda * dt));

// ---------- RNG determinístico ----------
export function mulberry32(a) {
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
/** Gerador com semente. rng.range(a,b), rng.int(a,b), rng.pick(arr), rng.chance(p), rng.sign(), rng.gauss() */
export function rng(seed = 1) {
  const f = mulberry32(typeof seed === 'string' ? hashStr(seed) : seed | 0);
  const r = () => f();
  r.range = (a = 0, b = 1) => a + (b - a) * f();
  r.int = (a, b) => Math.floor(a + (b - a + 1) * f());
  r.pick = arr => arr[Math.floor(f() * arr.length)];
  r.chance = p => f() < p;
  r.sign = () => f() < 0.5 ? -1 : 1;
  r.gauss = () => { let u = 0, v = 0; while (!u) u = f(); while (!v) v = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
  r.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  r.color = (hex, amt = 0.08, hue = 0.01) => varyColor(hex, amt, hue, r);
  return r;
}
export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export let R = rng(20241);
export function reseed(s) { R = rng(s); return R; }

// ---------- ruído (em ruido.js, sem three.js, para rodar também nos workers) ----------
import { vnoise, fbm } from './ruido.js';
export { hash2i, hash3i, vnoise, pnoise, fbm, ridged, worley } from './ruido.js';
export const wnoise = (x, y, s = 0) => vnoise(x + 4096, y + 4096, 65536, 65536, s);
export const wfbm = (x, y, oct = 4, s = 0) => fbm(x + 4096, y + 4096, 65536, 65536, oct, s);

// ---------- cor ----------
const _colCache = new Map();
export function color(c) {
  if (c && c.isColor) return c;
  if (Array.isArray(c)) return new THREE.Color(c[0], c[1], c[2]);
  let k = _colCache.get(c); if (!k) { k = new THREE.Color(c === undefined || c === null ? 0xffffff : c); _colCache.set(c, k); } return k;
}
export function varyColor(c, amt = 0.08, hue = 0.01, r = Math.random) {
  const k = new THREE.Color(color(c)), h = {}; k.getHSL(h);
  k.setHSL((h.h + (r() * 2 - 1) * hue + 1) % 1, clamp01(h.s * (1 + (r() * 2 - 1) * amt)), clamp01(h.l * (1 + (r() * 2 - 1) * amt))); return k;
}
export const hexToRgb = hex => { const c = color(hex); return [c.r, c.g, c.b]; };

// ---------- eventos ----------
export class Emitter {
  constructor() { this._h = {}; }
  on(evt, fn) { (this._h[evt] = this._h[evt] || []).push(fn); return this; }
  once(evt, fn) { const w = d => { this.off(evt, w); fn.call(this, d); }; return this.on(evt, w); }
  off(evt, fn) { if (!fn) delete this._h[evt]; else this._h[evt] = (this._h[evt] || []).filter(f => f !== fn); return this; }
  emit(evt, data) { const l = this._h[evt]; if (!l) return; for (const fn of l.slice()) { try { fn.call(this, data); } catch (e) { console.error(`[Nexo] erro no evento "${evt}":`, e); } } }
}

// ---------- avisos (uma vez cada) ----------
const _warned = new Set();
export const WARNINGS = [];
export function warn(msg) { if (_warned.has(msg)) return; _warned.add(msg); WARNINGS.push(msg); console.warn('[Nexo] ' + msg); }
export function fail(msg, hint) { const e = new Error('[Nexo] ' + msg + (hint ? '\n→ ' + hint : '')); throw e; }

// ---------- easing ----------
export const ease = {
  linear: t => t,
  inQuad: t => t * t, outQuad: t => t * (2 - t), inOutQuad: t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
  inCubic: t => t * t * t, outCubic: t => (--t) * t * t + 1, inOutCubic: t => t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
  outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  outElastic: t => t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1,
  outBounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
  sine: t => 0.5 - 0.5 * Math.cos(t * PI),
};

// ---------- vetores utilitários ----------
export const v3 = (x = 0, y = 0, z = 0) => Array.isArray(x) ? new THREE.Vector3(x[0] || 0, x[1] || 0, x[2] || 0) : (x && x.isVector3 ? x.clone() : new THREE.Vector3(x, y, z));
export const toArr = v => v && v.isVector3 ? [v.x, v.y, v.z] : v;
/** Euler em graus [x,y,z] → THREE.Euler (ordem YXZ: guinada, arfagem, rolagem) */
export const eulerDeg = r => new THREE.Euler(deg(r[0] || 0), deg(r[1] || 0), deg(r[2] || 0), 'YXZ');
export const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
export function deepMerge(a, b) {
  const out = { ...a };
  for (const k of Object.keys(b || {})) out[k] = isObj(a && a[k]) && isObj(b[k]) ? deepMerge(a[k], b[k]) : b[k];
  return out;
}
let _uid = 0;
export const uid = (p = 'o') => p + (++_uid).toString(36) + Math.floor(Math.random() * 1296).toString(36);
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));

/** Detalhe de geometria procedural (1 = completo). Em celular fraco (qualidade 0) o motor usa 0.5: círculos com metade dos lados —
 *  de 3 a 4x menos triângulos, quase invisível na tela pequena. `segs(n)` nunca desce abaixo de 6 (nem de n, se n já for menor). */
export const DETAIL = { geo: 1 };
export const segs = (n, min = 6) => n <= min ? n : Math.max(min, Math.round(n * DETAIL.geo));
