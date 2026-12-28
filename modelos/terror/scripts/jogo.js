import { F, registrarSom } from '../nexo/nexo.js';

const SUSTOS = ['door-creak', 'hinge-creak', 'metal-chain', 'wood-thud', 'door-knock', 'drip'];

export default function montar(g) {
  sons();                                                                          // os sons próprios ficam no fim do arquivo
  g.audio.preload(['rosnado', 'coracao', 'susto', 'door-slam', 'metal-click', 'hum', 'thunder', 'thunder-far', 'hurt', ...SUSTOS]);
  const J = () => g.player.position, tem = n => g.inventory.has(n);
  let energia = false, viuMedico = false, bate = 0, ronco = 3, sustoPorta = false;

  // ---- prédio sem luz: apaga as lâmpadas da engine; duas do corredor ficam falhando
  const lampadas = [];
  g.find('hospital').object.traverse(o => { if (o.isPointLight) lampadas.push(o); });
  const corredor = lampadas.filter(l => l.position.z > 6 && l.position.z < 9);
  for (const l of lampadas) { l.userData.cheia = l.intensity; l.intensity = 0; }

  // ---- portas das pontas do corredor vêm da cena: "portas": { "leste": { "key": … }, "oeste": false }. No lugar da oeste, uma barricada
  const tabua = (y, giro) => F.cube(0.05, 0.24, 1.7).rot(giro, 0, 0).move(0.2, y, 7.5);
  F.join(F.cube(0.12, 2.3, 1.7).move(0.05, 1.15, 7.5), tabua(0.6, 6), tabua(1.15, -9), tabua(1.75, 4)).mat('planks', { color: '#4b3a2a' }).spawn({ name: 'barricada' });

  const porta = g.find('porta-leste').getScript('Door'); porta.params.label = 'Abrir a saída';

  F.text('SAÍDA', { size: 0.2, depth: 0.02 }).center('xyz').rot(0, -90, 0).glow('#35ff6a', 1.6).at(27.82, 2.5, 7.5).spawn({ name: 'placa-saida', collider: 'none', tags: ['flutuante'] });

  // ---- quadro de força ao lado da saída
  const luzQuadro = F.sphere(0.035).glow('#ff2a1a', 5).at(26.35, 1.75, 6.22).spawn({ name: 'led-quadro', collider: 'none', tags: ['flutuante'] });
  // o texto no canto vem da missão; as etapas são s1, s2, s3, s4 na ordem da cena
  function objetivo(leu) {
    const n = +tem('Fusível A') + +tem('Fusível B');
    if (leu === true || n) g.quests.complete('fuga', 's1');
    if (n === 2) g.quests.complete('fuga', 's2');
    if (tem('Cartão de acesso')) g.quests.complete('fuga', 's3');
    const etapa = g.quests.current()?.step; if (!etapa) return;
    if (etapa.id === 's2') etapa.text = `Ache os fusíveis (${n} de 2): depósito e emergência`;
    if (etapa.id === 's3') etapa.text = 'Ache o cartão de acesso na diretoria';
    if (etapa.id === 's4') etapa.text = energia ? 'A força voltou. Abra a saída no fim do corredor' : 'Encaixe os fusíveis no quadro, ao lado da saída';
  }
  function religar() {
    if (energia) return true;
    if (!tem('Fusível A') || !tem('Fusível B')) { g.audio.play('metal-click', { volume: 0.6 }); g.toast('O quadro está sem fusíveis. São 2: um no depósito, outro na emergência.'); return false; }
    energia = true; luzQuadro.destroy(); F.sphere(0.035).glow('#35ff6a', 5).at(26.35, 1.75, 6.22).spawn({ name: 'led-quadro', collider: 'none', tags: ['flutuante'] });
    g.som3d('metal-hit', [26.2, 1.4, 6.3]); g.som3d('hum', [26.2, 1.4, 6.3], { loop: true, radius: 9, volume: 0.35 }); g.fx.burst('sparks', [26.2, 1.5, 6.3]);
    g.toast('A força voltou. Ele também ouviu.'); g.after(0.7, () => g.som3d('rosnado', g.find('medico')?.object.position ?? [20, 1, 7.5], { volume: 0.9 }));
    objetivo(); return true;
  }
  g.on('quadro', religar);
  // a fechadura eletrônica só funciona com o quadro religado (se já tiver os fusíveis, usar a porta também encaixa)
  const abrir = porta.onInteract?.bind(porta);
  if (abrir) porta.onInteract = (...a) => { if (religar()) return abrir(...a); };

  g.on('read', () => objetivo(true)); g.on('pickup', () => g.after(0.05, objetivo)); g.on('win', () => g.quests.complete('fuga', 's4'));
  g.on('damage', () => { g.cam.flash('#7a0000', 0.35, 0.35); g.shake(0.35); });

  // ---- luzes, inimigo e sustos
  g.on('update', ({ dt, time }) => {
    for (let i = 0; i < corredor.length; i++) {
      const l = corredor[i], pisca = Math.sin(time * 23 + i * 5) * Math.sin(time * 7.3 + i * 2) > (i === 1 ? 0.1 : 0.35);
      l.intensity = energia ? l.userData.cheia * (pisca ? 0.35 : 0.6) : pisca && i !== 0 ? l.userData.cheia * 0.3 : 0;
    }
    const m = g.find('medico'); if (!m) return;
    const d = m.object.position.distanceTo(J());
    if (!viuMedico && d < 7) { viuMedico = true; g.audio.play('susto', { volume: 0.7 }); g.shake(0.3); }
    ronco -= dt; if (ronco < 0) { ronco = 5 + Math.random() * 5; m.som3d('rosnado', { radius: 18, volume: 0.8 }); }
    bate -= dt; if (d < 9 && bate < 0) { bate = 0.45 + d * 0.07; g.audio.play('coracao', { volume: 0.75 - d * 0.05 }); }
    if (!sustoPorta && J().x > 9 && J().z > 6 && J().z < 9) { sustoPorta = true; g.som3d('door-slam', [2, 1, 7.5], { volume: 0.9 }); g.shake(0.2); }
  });
  g.every(13, () => { const a = Math.random() * 6.28, p = J(); g.som3d(SUSTOS[Math.floor(Math.random() * SUSTOS.length)], [p.x + Math.cos(a) * 8, 1.5, p.z + Math.sin(a) * 8], { volume: 0.5, reverb: 0.45 }); });
  g.every(27, () => { g.audio.play('thunder-far', { volume: 0.5 }); });
}

