# Som: catálogo, 3D, mixagem e criação

> Como usar e como criar sons realistas. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

Tudo é **sintetizado em código dentro do jogo**: não há WAV para gerar, baixar ou empacotar. Funciona offline, em qualquer servidor e no APK.
A engine prepara no carregamento os sons citados na cena; os outros são sintetizados na primeira vez que tocam.

## Na cena (scene.json)

```json
{ "id": "fogueira", "type": "effect", "params": { "effect": "fire" }, "som3d": { "id": "fire", "loop": true, "radius": 12, "volume": 0.6 } }
"audio": { "ambience": ["wind", "night"], "music": "calm" }
```

`som3d` aceita id, objeto ou lista. Opções: `loop, radius` (m; some nessa distância), `volume, pitch, offset [x,y,z], reverb` (0…1 ou `false`), `autoplay`.

## Em script

```js
game.som3d('explosion', [10, 0, 4]);                       // num ponto do mundo
const h = porta.som3d('door-creak');                       // preso ao objeto: h.stop() h.setVolume(v) h.setPitch(p) h.dispose()
game.audio.play('door', { position: [x, y, z], volume: 0.7, pitch: 1.1, range: 12 }); // range: metros com som cheio ≈ range/5
game.audio.passo('madeira', { volume: 0.6 });              // piso madeira pedra metal grama terra neve agua
game.audio.ambience('rain', 0.4); game.audio.stopAmbience('rain');
game.audio.music('tense');                                 // calm tense adventure dark happy · stopMusic()
game.audio.motor(this, { position: p, rpm: 1.2, volume: 0.4, som: 'motor' | 'helice' }); // chame a cada quadro enquanto ligado; para sozinho
game.audio.preload(['gunshot', 'explosion']);
```

O jogador já toca o passo certo do piso em que pisa, e o interior de casas abafa o ambiente externo sozinho. Não refaça isso em script.

## Catálogo (ids)

- passos: `footstep footstep-wood footstep-stone footstep-metal footstep-grass footstep-dirt footstep-snow footstep-water leaves-walk`
- portas e madeira: `door-creak hinge-creak door-slam door-knock wood-thud wood-break`
- golpes, armas, metal, vidro: `punch swing gunshot laser metal-click metal-hit metal-chain glass-shatter explosion collapse`
- água: `splash drip droplet bubbles waterfall beach wave-break foam-hiss` · clima: `rain wind-gust thunder thunder-close thunder-far` (trovão por distância: 900, 140 e 3200 m)
- natureza: `fire bushes bush-pass night bird-call gull-cry bats cave-drips cave-ambience`
- gente, criaturas, máquinas: `crowd-chatter hurt zombie-groan robot hum motor helice car-horn`
- interface: `ui-click ui-hover bell ding pickup powerup success error beep pop`

Nomes curtos aceitos em `play`: step jump land click hover hit hurt explosion laser shoot door doorClose splash glass thud wood break metal ding knock
shot gun rifle shotgun swing whoosh groan coin pickup powerup success error beep pop thunder collapse engine reload.
Ambientes curtos: wind rain night hum ocean fire city cave forest waterfall.

## Criar um som realista (passo a passo)

Você não ouve o resultado, então **trabalhe pela física e confira pelas medidas**:

1. **Descreva o acontecimento**: o que bate em quê, tamanho, material, distância, lugar. Isso define tudo.
2. **Monte em camadas**, cada uma com seu papel:

| camada | duração | como |
|---|---|---|
| contato (estalo) | 1–15 ms | `ruido` agudo, `a: 0.0005`, `f` 3000–8000, `tipo: 'highpass'` |
| corpo (peso) | 50–300 ms | `tom` que cai (`f` 120 → `f2` 60) + `ruido` que fecha (`f` 2400 → `f2` 300) |
| material (ressonância) | 0,05–3 s | `modal`: madeira [1, 2.42, 3.9, 5.7] curto · metal [1, 1.83, 2.91, 4.27, 6.6] longo · vidro [1, 2.32, 4.25, 6.63] agudo · sino longo |
| textura (cacos, folhas, gotas) | espalhada | `graos` (`tonal` 0 = seco, 1 = ressoa) · `gotas` para água |
| lugar | cauda | `m.eco()` **primeiro**: quarto 0.4 s · rua 1 s · galpão 1.8 s · caverna 3 s |

