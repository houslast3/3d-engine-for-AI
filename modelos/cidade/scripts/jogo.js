import { F, THREE } from '../nexo/nexo.js';

/** cidade infinita com prédios que desabam. Tudo da cidade vem pronto da engine; aqui fica só a regra do jogo */
export default async function montar(g) {
  const M = await g.cidadePronta({ semente: 3, lago: true, ceu: 'nuvens' });      // prédios, trânsito, pessoas, árvores, lago e céu
  const CARGAS = ['missil', 'bomba', 'combustivel'], META = 5, TEMPO = 180, CEUS = ['nuvens', 'poente', 'tempestade', 'estrelado'];
  let carga = 0, espera = 0, derrubados = 0, resta = TEMPO, fim = false, ceu = 0;

  g.on('desabou', () => { derrubados++; g.toast(`Prédio ${derrubados} de ${META}`); if (derrubados >= META && !fim) { fim = true; g.after(3, () => g.win({ title: 'Demolição concluída', text: `Sobraram ${Math.ceil(resta)} s.` })); } });
  g.on('play', () => g.objective(`Derrube ${META} prédios`));

  function lanca() {
    if (espera > 0 || fim) return; espera = 0.6; const { p, o } = M.mira(), tipo = CARGAS[carga];
    const m = F.capsule(0.18, 0.9).rot(90, 0, 0).mat(g._direto ? 'metal' : 'metal', { color: '#c9c7bf' }).at(o.x, o.y - 0.6, o.z).spawn({ collider: 'none' }); m.object.lookAt(p);
    const t = Math.max(0.15, o.distanceTo(p) / 90); g.audio.play('missil-lanca', { volume: 0.6 });
    g.tween(m.object, { 'position.x': p.x, 'position.y': p.y, 'position.z': p.z }, t, 'linear'); g.after(t, () => { m.destroy(); M.explode(tipo, p); });
  }
  g.updaters.push(dt => {                                                          // roda a cada quadro
    if (g.state !== 'playing' || fim) return; espera -= dt; resta -= dt; const I = g.input;
    if (I.pressed('fire')) lanca(); CARGAS.forEach((c, i) => { if (I.pressed('carga' + (i + 1))) { carga = i; g.toast('Carga: ' + c, 1); } });
    if (I.pressed('ceu')) M.ceu.muda(CEUS[ceu = (ceu + 1) % CEUS.length], 3); if (I.pressed('filtro')) g.toast('Filtro: ' + g.filtros.proximo(), 1);
    if (g.frame % 30 === 0) g.ui.panel({ id: 'tempo', side: 'left', title: 'Demolição', html: `Tempo <b>${Math.ceil(resta)} s</b> · Prédios <b>${derrubados}/${META}</b>` });
    if (resta <= 0) { fim = true; g.lose({ title: 'Acabou o tempo', text: `Você derrubou ${derrubados} de ${META}.` }); }
  });
  void THREE;
}