// ---- sons próprios, sintetizados no carregamento (guia: som.md)
function sons() {
  registrarSom('rosnado', { d: 2.2, takes: 3, f: (m, r) => { const b = 52 + r() * 14; m.eco({ duration: 1.4, wet: 0.25 });
    m.voz({ d: 2, tom: [[0, b], [0.3, b * 1.35], [0.7, b * 1.1], [1, b * 0.8]], vogais: [[0, [330, 760, 2100]], [0.4, [620, 1050, 2400]], [1, [380, 820, 2200]]], forca: [[0.12, 0.7], [0.45, 1], [1, 0]], sopro: 0.45, aspero: 0.6, n: 0.7 }); } });
  registrarSom('coracao', { d: 0.6, takes: 2, estalo: 2, f: (m, r) => { const k = 0.96 + r() * 0.08;
    m.tom({ a: 0.004, d: 0.14, f: 92 * k, f2: 52, n: 0.5 }); m.ruido({ a: 0.002, d: 0.05, f: 1500, f2: 350, n: 1 }); m.tom({ a: 0.004, d: 0.09, f: 430 * k, f2: 270, n: 0.4 }); m.tom({ t: 0.21, a: 0.004, d: 0.07, f: 470 * k, f2: 290, n: 0.28 });
    m.tom({ t: 0.21, a: 0.004, d: 0.11, f: 105 * k, f2: 58, n: 0.35 }); m.ruido({ t: 0.21, a: 0.002, d: 0.04, f: 1300, f2: 350, n: 0.7 }); } });
  registrarSom('susto', { d: 2.4, takes: 1, estalo: 3, soco: 2, f: (m, r) => { m.eco({ duration: 2, wet: 0.3 });
    m.ruido({ a: 0.001, d: 0.12, f: 3200, f2: 400, n: 0.8 });
    for (const f of [233, 247, 311, 330, 466]) m.tom({ a: 0.004, d: 1.3, f: f * (1 + (r() - 0.5) * 0.01), f2: f * 0.93, n: 0.22, onda: 'sawtooth', cut: 2600, vib: { rate: 7, cents: 40 }, pan: r() - 0.5 }); } });
}
