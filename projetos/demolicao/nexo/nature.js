/*! Nexo · natureza: grama densa com vento na GPU, flores, LOD por distância e interação com o jogador.
 *  game.grass({ size:[80,80] | area:[x0,z0,x1,z1], center:[0,0], density:18 (lâminas/m²), height:[0.25,0.55], width:0.035,
 *               colors:['#2f5a1c','#8fbf4a'], dry:0.2, wind:1, flowers:0.02, flowerColors:[...], avoid:true (não nasce dentro de colisores),
 *               mask:(x,z)=>0..1, distance:45, nearDistance:16 (LOD cheio até aqui; longe = metade das lâminas), bend:true }) */
import { THREE, TSL, color } from './core.js';
import { noise3 } from './forge.js';

const rnd = (s) => { let x = s | 0 || 1; return () => ((x = (x * 16807) % 2147483647) / 2147483647); };

/** acumulador de malha de um bloco de grama (lâminas + flores) */
function malha() {
  const P = [], C = [], U = [], N = [], I = []; let v = 0;
  const blade = (x, y, z, hh, w, rot, bend, col, tip) => { const s = Math.sin(rot), c = Math.cos(rot), bx = Math.sin(rot + 1.2) * bend, bz = Math.cos(rot + 1.2) * bend, seg = 3;
    for (let i = 0; i <= seg; i++) { const t = i / seg, ww = w * (1 - t * 0.92), yy = y + hh * t, ox = bx * t * t, oz = bz * t * t, cc = col.clone().lerp(tip, t);
      if (i < seg) { P.push(x - c * ww + ox, yy, z + s * ww + oz, x + c * ww + ox, yy, z - s * ww + oz); C.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b); U.push(0, t, 1, t); N.push(s * 0.15, 1, c * 0.15, -s * 0.15, 1, -c * 0.15); }
      else { P.push(x + ox, yy, z + oz); C.push(cc.r, cc.g, cc.b); U.push(0.5, 1); N.push(0, 1, 0); } }
    for (let i = 0; i < seg - 1; i++) { const a = v + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } I.push(v + (seg - 1) * 2, v + (seg - 1) * 2 + 1, v + seg * 2); v += seg * 2 + 1; };
  const quad = (x, y, z, s, col) => { for (const r of [0, Math.PI / 2]) { const cs = Math.cos(r) * s, sn = Math.sin(r) * s; P.push(x - cs, y - s, z + sn, x + cs, y - s, z - sn, x + cs, y + s, z - sn, x - cs, y + s, z + sn); for (let i = 0; i < 4; i++) { C.push(col.r, col.g, col.b); N.push(0, 1, 0); } U.push(0, 0.9, 1, 0.9, 1, 1, 0, 1); I.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; } };
  /** fecha o verso (mesma normal, sem lado escuro) e devolve BufferGeometry, ou null se vazio */
  const build = () => { if (!v) return null; const n0 = I.length; for (let t = 0; t < n0; t += 3) I.push(I[t], I[t + 2], I[t + 1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.computeBoundingSphere(); g.boundingSphere.radius += 0.6; return g; };
  return { blade, quad, build };
}

export class Grass {
  constructor(game, o = {}) {
    this.game = game; this.o = o; const ph = game.physics;
    const [cx, cz] = o.center || [0, 0], [W, D] = o.size || [60, 60], A = o.area || [cx - W / 2, cz - D / 2, cx + W / 2, cz + D / 2];
    const q = game.quality || {}, fq = q.grass ?? 1, dens = (o.density ?? 18) * fq, H = o.height || [0.25, 0.55], bw = (o.width ?? 0.05) * (fq < 1 ? Math.min(1.6, 1 / Math.sqrt(fq)) : 1), CH = o.chunk ?? (fq < 1 ? 16 : 8); // celular: menos lâminas, mais largas (mesma cobertura)
    const c0 = color(o.colors?.[0] ?? '#2c5418'), c1 = color(o.colors?.[1] ?? '#93c04c'), cd = color(o.dryColor ?? '#b8a65a'), dry = o.dry ?? 0.2;
    const FC = (o.flowerColors || ['#ffffff', '#ffd23a', '#e8508a', '#9a7cff', '#ff7a3a']).map(c => color(c));
    // material com vento + jogador amassando
    const { positionLocal, uv, time, vec3, vec2, float, sin, max, uniform, length } = TSL;
    this.uWind = uniform(new THREE.Vector3(1, 0, 0.4)); this.uStr = uniform(o.wind ?? 1); this.uPlayer = uniform(new THREE.Vector3(1e5, 0, 1e5));
    const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, side: THREE.FrontSide, roughness: 0.85, metalness: 0 });
    const h = uv().y, k = h.mul(h), p = positionLocal, ph1 = p.x.mul(0.31).add(p.z.mul(0.23));
    const sway = sin(time.mul(1.7).add(ph1)).mul(0.55).add(sin(time.mul(3.3).add(ph1.mul(2.7))).mul(0.18)).add(0.45).mul(this.uStr).mul(0.22);
    const dxz = vec2(p.x.sub(this.uPlayer.x), p.z.sub(this.uPlayer.z)), dist = length(dxz).add(0.0001), push = max(float(0), float(1).sub(dist.div(0.9))).mul(o.bend === false ? 0 : 0.45);
    const off = vec3(this.uWind.x.mul(sway).add(dxz.x.div(dist).mul(push)), push.mul(-0.35).add(sway.mul(sway).mul(-0.15)), this.uWind.z.mul(sway).add(dxz.y.div(dist).mul(push))).mul(k);
    m.positionNode = p.add(off);
    this.material = m; this.chunks = [];
    const R = rnd(o.seed ?? 7);
    for (let x0 = A[0]; x0 < A[2]; x0 += CH) for (let z0 = A[1]; z0 < A[3]; z0 += CH) {
      const x1 = Math.min(A[2], x0 + CH), z1 = Math.min(A[3], z0 + CH), n = Math.round((x1 - x0) * (z1 - z0) * dens);
      const perto = malha(), longe = malha();
      for (let i = 0; i < n; i++) {
        const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0);
        if (o.mask && R() > o.mask(x, z)) continue;
        const y = ph.groundAt(x, z) ?? (o.y ?? 0);
        if (o.avoid !== false) { const pt = new THREE.Vector3(x, y + 0.15, z); let blocked = false; for (const c of ph.query(new THREE.Box3(pt, pt))) if (!c.trigger && (c.obb ? c.obb.contains(pt, 0.05) : c.sphere.c.distanceTo(pt) < c.sphere.r)) { blocked = true; break; } if (blocked) continue; }
        const nz = noise3(x * 0.08, 0, z * 0.08), hh = (H[0] + (H[1] - H[0]) * R()) * (0.75 + 0.5 * (nz * 0.5 + 0.5));
        const base = c0.clone().lerp(cd, Math.max(0, nz * 0.5 + 0.5 - (1 - dry)) * 2 * (dry > 0 ? 1 : 0)).multiplyScalar(0.8 + 0.3 * R()), tip = c1.clone().lerp(cd, dry * R()).multiplyScalar(0.85 + 0.3 * R());
        const w = bw * (0.7 + R() * 0.6), rot = R() * Math.PI * 2, bend = 0.05 + R() * 0.12;
        perto.blade(x, y, z, hh, w, rot, bend, base, tip);
        // LOD distante: metade das lâminas (mesma altura, cor e largura) — 50% menos triângulos a partir de nearDistance
        if ((i & 1) === 0) longe.blade(x, y, z, hh, w, rot, bend, base, tip);
        if (o.flowers && R() < o.flowers) { const fc = FC[Math.floor(R() * FC.length)], qs = 0.03 + R() * 0.03, qc = fc.clone().multiplyScalar(1.2);
          perto.quad(x, y + hh * 0.9, z, qs, qc); if ((i & 1) === 0) longe.quad(x, y + hh * 0.9, z, qs, qc); }
      }
      const gPerto = perto.build(); if (!gPerto) continue;
      const mesh = new THREE.Mesh(gPerto, m); mesh.receiveShadow = true; mesh.castShadow = false; mesh.name = 'grama'; mesh.userData.noCollide = true; mesh.userData.helper = false; game.scene.add(mesh);
      let gLonge = longe.build(), far = null;
      if (gLonge) { far = new THREE.Mesh(gLonge, m); far.receiveShadow = true; far.castShadow = false; far.name = 'grama-lod'; far.userData.noCollide = true; far.userData.helper = false; far.visible = false; game.scene.add(far); }
      this.chunks.push({ mesh, far, c: new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2) });
    }
    this.distance = (o.distance ?? 45) * (fq < 1 ? 0.7 : 1);
    this.nearDistance = Math.min(this.distance, o.nearDistance ?? 16);
  }
  update() {
    const g = this.game, cam = g.camera.position, W = g.fx ? g.fx.wind : null; if (W) this.uWind.value.copy(W).normalize();
    if (g.player && g.player.position) this.uPlayer.value.copy(g.player.position);
    const d2 = this.distance * this.distance, n2 = this.nearDistance * this.nearDistance;
    for (const c of this.chunks) { const dx = c.c.x - cam.x, dz = c.c.z - cam.z, dd = dx * dx + dz * dz; const perto = dd < n2; c.mesh.visible = perto; if (c.far) c.far.visible = !perto && dd < d2; }
  }
  setWind(k) { this.uStr.value = k; return this; }
  destroy() { for (const c of this.chunks) { for (const mm of [c.mesh, c.far]) if (mm) { this.game.scene.remove(mm); mm.geometry.dispose(); } } this.game.grasses = this.game.grasses.filter(x => x !== this); }
}