3. **Natureza não se repete**: multiplique frequência, tempo e nível por `(0.94 + r() * 0.12)` e use `takes: 3` ou mais.
4. **Tudo que perde energia perde agudo primeiro**: sempre `f` > `f2`, e parciais agudas com decaimento menor.
5. **Longe** = menos agudo, menos ataque, mais cauda. **Grande** = mais grave e mais lento.
6. **Médios (250–4000 Hz) são obrigatórios**: alto-falante de celular não toca abaixo de ~200 Hz.
7. **Estéreo**: espalhe as texturas com `pan` (−1…1); o corpo fica no centro.
8. **Laço** (`laco: true`): encha até `m.d` (já inclui a sobra da emenda), nunca até um número fixo, e não deixe evento marcante, que denuncia a repetição.
9. **Confira com os "ouvidos"** e corrija até sair ✔:

```
node ferramentas/ouvir.mjs porta-ferro --de projetos/<nome>/scripts/sons.js      # receita sua
node ferramentas/ouvir.mjs explosion thunder rain                              # compare com sons da engine
```
(Antes, rode uma vez `studio\target\release\nexo-studio.exe preparar projetos/<nome>`: cria a cópia da engine no projeto.)
Sai a medida de cada som, o que corrigir e uma imagem (`ferramentas/bancadas/testes/filme-som.jpg`): em cima o espectrograma (claro = forte, alto = agudo), embaixo a onda.
Impacto bom: parede vertical clara no início que se estreita para baixo com o tempo. Ambiente bom: textura uniforme, sem listras repetidas.

### Quatro receitas prontas para adaptar
Coloque em `scripts/sons.js` e chame no build: `import sons from './sons.js'; sons();`
```js
import { registrarSom } from '../nexo/nexo.js';
export default function () {
// IMPACTO: porta de ferro batendo num galpão
registrarSom('porta-ferro', { d: 2.6, takes: 3, f: (m, r) => { const k = 0.94 + r() * 0.12; m.eco({ duration: 1.8, wet: 0.25, damping: 0.6 });
  m.ruido({ a: 0.0005, d: 0.012, f: 3800, tipo: 'highpass', n: 0.5 }); m.ruido({ a: 0.001, d: 0.09, f: 2400 * k, f2: 300, n: 0.7 }); m.tom({ a: 0.002, d: 0.22, f: 118 * k, f2: 62, n: 0.7 });
  m.modal({ f: 196 * k, n: 0.34, partes: [[1, 1, 0.9], [1.83, 0.7, 0.7], [2.91, 0.5, 0.5], [4.27, 0.32, 0.32], [6.6, 0.2, 0.18]], desafina: 0.03 });
  for (let i = 0; i < 4; i++) m.modal({ t: 0.09 + i * 0.055 + r() * 0.02, f: 610 * k, n: 0.12 * 0.6 ** i, partes: [[1, 1, 0.08], [2.4, 0.5, 0.05]] }); } });
// AMBIENTE em laço: chuva no telhado de zinco
registrarSom('chuva-zinco', { d: 8, laco: true, f: (m, r) => { m.fundo({ n: 0.16, f: 3200, cor: 'pink', mod: { hz: 0.3, k: 0.35 } }); m.fundo({ n: 0.12, f: 420, tipo: 'bandpass', q: 0.8, mod: { hz: 0.2, k: 0.3 } });
  m.graos({ qtd: 900, f: [900, 5200], dec: [0.002, 0.016], n: 0.3, tonal: 0.55 }); m.graos({ qtd: 90, f: [380, 1100], dec: [0.02, 0.06], n: 0.28, tonal: 0.9 }); } });
// CRIATURA: rosnado grave
registrarSom('rosnado', { d: 2.2, takes: 3, f: (m, r) => { const b = 58 + r() * 14; m.eco({ duration: 0.9, wet: 0.15 });
  m.voz({ d: 2, tom: [[0, b], [0.3, b * 1.35], [0.7, b * 1.1], [1, b * 0.8]], vogais: [[0, [330, 760, 2100]], [0.4, [620, 1050, 2400]], [1, [380, 820, 2200]]], forca: [[0.12, 0.7], [0.45, 1], [1, 0]], sopro: 0.35, aspero: 0.5, n: 0.7 });
  for (const pan of [-0.8, 0.8]) m.ruido({ t: 0.08 + r() * 0.05, a: 0.3, d: 1.3, f: 900, f2: 350, tipo: 'bandpass', q: 1.2, n: 0.5, cor: 'pink', pan }); } });
// MÁQUINA em laço: gerador
registrarSom('gerador', { d: 4, laco: true, f: (m, r) => { for (let t = 0; t < m.d; t += 0.04) { m.tom({ t, a: 0.002, d: 0.032, f: 105 * (1 + (r() - 0.5) * 0.05), f2: 60, n: 0.22 * (0.85 + r() * 0.3), pan: r() * 0.6 - 0.3 }); m.ruido({ t, d: 0.022, f: 2600, f2: 500, n: 0.34, pan: r() - 0.5 }); } m.fundo({ n: 0.16, f: 1300, tipo: 'bandpass', q: 1.2, mod: { hz: 3, k: 0.3 } }); } });
}
```
Depois é usar o id normalmente: `g.som3d('porta-ferro', [x, y, z])`, `"som3d": { "id": "gerador", "loop": true }`.

