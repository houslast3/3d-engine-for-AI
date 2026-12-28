import { F, G, THREE } from '../nexo/nexo.js';
/** roda uma vez, antes de o jogo começar. g = o jogo */
export default function montar(g) {
  F.ico(0.4, 1).mat('neon', { color: '#3af' }).at(3, 1.2, 0).spawn({ name: 'pedra', collider: 'none' }).motion({ y: t => Math.sin(t * 2) * 0.2 });
  g.on('play', () => g.objective('Explore o lugar'));
}
