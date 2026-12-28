# Personagens, falas, legendas e voz

> Corpo, rosto, roupa, animação e diálogos. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Personagens

`{ "type":"character", "name":"Ana", "params": { "sex":"f", "height":1.68, "build":0, "age":30, "skin":"medium",
"hair":{"style":"short|long|bun|ponytail|curly|buzz|bald","color":"brown"}, "beard":"full|goatee|stubble",
"outfit":{"shirt":"#2f5d8a","shirtStyle":"tshirt|long|tank","pants":"#222","pantsStyle":"long|shorts|skirt","shoes":"#111"},
"hat":"cap|beanie|tophat|helmet|cowboy", "glasses":"round|square|sun", "backpack":true, "random":7,
"ai":"wander|patrol|follow|flee", "lines":["Olá!"], "chatter":[["Ana","Ouviu isso?"]] } }`.
**Corpo e rosto (MakeHuman, automático):** descreva a pessoa e a engine gera corpo, rosto, mãos e roupas realistas. Parâmetros: `sex, age` (5–90; criança já sai com altura de
criança), `height, build` (−1 magro … 1 gordo), `muscle` (−1…1), `bust` (0…1), `skin` (define também a etnia), `etnia: "africana"|"asiatica"|"caucasiana"` ou mistura
`{ "africana": 0.5, "asiatica": 0.5 }`, `seed` (outro rosto), `variacao` (0 = rosto médio … 1 = bem marcante). Só para um rosto específico, use `rosto` com traços de −1 a 1:
`{ "rosto": { "narizLargura": -0.4, "labioInferior": 0.6, "queixoLargura": 0.3, "olhosTamanho": 0.2, "rugas": 0.5, "orelhasPontudas": 1 } }`.
Traços: narizAltura narizLargura narizTamanho narizCurva narizPonta narizVolume narizAsas queixoLargura queixoAltura queixoFrente queixoCovinha mandibula macas bochechas
bocaLargura labioSuperior labioInferior bocaCantos olhosTamanho olhosAbertura olhosDistancia olhosCanto olhosPrega olheiras sobrancelhaAngulo sobrancelhaAltura testaAltura
testaFrente rostoGordo rostoOval rostoRedondo rostoQuadrado rostoTriangulo rostoLosango rugas orelhasTamanho orelhasAbano orelhasPontudas pescocoLargura papada.
Roupa: `outfit.shirtStyle` tshirt|long|tank|none, `pantsStyle` long|shorts|skirt, `dress: true`, `skirtLength` (0.12–0.95), `shoes: "none"` (descalço). `modelo: "simples"` usa o corpo antigo.

Cada pessoa já anda de um jeito próprio (idade, sexo e `seed`); ajuste em JS: `e.character.jeito = { passo: 1, braco: 1.2, ginga: 1, curva: 0, aberto: 1, fase: 0 }`.
JS (`e.character`): `play('wave'|'sit'|'jump'|'talk'|'point'|'idle'|'fly')`, `lookAt`, `wear(forma, 'hand_R', [x,y,z], [rx,ry,rz], escala)`, `clip(nome, quadros, {loop})`.
Falas roteirizadas/legendas/voz: `personagens.md`.

## Animação por quadros-chave

`clip` + `play(nome)`:
```js
ch.clip('danca', [ { t: 0, upperArm_L: [0,0,-80], upperArm_R: [0,0,80] },
                   { t: 0.5, upperArm_L: [0,0,-20], upperArm_R: [0,0,20], hips_y: -0.05 },
                   { t: 1, upperArm_L: [0,0,-80], upperArm_R: [0,0,80] } ], { loop: true }).play('danca');
```
Ossos: hips spine chest neck head, clavicle/upperArm/forearm/hand `_L/_R`, thigh/shin/foot `_L/_R`.

## Legendas e falas

As falas aparecem como legenda embaixo da tela, com o nome colorido por personagem. O personagem faz a animação de fala
e olha para quem ouve. Se houver voz, ela sai em 3D da boca do personagem e a legenda dura o tempo da voz.

### Conversa ambiente (NPCs falando sozinhos quando o jogador passa perto)

```json
{ "id": "ana", "type": "character", "name": "Ana", "params": {
    "chatter": [["Ana", "Viu o carro azul ontem?"], ["Beto", "Vi! Passou voando."], ["Ana", "Alguém devia avisar o prefeito."]],
    "chatterOpts": { "radius": 9, "every": [10, 18], "loop": true } } }
```

### Cena roteirizada (em script ou `build`)

```js
const ana = game.find('ana'), beto = game.find('beto');
game.fala(ana, 'Bom dia!');                                   // fila: uma depois da outra
await game.conversa([[ana, 'Oi, Beto!'], [beto, 'E aí, Ana?'], ['Narrador', 'Naquela noite, a luz se apagou.']]);
ana.fala('Achei a chave!', { voice: 'vozes/ana_chave.mp3' });
const escolha = await game.ui.say({ speaker: 'Ana', text: 'Vem comigo?', choices: [{ text: 'Sim', value: 1 }, { text: 'Não', value: 0 }] });
```

- `game.conversa` não trava o jogo e devolve uma Promise que resolve no fim.
- `NPC{lines}` (tecla E) usa a mesma voz e legenda.

### Voz: pronta para ligar um gerador

Ordem de busca da voz de cada fala:

1. `o.voice` (arquivo da fala);
2. `vozes/vozes.json` no projeto: `{ "Ana|Bom dia!": "ana_bom_dia.mp3" }` (arquivos em `vozes/`);
3. `game.vozes.provider = async (texto, { speaker, lang, entity }) => 'url.mp3' | AudioBuffer | { url, duration }`, que é onde entra o gerador de voz;
4. `game.vozes.tts = true`: voz do navegador (speechSynthesis), boa para protótipo.

### Ajustes

| configuração | o que faz |
|---|---|
| `game.legendas.on = false` | esconde as legendas |
| `game.legendas.max = 3` | número de linhas visíveis |
| `game.legendas.speed = 14` | caracteres por segundo, quando não há voz |
| `game.legendas.history` | histórico de falas |
| `game.vozes.lang = 'pt-BR'` | idioma da voz |
| `game.vozes.volume = 1` | volume da voz |

Evento `game.on('fala', ({ speaker, text }) => …)`.

### Dicas

- Falas curtas (até ~90 caracteres) por legenda. Divida textos longos em várias falas.
- Dê nomes consistentes (`"Ana"`): o arquivo `vozes.json` e as cores usam o nome.