### O kit (`m`), tempos em segundos
- `ruido({ t, d, a, n, f, f2, tipo, q, cor, pan })` rajada filtrada · `tom({ t, d, a, n, f, f2, onda, cut, fm: { index, ratio }, vib: { rate, cents }, pan })`
- `modal({ t, f, n, partes: [[proporção, nível, decaimento]], desafina })` corpo que ressoa
- `graos({ t, d, qtd, f: [mín, máx], dec: [mín, máx], n, tonal, quando, amp })` estalos, folhas, cascalho · `gotas({ qtd, f, dec, sobe })`
- `fundo({ n, f, tipo, q, cor, mod: { hz, k }, modF: { hz, k } })` camada contínua que respira (vento, mar, ar)
- `voz({ d, tom: [[u, Hz]], vogais: [[u, [F1, F2, F3]]], forca: [[u, nível]], sopro, aspero })` gente e criaturas (u = 0…1)
- `raio({ dist })` trovão físico: 140 m rasga, 900 m golpeia e ronca, 3200 m só ronca · `explosao()` · `eco({ duration, wet, damping })`
- `t` início · `a` ataque · `d` queda · `n` nível · `f`→`f2` frequência que desliza. A engine normaliza o pico sozinha: cuide da **proporção** entre as camadas.

Funciona no celular porque o som é sintetizado antes e guardado; tocando, é só uma gravação. Não crie osciladores durante o jogo.
A SoundEngine inteira fica em `game.audio.engine` (`note`, `drum`, `createSequencer`…); ligue a saída em `game.audio.bus.sfx`, `.music` ou `.ambience`.

## Arquivos gravados

Coloque em `sons/` e liste em `sons/sons.json`: `{ "meu-grito": "grito.wav" }`. O id vale em `play`, `ambience` e `som3d`.
Um id do catálogo **sempre** usa a síntese: WAVs antigos com nomes do catálogo (`footstep.wav`, `rain.wav`…) são ignorados e podem ser apagados.
Também vale o caminho direto: `game.audio.play('sons/porta.mp3')`.

Id desconhecido avisa no console com a lista válida.

---

## Qualidade e mixagem

Regra principal: **o som deve ser suave, baixo e natural**. Nada de estalo, nada de volume alto competindo entre si, nada de loop repetitivo óbvio.

### Geração suave (sem estalos)

- Todo som começa e termina em silêncio (ataque e cauda suaves). Nada de corte seco.
- Laços do catálogo já saem emendados (fim e começo se cruzam na síntese).
- Repetição: a engine sorteia entre várias tomadas e varia a afinação ±4 %. Para um som próprio, use `takes` em `registrarSom`.
- Não sobreponha muitos sons da mesma fonte no mesmo instante: a engine limita a 3 iguais em 40 ms e a 40 vozes, mas a mixagem continua sendo sua.

### Mixagem: cada camada no seu lugar

Hierarquia (do mais audível para o mais discreto): **falas/objetivo > eventos (porta, impacto, explosão) > passos > objetos próximos > ambiência/música**.

