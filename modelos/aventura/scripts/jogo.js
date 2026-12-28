import { F, G, THREE } from '../nexo/nexo.js';

/** roda uma vez, antes de o jogo começar. O que dá para declarar fica no scene.json; aqui vai só o que é próprio deste jogo */
export default function montar(g) {
  // ---- depósito com porta trancada. position = CANTO da sala (ela vai de x a x+w e de z a z+d); at = distância do canto até o meio da porta; key = nome do item do Pickup
  g.spawn({ id: 'deposito', type: 'room', position: [13, 0, -10.5], params: { w: 6, d: 5, height: 3, light: true, floor: 'planks', doors: [{ side: 'south', at: 3, width: 1.2, locked: true, key: 'Chave do depósito' }] } });

  // ---- farol modelado por código (Forja): torre, galeria e lâmpada que gira
  F.lathe([[2.2, 0], [1.9, 3], [1.5, 8], [1.35, 11]], { seg: 28 }).mat('plaster', { color: '#e9e3d6' }).at(26, 0, 14).spawn({ name: 'torre' });
  F.cyl(1.8, 1.8, 0.25, { seg: 28 }).mat('metal', { color: '#7c2318' }).at(26, 11.1, 14).spawn({ collider: 'none' });
  const lampada = F.sphere(0.7, { seg: 24 }).mat('glass').at(26, 12, 14).spawn({ name: 'lampada', collider: 'none' });
  const facho = g.spawn({ type: 'light', position: [26, 12, 14], params: { kind: 'point', color: '#ffe2a0', intensity: 0, distance: 60 } });

  // ---- reage ao que o jogador faz
  g.on('play', () => g.objective('Fale com o Otávio'));
  g.on('talk', () => { if (!g.inventory.has('Chave do depósito')) g.objective('Procure a chave perto do poço'); });
  g.on('pickup', () => { if (g.inventory.has('Fusível')) g.objective('Leve o fusível ao farol'); else if (g.inventory.has('Chave do depósito')) g.objective('Abra o depósito e pegue o fusível'); });
  g.on('win', () => { F.sphere(0.75).glow('#ffe2a0', 6).at(26, 12, 14).spawn({ collider: 'none' }); g.fx.burst('fireworks', [26, 16, 14], { scale: 1.5 }); g.som3d('bell', [26, 12, 14]); void lampada; void facho; });
}
