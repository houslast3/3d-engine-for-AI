/*! Nexo · PISTA com curvas: estrada contínua que passa pelos pontos dados, com linhas e zebra. Para corrida, trilha, rio de lava, passarela.
 *    const pista = game.pista({ pontos: [[0, 60], [45, 58], [70, 0], [0, -70], [-60, 20]], largura: 12, fechada: true, material: 'asphalt', linhas: true, zebra: true, y: 0.05 })
 *    pista.em(t) → { x, z, dx, dz, ry }   ponto do eixo em t (0 a 1), direção e graus para .face(ry)   ·   pista.comprimento (m)   ·   pista.perto(x, z) → { t, dist } distância até o eixo
 *  O chão embaixo precisa ser plano (terrain com flat). */
import { THREE } from './core.js';
import { material } from './materials.js';
export function installPista(game) {
  game.pista = ({ pontos, largura = 10, fechada = false, material: mat = 'asphalt', linhas = true, zebra = false, y = 0.05 } = {}) => {
    if (!pontos || pontos.length < 2) throw new Error('game.pista precisa de pontos: [[x, z], [x, z], …]');
    const curva = new THREE.CatmullRomCurve3(pontos.map(([x, z]) => new THREE.Vector3(x, 0, z)), fechada, 'catmullrom', 0.5), comprimento = curva.getLength(), S = Math.max(24, Math.ceil(comprimento / 1.8)), M = largura / 2; curva.arcLengthDivisions = S * 4; curva.updateArcLengths();
    const em = t => { const u = fechada ? ((t % 1) + 1) % 1 : Math.min(1, Math.max(0, t)), p = curva.getPointAt(u), d = curva.getTangentAt(u); return { x: p.x, z: p.z, dx: d.x, dz: d.z, ry: Math.atan2(d.x, d.z) * 180 / Math.PI }; }, eixo = Array.from({ length: S + 1 }, (_, i) => em(i / S));
    const faixa = (a, b, h, m) => { const pos = [], uv = [], idx = []; eixo.forEach((c, i) => { const nx = -c.dz, nz = c.dx, v = i / S * comprimento / 4; pos.push(c.x + nx * b, h, c.z + nz * b, c.x + nx * a, h, c.z + nz * a); uv.push(b / 4, v, a / 4, v); if (i < S) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 2, k + 3, k + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return game.add.mesh(g, m, { collider: 'none' }); };
    const partes = [faixa(-M, M, y, material(mat))]; if (linhas) { const b = material('paint', { color: '#f1efe8' }); partes.push(faixa(M - 0.5, M - 0.3, y + 0.03, b), faixa(-M + 0.3, -M + 0.5, y + 0.03, b)); } if (zebra) { const v = material('paint', { color: '#b8281c' }); partes.push(faixa(M, M + 0.6, y + 0.02, v), faixa(-M - 0.6, -M, y + 0.02, v)); }
    return { em, comprimento, largura, partes, perto(x, z) { let t = 0, dist = 1e9; eixo.forEach((c, i) => { const d = Math.hypot(c.x - x, c.z - z); if (d < dist) { dist = d; t = i / S; } }); return { t, dist }; } };
  };
}