Volumes de referência (use `game.audio.setVolume('master'|'sfx'|'music'|'ambience', v)` e `{ volume }` em cada som):

| camada | volume típico | observação |
|---|---|---|
| passos | **0.22–0.38** andando, **0.40–0.55** correndo | sempre baixos; nunca acima de 0.6 |
| ambiência externa (vento, ruído) | **0.15–0.30** | bem abaixo dos passos; quase imperceptível sozinha |
| ambiência interna (ar, sala, zumbido) | **0.10–0.22** | mais baixa e abafada que a externa |
| objetos em loop (fogo, rio, máquina) | 0.35–0.65 (com `radius` curto) | some com a distância |
| portas, impactos, objetos | 0.5–0.8 | curtos, com pequeno `pitch` variável |
| explosões | 0.8–0.95 (máx. 1.0) | não estourar; sem clipping |
| interface | 0.15–0.35 | curta e discreta |
| fala/voz | 0.8–1.0 | nunca abafada por ambiência |
| música | 0.30–0.50 | fundo, não cobre efeitos |

- Master em ~0.75–0.85. Se o jogo tem muitos sons ao mesmo tempo, baixe a ambiência e os passos antes de baixar o master.
- Deixe o `sfx` em 1 e ajuste cada som pelo `volume` individual.
- `ambience` é um canal separado de `sfx`; baixar Efeitos não silencia chuva, vento ou loops de ambiente. Ajuste Ambiência nas Opções ou com `game.audio.setVolume('ambience', v)`.
- `game.audio.ambience(name, volume)` aplica também a mixagem interna do preset; prefira um nível efetivo final baixo. Para chuva, use em geral `volume: 0.35–0.45`; a engine a atenua na mixagem para manter a cama de chuva discreta.
- Sons 2D (interface, avisos) não competem com sons 3D do mundo.

### Ambiência externa

- Vento e ruído de fundo **baixos e suaves**: `wind-gust`, `night`, `bushes`, `rain` em volume 0.15–0.30. Comece a ambiência com fade (a engine já faz o fade), nunca de repente.
- 1–3 camadas no máximo (`audio.ambience`), por exemplo floresta = `night` + `bird-call` em pontos + `bushes` baixo.
- Ambiências contínuas presas a regiões/objetos (rio, cachoeira, fogueira) usam `som3d` em loop com `radius` realista (fogo 8–14 m, rio 15–30 m) e `volume` explícito; fogueiras normalmente `0.30–0.45`, em vez do padrão máximo 1.0.

### Ambientes internos: abafado, grave e sumindo longe da porta/janela

Dentro de casa, corredor, porão ou sala:

- O som de fundo fica **abafado e grave** (sem agudos de vento/pássaro), em volume baixo (0.10–0.22) e com **mais reverb** (sala fechada): `cave-ambience`, `night` bem baixo ou zumbido grave.
- O som externo (vento, chuva, rua) **só vaza pela porta ou janela**: prenda um `som3d` em loop de `wind-gust`/`rain`/`bushes` no vão da porta/janela com `radius` curto (5–10 m) e volume baixo. Assim ele **diminui e some conforme o jogador se afasta da abertura**.
- Quanto mais fundo o cômodo (longe de aberturas), mais abafado e silencioso deve ficar.
- Em ambientes internos use `reverb` maior nos eventos (0.25–0.45) e nos externos bem menor (0.10–0.20).
- A engine detecta teto em volta da câmera e, sozinha, abafa a ambiência externa e aumenta o reverb dos efeitos (`game.audio.interior(0…1)` força um valor).

### Passos: cada material tem o seu som (e todos são baixos)

O passo é o som mais repetitivo do jogo: tem que ser **curto, seco, variado e baixo**. O jogador já toca o passo do piso em que pisa
(pelo material: `wood/planks` → madeira, `tiles/stone/brick` → pedra, `metal/steel`, `grass`, `dirt/sand`, `snow`, água). Para NPCs e casos especiais:
`game.audio.passo('madeira', { position, volume })`, com volume 0.3–0.6 andando e no máximo 0.95 correndo. Em mato e folhas, some `bush-pass` ou `leaves-walk` a 0.16–0.26.

### Explosões realistas

