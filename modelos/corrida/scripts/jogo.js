import { F, G, THREE } from '../nexo/nexo.js';

/** uma volta contra o relógio: checkpoints na ordem, o último é a chegada */
export default function montar(g) {
  const TEMPO = 60, LARGURA = 12, N = 6;
  const pista = g.pista({ largura: LARGURA, fechada: true, zebra: true, pontos: [[0, 62], [45, 58], [78, 35], [70, 0], [35, -12], [30, -45], [0, -70], [-40, -62], [-55, -30], [-30, 0], [-60, 25], [-40, 58]] });   // [x, z]
  let resta = TEMPO, proximo = 0, correndo = false, fim = false, vel = 0;

  // ---- árvores fora da pista: evita = retângulos [x0, z0, x1, z1]
  const evita = Array.from({ length: 60 }, (_, i) => { const c = pista.em(i / 60); return [c.x - 13, c.z - 13, c.x + 13, c.z + 13]; });
  g.spawn({ id: 'arvores', type: 'scatter', params: { prefab: ['tree', 'pine', 'bush'], count: 40, area: [-108, -108, 108, 108], avoid: evita, scale: [0.9, 1.4], seed: 9 } });

  // ---- pórticos
  const cps = Array.from({ length: N }, (_, i) => pista.em((i + 1) / N)), M = LARGURA / 2;
  cps.forEach((c, i) => {
    const fimDaVolta = i === N - 1;
    F.join(F.cube(0.4, 6, 0.4).move(-M - 1.2, 3, 0), F.cube(0.4, 6, 0.4).move(M + 1.2, 3, 0), F.cube(LARGURA + 2.8, 1.5, 0.3).move(0, 5.6, 0))
      .mat('paint', { color: fimDaVolta ? '#c8372a' : '#2a5f9e' }).at(c.x, 0, c.z).face(c.ry).spawn({ name: 'portico' + (i + 1), collider: 'none' });
    F.text(fimDaVolta ? 'CHEGADA' : String(i + 1), { size: 0.9, depth: 0.12 }).center().rot(0, 180, 0).move(0, 5.6, -0.25).mat('paint', { color: '#f4efe2' }).at(c.x, 0, c.z).face(c.ry).spawn({ collider: 'none', tags: ['flutuante'] });   // tag: o robô não acusa objeto no ar
  });
  const seta = F.cone(0.9, 1.8).rot(180, 0, 0).glow('#ffc23a', 3).at(cps[0].x, 8.5, cps[0].z).spawn({ name: 'seta', collider: 'none', tags: ['flutuante'] });

  // ---- carro na largada: a frente do veículo é +Z, por isso .face(ry)
  const L = pista.em(0.012), carro = G.car({ style: 'sport', color: '#c22', rims: 'sport' }).at(L.x, 0.05, L.z).face(L.ry).spawn({ name: 'Carro', scripts: ['Vehicle'] });
  const antes = new THREE.Vector3(L.x, 0, L.z), largada = antes.clone();
  g.on('play', () => { carro.drive(); g.objective('Passe pelo checkpoint 1'); });                       // já começa dirigindo
  g.key('KeyR', () => { if (fim) return; const c = proximo ? cps[proximo - 1] : L; const v = carro.getScript('Vehicle'); if (v) v.speed = 0; carro.setPosition(c.x, 0.05, c.z); carro.setRotation(0, c.ry, 0); antes.set(c.x, 0, c.z); });   // volta à pista

  function passou() {
    proximo++; g.audio.play('ding');
    if (proximo >= N) { fim = true; g.fx.burst('fireworks', [carro.object.position.x, 10, carro.object.position.z], { scale: 1.5 }); g.after(2, () => g.win({ title: 'Chegou a tempo!', text: `Volta em ${(TEMPO - resta).toFixed(1)} s.` })); return; }
    g.toast(`Checkpoint ${proximo} de ${N}`, 1.2); g.objective(proximo === N - 1 ? 'Vá até a chegada' : `Passe pelo checkpoint ${proximo + 1}`); seta.object.position.set(cps[proximo].x, 8.5, cps[proximo].z);
  }
  g.on('update', ({ dt }) => {
    if (g.state !== 'playing' || fim || !(dt > 0)) return;
    const p = carro.object.position; vel += (Math.hypot(p.x - antes.x, p.z - antes.z) / dt - vel) * Math.min(1, dt * 6); antes.copy(p); seta.object.rotation.y += dt * 2;
    if (!correndo && Math.hypot(p.x - largada.x, p.z - largada.z) > 1) correndo = true; if (correndo) resta -= dt;   // o relógio começa quando o carro anda
    const c = cps[proximo]; if (Math.hypot(p.x - c.x, p.z - c.z) < M + 2) passou();
    if (g.frame % 6 === 0) g.ui.panel({ id: 'corrida', side: 'left', title: 'Corrida', icon: 'flag', html: `Tempo <b>${Math.max(0, resta).toFixed(1)} s</b><br>Checkpoint <b>${proximo}/${N}</b><br>Velocidade <b>${Math.round(vel * 3.6)} km/h</b>` });
    if (resta <= 0 && !fim) { fim = true; g.lose({ title: 'Acabou o tempo', text: `Você passou por ${proximo} de ${N} checkpoints.` }); }
  });
}