- Use o `explosion` do catálogo (tem grave, estalo e cauda) em volume 0.85–0.95; para desabamentos use `collapse` (0.8–0.95).
- Reverb médio (0.20–0.35 ao ar livre, 0.35–0.50 em ambiente fechado/túnel). Varie `seed` a cada explosão.
- Explosão realista não é só um "puff": tem ataque rápido (estalo), corpo grave e cauda longa com detritos. Combine `explosion` + `glass-shatter` (janelas) ou `wood-thud`/`metal-chain` (entulho) em volume menor, espaçados.
- Não deixe o som clipar: nunca empilhe 3+ explosões no mesmo ponto/quadro; reduza o volume das repetições próximas. A distância e o ar (lowpass do catálogo) já abafam naturalmente.
- Explosão perto do jogador: som cheio + shake; longe: só o grave distante (o 3D do catálogo cuida disso com `radius` maior, ex. 60–120 m).

### Estéreo e som 3D (binaural)

- Use `som3d` preso a objetos e pontos do mundo para tudo que tem posição. O ouvinte é a câmera e a direção sai em estéreo real (HRTF binaural) de fone.
- `radius` realista define o alcance: passo/objeto pequeno 8–20 m, porta/voz 15–30 m, máquina/fogueira 10–20 m, explosão 60–120 m, ambiência de região 30–80 m. Fora do `radius`, silêncio.
- `reverb` por fonte: externo 0.10–0.20; sala 0.25–0.40; corredor/porão 0.35–0.50; caverna 0.50–0.70.
- Ambiência global e música ficam no centro/estéreo discreto; eventos e objetos ficam posicionados no mundo. Não jogue tudo no centro nem duplique som igual nos dois canais.
- Em loops presos a objetos móveis (carro, elevador, inseto), deixe o som preso ao objeto para o estéreo acompanhar o movimento.
- Sons de interface e avisos não são posicionais; mantenha-os baixos e curtos.

### Quantidade e desempenho

- No máximo 2–3 camadas de ambiência global e poucos loops simultâneos (≤ 12 perto do jogador).
- Reutilize ids e tomadas; evite `som3d` em cada objeto decorativo.
- Dispare sons curtos só quando o evento acontecer (porta, impacto, coleta), não a cada quadro.

### Checklist rápido de escuta

- [ ] Passos baixos, variados e diferentes em cada material?
- [ ] Ambiência externa quase imperceptível, sem vento agressivo?
- [ ] Interior abafado/grave, e o som externo some ao se afastar da porta/janela?
- [ ] Explosão com peso, cauda e sem estourar?
- [ ] Nada de estalo ou emenda audível em loop?
- [ ] Dá para dizer de que lado vem cada som no fone (estéreo 3D correto)?
- [ ] Diálogo e eventos importantes ficam acima da ambiência e dos passos?
- [ ] Fogueiras e chuva permanecem discretas, e baixar Efeitos não é confundido com baixar Ambiência?

## Peso, distância e sons prontos (dez/2026)
- **Peso de um som** (na receita): `grave` = dB a mais abaixo de ~100 Hz · `estalo` = realce acima de ~400 Hz (0–5) · `soco` = quanto espreme os picos (1–3,5). Espremer o grave cria harmônicos que o celular consegue tocar. Meta para algo **perto** no `ouvir.mjs`: uns 20 | 40 | 25 | 12 | 3 %. Só grave (97%) some no celular.
  `registrarSom('canhao', { d: 5, takes: 2, grave: 4, estalo: 4, soco: 3, f: (m, r) => { … } })`
- **Explosão por distância** é automática: `explosao-sub` (soco, colado) + a explosão → `explosao-longe` → `explosao-distante` (só o ronco, acima de ~130 m). Trovão: `thunder-close`, `thunder`, `thunder-far`. Chuva: `rain` (gotas) + `rain-far` (ronco de água); o céu `tempestade` liga as duas sozinho.
- **Buzinas**: `buzina` (5 carros diferentes) e `buzina-caminhao`.
- **Peça os sons no carregamento** (`game.audio.preload([...])`, antes de o jogo abrir): a engine espera por eles. Sintetizar com o jogo rodando trava 15–40 ms por som.
- **Trovão**: a física (`trovao.js`) diz quando e quanta energia chega; o timbre é ruído contínuo com essa energia. Nunca some impulsos soltos de 1 ms: soa como falha de áudio.
