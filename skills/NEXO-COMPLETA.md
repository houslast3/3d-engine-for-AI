<!-- Gerado por node ferramentas/skill.mjs. Arquivo único: envie este para uma IA que não consegue abrir pastas. -->
---
name: nexo
description: Criar, alterar, testar e publicar jogos 3D completos com a engine Nexo (Three.js, navegador, PC, celular e APK Android). Cobre tudo que a engine faz - cenas em JSON, modelagem por código, personagens, veículos, física, cidade infinita com prédios que desabam, explosões, água, céus, sons, filtros, multijogador e testes automáticos. Use para qualquer pedido de jogo, mapa, cena, efeito ou simulação 3D neste projeto. (Nexo 3D game engine - build a full game from a template with a few lines.)
---

# Nexo: faça um jogo 3D completo

Você descreve o jogo em `scene.json` (JSON) e, se precisar de regra própria, em um script curto. A engine faz o resto: modelos, texturas, sons, física, interface, menu, celular. **Não baixe nada, não instale nada, não escreva shader.**

Este arquivo basta para começar. Os guias em `referencia/` têm o detalhe de cada assunto; abra **só** o que o pedido exigir (índice no fim).

## 1. Comece sempre por um modelo que já funciona

```
node ferramentas/novo.mjs meu-jogo --modelo aventura --titulo "Meu Jogo"
```

| modelo | é | use para |
|---|---|---|
| `aventura` | jogo completo a pé: NPC, chave, porta trancada, perigo, objetivo, vitória | aventura, RPG, puzzle, plataforma |
| `terror` | hospital à noite em 1ª pessoa: lanterna, inimigo que persegue, bilhetes, sons próprios, porta com cartão | terror, suspense, fuga, tiro |
| `corrida` | pista com curvas, checkpoints, relógio, carro | corrida, entrega, trilha com veículo |
| `cidade` | cidade infinita, voo, prédios que desabam, tempo e placar | mundo aberto urbano, destruição, voo, simulação |
| `vazio` | chão, jogador e um objeto | começar do zero |

O comando cria `projetos/meu-jogo/` com a engine dentro. Você mexe em **dois arquivos**: `scene.json` e `scripts/meu-jogo.js`. Nunca edite `projetos/*/nexo/` (é cópia) nem `nexo/` (é a engine).

**Você só conversa, sem acesso a arquivos?** Peça ao usuário para rodar o comando acima e responda com o conteúdo inteiro de `scene.json` e de `scripts/meu-jogo.js` (o nome do script é igual ao da pasta) para ele colar. Depois peça que rode `node ferramentas/robo.mjs projetos/meu-jogo --rapido` e cole de volta o texto que sair, com a imagem `testes/robo-prancha.jpg`: é assim que você confere. Os modelos completos estão em `skills/NEXO-COMPLETA.md`.

## 2. Ciclo de trabalho

1. Crie pelo modelo e **leia os dois arquivos** dele: são o melhor exemplo.
2. Troque o conteúdo para o que foi pedido, em etapas: chão → construções → objetos → pessoas → regras.
3. Confira a sintaxe: `node --check projetos/meu-jogo/scripts/meu-jogo.js`
4. **Olhe**: `node ferramentas/filme.mjs projetos/meu-jogo "+1;; cam(0,30,40,0,-40);; +0.5"` → abra `projetos/meu-jogo/testes/filme-x.jpg`. `cam(x,y,z,yaw,pitch)` põe a câmera; `+1` anda 1 s e fotografa; o resto entre `;;` é JavaScript (`return game.find('chave').object.position`). Erros do console saem no terminal.
5. **Teste**: `node ferramentas/robo.mjs projetos/meu-jogo --rapido`. Ele joga sozinho. Leia `testes/robo-analise.md`, abra `testes/robo-prancha.jpg`, corrija tudo de uma vez e repita até nota ≥ 90.
6. Entregue dizendo como jogar: `projetos/meu-jogo/jogar.bat`.

Precisa de Node.js e Google Chrome (os testes abrem o Chrome sozinhos). Internet só para o Three.js.

## 3. O que mais dá errado (leia antes de posicionar)

**Eixos:** metros; Y para cima; o jogador começa olhando para **−Z** (`yaw` 0). Rotação em graus. Norte = −Z, sul = +Z, leste = +X.

**`position` não significa a mesma coisa em todo tipo:**

| ponto | tipos | exemplo |
|---|---|---|
| **canto** (menor x e z): ocupa de `x` a `x+w` e de `z` a `z+d` | `building` `room` `house` `store` `facility` `mall` `hospital` `school` `roof` | casa 9×7 centrada em (0,0) → `position: [-4.5, 0, -3.5]` |
| **centro no chão** (`y` = 0 apoia) | `prefab` `character` `car` `bus` `truck` `animal` `tank` `ship` `elevator` `tower` `grass` `water` `biome`, utensílios, `G.*` | `[x, 0, z]` |
| **centro do volume** (`y` = metade da altura apoia) | `box` `sphere` `cylinder` `cone` `capsule` `torus` `trigger` e toda forma `F.*` sem `.ground()` | cubo de 1 m no chão → `y: 0.5` |
| **coordenada direta em `params`** | `wall` `walls` `road` `fenceRect` `scatter` (`from`, `to`, `path`, `rect`, `area`) | deixe `position` de fora |

Tamanho aproximado (x × z, m): `store` 13×10 · `facility` 2 salas 23×16 · `mall` 48×21 · `hospital` 30×20 · `school` 30×18 · `ship` 8×23 · `plane` 17×17 · `tank` 4×8 · `car` 2×5 · `bus` 3×11 · `road` 12 de largura com calçada. Deixe espaço para não sobrepor.

**Portas:** em `room`, `doors: [{ side: 'south', at: 3, width: 1.2 }]`. `at` = distância do **canto** até o **meio** da porta (sala de 6 m → meio = 3).

**Outras armadilhas**
1. `terrain` com `height` alto afunda as construções: use `height` até 1.5, `mountains: 0` e `flat: [[x, z, raio]]` cobrindo tudo onde se anda.
2. Item de pegar precisa de `"collider": "trigger"`.
3. O nome em `Pickup.item` é o mesmo texto em `Door.key` e em `Goal.requer.itens`.
4. `Goal` sem `requer` deixa vencer indo direto ao fim.
5. Mira só em 1ª pessoa: em `third` ponha `"hud": { "crosshair": false }`.
6. Collider automático é **uma caixa em volta de tudo**. Forma grande, vazada ou com copa: `spawn({ collider: 'none' })`.
7. Em `.js`, declare `let`/`const` antes de chamar a função que usa.
8. Abra sempre por `jogar.bat` (HTTP). `index.html` direto (`file://`) dá tela preta.
9. Nome inventado não funciona: confira em `referencia/catalogo.md` (tipos, materiais, sons, 300 prefabs) e `referencia/api.md` (toda função com parâmetros). O console também sugere o nome certo.
10. `plane` é um **avião comercial**; para um chão plano use `box` fino ou `terrain`.

## 4. A cena em 1 minuto

```json
{
  "title": "Nome", "subtitle": "texto do menu", "seed": 1, "meta": { "tempo": 3 },
  "environment": { "time": 17.5, "clouds": 0.4, "fog": 0.006 },
  "post": { "bloom": true, "ao": true },
  "player": { "mode": "third", "position": [0, 0, 12], "health": 100 },
  "ui": { "menu": true, "intro": "O que está acontecendo.", "hud": { "health": true, "crosshair": false } },
  "audio": { "ambience": ["wind"] },
  "quests": [{ "id": "q", "title": "Missão", "steps": ["Ache a chave", "Saia"] }],
  "objects": [
    { "id": "chao", "type": "terrain", "params": { "size": 120, "height": 1, "mountains": 0, "flat": [[0, 0, 45]] } },
    { "id": "casa", "type": "building", "position": [-4.5, 0, -12], "params": { "w": 9, "d": 7, "roof": "gable", "door": true } },
    { "id": "caixa", "type": "box", "position": [5, 0.5, 0], "material": "wood", "physics": { "mass": 5, "breakable": true } },
    { "id": "chave", "type": "shape", "position": [8, 0.8, -4], "collider": "trigger", "params": { "code": "F.torus(0.15, 0.04).mat('gold')" },
      "scripts": [{ "name": "Pickup", "params": { "item": "Chave" } }] },
    { "id": "ana", "type": "character", "name": "Ana", "position": [3, 0, 4], "params": { "sex": "f", "age": 30 },
      "scripts": [{ "name": "NPC", "params": { "name": "Ana", "lines": ["A chave está perto da caixa."] } }] },
    { "id": "fim", "type": "trigger", "position": [0, 1, -20], "params": { "size": [4, 3, 3], "visible": false },
      "scripts": [{ "name": "Goal", "params": { "title": "Você saiu!", "requer": { "itens": ["Chave"] } } }] }
  ]
}
```

`player.mode`: `fps` `third` `top` `orbit` `fly`. `time`: 0–24. Todo objeto com `id` único.

## 5. O script em 1 minuto

```js
import { F, G, THREE } from '../nexo/nexo.js';
export default function montar(g) {                       // roda antes de o jogo começar; pode ser async
  let pontos = 0;
  F.cube(2, 0.3, 2).mat('metal').at(0, 2, -5).spawn();    // cria objeto por código
  G.car({ style: 'sport', color: '#c22' }).at(8, 0, 6).spawn({ scripts: ['Vehicle'] });          // E entra e dirige
  g.spawn({ type: 'prefab', position: [3, 0, 2], params: { prefab: 'barrel' } });                // mesmo formato da cena
  g.on('pickup', () => { pontos++; g.objective(`Itens: ${pontos}`); });
  g.key('KeyR', () => g.explode([0, 1, -5], { radius: 5, force: 12, damage: 40 }));
  g.every(5, () => g.toast('Passaram 5 segundos'));
  g.on('update', ({ dt }) => { /* a cada quadro */ });
}
```

- **Achar e mexer:** `const e = g.find('caixa')` · `e.object.position` · `e.destroy()` · `e.damage(20)` · `e.push([0, 6, 0])` · `e.update((dt, t, e) => …)` · `e.follow('player', { speed: 3 })`.
- **Eventos (`g.on`):** `play` `update` `pickup` `talk` `door` `trigger` `interact` `damage` `death` `hit` `break` `win` `explosao` `desabou`. O que cada um entrega: `codigo.md`.
- **Fim de jogo:** `g.win({ title, text })` · `g.lose({ title, text })`.
- **Inventário:** `g.inventory.has('Chave')`. **Jogador:** `g.player.position`, `.teleport([x,y,z], yaw)`, `.damage(10)`, `.health`.
- **Criar objeto novo:** encadeie formas: `F.cyl(0.5, 0.5, 2).sub(F.cube(0.4)).twist(30).mat('gold').ground().at(x, 0, z).spawn()`.

## 6. Quero… → faça

| quero | faça | guia |
|---|---|---|
| **cidade inteira** com trânsito, pessoas, lago e prédios que caem | `const M = await g.cidadePronta({ semente: 3 })` | `cidade.md` |
| derrubar um prédio, explodir onde olho | `M.explode('bomba', M.mira().p)` | `explosao.md` |
| explosão visual em qualquer cena | `g.explosao('missil', [x,y,z])` (antes: `await g.pyro.preparar()`) · simples: `g.explode(pos, { radius: 6 })` | `explosao.md` |
| casa, loja, hospital, escola, shopping, navio | `"type": "house"` `store` `hospital` `school` `mall` `ship` | `lugares-interface.md` |
| prédio com salas mobiliadas | `"type": "facility", "params": { "rooms": ["office", "lab"], "floors": 2 }` | `cena.md` |
| móvel ou enfeite | `"type": "prefab"`: 300 nomes | `catalogo.md` |
| objeto que não existe | Forja: `F.*`, `F.lathe`, `F.sdf` | `forja.md` |
| pessoa, roupa, rosto, animação | `"type": "character"` | `personagens.md` |
| conversa, legenda, escolha | `NPC{lines}` · `g.conversa([...])` · `g.ui.say({ speaker, text, choices })` | `personagens.md` |
| inimigo que persegue e bate | `character` + script `Zombie{hp, runSpeed, damage, sight}` + `"tags": ["inimigo"]` | `combate.md` |
| lanterna | `"player": { "flashlight": true }`, tecla F | `combate.md` |
| armas, munição, mochila | `g.weapons.give('pistol', { ammo: 24 })` · `g.items.spawn('Espingarda', pos)` | `combate.md` |
| projétil próprio | `g.shoot({ from, dir, speed: 60, damage: 25 })` | `fisica.md` |
| porta com chave, armadilha, elevador, teleporte | scripts `Door` `Hazard` `MovingPlatform` `Teleport` | `cena.md` |
| pista de corrida com curvas | `g.pista({ pontos: [[x, z], …], largura: 12, fechada: true })` | `codigo.md` |
| carro, avião, animal | `car` + `Vehicle` · `airplane` + `Airplane` · `animal` | `forja.md` |
| floresta grande | `"type": "biome", "params": { "preset": "humid", "size": 60 }` | `cena.md` |
| lago ou poça | `"type": "water", "params": { "size": [20, 14], "forma": "organico" }` | `cena.md` |
| lago vivo com ondas e mergulho | já vem em `cidadePronta` · `D.agua({ relevo })` | `agua-vegetacao.md` |
| chuva, neve, noite, tempestade | `g.weather('chuva')` · `g.setTime(22)` · na cidade `M.ceu.muda('tempestade', 3)` | `codigo.md` `ceu.md` |
| aparência de foto ou filme | `g.filtros.preset('cinema')` · `usar({ claridade: 0.4, lut: 'dourado' })` | `filtros.md` |
| tremor, câmera lenta, flash | `g.shake(0.5)` · `g.cam.slowmo(0.3, 2)` · `g.cam.flash('#fff')` | `codigo.md` |
| portal, magia, neve na tela, holograma | `g.placa(...)` · `g.sobrepor(...)` | `efeitos.md` |
| som, som 3D, ambiente, som novo | `g.audio.play('coin')` · `g.som3d('fire', pos)` · `registrarSom` | `som.md` |
| painel, barra, botões, ícones | `g.ui.panel` · `g.ui.actionBar` · `g.ui.icon` | `lugares-interface.md` |
| mapa sorteado, ruas, bairros | funções prontas para copiar | `mapas.md` |
| RPG, estratégia, corrida, terror, defesa de torres | esqueleto por gênero | `generos.md` |
| jogar com amigos na mesma Wi-Fi | `"multiplayer": true` na cena | `aparelho-rede-apk.md` |
| sensores, câmera, Bluetooth, banco de dados | `g.device` · `g.net` | `aparelho-rede-apk.md` |
| aplicativo Android | `studio\target\release\nexo-studio.exe apk projetos/meu-jogo` | `aparelho-rede-apk.md` |
| mais fps | medir antes, depois cortar | `desempenho.md` |

## 7. Cidade pronta: o mínimo

```js
export default async function montar(g) {
  const M = await g.cidadePronta({ semente: 3, lago: true, ceu: 'nuvens' });
  g.key('fire', () => M.explode('missil', M.mira().p));     // missil bomba combustivel mega plasma lava agua poeira
  g.on('desabou', () => g.toast('Um prédio caiu!'));
}
```
Use a `scene.json` do modelo `cidade` (`"mode": "fly"`, `"ao": false`, `"objects": []`). No celular ela usa um modo gráfico próprio: se for misturar com prefabs, personagens ou `F.*`, passe `direto: false`.

## 8. Antes de dizer que está pronto

- [ ] O robô deu nota ≥ 90, sem erro no console, e você **olhou** a imagem.
- [ ] Tem começo (menu, `intro`), objetivo (`quests` ou `g.objective`), perigo e fim: `Goal` com `requer`, ou `g.win`/`g.lose` por código.
- [ ] Cada chave está num lugar aonde se chega sem abrir a porta dela.
- [ ] Nada enterrado, flutuando ou um dentro do outro; 1 m livre em volta das portas.
- [ ] Textos em português, sem emoji na interface.

| sintoma | causa provável |
|---|---|
| tela preta | aberto por `file://`, erro no script (veja o console) ou câmera dentro de um objeto |
| `Cannot access … before initialization` | `let`/`const` declarado depois do uso |
| objeto não aparece | `y` errado (tabela da seção 3), nome inválido ou longe demais |
| jogador preso ou caindo | falta `flat` no terreno, ou collider automático grande |
| mudei a engine e nada mudou | `node ferramentas/novo.mjs meu-jogo --atualizar` |

## 9. Guias (`skills/nexo/referencia/`)

| guia | conteúdo |
|---|---|
| `cena.md` | formato completo do `scene.json`, todos os tipos com parâmetros, scripts prontos |
| `codigo.md` | script, mundo, tempo, clima, câmera, teclas, jogador, eventos, voo, veículos, ajustes |
| `catalogo.md` · `api.md` | **todos os nomes válidos** · toda função com parâmetros (gerados da engine) |
| `forja.md` · `materiais-particulas.md` | modelar, geradores · materiais, texturas, fogo, fumaça, partículas |
| `combate.md` | armas, inimigos, mochila, lanterna, terror |
| `personagens.md` · `fisica.md` | corpo, rosto, roupa, falas, voz · física, tiros, forças, tecido, grama |
| `lugares-interface.md` · `receitas.md` | lugares prontos, HUD, organização por tipo de jogo · trechos para copiar |
| `mapas.md` · `generos.md` | geração de mapas · esqueletos por gênero |
| `cidade.md` · `explosao.md` · `agua-vegetacao.md` | mundo urbano · fogo e demolição · água e plantas |
| `ceu.md` · `cinema.md` · `filtros.md` · `efeitos.md` · `som.md` | aparência e som |
| `teste.md` · `desempenho.md` · `aparelho-rede-apk.md` | testar, medir, publicar, multijogador |
| `studio.md` · `scanner.md` | dentro do editor · lugar real por fotos |

Vai mexer **na engine**, não num jogo? Leia `AGENTS.md` (mapa dos fontes) e, no fim, rode `node ferramentas/skill.mjs`: ele refaz o catálogo e acusa o que ficou desatualizado nestes guias.

---

# Modelos completos (copie daqui)

`index.html` de todos eles:
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<title>{{TITULO}}</title>
<script type="importmap">
{ "imports": {
  "three": "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.webgpu.min.js",
  "three/webgpu": "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.webgpu.min.js",
  "three/tsl": "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.tsl.min.js",
  "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/"
} }
</script>
</head>
<body style="margin:0;background:#07090d">
<script type="module">
  import { Nexo } from './nexo/nexo.js';
  import montar from './scripts/{{NOME}}.js';
  window.game = await Nexo.create({ scene: 'scene.json', build: montar });
</script>
</body>
</html>
```

### modelos/aventura

`scene.json`
```json
{
  "title": "{{TITULO}}", "subtitle": "Ache a chave, abra o depósito e acenda o farol.", "seed": 7, "meta": { "tempo": 2 },
  "environment": { "time": 17.4, "clouds": 0.45, "fog": 0.006 },
  "post": { "bloom": true, "ao": true, "vignette": 0.25 },
  "player": { "mode": "third", "position": [0, 0, 22], "yaw": 0, "health": 100, "character": { "sex": "f", "age": 25, "outfit": { "shirt": "#b5502f", "pants": "#2b3440" }, "backpack": true } },
  "ui": { "menu": true, "intro": "A luz do farol apagou. Fale com o Otávio, ele sabe onde está a chave do depósito.", "hud": { "health": true, "minimap": true, "crosshair": false } },
  "audio": { "ambience": ["wind", "forest"] },
  "quests": [{ "id": "farol", "title": "Acenda o farol", "steps": ["Fale com o Otávio", "Pegue a chave perto do poço", "Pegue o fusível no depósito", "Leve o fusível ao farol"] }],
  "objects": [
    { "id": "chao", "type": "terrain", "params": { "size": 170, "height": 1.2, "mountains": 0, "flat": [[0, 0, 62]] } },
    { "id": "limite", "type": "fenceRect", "params": { "rect": [-45, -45, 45, 45], "style": "picket" } },

    { "id": "casa", "type": "building", "position": [-19, 0, -10], "params": { "w": 9, "d": 7, "roof": "gable", "door": true, "material": "brick", "windows": true } },
    { "id": "fusivel", "type": "shape", "name": "Fusível", "position": [16, 0.9, -8], "collider": "trigger", "params": { "code": "F.cyl(0.12, 0.12, 0.5).mat('neon', { color: '#ffb347' })" },
      "scripts": [{ "name": "Rotate", "params": { "speed": [0, 90, 0] } }, { "name": "Pickup", "params": { "item": "Fusível", "sound": "pickup", "effect": "stars" } }] },

    { "id": "otavio", "type": "character", "name": "Otávio", "position": [4, 0, 12], "rotation": [0, 20, 0],
      "params": { "sex": "m", "age": 66, "beard": "full", "hair": { "style": "short", "color": "white" }, "hat": "cap", "outfit": { "shirt": "#3f5d7a", "shirtStyle": "long", "pants": "#3a352c" } },
      "scripts": [{ "name": "NPC", "params": { "name": "Otávio", "lines": ["O farol apagou de novo…", "A chave do depósito caiu perto do poço, atrás das pedras.", "O fusível está no depósito. Cuidado com a fogueira!"] } }] },
    { "id": "bilhete", "type": "note", "position": [7, 0, 4], "params": { "title": "Aviso", "text": "Depósito trancado. A chave fica perto do poço. — O faroleiro" } },

    { "id": "poco", "type": "prefab", "position": [-4, 0, -26], "params": { "prefab": "well" } },
    { "id": "chave", "type": "shape", "name": "Chave do depósito", "position": [-8, 0.8, -24], "collider": "trigger", "params": { "code": "F.torus(0.14, 0.04).add(F.cyl(0.035, 0.035, 0.4).move(0, -0.33, 0)).mat('gold')" },
      "scripts": [{ "name": "Rotate", "params": { "speed": [0, 90, 0] } }, { "name": "Pickup", "params": { "item": "Chave do depósito", "sound": "pickup", "effect": "stars" } }] },

    { "id": "fogueira", "type": "effect", "position": [6, 0, -14], "params": { "effect": "fire" }, "som3d": { "id": "fire", "loop": true, "radius": 14 } },
    { "id": "queima", "type": "trigger", "position": [6, 0.5, -14], "params": { "size": [1.6, 1.5, 1.6], "visible": false }, "scripts": [{ "name": "Hazard", "params": { "damage": 8, "interval": 0.6 } }] },

    { "id": "mata", "type": "scatter", "params": { "prefab": ["tree", "pine", "bush", "rock"], "count": 46, "area": [-42, -42, 42, 42], "avoid": [[-24, -14, 26, 30], [-14, -32, 14, -12]], "scale": [0.8, 1.3], "seed": 11 } },
    { "id": "relva", "type": "grass", "position": [0, 0, 14], "params": { "size": [34, 26], "density": 0.7, "flowers": true } },

    { "id": "chegada", "type": "trigger", "position": [22, 1, 14], "params": { "size": [4, 3, 4], "visible": false },
      "scripts": [{ "name": "Goal", "params": { "title": "O farol voltou!", "message": "Os barcos já podem voltar para casa.", "bloqueado": "Ainda falta:", "requer": { "itens": ["Fusível"], "conversas": ["Otávio"] } } }] }
  ]
}
```

`scripts/jogo.js`
```js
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
```

### modelos/terror

`scene.json`
```json
{
  "title": "{{TITULO}}", "subtitle": "Hospital Santa Luzia. Fechado desde 1987. Alguém ainda faz a ronda.", "seed": 7, "meta": { "tempo": 3 },
  "environment": { "time": 5.4, "clouds": 0.8, "fog": 0.012, "fogColor": "#07090c", "exposure": 0.8, "stars": false },
  "post": { "bloom": true, "bloomStrength": 0.3, "ao": true, "vignette": 0.5, "contrast": 1.08, "saturation": 0.8 },
  "player": { "mode": "fps", "position": [3.4, 0, 12], "yaw": 57, "speed": 2.6, "runSpeed": 4.6, "health": 100, "flashlight": true },
  "ui": { "menu": true, "intro": "Você acordou numa cama da enfermaria. O prédio está sem luz e a saída, trancada. Tem alguém andando no corredor. F liga e desliga a lanterna.", "hud": { "health": true, "stamina": true, "crosshair": true } },
  "audio": { "ambience": ["cave", "wind"], "music": "dark" },
  "bindings": { "flashlight": ["KeyF"] },
  "quests": [{ "id": "fuga", "title": "Saia do hospital", "steps": ["Leia o bilhete na enfermaria", "Ache os 2 fusíveis", "Ache o cartão de acesso", "Religue a força e abra a saída no fim do corredor"] }],
  "objects": [
    { "id": "chao", "type": "terrain", "params": { "size": 120, "height": 0.6, "mountains": 0, "flat": [[14, 7.5, 40]] } },
    { "id": "muro", "type": "fenceRect", "params": { "rect": [-8, -8, 40, 26], "style": "wall" } },
    { "id": "hospital", "type": "facility", "position": [0, 0, 0],
      "params": { "bay": 7, "roomDepth": 6, "corridor": 3, "floors": 1, "rooms": ["ward", "reception", "emergency", "office"], "back": ["lab", "storage", "bathroom", "ward"], "tema": "hospital", "portas": { "leste": { "key": "Cartão de acesso" }, "oeste": false }, "sign": "HOSPITAL SANTA LUZIA", "furnish": true } },

    { "id": "mesa-bilhete", "type": "prefab", "position": [0.6, 0, 10.2], "params": { "prefab": "sideTable", "h": 0.6, "color": "#4a3a2c" } },
    { "id": "bilhete", "type": "note", "name": "Bilhete da enfermeira", "position": [0.6, 0.66, 10.2],
      "params": { "title": "Bilhete da enfermeira Lúcia", "text": "14 de agosto de 1987, 3h10.\n\nO doutor Anselmo não larga o plantão desde que o filho morreu na emergência. Não dorme, não fala, só anda pelo corredor conferindo leitos. Quem levanta da cama, ele traz de volta.\n\nHoje ele arrancou os dois fusíveis do quadro para ninguém abrir a saída. Vi quando escondeu um no depósito e outro na emergência. O cartão de acesso ficou na sala da diretoria.\n\nSe você acordou, não corra. Ele escuta.\n\nLúcia" } },
    { "id": "prontuario", "type": "note", "name": "Prontuário", "position": [1.5, 0.95, 3.1],
      "params": { "title": "Prontuário 0413", "text": "Paciente: Anselmo Prado, médico.\nÓbito: 15 de agosto de 1987, 3h10.\n\nObservação da ronda seguinte: leito vazio. Porta trancada por dentro." } },
    { "id": "mesa-fusivel-1", "type": "prefab", "position": [11.7, 0, 1.3], "params": { "prefab": "sideTable", "h": 0.6 } },
    { "id": "fusivel-1", "type": "shape", "name": "Fusível do depósito", "position": [11.7, 0.85, 1.3], "collider": "trigger",
      "params": { "code": "F.cyl(0.045, 0.045, 0.2).mat('ceramic', { color: '#e8dcc0' }).add(F.cyl(0.05, 0.05, 0.06).move(0, 0.12, 0).mat('copper'), F.cyl(0.05, 0.05, 0.06).move(0, -0.12, 0).mat('copper'), F.cyl(0.047, 0.047, 0.05).glow('#ffb347', 3))" },
      "scripts": [{ "name": "Rotate", "params": { "speed": [0, 60, 0] } }, { "name": "Pickup", "params": { "item": "Fusível A", "icon": "A", "sound": "metal-click" } }] },
    { "id": "carrinho-fusivel-2", "type": "prefab", "position": [16, 0, 14], "params": { "prefab": "sideTable", "h": 0.6 } },
    { "id": "fusivel-2", "type": "shape", "name": "Fusível da emergência", "position": [16, 0.85, 14], "collider": "trigger",
      "params": { "code": "F.cyl(0.045, 0.045, 0.2).mat('ceramic', { color: '#e8dcc0' }).add(F.cyl(0.05, 0.05, 0.06).move(0, 0.12, 0).mat('copper'), F.cyl(0.05, 0.05, 0.06).move(0, -0.12, 0).mat('copper'), F.cyl(0.047, 0.047, 0.05).glow('#ffb347', 3))" },
      "scripts": [{ "name": "Rotate", "params": { "speed": [0, 60, 0] } }, { "name": "Pickup", "params": { "item": "Fusível B", "icon": "B", "sound": "metal-click" } }] },
    { "id": "mesa-cartao", "type": "prefab", "position": [24, 0, 14.1], "params": { "prefab": "sideTable", "h": 0.6 } },
    { "id": "cartao", "type": "shape", "name": "Cartão de acesso", "position": [24, 0.8, 14.1], "collider": "trigger",
      "params": { "code": "F.cube(0.2, 0.13, 0.012).mat('plastic', { color: '#d8dde2' }).add(F.cube(0.2, 0.03, 0.014).move(0, 0.035, 0).glow('#ff4433', 2.5), F.cube(0.05, 0.06, 0.014).move(-0.06, -0.02, 0).mat('plastic', { color: '#33506e' }))" },
      "scripts": [{ "name": "Rotate", "params": { "speed": [0, 60, 0] } }, { "name": "Pickup", "params": { "item": "Cartão de acesso", "icon": "C", "sound": "beep" } }] },
    { "id": "mesa-kit", "type": "prefab", "position": [15.8, 0, 1.6], "params": { "prefab": "sideTable", "h": 0.6 } },
    { "id": "kit", "type": "prefab", "name": "Kit de primeiros socorros", "position": [15.8, 0.62, 1.6], "collider": "trigger", "params": { "prefab": "firstAidBox" },
      "scripts": [{ "name": "Pickup", "params": { "item": "Curativo", "heal": 50, "effect": "heal" } }] },

    { "id": "quadro", "type": "shape", "name": "Quadro de força", "position": [26.2, 1.45, 6.17], "collider": "none",
      "params": { "code": "F.cube(0.6, 0.8, 0.14).mat('metal', { color: '#5a625c' }).add(F.cube(0.5, 0.5, 0.02).move(0, -0.08, 0.075).mat('metal', { color: '#20242a' }), F.cube(0.04, 0.2, 0.05).move(0.2, 0.1, 0.09).mat('plastic', { color: '#b3261e' }))" },
      "scripts": [{ "name": "Interactable", "params": { "label": "Encaixar os fusíveis", "event": "quadro" } }] },

    { "id": "medico", "type": "character", "name": "Doutor Anselmo", "position": [21, 0, 7.5], "rotation": [0, 90, 0], "tags": ["inimigo"],
      "params": { "sex": "m", "age": 62, "height": 1.92, "build": -0.9, "skin": "pale", "hair": { "style": "bald" }, "rosto": { "olheiras": 1, "rugas": 1, "macas": 0.8, "bochechas": -1 }, "outfit": { "shirt": "#8f9a8c", "shirtStyle": "long", "pants": "#6d776c", "shoes": "none" } },
      "scripts": [{ "name": "Zombie", "params": { "imortal": true, "speed": 0.9, "runSpeed": 2.9, "damage": 14, "rate": 1.4, "sight": 11, "hearing": 14 } }] },

    { "id": "poste", "type": "prefab", "position": [33.5, 0, 11.5], "params": { "prefab": "streetLamp", "color": "#ffd9a0", "intensity": 10 } },
    { "id": "luz-rua", "type": "light", "position": [32, 4, 8.5], "params": { "kind": "point", "color": "#ffcf95", "intensity": 30, "distance": 18, "flicker": true } },
    { "id": "ambulancia", "type": "prefab", "position": [35, 0, 3.5], "rotation": [0, 90, 0], "params": { "prefab": "ambulance" } },

    { "id": "fim", "type": "trigger", "position": [30.6, 1, 7.5], "params": { "size": [2, 3, 5], "visible": false },
      "scripts": [{ "name": "Goal", "params": { "title": "Fim do plantão", "message": "Você saiu do Santa Luzia. Atrás de você, uma voz rouca chama o próximo paciente.", "bloqueado": "Ainda não dá para sair.", "requer": { "itens": ["Fusível A", "Fusível B", "Cartão de acesso"], "notas": 1 } } }] }
  ]
}
```

`scripts/jogo.js`
```js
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
```

### modelos/cidade

`scene.json`
```json
{
  "title": "{{TITULO}}", "subtitle": "Derrube 5 prédios antes de o tempo acabar.", "seed": 3, "meta": { "tempo": 3 },
  "environment": { "time": 16.9, "clouds": 0.45, "fog": 0.0028, "ambient": 0.62, "envIntensity": 0.6 },
  "post": { "bloom": true, "ao": false, "vignette": 0.25, "bloomStrength": 0.34, "bloomThreshold": 0.85 },
  "celular": { "fpsMax": 60, "resolucao": 0.52, "resolucaoMax": 0.52, "sombras": false, "bloom": false, "ao": false },
  "player": { "mode": "fly", "position": [6, 17, 66], "yaw": 4, "flashlight": false },
  "config": { "player": { "flySpeed": 11, "flyRunSpeed": 26 } },
  "ui": { "menu": { "keys": [["W A S D", "voar"], ["Mouse", "mirar"], ["Clique", "lançar"], ["1 2 3", "trocar a carga"], ["G", "trocar o céu"], ["F", "trocar o filtro"]] }, "save": false, "preJogo": false, "hud": { "crosshair": true, "score": true } },
  "audio": { "ambience": ["wind"] },
  "bindings": { "carga1": ["Digit1"], "carga2": ["Digit2"], "carga3": ["Digit3"], "ceu": ["KeyG"], "filtro": ["KeyF"] },
  "objects": []
}
```

`scripts/jogo.js`
```js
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
```

### modelos/corrida

`scene.json`
```json
{
  "title": "{{TITULO}}", "subtitle": "Seis checkpoints, uma volta, um minuto.", "seed": 5, "meta": { "tempo": 1 },
  "environment": { "time": 16.5, "clouds": 0.35, "fog": 0.003 },
  "post": { "bloom": true, "ao": true, "vignette": 0.25 },
  "player": { "mode": "third", "position": [-6, 0, 74], "yaw": -90 },
  "config": { "vehicle": { "maxSpeed": 24, "accel": 9, "turn": 1.8 } },
  "ui": {
    "menu": { "keys": [["W / S", "acelerar / frear"], ["A / D", "virar"], ["V", "trocar a câmera"], ["E", "entrar / sair do carro"], ["R", "voltar à pista"]] },
    "intro": "Passe pelos 6 checkpoints na ordem antes de o tempo acabar. O relógio começa quando o carro anda.",
    "hud": { "crosshair": false }
  },
  "audio": { "ambience": ["wind"], "music": "adventure" },
  "objects": [
    { "id": "chao", "type": "terrain", "params": { "size": 360, "height": 1, "mountains": 0, "flat": [[0, 0, 172]] } },
    { "id": "limite", "type": "fenceRect", "params": { "rect": [-115, -115, 115, 115], "style": "metal" } }
  ]
}
```

`scripts/jogo.js`
```js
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
```

### modelos/vazio

`scene.json`
```json
{
  "title": "{{TITULO}}", "subtitle": "Escreva aqui a ideia do jogo.", "seed": 1, "meta": { "tempo": 3 },
  "environment": { "time": 17, "clouds": 0.4 },
  "post": { "bloom": true, "ao": true, "vignette": 0.25 },
  "player": { "mode": "third", "position": [0, 0, 10] },
  "ui": { "menu": true, "intro": "Bem-vindo!", "hud": { "crosshair": false } },
  "audio": { "ambience": ["wind"] },
  "objects": [
    { "id": "chao", "type": "terrain", "params": { "size": 120, "height": 1, "mountains": 0, "flat": [[0, 0, 40]] } },
    { "id": "arvores", "type": "scatter", "params": { "prefab": "tree", "count": 14, "area": [-35, -35, 35, 35], "avoid": [[-9, -9, 9, 14]], "seed": 4 } },
    { "id": "cubo", "type": "shape", "position": [0, 1, 0], "params": { "code": "F.cube(1, 1, 1, { bevel: 0.08 }).mat('gold')" }, "scripts": [{ "name": "Rotate", "params": { "speed": [0, 60, 0] } }] }
  ]
}
```

`scripts/jogo.js`
```js
import { F, G, THREE } from '../nexo/nexo.js';
/** roda uma vez, antes de o jogo começar. g = o jogo */
export default function montar(g) {
  F.ico(0.4, 1).mat('neon', { color: '#3af' }).at(3, 1.2, 0).spawn({ name: 'pedra', collider: 'none' }).motion({ y: t => Math.sin(t * 2) * 0.2 });
  g.on('play', () => g.objective('Explore o lugar'));
}
```

---

<!-- referencia/cena.md -->
# Cena: `scene.json`, tipos de objeto e scripts prontos

> Todo o formato declarativo. Monte o máximo do jogo aqui. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## `scene.json`

```jsonc
{
  "title": "Nome", "subtitle": "texto do menu", "seed": 1, "meta": { "tempo": 10 },          // tempo = minutos estimados (robô compara)
  "quality": "auto",
  "environment": { "time": 17.5, "clouds": 0.4, "fog": 0.004, "dayLength": 0, "stars": true, "exposure": 1, "fogColor": "#..." },
  "post": { "bloom": true, "ao": true, "vignette": 0.25, "bloomStrength": 0.35, "contrast": 1.04, "saturation": 1.05 },
  "player": { "mode": "third", "position": [0, 0, 8], "yaw": 0, "speed": 3.4, "runSpeed": 6.2, "jump": 4.8, "health": 100,
              "dieLoses": true, "flashlight": false, "fov": 72, "character": { /* `personagens.md` */ } },
  "config": { "player": { "flySpeed": 7, "flyRunSpeed": 16 }, "vehicle": { "maxSpeed": 14 } },
  "ui": { "menu": true, "intro": "texto", "hud": { "crosshair": true, "health": false, "stamina": false, "minimap": false, "score": false, "fps": false } },
  "audio": { "ambience": ["wind"], "music": "tense" },
  "quests": [{ "id": "q1", "title": "Título", "steps": ["Etapa 1", "Etapa 2"] }],
  "bindings": { "flashlight": ["KeyF"] }, "nav": true,
  "objects": [ /* ver Objeto */ ]
}
```
- `time`: 0–24 ou `dawn 6.1 sunrise 6.4 morning 9 noon 12.5 day 13 afternoon 15.5 golden 17.4 sunset 18.1 dusk 18.5 evening 19.3 night 22.5 midnight 0.5`.
- `player.mode`: `fps third top orbit fly none`. Frente do jogador = **−Z**; `yaw` em graus (90 → olha para −X, −90 → +X, 180 → +Z).
- `dieLoses:false` → morrer não perde o jogo (trate `game.on('death')`, receita em `receitas.md`).
- Unidades em metros, Y para cima, rotações em graus. **Todo objeto com `id` único.**

### Objeto
```jsonc
{ "id": "porta1", "name": "Porta", "type": "box", "position": [x,y,z], "rotation": [x,y,z], "scale": 1,
  "params": {}, "material": "brick" | { "preset": "brick", "color": "#aa5533" },
  "collider": "auto" | "box" | "none" | "trigger", "physics": { "mass": 1, "breakable": true, "sound": "wood" },
  "scripts": ["Rotate", { "name": "Door", "params": { "key": "chave" } }],
  "som3d": "fire" | { "id": "fire", "loop": true, "radius": 12 },
  "tags": ["inimigo"], "children": [], "visible": true, "cull": 80 }
```
`y` é a base (os tipos já assentam). **Terreno:** a altura das áreas `flat` é **0** (padrão `flatHeight: 0`), então dentro delas `y = 0`
é o chão. Fora delas use `game.physics.groundAt(x, z)` no código.
**Cuidado:** com `height` alto (≥ 3) o terreno natural fica acima de 0 e cada área plana vira um **buraco com paredão** — o robô acusa
"área isolada". Para mapas com várias áreas a pé use `height` 1–1,5 e `mountains: 0` (relevo grande = objeto próprio, ex. vulcão), ou
`flatHeight: 'auto'` (aí cada área fica na altura natural e você posiciona tudo com `groundAt`).
Mais regras que o robô cobra: **toda `water` com `forma:'organico'`** (até poças pequenas); árvores/formas geradas com `.ground()`
antes do `.at()` (senão ficam enterradas); `hud.crosshair` só em `fps` (em `third` o robô diz que a mira não apareceu);
coletáveis precisam estar alcançáveis **a pé** (o robô não voa).

**De onde o objeto é posicionado:** `building room house store facility mall hospital school roof` = **canto** (ocupam de `x` a `x+w` e de `z` a `z+d`); `prefab character car animal grass water biome` e `G.*` = **centro, apoiado no chão**; `box sphere cylinder cone capsule torus trigger` e `F.*` sem `.ground()` = **centro do volume** (cubo de 1 m no chão → `y: 0.5`); `wall walls road fenceRect scatter` usam as coordenadas em `params`, sem `position`.
**Portas de `room`:** `at` = distância do canto até o meio da porta.

### Tipos (`type` → `params`)
| tipo | params |
|---|---|
| `terrain` | `size`, `height`, `scale`, `seed`, `mountains` 0–1, `flat:[[x,z,raio],…]` (**obrigatório onde houver construção**), `flatHeight` (número ou `'auto'`), `water` |
| `water` | `size:[w,d]`, `color`, `forma:'organico'` (lago natural; sem isso é retângulo e o robô reclama), `profundidade` (bacia; orgânica padrão 6% do menor lado), `margem`, `espuma:false`, `reflect` (padrão on), `reflectivity`, `waveDistort`, `opacity`, `waves`, `speed`. Físicos boiam; o jogador nada |
| `grass` | `size:[w,d]`, `density`, `height:[min,max]`, `colors:[c1,c2]`, `flowers`, `dry`, `wind` — use `position` para o centro |
| `biome` | `preset:'humid'\|'autumn'\|'alien'\|'arid'`, `seed`, `size`, `trees` (≤400), `understory`, `density`, `spread:'even'`, `avoid:[[x,z,r]]`, `solid`, `viewDistance` — instanciado, barato; `position` = centro |
| `scatter` | `prefab:'tree'\|[...]`, `count`, `area:[x0,z0,x1,z1]`, `avoid:[[x0,z0,x1,z1]]`, `scale:[min,max]`, `seed` |
| `prefab` | `prefab:` table desk chair officeChair stool sofa armchair bed bookshelf cabinet wardrobe counter fridge stove floorLamp tableLamp ceilingLamp tv computer rug pictureFrame plant tree birch pine willow palm bush rock grassPatch crate barrel chest trashCan bench fence streetLamp column fireplace car sign note well **+ novos:** trafficLight manhole storeShelf marketStall beachUmbrella beachTowel surfboard cooler hydrant busStop dumpster vendingMachine acUnit console planeSeat escalator |
| `building` | `w`, `d`, `floors`, `floorHeight`, `material`, `color`, `windows`, `door`, `roof:'gable'\|'hip'\|'flat'\|'shed'`, `stairs`, `rooms` |
| `facility` | `rooms:[…]`, `back`, `floors`, `corridor`, `sign`, `furnish:true\|'objects'`, **`elevator:true\|{x,z,w}`** (plataforma `MovingPlatform` + poço de vidro), **`escalator:true\|{x,z,run,w}`** (escada rolante entre andares, com vão na laje) — salas: empty classroom office library bathroom storage lobby cafeteria ward lab bedroom kitchen living meeting stairs **+ store foodcourt market control** |
| `house` | `w`, `d`, `floors`, `floorHeight`, `material`, `color`, `roof`, `seed`, `furnish:false` — casa procedural com cômodos (sala/cozinha/quarto/banho/escritório), móveis e escada funcional em 2+ andares |
| `store` | `tipo:'loja'\|'mercadinho'`, `nome`, `seed`, `w`, `d`, `color` — loja com prateleiras, caixa, geladeira e letreiro |
| `mall` | `seed`, `sign` — shopping de 3 andares com lojas, praça de alimentação, escada rolante e elevador |
| `hospital` `school` | `seed`, `sign` — prédios públicos de 2 andares com quartos/salas mobiliados e elevador (hospital) |
| `ship` | `length`, `width`, `color` — navio com convés, ponte de comando (controles), cabine e refeitório |
| `plane` | `length`, `seed`, `color` — avião comercial com cabine por dentro (poltronas, bagageiro, cozinha, cockpit) e exterior completo |
| `tank` | `color`, `seed` — tanque com esteiras, torre, canhão e cabine interna |
| `elevator` | `floors`, `floorHeight`, `w` — elevador avulso (caixa de vidro + cabine que sobe/desce) |
| `sewer` | `length`, `width`, `height` — seção de túnel de esgoto com tubos, lâmpadas e escada |
| `room` | `w`, `d`, `height`, `doors:[{side,at,width,locked,key}]`, `windows`, `floor`, `ceiling`, `light` (north=z−, south=z+, west=x−, east=x+) |
| `wall` / `walls` | `from:[x,z]`,`to:[x,z]` / `path:[[x,z]…]`, `height`, `thickness`, `openings` |
| `road` | `from:[x,z]`, `to:[x,z]`, `width`, `sidewalk`, `lines`, `crosswalk` |
| `fenceRect` | `rect:[x0,z0,x1,z1]`, `style:'picket'\|'metal'\|'wall'\|'hedge'`, `gate` |
| `roof` `stairs` `slab` | telhado / escada / laje |
| `box sphere cylinder cone capsule plane torus` | `size`, `radius`, `height` + `material` |
| `shape` | `code: "F.ico(0.4,1).mat('gold')"` (variáveis `F D P S G p`) |
| `car` | `style:'sedan'\|'hatch'\|'suv'\|'sport'\|'van'\|'pickup'`, `color`, `rims:'spokes'\|'sport'\|'steel'` + `scripts:['Vehicle']` |
| `bus` `truck` `spaceship` `rifle` `pistol` | ver G |
| `animal` | `kind:'dog'\|'cat'\|'horse'\|'cow'\|'pig'\|'sheep'\|'deer'\|'bear'\|'fox'\|'rabbit'`, `color`, `size`, `ai:false` |
| `bird` `fish` · `cup mug plate glass bottle vase flower pottedPlant mushroom cactus crystal rock` | objetos gerados |
| `character` | `personagens.md` |
| `light` | `kind:'point'\|'spot'`, `color`, `intensity`, `distance`, `angle`, `shadow`, `flicker` |
| `effect` | `effect:'<preset>'`, `scale`, `rate`, `color` |
| `trigger` | `size:[w,h,d]`, `visible:false` + scripts `Goal`/`Hazard`/`Trigger`/`Teleport` |
| `sign` `note` | `text`, `title` (note lê com E) |
| `empty` `group` `spawn` `model`(`url` glb) `cloth` `scan`(`src`) | |

### Planta do `facility`

Corredor no meio, ao longo de x. `position` = canto noroeste. Com `bay` (largura da sala, 7), `roomDepth` (6.5) e `corridor` (2.8):
```
z = 0 ................ salas de "back"  (norte), porta para o corredor
z = roomDepth ........ corredor, com uma porta externa em cada ponta: oeste (x = 0) e leste (x = largura)
z = roomDepth+corridor  salas de "rooms" (sul), janelas para a frente
largura = bay × número de salas · profundidade = 2 × roomDepth + corridor
```
- Sala `i` (de 0) vai de `x = i·bay` a `(i+1)·bay`. A porta fica a 1,2 m do lado oeste no norte e a 1,2 m do lado leste no sul.
- Portas têm nome fixo: `porta-leste`, `porta-oeste`, `porta-<sala>-n1` (norte, 1ª) e `porta-<sala>-s1` (sul). `g.find('porta-office-s4').getScript('Door').params.locked = true`.
- `"portas": { "leste": { "key": "Cartão" }, "oeste": false }` tranca ou tira as das pontas. Sala trancada: um objeto no lugar do nome: `{ type: "lab", locked: true, key: "Chave" }`.
- `"luzes": false` apaga tudo, `"flicker"` faz falhar · `"tema": "hospital" | "escola" | "loja"` · `"fachada": false` · andares diferentes: `"floorsRooms": [{ "rooms": […], "back": […] }, …]`.
- Com `lobby` em `rooms`, a entrada passa a ser pela frente (sul).
- Os móveis não são entidades soltas. Para pôr um item, coloque a sua própria mesinha (`prefab` `sideTable`, 0,6 m de altura) num canto livre, ou use `"furnish": "objects"`.
- `light` com `"flicker": true` falha como lâmpada ruim.

### Scripts prontos (`scripts`)
Movimento: `Rotate{speed:[x,y,z]}` `Bob{height,speed}` `Oscillate{axis,distance,speed}` `MovingPlatform{to,speed,wait}` `PathFollow{points,speed,loop}`
`Follow{target,distance}` `Orbit{center,radius,speed}` `Wander{speed,radius,fly}` `Agent{mode:'wander'|'patrol'|'follow'|'flee',speed,points}`.
Interação: `Door{angle,locked,key,auto}` `Pickup{item,score,sound,effect,heal}` `Interactable{label,message,event}` `Note{title,text}`
`NPC{name,lines,choices}` `Chatter{lines,radius,every}`. Regras: `Trigger{event,message,once}` `Goal{title,message,requer,bloqueado}`
`Hazard{damage,interval}` `Teleport{to}` `Health{max,destroyOnDeath}` `Spawner{prefab,interval,max}`. Veículos: `Vehicle{maxSpeed,accel,turn}` `Airplane`.
Chefe = `Health` com `max ≥ 300` ou tag `chefe`; inimigo = `Health` + tag `inimigo`.

### Regra obrigatória: etapas em sequência
O jogo tem começo (`ui.menu`, `ui.intro`), objetivo (`quests`, `game.objective`), progresso (Pickup/Door com chave/NPC/notas), perigo
(Hazard/inimigos/chefe) e fim: `trigger` com `Goal` e **`params.requer`** — sem isso o robô avisa que dá para vencer indo direto ao fim.
```jsonc
{ "id": "fim", "type": "trigger", "position": [0,1,0], "params": { "size": [3,2,3], "visible": false },
  "scripts": [{ "name": "Goal", "params": { "title": "Venceu", "message": "…", "bloqueado": "A porta não abre.",
    "requer": { "itens": ["Chave A", "Chave B"] /* ou {"Moeda":5} */, "notas": 3, "conversas": ["Guardião"] } } }] }
```
Coletável de exemplo (sempre com `"collider":"trigger"`: caixa sólida vira ilha e o robô acusa "área isolada"): `{ "type":"shape", "collider":"trigger", "params":{"code":"F.ico(0.35,1).mat('gold')"}, "scripts":[{"name":"Rotate","params":{"speed":[0,90,0]}},{"name":"Bob","params":{"height":0.2,"speed":2}},{"name":"Pickup","params":{"item":"Chave A","sound":"pickup","effect":"stars"}}] }`.

---

<!-- referencia/codigo.md -->
# Código: script do jogo, mundo, câmera, jogador e eventos

> O que existe em `game` (aqui `g`) e como escrever lógica. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Script de build (`scripts/<nome>.js`)

```js
import { Nexo, F, D, S, P, G, THREE, LOOK_NAMES } from '../nexo/nexo.js';
export default function montar(g) {          // roda ANTES do jogo começar (g.ready = false); pode ser async
  const chao = (x, z) => g.physics.groundAt(x, z) ?? 0;
  // ... cria coisas com F/G/g.spawn/g.fx, liga teclas com g.key, eventos com g.on
}
```
Exports de `nexo.js`: `Nexo, THREE, TSL, F, D, P, S, G, Shape, Model, Rig, Character, Script, registerScript, registerModifier, MODIFIERS,
CONFIG_DEFAULTS, LOOK_NAMES, SONS, registrarSom, tracosHumanos, Design, design, V, scanToScene, runRobo, registerObjectType`.
`Nexo.*`: `MATERIALS` (presets), `EFFECTS` (partículas), `PREFABS`, `SCRIPTS`, `TIME_PRESETS`, `catalog()` (tudo que existe),
`registerMaterial(n,{…})`, `registerTexture`, `registerAnimatedTexture`, `script(nome,{…})`, `material`, `glowMaterial`, `rng`, `noise`.

**Pegadinhas de JS que já quebraram jogos:**
- `let/const` usados por funções chamadas **antes** da linha da declaração → `ReferenceError: Cannot access … before initialization`.
  Declare todo o estado no topo da função de build, antes de chamar as funções que montam o mundo.
- Script próprio anexado por nome na cena (`"scripts": ["Torre"]`) fica em `scripts/Torre.js` com `export default { params, start(), update(dt), onInteract(player), onTrigger(other, entered), onDamage(n, src), onDestroy() }` (`this.game`, `this.object`, `this.entity`, `this.params`).

## Ciclo do jogo e eventos

`g.state`: `loading` → `menu` → `playing` ⇄ `paused` → `ended`. A função do script roda **uma vez**, antes do menu. "Jogar de novo" recarrega a página, então o script recomeça limpo.

| para rodar a cada quadro | detalhe |
|---|---|
| `g.on('update', ({ dt, time }) => …)` ou `g.updaters.push(dt => …)` | iguais: param na pausa, `dt` já vem com câmera lenta. Confira `g.state === 'playing'` se contar tempo |
| `g.after(s, fn)` · `g.every(s, fn)` · `g.tween(…)` | seguem o tempo do jogo (pausa e câmera lenta) |

| evento (`g.on`) | recebe |
|---|---|
| `play` | nada. **Uma vez**, quando o jogador clica em Jogar: comece aqui (`carro.drive()`, `g.objective`) |
| `resume` · `pause` | nada. Toda vez que volta ou pausa |
| `update` | `{ dt, time }` |
| `pickup` | `{ item, count, entity }` |
| `talk` | `{ entity, answers }` ao falar com NPC |
| `door` | `{ entity, open }` |
| `interact` | `{ entity }` |
| `trigger` (ou o nome em `Trigger.event`) | `{ entity, other }`; só o jogador a pé dispara. Para veículo, meça a distância no `update` |
| `damage` · `death` | `{ amount, source, health }` · `{ entity }` (morreu alguém com `Health`) |
| `hit` · `break` · `explode` | impacto · `{ entity }` · `{ position, radius, damage, force }` |
| `explosao` · `desabou` | `{ tipo, position, raio }` · `{ predio, lote, position }` (cidade; uma vez por prédio) |
| `vehicleEnter` `vehicleExit` · `vehicleHit` | `{ vehicle }` · `{ vehicle, speed, hit }` |
| `win` · `lose` | o que foi passado a `g.win` / `g.lose` |

Fim por código: `g.win({ title, text })` e `g.lose({ title, text })` mostram a tela com "Jogar de novo". Jogos de voo, corrida ou tempo **não precisam** de `Goal`: o robô só cobra `requer` quando a cena tem `Goal`.
Missões: `g.quests.complete('id', 2)` conclui a 2ª etapa (aceita também `'s2'` ou o texto dela); sem o segundo valor, a próxima. Mudar o texto: `g.quests.current().step.text = 'Fusíveis: 1 de 2'`. Com missão na cena, `g.objective('…')` aparece até a etapa mudar.
Bilhete: `read` dispara quando o jogador **fecha** a leitura.

**Veículo:** WASD dirige, Espaço freia, E sai, V troca a câmera; no celular aparecem os botões. `e.drive()` entra de qualquer distância. `Vehicle{ maxSpeed (m/s, 19), accel 6, brake 16, turn 1.6 }`. Enquanto dirige, use `carro.object.position`. Reposicionar: `carro.getScript('Vehicle').speed = 0; carro.setPosition(x, y, z); carro.setRotation(0, graus, 0)`.
**Pista com curvas:** `const p = g.pista({ pontos: [[x, z], …], largura: 12, fechada: true, zebra: true })` → `p.em(t)` (posição e `ry`), `p.perto(x, z)`, `p.comprimento`. Jogo pronto: modelo `corrida`. (`road` só faz trechos retos.)
**Malha própria:** `g.add.mesh(geometria, Nexo.material('paint', { color }), { collider: 'none' })` devolve a entidade.

## Mundo, tempo, câmera, áudio (`game`)

- Hora: `g.setTime(h)` (0–24, instantâneo), `g.timeOfDay('manha'|'tarde'|'por-do-sol'|'noite'|h)`. Para um "relógio", guarde a hora numa variável e chame `setTime` no `g.on('update')`.
- Clima: `g.weather('limpo'|'nublado'|'chuva'|'tempestade'|'neve'|'nevasca'|'neblina'|'poeira')`, `g.setWeather({rain, snow})`, `g.setClouds(v)`, `g.fog({density,color})`/`g.fog(null)`.
- `g.worldKeys()` liga Digit1 manhã · 2 tarde · 3 pôr do sol · 4 noite · 5 chuva · 6 neve · 7 neblina · 8 poeira · 9 limpo · 0 tempestade.
- Cor da imagem: `g.look(nome|null)` — `LOOK_NAMES`: neutro cinema quente frio noir sepia vintage neon noite terror sonho deserto. `g.grade({exposure, contrast, saturation, temperature, vignette, grain, chromatic, bloomStrength})`.
- Câmera: `g.shake(força, {duration, freq})`, `g.cam.flash('#fff', 0.3)`, `g.cam.fade('black', 1)`, `g.cam.letterbox(true)`, `g.cam.zoom(40)`, `g.cam.slowmo(0.3, 2)`, `g.timeScale`.
- Reflexo: `g.mirror({ position, rotation, size:[w,h] })`. Ajustes: `g.tune('player'|'vehicle'|'airplane'|'camera'|'grab', {…})`.
- Mensagens: `g.toast(txt)`, `g.ui.toast(txt, segundos)`, `g.objective(txt)`, `g.read({title,text})`, `g.ui.say({speaker,text,choices})`, `g.win({title,text})`, `g.lose({…})`.
- Inventário/missões: `g.inventory.has(nome)`, `g.inventory.add({name, icon})`, `g.quests.complete(id)`.
- Achar/criar: `g.find('id'|'Nome'|'#tag')`, `g.findAll('#tag')`, `g.spawn(specJSON)` (mesmo formato do scene.json; funciona em tempo de jogo, inclusive `biome` e `trigger` com scripts), `g.destroy(q)`, `g.add.prefab('tree', {position, params})`, `g.add.instances(...)`.
- Tempo: `g.every(s, fn)` (devolve `{cancel()}`), `g.after(s, fn)`, `g.tween(obj, {'position.y': 3}, 1.2, 'outCubic')`, `g.on('update', ({dt, time}) => …)`.
- Combate: `g.shoot({ from, to | dir, speed, gravity, damage, force, explode:{radius,force,damage}, model: F.sphere(0.3).mat('lava'), owner, onHit })`, `g.explode(pos, {radius, force, damage})`, `g.field({type:'wind'|'attract'|'repel'|'vortex', position, radius, strength})`.
- Corda/mola: `g.rope([x,y,z] âncora, entidadeComFísica, { segments, color, k })`, `g.spring(a, b, {length, k})`, `g.spawner({every, max, make})`.
- Som: `g.audio.play('coin'|'pickup'|…)`, `g.som3d(id, [x,y,z])` (efeito no ponto), campo `som3d` nos objetos (laço). Ids: footstep(-wood -stone -metal -grass
  -dirt -snow -water) door-creak door-slam door-knock wood-thud wood-break punch swing gunshot laser metal-click metal-hit metal-chain glass-shatter
  explosion collapse splash drip bubbles waterfall beach rain thunder wind-gust fire bushes bush-pass leaves-walk night bird-call gull-cry bats cave-drips
  cave-ambience crowd-chatter hurt zombie-groan robot hum motor bell ding. Tudo sintetizado no jogo (sem WAV). Ambientes (`audio.ambience`): wind rain night ocean fire city cave forest waterfall. Mixagem: `som.md`.
- Eventos `g.on(nome, fn)`: ready play start pause resume update read interact pickup trigger door talk talked damage death hit break explode use weather vehicleHit vehicleExit flight throw drop win.

## Jogador, teclas, física (o que é preciso saber de cabeça)

- `g.player`: `position`, `teleport([x,y,z], yawGraus)`, `damage(n)`, `heal(n)`, `health`, `maxHealth`, `alive`, `setMode(m)`,
  `toggleFly(on?)` (voo: WASD, Espaço sobe, Ctrl desce, Shift rápido; pousa sozinho ao descer no chão), `flying`, `inVehicle`,
  `ctrl.grounded`, `ctrl.velocity`, `character`, `flashlight(on)`, `camYaw`.
- **Teclas:** `g.key(codigo|ação, fn(dt), { hold:true })` — `codigo` é `KeyboardEvent.code` (`KeyP`, `Digit1`, `BracketLeft`, `Space`…) ou uma ação
  (`forward back left right jump run crouch use fire aim pause inventory flashlight reload camera map slot1..5`). Só dispara com o jogo
  rodando e sem diálogo aberto. `g.input.held(a)`, `g.input.pressed(a)`, `g.input.move()`, `g.input.lock()`.
- **Mouse/pausa:** perder o pointer lock **pausa** o jogo. Para abrir uma interface HTML própria sem pausar: `g.cinemaMode = true;
  document.exitPointerLock()`; ao fechar: `g.cinemaMode = false; g.input.lock()`.
- **Colisão:** um objeto com collider `auto` ganha **uma caixa envolvente inteira** (OBB) — formas grandes, côncavas ou juntadas
  (vulcão, pedestais juntos num `F.join`, árvores com copa) viram um bloco invisível. Faça `spawn({ collider:'none' })` e adicione caixas certas:
  `g.physics.addBox(new THREE.Matrix4().compose(pos, quat, new THREE.Vector3(1,1,1)), [w,h,d], donoEntidade)` (o dono remove as caixas no `destroy`).
  Degrau máximo que o jogador sobe andando: **0,42 m** — empilhe caixas de 0,4 m de altura (girando 0/22,5/45/67,5°) para um morro ou vulcão escalável.
- Física de corpos: `physics:{ mass, bounce, friction, shape:'box'|'sphere', velocity, spin, drag, buoyancy, sound, breakable:{strength,pieces}, explodeOnHit }`.
- `g.grab`: E pega objeto físico, E solta, clique arremessa.

## Lógica, tempo e controles

**Em uma linha por objeto:**
```js
e.update((dt, t, e) => { e.object.rotation.y += dt; });          // todo quadro
e.motion({ y: t => Math.sin(t*2)*0.5, ry: t => t*45, s: t => 1 + Math.sin(t)*0.1 }); // posição/rotação/escala em função do tempo
e.path([[0,0,0],[5,0,0],[5,0,5]], 2, { loop: true, pingpong: false });
e.follow('player', { distance: 2, speed: 3 });   e.orbit([0,0,0], 4, 30);
e.every(1, e => ...);  e.after(2, e => ...);  e.lifetime(5);      // some depois de 5 s
e.drive();                                                         // entra no veículo (script Vehicle)
game.group('#inimigos').follow('player').every(3, e => game.shoot({ from: e.object.position, to: game.player.position }));
game.key('KeyB', () => ...);  game.key('fire', () => ...);  game.key('jump', fn, { hold: true });
game.on('update', ({ dt, time }) => ...);  game.after(2, fn);  game.every(1, fn);  game.tween(obj, { 'position.y': 3 }, 1.2, 'outCubic');
```

Scripts prontos (`Rotate`, `Door`, `Pickup`…): tabela em `cena.md`, valores padrão em `catalogo.md`.

**Script próprio** (`scripts/Nome.js` no projeto ou `Nexo.script()`):
```js
Nexo.script('Torre', {
  params: { alcance: 15 },
  start() { this.every = 0; },
  update(dt) { this.every += dt; const p = this.game.player.position;
    if (this.every > 1 && p.distanceTo(this.object.position) < this.params.alcance) { this.every = 0;
      this.game.shoot({ from: this.object.position.clone().setY(2), to: p.clone().setY(1.2), speed: 40, gravity: 0, owner: this.entity }); } },
  onInteract(player) {}, onTrigger(other, entered) {}, onDamage(n, src) {}, onDestroy() {},
});
```

**Controles:** teclado/mouse (WASD, Espaço, Shift, E, F, mouse), **controle de videogame** (Gamepad API, Bluetooth/USB),
**joystick na tela** automático no celular, **celular como controle** (`game.net.controller('sala')` + abrir
`/nexo/controle.html?sala=sala` no celular). Ações: forward back left right jump run crouch use fire aim pause inventory
flashlight reload camera map slot1..5 — `bindings` no JSON troca as teclas. `game.input.held('run')`, `pressed('jump')`, `move()`.

## API do jogo (`game`)

```js
game.add.box({...}); game.add.prefab('tree', {...}); game.add.character({...}); game.add.light({...}); game.add.effect('fire', {...});
game.add.instances('rock', [{ position, rotation, scale }, ...]);
game.build.room({...}); game.build.house({...}); game.build.facility({...}); game.build.road({...}); game.build.kit(k => {...});
game.spawn(specJSON); game.wrap(object3D, { name }); game.find('id'|'Nome'|'#tag'); game.findAll('#tag'); game.destroy(q);
game.group('#tag'); game.join(a, 'soquete', b, 'soquete'); game.placeOnGround(q);
game.setTime(18.5); game.setClouds(0.8); game.setWeather({ rain: 1 }); game.cutAbove(2.2) /* ver dentro */;
game.toast('texto'); game.objective('Vá até a porta'); game.read({ title, text }); game.ui.say({ speaker, text, choices:[{text,value}] }) → Promise (escolha); game.ui.conversation([...]);
game.quests.add({...}); game.quests.complete('id'); game.inventory.add({ name, icon }); game.inventory.has('chave');
game.win({ title, text }); game.lose({...}); game.pause(); game.play();
game.raycast(origem, direção, dist); game.pick(); game.debugColliders(true);
game.player.teleport([x,y,z]); game.player.setMode('third'); game.player.damage(10); game.player.position;
game.describe(); game.stats(); game.toJSON(); game.optimize();
```
Eventos (`game.on`): ready start pause resume update read interact pickup trigger door talk talked damage death hit break
explode use load reload screen motion speech ble serial midi controller online.

## Mundo jogável: veículos, voo, mãos, clima, câmera, reflexos e ajustes

### Modelos com peças, carros e avião
```js
const carro = G.car({ style: 'sport', color: '#c21', rims: 'sport', caliper: '#f2c200' });   // sedan|hatch|suv|sport|van|pickup
carro.part('porta_fe').color('#111');                                                       // edita uma peça
carro.add('aerofolio', F.cube(1.4, 0.04, 0.25).mat('carPaint'), { at: [0, 1.05, -2] });       // acrescenta peça
const e = carro.at(0, 0, 0).face(90).spawn({ name: 'Esportivo', scripts: ['Vehicle'] });     // E entra, dirige, E sai
e.animatePart('porta_fe', { ry: -65 }, 0.6);  e.openPart('porta_fe');  e.closePart('porta_fe');
G.airplane({ color: '#fff', stripe: '#c22' }).at(60, 0, -58).spawn({ scripts: ['Airplane'] }); // W/S motor, A/D inclina, ↑↓ sobe/desce
F.model('robo').add('corpo', F.cube(1, 1.4, 0.6)).add('braco_e', F.cyl(0.1, 0.1, 0.8), { at: [0.6, 1, 0], pivot: [0.6, 1.4, 0] });
```
**Importante:** `.rot()` gira a *geometria*; `.face(graus)` gira o *objeto*. Para veículos use sempre `.face()` (a frente do
veículo é +z). Dentro do carro: **V** alterna câmera de fora/de dentro (visão do motorista), roda do mouse aproxima.

### Jogador: voar, pegar, soltar e arremessar
`game.player.toggleFly()` (ligue numa tecla: `game.key('KeyX', () => game.player.toggleFly())`) — WASD, Espaço sobe, Ctrl desce.
**E** pega o objeto com física mais próximo (≤ `game.grab.maxMass`), **E** solta, **clique** arremessa. `game.grab.held`,
`game.grab.drop()`, `game.grab.throw(força)`. Peças de dominó: `e.push([0, 0, 1], 'top')` empurra pelo topo.

### Hora do dia e clima
`game.timeOfDay('manha'|'tarde'|'por-do-sol'|'noite'|horas)` · `game.weather('limpo'|'nublado'|'chuva'|'tempestade'|'neve'|'nevasca'|'neblina'|'poeira')`
· `game.worldKeys()` liga as teclas 1–0 (manhã, tarde, pôr do sol, noite, chuva, neve, neblina, poeira, limpo, tempestade).
`game.fog({ density: 0.03, color: '#9aa4b0' })` · `game.fog(null)`.

### Efeitos de câmera, LUT e vibração
```js
game.shake(0.6, { duration: 0.5, freq: 18, roll: 2 });   // tremor (também vibra o celular/controle; vibrate:false desliga)
game.vibrate(200);  game.vibrate([100, 50, 100], { strong: 1, weak: 0.3 }); // celular, app nativo e controle (dual-rumble)
game.cam.flash('#fff', 0.3);  await game.cam.fade('black', 1);  game.cam.fade(null, 1);   // flash e fade
game.cam.letterbox(true);  game.cam.zoom(40, 0.4);  game.cam.zoom(null);                  // faixas de cinema, zoom suave
game.cam.kick(3);  game.cam.tilt(8, 0.5);  game.cam.slowmo(0.3, 2);                       // recuo, inclinação, câmera lenta
game.look('cinema');   // LUT: cinema quente frio noir sepia vintage neon noite terror sonho deserto (LOOK_NAMES)
game.look((r, g, b) => [g, r, b], 0.8);  game.look({ lut: 'minha-lut.png' });  game.look(null); // função, imagem 256×16, desliga
game.grade({ exposure: 1.1, contrast: 1.1, saturation: 0.9, temperature: 0.3, tint: 0, vignette: 0.4,
             grain: 0.3, chromatic: 0.5, lift: 0.02, gamma: 1, gain: 1, bloom: true, bloomStrength: 0.5, ao: true });
```
Partículas: `game.fx.emit('fire'|'smoke'|'sparks'|..., { position })` ou `game.fx.custom({ rate, life, size, speed, color, gravity, ... })`.

### Reflexos reais: espelho e água (inclusive do jogador em 1ª pessoa)
```js
game.mirror({ position: [0, 1.5, -3], rotation: [0, 0, 0], size: [1.6, 2.2], color: '#f4f6f8', resolution: 0.5 });
{ "type": "water", "params": { "size": [40, 40], "reflect": true, "reflectivity": 0.9, "waveDistort": 0.012 } }
```
Em 1ª pessoa o corpo do jogador fica na camada 1: a câmera não o vê, mas espelhos, água e sombras sim
(`game.tune('player', { fpsBody: false })` desliga). A água reflete por padrão quando a qualidade ≥ 1 (`reflect: false` desliga).

### Todos os parâmetros de jogabilidade editáveis: `game.config` e `game.tune`
```js
game.tune('vehicle',  { maxSpeed: 14, accel: 5, turn: 1.6, brake: 16, grip: 1, camDistance: 6, camHeight: 2.2,
                        camStiffness: 6, camLookAhead: 0.6, camFovBoost: 10, shakeOnHit: 0.5, vibrateOnHit: true, view: 'chase' });
game.tune('airplane', { thrust: 14, maxSpeed: 75, takeoff: 24, stall: 17, roll: 1.8, pitch: 1, yaw: 0.5, camDistance: 11 });
game.tune('player',   { speed: 3.4, runSpeed: 6.2, jump: 4.8, distance: 3.6, fov: 72, sensitivity: 1, flySpeed: 7, flyRunSpeed: 16 });
game.tune('camera',   { shakeScale: 1, vibrate: true });
game.tune('grab',     { maxMass: 60, distance: 1.7, throwForce: 12 });
```
Ou na cena: `"config": { "vehicle": { "maxSpeed": 14 } }`. Um veículo específico: `scripts: [{ name: 'Vehicle', params: { maxSpeed: 30 } }]`
(os `params` da entidade têm prioridade sobre `game.config`). A câmera de perseguição não fica para trás: ela gira atrás do
veículo com `camStiffness`, abre o campo de visão com a velocidade (`camFovBoost`) e olha à frente (`camLookAhead`).
Eventos: `vehicleHit`, `vehicleExit`, `flight`, `throw`, `drop`.

### Multiplayer na mesma rede Wi-Fi (1 linha)
1. No PC: `node ferramentas/servidor-rede.mjs` (mostra o endereço, ex.: `http://192.168.0.7:8765/`).
2. No jogo: `const sala = game.multiplayer({ room: 'sala1', name: 'Ana', avatar: { gender: 'f', shirt: '#c33' } });`
3. Cada pessoa (PC ou celular na mesma Wi-Fi) abre `http://<ip-do-pc>:8765/<seu-jogo>.html`.

Sincroniza posição, direção, velocidade, ações (acenar, pegar, sentar…), voo e o veículo que cada um dirige. Chat: tecla
**Enter** ou `sala.chat('oi')` (evento `chat`). Mensagens próprias: `sala.send('evento', dados)` / `sala.on('evento', (dados, de) => …)`,
estado compartilhado: `sala.set({ placar: 3 })` / `sala.on('state', s => …)`. `sala.players` lista os outros; `sala.lan` os endereços.

---

<!-- referencia/forja.md -->
# Forja: modelar por código e geradores prontos

> `F` cria formas, `G` cria objetos completos, `P` perfis, `S` campos, `D` deformação viva. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Forja (`F`) — modelar por código

Toda forma é encadeável e termina em `.spawn(opções)` (entidade no jogo) ou `.mesh()` (Object3D).
**Primitivas:** `cube(w,h,d,{bevel,seg})` `sphere(r,{seg})` `ico(r,detail)` `cyl(rTopo,rBase,h,{seg,hseg,open})` `cone(r,h)` `pyramid(w,h)`
`prism(n,r,h)` `torus(R,r,{arc})` `capsule(r,len)` `plane(w,d,{seg})` (horizontal, XZ) `disc(r)` `ring(r1,r2)` `tetra(r)`
`lathe([[raio,y],…],{seg})` (vulcões, vasos: perfil de baixo para cima) `extrude(perfil2D,prof,{holes,bevel})` `sweep(perfil,caminho)`
`tube(caminho,r,{radial})` (caminho = `[[x,y,z],…]`; fios, cabos, nós) `loft` `surface(w,d,(x,z)=>y,seg)` `sdf(campo,{res})`
`text(str,{size,depth})` `join(...formas)` `fromObject(obj3D)` `model(nome)`.
**Perfis `P`:** `rect circle ngon star round superellipse arc`.
**Transformar (geometria):** `move rot(graus) scale shear mirror symmetry center ground align fit`. **Colocar (objeto):** `at(x,y,z)` `face(graus)`
`worldScale` `name`. `.rot()` gira a malha; `.face()` gira o objeto (use `.face()` em veículos; frente do veículo = +Z).
**Repetir:** `add array(n,[dx,dy,dz]) grid radial(n,eixo,raio) along`. **Booleanas:** `union sub intersect slice split fracture shards`.
**Modificadores:** `twist(graus,eixo) bend taper(k,eixo) stretch wave(amp,freq,eixo,aoLongo) noise(amp,freq,seed) displace warp lattice inflate
spherify subdivide smooth solidify decimate weld wireframe(espessura) vertices(fn) geometry(fn) flip stack mod`.
**Cor:** `mat(preset, opções|'#cor')` `color('#hex')` `glow('#cor', intensidade)` (brilha no bloom; ótimo p/ lâmpadas) `paint(fn)`
`gradient(c1,c2,'y')` `mottle` `flat` `smoothShade` `uv`.

**`.spawn(o)`:** `{ id, name, collider:'none'|…, physics:{…}, scripts:[…], tags:[…], reuse:true, position, rotation }`.
Entidade devolvida: `e.spin([x,y,z])` (sem física = gira para sempre), `e.motion({ y: t=>…, ry: t=>…, s: t=>… })` (y é deslocamento),
`e.update(fn)`, `e.every(s,fn)`, `e.after`, `e.path(pts,vel,{loop})`, `e.follow('player',{distance,speed})`, `e.orbit`, `e.lifetime(s)`,
`e.physics({…})`, `e.push([x,y,z])`, `e.break()`, `e.damage(n)`, `e.destroy()`, `e.object` (Object3D), `e.on('hit', fn)`.

**Deformadores ao vivo na GPU** `.live(D.x({…}))` (padrões entre parênteses):
`wave({amp .1,freq 4,speed 2,axis 'y',along 'x'})` `ripple({amp .08,freq 8,speed 3,center [0,0]})` `pulse({amp .05,speed 3})`
`noise({amp .05,freq 3,speed .5})` `twist({angle 45,speed 1,oscillate true})` `sway({amp .15,speed 1.6,height 1})` `flag({amp,freq,speed,length})`
`jiggle({amp .03,speed 8})` `melt({amount .3,speed .5})` `inflate(d)`; combinar: `.add .sub .mul .mix .mask`, peças `D.height(a,b) D.radial D.time D.x() …`.
Precisa de malha com segmentos (`{seg: 40+}`) para deformar bonito.

**SDF `S`:** `ball(c,r) ellipsoid box(c,[w,h,d],round) capsule torus(c,R,r) cyl union smooth(k,...) sub smoothSub intersect fn` + `.color('#hex')`.

**`F.text` é feito de cubinhos (voxel)** — cada letra tem dezenas de cubos. Junte todos os rótulos em **um** `F.join(...).mat(...).spawn({collider:'none'})`.
`F.text` fica de pé no plano XY, legível de +Z; `.rot(0, ry, 0)` antes do `.move()` para virar (ry 90 → legível de +X, 180 → de −Z).
Para virar algo de frente para (dx,dz): `ry = Math.atan2(dx, dz) * 180/Math.PI`.

## Geradores `G` (lista exata)

`G = { tree, TREE_KINDS, car, carDesign, carSimple, airplane, plane, part, bus, truck, spaceship, rifle, pistol, wheel, cup, mug, plate, glass,
bottle, vase, flower, pottedPlant, mushroom, cactus, crystal, rock, animal, bird, fish, alien, SPECIES, CAR_STYLES }` — todos devolvem formas da Forja.
- `G.tree({ kind, height, seed, autumn:0–1, leaves:'#cor', bark:'#cor', density })` — `G.TREE_KINDS = ['oak','birch','pine','palm','willow','dead','bush']`.
  **Não passe `height: undefined`** (monte o objeto de opções só com o que existe).
- `G.car({ style, color, rims, rimColor, caliper, glass })` — `G.CAR_STYLES = ['sedan','hatch','suv','sport','van','pickup']`. Peças: `carro.part('porta_fe')`, `e.openPart(...)`.
- `G.carDesign.many(n, seed)` → lista de variações; `G.carDesign.pool(n, nome, {optimize:'all'}, {delay})` → banco (`.pick()`).
- `G.bus({color, stripe})` · `G.truck({color, cargo})` · `G.spaceship({style:'fighter'|'shuttle'|'cruiser', color, accent, glow, seed})` · `G.airplane({color, stripe})` + `scripts:['Airplane']`.
- `G.rifle({furniture:'polymer'|'wood'|'tan', scope, stock})` · `G.pistol()` · `G.animal(kind,{color})` · `G.bird()` · `G.fish()` · `G.alien({color, headScale})`.
- `G.crystal({count})` · `G.rock({size})` · `G.cup/mug/plate/glass/bottle({color})/vase/flower/pottedPlant/mushroom/cactus()`.
Veículo dirigível: `.spawn({ name, scripts:['Vehicle'] })` (E entra/sai, V câmera de dentro). `e.deformable({radius,depth})` amassa ao bater.

## Exemplos e detalhes da Forja

`F` cria formas; cada método devolve a própria forma (encadeável). No fim, `.spawn()` coloca no jogo (ou `.mesh()` devolve o
`Object3D`). Tudo é feito na hora, no navegador.

```js
import { F, D, P, S } from './nexo/nexo.js';
F.cube(1, 1, 1, { bevel: 0.08 }).sub(F.cyl(0.3, 0.3, 2)).mat('wood').at(0, 0.5, 0).spawn();     // cubo chanfrado com furo
F.cyl(0.25, 0.25, 2, { hseg: 20 }).bend(90, 'y', 'x').mat('paint', { color: '#c33' }).spawn(); // cano dobrado
F.ico(0.6, 3).noise(0.12, 2).mat('rock').ground().spawn();                                      // pedra
F.text('NEXO', { size: 0.6, depth: 0.15 }).mat('neon', { color: '#3af' }).at(0, 2, 0).spawn();  // letreiro 3D
F.sphere(0.5, { seg: 48 }).live(D.wave({ amp: 0.08, freq: 6, speed: 3 })).mat('plastic').spawn(); // ondula na GPU
F.cube(0.3).radial(8, 'y', 1.2).mat('gold').spawn();                                            // 8 cópias em círculo
```

**Primitivas** `F.`: `cube(w,h,d,{bevel,seg})` `sphere(r,{seg})` `ico(r,detail)` `cyl(rTopo,rBase,h,{seg,hseg,open})` `cone(r,h)`
`pyramid(w,h)` `prism(n,r,h)` `torus(R,r,{arc})` `capsule(r,len)` `plane(w,d,{seg})` `disc(r)` `ring(r1,r2)` `tetra(r)`
`lathe([[raio,y],...],{seg})` (vasos, xícaras) `extrude(perfil2D,prof,{holes,bevel})` `sweep(perfil,caminho)` `tube(caminho,r)`
`loft([seção3D,...])` `surface(w,d,(x,z)=>y)` `sdf(campo,{res})` `text(str,{size,depth})` `join(...formas)` `fromObject(obj3D)`.

**Perfis 2D** `P.`: `rect(w,h)` `circle(r,n)` `ngon(n,r)` `star(n,r1,r2)` `round(w,h,r)` `superellipse(w,h,e)` `arc(r,a0,a1)`.

**Transformar:** `move(x,y,z)` `rot(x,y,z)` (graus) `scale(x,y,z)` `shear` `mirror('x')` `symmetry('x')` (espelha e junta)
`center()` `ground()` (apoia em y=0) `align(eixo,'min'|'max'|'center',valor)` `fit(w,h,d)`.
Colocação (não altera a malha): `at(x,y,z)` `face(graus)` `worldScale(s)` `name('nome')`.

**Juntar / repetir:** `add(...)` `array(n,[dx,dy,dz],[rx,ry,rz])` `grid(nx,nz,dx,dz)` `radial(n,eixo,raio,graus)` `along(caminho,n)`.

**Booleanas e corte:** `union(...)` `sub(...)` (vários cortadores) `intersect(...)` `slice([nx,ny,nz],d)` (mantém o lado de dentro)
`split(n,d)` → [a,b] `fracture(n)` → pedaços fechados `shards(n)` → pedaços rápidos.

**Modificadores:** `twist(graus,eixo)` `bend(graus,eixo,para)` `taper(k,eixo)` `stretch(k,eixo)` `wave(amp,freq,eixo,ao_longo)`
`noise(amp,freq,seed)` `displace((x,y,z,nx,ny,nz)=>d)` `warp((x,y,z)=>[x,y,z])` `lattice(fn)` `inflate(d)` `spherify(k)`
`subdivide(n)` `smooth(iter)` `solidify(espessura)` `decimate(célula)` `weld()` `apply(def,t)` (deformador fixo).
**Matemática composta:** modificadores podem ser multiplicados/condicionados com `D` (abaixo) e repetidos em laço:
`let s = F.cube(1,1,1,{seg:6}); for (let i=0;i<4;i++) s = s.twist(20).taper(0.95);`

**Cor e material:** `mat(preset, opções|'#cor')` (cor exata) · `color('#hex')` (tinge) · `glow('#cor', intensidade)` (brilha) ·
`paint((x,y,z)=>'#cor'|null)` (pinta por posição) · `gradient(c1,c2,'y')` · `mottle(qtd)` (manchas) · `flat()` / `smoothShade()` ·
`uv('box'|'sphere'|'cyl', escala)` · `socket(nome,[x,y,z],[dx,dy,dz])` (ponto de encaixe).

**Deformadores ao vivo na GPU** — `.live(def)` anima os vértices todo quadro sem custo de CPU. `D.`:
`wave({amp,freq,speed,axis,along})` `ripple({amp,freq,speed,center})` `pulse({amp,speed})` `noise({amp,freq,speed})`
`twist({angle,speed,oscillate})` `sway({amp,speed,height})` (plantas) `flag({amp,freq,speed,length})` `jiggle({amp,speed})`
`melt({amount,speed})` `inflate(d)`; peças: `num(v)` `time(vel)` `x()` `y()` `z()` `height(a,b)` `radial(a,b)` `offset([x,y,z])`
`along(eixo, escalar)` `when(cond, a, b)` `custom(jsFn, tslFn)`; operações: `.add .sub .mul .div .mask .mix .sin .cos .abs .gt .lt .pow`.
Ex.: `F.plane(2,1,{seg:30}).live(D.flag({amp:0.1}).mul(D.height(0,1)))` — bandeira que só balança na ponta.

**Esculpir com campos (SDF)** `S.`: `ball(c,r)` `ellipsoid(c,[rx,ry,rz])` `box(c,[w,h,d],round)` `capsule(a,b,r1,r2)` `torus(c,R,r)`
`cyl(c,r,h)` `union(...)` `smooth(k,...)` (funde macio) `sub(a,...)` `smoothSub(k,a,b)` `intersect(...)` `fn((x,y,z)=>d,min,max)`;
métodos `.color('#hex') .move() .rot() .mirror('x') .rough(amp) .inflate(d)`.
```js
F.sdf(S.smooth(0.15, S.ball([0,0.5,0],0.45).color('#e0a080'), S.capsule([0,0.5,0],[0,1.3,0],0.15).color('#4060c0'),
               S.ball([0,1.4,0],0.3).color('#e0a080'))).ground().spawn();   // boneco orgânico colorido
```


**Modificadores sem limite:** qualquer método vira passo de pilha e você pode registrar os seus.
```js
registerModifier('ondular', (s, amp = 0.1) => s.warp((x, y, z) => [x, y + Math.sin(z * 5) * amp, z]));   // import { registerModifier }
F.cube(1, 2, 0.4).subdivide(2).stack([['twist', 60], ['ondular', 0.08], ['noise', 0.02]]).spawn();     // pilha como dados
F.cyl(0.5, 0.5, 1.5).mod('taper', 0.4).mod(s => s.bend(30)).spawn();                                   // nome ou função
F.sphere(0.8).wireframe(0.02).mat('gold').spawn();                                                     // aramado sólido
F.cube(1).vertices(v => [v.x * (1 + 0.2 * Math.sin(v.y * 8)), v.y, v.z]);                              // por vértice (x,y,z,nx,ny,nz,u,v)
F.cube(1).geometry(geo => geo.rotateX(0.2));  F.sphere(1).flip();                                          // three.js direto; inverter faces
```

---

<!-- referencia/personagens.md -->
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

---

<!-- referencia/materiais-particulas.md -->
# Materiais, texturas e partículas

> Nomes válidos e opções. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Materiais e texturas

**Presets (`Nexo.MATERIALS`):** default plaster paint brick brickWhite concrete wood woodDark woodVarnish planks floorWood parquet tiles terrazzo
marble stone cobblestone rockWall metal steel brushedSteel chrome gold copper brass iron rust diamondPlate asphalt grass dirt sand snow rock bark
leaves foliage fabric velvet carpet leather roofTiles roofMetal ceiling plastic rubber matte ceramic paper glass frostedGlass ice mirror water skin
hair eye emissive neon lava screen · de veículos: carPaint tintGlass chromeTrim blackPlastic tire gunMetal polymer hull fur carGlass lens
carInterior seatFabric softPlastic brakeDisc caliper mirrorGlass · internos (não exponha): leafCard needleCard fernCard.

Opções (em `.mat(preset, {…})` ou `"material": {…}`): `color roughness metalness emissive emissiveIntensity opacity transparent clearcoat
transmission side:'double' scale world texture:'nome'|{name,…} hue saturation contrast brightness gamma invert posterize texRotate texOffset warp`.
**Animadas:** `animate: { scroll:[u,v], wave, waveSpeed, flow, glow, pulse, pulseDepth }` (lava já vem com flow/glow).
**Vídeo procedural:** `video: 'static'|'plasma'|'caustics'|'scanlines'|'fireplace'|<registrado>`, `videoGlow`, `videoSize`.
**Textura animada própria:** `Nexo.registerAnimatedTexture('nome', (ctx, t, w, h) => { … desenha no canvas 2D … })` — **a ordem é (ctx, t, w, h)**
(redesenha ~30×/s; o canvas não é limpo entre quadros, então pintar com alfa gera rastro). Depois use `{ video: 'nome' }`.
Material novo: `Nexo.registerMaterial('nome', { tex:'rock', c:0x2a1a14, emissive:0xff4a10, ei:2.5, r:0.9, animate:{…} })`.

## Partículas (`game.fx`)

Presets (`Nexo.EFFECTS`), **contínuos:** `fire torch candle smoke steam sparks dust magic fountain leaves fireflies portal waterfall heal electric`;
**de explosão única (burst):** `explosion hit blood stars shockwave flare fireworks confetti splash mist debris pickup`.
- `g.fx.emit(nome, { position:[x,y,z] | object, offset, scale, rate, color, light:false, override:{…} })` → emissor (`.stop()`).
  Vários presets acendem uma luz (fire, torch…): passe `light:false` quando houver muitos.
- `g.fx.burst(nome, [x,y,z], { scale, light })` — use com `g.every(2, …)` para repetir presets burst.
- `g.fx.custom({ position, rate, life:[a,b], size:[ini,fim], sprite:'soft'|'circle'|'star'|'spark'|'ring'|'square'|'smoke'|'flare',
  colors:['#fff',[r,g,b,a],…] (valores >1 brilham), shape:'sphere'|'box'|'cone'|'ring'|'disc'|'line', radius, angle, speed, vel:[x,y,z],
  gravity, drag, wind, swirl, vortex, attract, turbulence, collide, glow, size3:[w,h,d] })`.
**Fotos de partículas (automático):** com a configuração `particulas:'fotos'` (padrão), emissor contínuo longe vira uma "foto animada"
(8 quadros gravados uma vez, desenhados num quad só) e faz transição para as partículas reais ao chegar perto. `'eco'` = só fotos;
`'todas'` = sempre reais. Não precisa fazer nada no jogo; chuva/neve também escalam pela configuração.
Clima: `g.weather(...)`. Explosão completa: `g.explode(pos, {radius, force, damage})`.

---

<!-- referencia/fisica.md -->
# Física, tiros, forças, grama e tecido

> Tudo em uma linha por objeto. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Física em uma linha

Qualquer entidade (`e = forma.spawn()`, `game.find('Nome')`):

```js
e.physics({ mass: 1, bounce: 0.3, friction: 0.6, shape: 'box'|'sphere', velocity: [0,5,0], spin: [0,90,0],
            gravityScale: 1, drag: 0.02, buoyancy: 1, sound: 'thud',
            breakable: true | { strength: 5, pieces: 8, sound: 'glass', life: 5 },
            explodeOnHit: { radius: 6, force: 16, damage: 60 } });
e.push([0, 6, -3]);            // impulso
e.spin([0, 180, 0]);           // gira (com física: velocidade angular; sem: rotação contínua)
e.break({ force: 3 });         // quebra agora em pedaços com física (somem sozinhos)
e.damage(30);                  // dano (scripts Health/onDamage; quebráveis quebram com dano alto)
```
No JSON: `"physics": { "mass": 2, "breakable": { "strength": 8 }, "sound": "wood" }`.

**Mundo:**
```js
game.explode([x,y,z], { radius: 6, force: 14, damage: 60 });   // bola de fogo + onda de choque + empurra + quebra + treme a câmera
game.shoot({ from: [x,y,z], dir: [0,0,-1] | to: [x,y,z], speed: 80, gravity: -9.8, damage: 25, force: 4, bounce: 0,
             explode: { radius: 4 }, model: F.sphere(0.05), onHit: h => {} });   // projétil com trajetória e rastro
game.trajectory(origem, [vx,vy,vz], -9.8, 40, 0.05)            // pontos da parábola (mira)
game.field({ type: 'wind'|'attract'|'repel'|'vortex'|'gravity'|'drag', position, radius, strength, dir }) // campos de força
game.spring(a, b, { length, k, damping, rope })                // mola/corda entre corpos
game.rope([x,y,z], e, { segments: 6 })                         // corda pendurando uma entidade
game.spawner({ every: 1, max: 20, make: i => G.cup().at(0, 4, 0).spawn({ physics: { breakable: true, sound: 'glass' } }) });
game.timeScale = 0.3;                                          // câmera lenta
```
Água (`type:'water'`) faz corpos boiarem. Eventos: `hit`, `break`, `explode`.

## Natureza: grama e tecido

```js
game.grass({ size: [80, 80], center: [0, 0], density: 20, height: [0.25, 0.55], colors: ['#2c5418', '#93c04c'],
             dry: 0.2, flowers: 0.02, wind: 1, avoid: true, distance: 45 });   // milhares de lâminas, vento na GPU, o jogador amassa
const t = game.cloth({ position: [0, 1.6, 0], size: [1.9, 1.3], drop: true, color: '#c8463c' }); // toalha cai e cobre a mesa
game.cloth({ position: [x, 5, z], size: [1.8, 1.1], pin: 'left', color: '#1a8a4a', wind: 2 });   // bandeira no mastro
game.cloth({ ..., attach: entidade, pin: 'top' })   // capa/cortina presa a algo que se move
t.release(); t.setWind(3); t.addSphere(entidade, 0.4);
```
Árvores/arbustos/pedras em massa: `scatter`. Terreno com montanhas e água: `terrain`. Plantas balançando: `D.sway`.
Um bioma inteiro (floresta, outono, alienígena, árido) em 1 objeto: `{ type: 'biome', params: { preset: 'humid', seed: 7, size: 120 } }` — poucos draw calls (instanciado), reassenta no `terrain` de verdade.

---

<!-- referencia/combate.md -->
# Combate: armas, inimigos, mochila e lanterna

> Tudo pronto na engine; não recrie. Jogo completo de exemplo: modelo `terror`. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Inimigo que persegue e machuca

```json
{ "id": "medico", "type": "character", "name": "Doutor", "position": [21, 0, 7], "tags": ["inimigo"],
  "params": { "sex": "m", "age": 62, "skin": "pale", "outfit": { "shirt": "#8f9a8c", "pants": "#6d776c" } },
  "scripts": [{ "name": "Zombie", "params": { "hp": 100, "speed": 0.9, "runSpeed": 2.9, "damage": 14, "rate": 1.4, "sight": 11, "hearing": 14 } }] }
```
| parâmetro | padrão | o que é |
|---|---|---|
| `hp` · `imortal` | 100 · `false` | vida · `true` = não morre |
| `speed` · `runSpeed` | 0.9 · 2.5 | m/s vagando · perseguindo (jogador anda a 3.4 e corre a 6.2) |
| `damage` · `rate` · `reach` | 12 · 1.2 · 1.35 | dano por golpe · segundos entre golpes · alcance em m |
| `sight` · `hearing` | 13 · 24 | enxerga até (m, precisa de linha de visão) · ouve tiro até |
| `floorTol` | 1.6 | só persegue no mesmo andar (diferença de altura em m) |

Vaga perto de onde nasceu, persegue quem vê, desiste sem linha de visão, geme sozinho e arromba porta fechada batendo. Serve para qualquer perseguidor (guarda, monstro, robô): mude a aparência do `character`. Ao morrer dispara `zombieDeath` com `{ entity }`. Vários de uma vez: até uns 12 visíveis.
**Chefe:** `hp` ≥ 300 ou tag `chefe`. **Só anda, sem atacar:** `Agent`. **Barril que explode:** script `Explosive{ hp, radius, damage }`.
Depois de um golpe o jogador fica um instante invulnerável. Lendo bilhete ninguém o acerta. `g.on('damage', () => g.cam.flash('#7a0000', 0.35, 0.35))`: o 3º número é a força do clarão (padrão 0.85).

## Armas (1ª pessoa)

```js
g.weapons.give('pistol', { ammo: 24 });          // já na mão; clique atira, R recarrega, roda do mouse ou 1 a 5 troca
g.items.spawn('Espingarda', [4, 0, -3]);         // item no chão: E pega e vira arma
g.items.spawn('Cartuchos', [5, 0, -3], { count: 12 });
```
| id | item | dano | munição |
|---|---|---|---|
| `fists` `knife` `bat` `axe` `sword` | Mãos, Faca, Taco, Machado, Espada | 12 40 55 80 110 | não usa |
| `pistol` | Pistola | 34 | Munição 9mm |
| `shotgun` | Espingarda | 8 × 15 | Cartuchos |
| `rifle` | Fuzil (automático) | 30 | Munição 5.56 |
| `rpg` | Bazuca | 260 + explosão | Foguetes |
| `bomb` | Bomba (G arremessa) | 150 em 6 m | o próprio item |

`g.weapons.equip('knife')` · `.next()` · `.drop('axe')` · `.current`. Por código: `g.melee({ range, arc, damage })` · `g.hitscan({ from, dir, damage, range })` · projétil visível: `g.shoot` (`fisica.md`).

## Itens e mochila

`g.items.spawn('Kit médico', [x, y, z])`. Prontos: `Bandagem` (cura 25) `Kit médico` (70) `Comida enlatada` (12) `Água` (6), armas e munições acima. Qualquer nome que comece com "Chave" vira chave e abre a porta com `key` igual.
Item próprio: `g.items.define('Fusível', { desc: 'Do quadro de força', model: () => F.cyl(0.05, 0.05, 0.2).mat('ceramic') })`.
`g.backpack.open()` ou a tecla **I**. `player.backpack: 12` = capacidade. `g.inventory.has('Nome', quantidade)` · `.add('Nome', 1)` · `.remove('Nome')`.
`Pickup.icon` aceita um caractere: sem ele, todos os itens aparecem como a mesma bolinha.

## Lanterna

`"player": { "flashlight": true }` começa com ela acesa; **F** liga e desliga. Por código `g.player.flashlight(true)`, estado em `g.player.flashOn`. Ela enfraquece sozinha no que está perto.
Ajustes em `player`: `flashlightIntensity` 14 · `flashlightDistance` 40 · `flashlightAngle` 32 · `flashlightColor` · `flashlightAuto: false`.

## Porta com mais de uma condição

```js
const porta = g.find('porta-leste').getScript('Door'), abrir = porta.onInteract.bind(porta);
porta.onInteract = (...a) => { if (temEnergia) return abrir(...a); g.toast('Sem energia.'); };
```

## Terror que funciona

- Noite (`time` 0 a 5), `fog` 0.012, `exposure` 0.8, `saturation` 0.8 e a lanterna. Prédio: `facility` com `"luzes": "flicker"` ou `false`.
- Um inimigo lento e `imortal` assusta mais que dez. Batimento do coração mais rápido quando ele chega perto, sons soltos em volta (`g.som3d('door-creak', pos)`), e uma porta que bate uma vez.
- Tudo isso está montado em `modelos/terror`: `node ferramentas/novo.mjs meu-terror --modelo terror`.

## Jogar em dupla

`"multiplayer": { "lobby": true }` na cena: todos veem os mesmos inimigos, itens, portas e tiros.

---

<!-- referencia/lugares-interface.md -->
# Lugares prontos e interface

> Casas, lojas, hospital, navio… e HUD, painéis e ícones. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Lugares prontos da engine (`nexo/lugares.js`) — use antes de modelar à mão

Todos são tipos de cena (`type` + `params`), registrados automaticamente. `house`, `store`, `mall`, `hospital`, `school`, `ship`, `plane`, `tank`, `elevator`, `sewer`.
```jsonc
{ "type": "house", "position": [20, 0, 10], "params": { "w": 9, "d": 7, "floors": 2, "seed": 3 } }
{ "type": "store", "position": [40, 0, 10], "params": { "tipo": "mercadinho", "nome": "MERCADINHO DO ZÉ", "seed": 5 } }
{ "type": "mall", "position": [80, 0, 0], "params": { "seed": 21, "sign": "SHOPPING CENTRAL" } }
{ "type": "hospital", "position": [-60, 0, 0] }   { "type": "school", "position": [-60, 0, 40] }
{ "type": "ship", "position": [0, 0, -120], "rotation": [0, 90, 0] }   { "type": "plane", "position": [60, 0, -120] }
{ "type": "tank", "position": [30, 0, 50] }   { "type": "elevator", "position": [10, 0, 20], "params": { "floors": 3 } }
{ "type": "sewer", "position": [0, -3, 20], "params": { "length": 16 } }
```
- **House**: 1 andar = 3 cômodos (sala, cozinha, quarto); 2+ andares = escada no lado leste + banheiro/escritório; materiais/telhado/cor aleatórios por `seed` (ou fixe `material`, `color`, `roof`, `floor`).
- **Facility com elevador/escada rolante**: `elevator:true` cria a plataforma móvel que vai do térreo ao último andar no corredor; `escalator:true` cria a escada rolante entre cada par de andares (abre os vãos na laje e no piso/forro do corredor corretamente). Use `elevator:{x,z,w}` para posicionar.
- **Interiores**: `FURNISH.store` (prateleiras + caixa + geladeira), `FURNISH.foodcourt` (mesas, balcão, máquinas), `FURNISH.market` (barracas + caixas), `FURNISH.control` (consoles, telas, cadeiras). Também pode usar put() no seu script: `put(k, 'storeShelf', x, z, 0, { w: 1.8, seed: 2 }, r)`.
- **Rua pronta**: `road` (motorista), `prefab:'trafficLight'` (parâmetro `state:'red'|'yellow'|'green'` — use 3 estados nos cruzamentos), `prefab:'manhole'` (`open:true` com buraco escuro), `prefab:'hydrant'`, `prefab:'busStop'`, `prefab:'dumpster'`, `prefab:'vendingMachine'`, `prefab:'acUnit'` (na parede/terraço).
- **Praia**: `prefab:'beachUmbrella'`, `beachTowel`, `surfboard`, `cooler`.
- **Mercado**: `prefab:'marketStall'` (barraca com toldo listrado e frutas), `crate`, `storeShelf`.
- **Esgoto / bueiros**: espalhe `manhole` (fechado nas ruas, `open:true` onde há acesso), e sob o chão ponha seções `sewer` alinhadas (mesmo `y` negativo) formando a rede; ligue com `trigger` + `Teleport` ou escadas. Sempre verifique que dá para entrar e sair (deixe uma escotilha aberta com escada).
- **Verificação obrigatória**: depois de gerar, pergunte “se um jogador entrar aqui, consegue andar, sair e usar tudo?”. Teste com `--mapa --raio 270` e chegue a pé nos ambientes (o robô acusa área isolada/inalcançável).
- **Decoração procedural (`nexo/decoracao.js`, carregado pela engine)**: 247 prefabs novos de enfeite (sala, cozinha, quarto, banheiro, escritório, escola, hospital, rua, mercado/loja, praia, navio, avião, tanque, esgoto) com cor, tamanho e semente variáveis. Ex.: `wallPaintingA/B/Trio`, `wallClock`, `cushion`, `coffeeTable`, `fruitBowl`, `kettle`, `toaster`, `microscope`, `ivStand`, `medicalMonitor`, `wheelchair`, `oxygenTank`, `lockerUnit`, `globe`, `wallMap`, `schoolBell`, `trophyShelf`, `cashRegister`, `mannequin`, `displayCase`, `shoppingCart`, `shopClothesRack`, `produceCrate`, `fruitStandTier`, `priceSign`, `awningStriped`, `sandwichBoard`, `benchModern`, `planterBox`, `trashBinStreet`, `bicycle`, `bikeRack`, `trafficCone`, `roadSignStop`, `phoneBooth`, `kiosk`, `ambulance`, `sandcastle`, `sunbed`, `lifeguardChair`, `cargoCrate`, `ropeCoil`, `anchor`, `sewerPipeBroken`, `sewerValve`.
- **Arrumação automática**: `facility` já chama `decorarSala` (por tipo de sala: living/kitchen/bedroom/bathroom/office/classroom/library/lobby/cafeteria/ward/lab/meeting/storage/store/foodcourt/market/control/reception/emergency), `decorarCorredor` (salas `tema:'escola'` → armários e murais; `tema:'hospital'` → cadeiras de rodas, soro, cruzes; `tema:'loja'|'shopping'|'mercado'` → bancos, vasos, cartazes) e `decorarFachada` (hospital: ambulância + PRONTO-SOCORRO; escola: mastro, bicicletário, bancos; loja: placas de calçada, vasos, carrinho; mercado: toldo e caixas de frutas). Passe `tema` no `facility` e `fachada:false` para desligar. `house`/`store`/`ship`/`sewer` também já saem decorados; `road` decora a calçada por padrão (`decor:false` desliga). Use `PREFABS` como sempre ou importe `_colocarPrefab`/`decorarSala` de `nexo/decoracao.js` se precisar.

## Interface bonita da engine (`game.ui`) — não recrie HUD do zero

A engine já tem menu, opções, pausa, HUD, diálogos, leitura, toasts e CSS de vidro escuro com acento âmbar (variáveis `--nx-accent`, `--nx-ink`, `--nx-dim`, `--nx-line`). Use estas APIs novas para deixar a UI legível e bonita:
```js
// ícones SVG inline (traço = currentColor, nítidos em qualquer tela). Nomes:
// health shield squad lock unlock home coin ammo chat hand sword info star flag target order follow hold move heal eye
// + ação: jump use fire reload throw inventory nextWeapon pause map sprint crouch alt
ui.prompt(`${ui.icon('hand', 16)} ${kbd('E')} Abrir baú`);
// painel de vidro no HUD (id atualiza o mesmo painel; remove:true apaga)
ui.panel({ id: 'base', side: 'left', title: 'Base', icon: 'home', html: `Vida <b>${hp}</b> · Pop <b>${pop}</b>` });
ui.panel({ id: 'base', remove: true });
// barra de botões/chips de comando (active = botão destacado)
ui.actionBar('ordens', [
  { label: 'Seguir', icon: 'follow', active: modo === 'seguir', onClick: () => ordem('seguir') },
  { label: 'Parar', icon: 'hold', active: modo === 'parado', onClick: () => ordem('parado') },
], { title: 'Ordens' });
ui.actionBar('ordens', [], { remove: true });
```
Regras de UI (siga sempre):
1. Nunca use emoji como ícone de HUD/botão (fica feio e muda por aparelho): use `ui.icon(nome)`, texto curto ou uma bolinha colorida com legenda.
2. Prompt de interação sempre com a tecla desenhada: `kbd('E')` + verbo (“Abrir portão”, “Coletar madeira (+8)”, “Entrar no carro”).
3. Ao clicar/selecionar um personagem, mostre **quem é + estado + botões de ordem** (`ui.panel` + `ui.actionBar`) no mesmo instante — nunca só um toast.
4. Painéis grandes (construir, exército, ajuda): abas com ícone SVG + texto, botões desabilitados com o motivo visível (custo/era/requisito), título em português claro.
5. No celular, prefira `ui.toast`/`ui.prompt` (já reposicionados) e evite painéis fixos muito largos; `ui.panel` tem max-width responsivo.

## Estrutura correta por tipo de jogo (siga esta organização)

Jogos pequenos: 1 arquivo `scripts/<nome>.js`. Jogos médios/grandes (base, sobrevivência, RTS, mundo aberto): **separe em módulos** assim:
```
dados.js    // tabelas puras: RECURSOS, CONSTRUCOES, UNIDADES, ERAS, MISSOES (sem engine)
mundo.js    // monta o cenário procedural com engine (g.spawn/F/biome/facility/house) e devolve dados (M)
painel.js   // toda a UI/DOM (HUD, painel, seleção, botões) — recebe ctx com g, S, M e funções de ação
principal.js// estado S, regras (simular/update), rede (snapshot/aplicarEstado), eventos e liga tudo (ctx)
```
Regras da estrutura: (1) `dados.js` não importa engine; (2) `mundo.js` recebe `g` e devolve o mapa; (3) `painel.js` **só desenha e chama `acao({a:'...'})`**, nunca altera o estado direto; (4) `principal.js` concentra as regras e o estado `S`; (5) um arquivo só importa engine de `../nexo/nexo.js`; (6) evite variáveis globais.
Padrões por gênero (o que DEVE existir):
- **FPS / tiro**: câmera 1ª pessoa, mira, recarga/munição, portas com chave, ~3 inimigos + chefe (Health ≥ 300) e Goal com `requer`.
- **Base / estratégia (RTS)**: 36+ espaços, **cada construção com visual próprio** (silhueta/cor por tipo, nunca o mesmo prédio), painel em abas, treino de tropas, seleção de esquadrão por clique com **botões de ordem** (Seguir, Parar, Mover, Atacar), modo estrategista (V) com anel de seleção, portão que **começa fechado, abre por E ou perto do jogador e fecha ao afastar** (nunca sempre aberto), recursos coletáveis alcançáveis a pé.
- **Sobrevivência / zumbi**: ciclos dia/noite, horda noturna, bases fechadas, vida/munição, renascimento.
- **Aventura / exploração**: mapa com zonas, pontos de interesse (cidade, hospital, escola, praia, porto), missões rastreadas com marcador, NPCs com diálogo.
- **Corrida / veículos**: pista/objetos com `road`, carros `Vehicle` (scripts), checkpoints com `Trigger`, voltas e tempo no HUD (`ui.setStats`).
- **Terror / suspense**: luzes fracas com `flicker`, som ambiente, portas trancadas com chave, diário (notas) e fuga (Goal com `requer`).
- **Plataforma / puzzle**: escadas e plataformas móveis (`MovingPlatform`), checkpoints, colecionáveis, Goal ao final.

## Antes de entregar: pense como jogador (“se eu fizer isso, vai dar certo?”)

Faça esta revisão em cada jogo — é obrigatória:
- [ ] **Portão/parede**: começa fechado onde deve; dá para abrir (E ou automático) e passa-se por ele? Zumbis/inimigos ficam do lado de fora quando fechado?
- [ ] **Seleção**: clicar num personagem/veículo/esquadrão mostra **opções** (botões de ordem/ação) e elas funcionam? O anel de seleção aparece no lugar certo?
- [ ] **Construções**: cada tipo tem visual diferente e é reconhecível de longe? Nada fica idêntico nem flutuando; o jogador não fica preso dentro de paredes?
- [ ] **Passagens**: 1 m livre na frente e atrás de cada porta; 0,9 m entre móveis; nenhum móvel de parede a parede; nada sobre escada.
- [ ] **Ordem**: cada chave/bomba está antes do obstáculo dela; quem desce ou cai consegue voltar, ou não deixou nada obrigatório para trás.
- [ ] **Interiores**: portas têm 1 m+ de vão, escadas levam ao andar de cima, elevador/escada rolante levam e trazem, móveis não bloqueiam a passagem, há luz para enxergar.
- [ ] **Recursos e objetivos**: tudo que a missão pede está alcançável a pé (ou de carro/barco); nada do outro lado de parede/cerca sem porta.
- [ ] **UI**: textos em português, ícones SVG (`ui.icon`), prompt com `kbd('E')`, botões desabilitados explicam o motivo, nada de emoji feio no HUD.
- [ ] **Noite/performance**: 60 FPS no PC e no celular (perfil Equilíbrio); nada aparece do nada à vista (neblina casada com cull); sem erros no console; robô `ok:true` e nota ≥ 90.

---

<!-- referencia/receitas.md -->
# Receitas prontas

> Trechos testados para copiar. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Receitas prontas (copie)

**Pulo duplo para voar (e pulo duplo para pousar):**
```js
let ultimo = -9; const pl = g.player;
g.key('jump', () => { const agora = performance.now() / 1000, rapido = agora - ultimo < 0.45; ultimo = agora; if (pl.inVehicle) return;
  if (!pl.flying && rapido && !pl.ctrl.grounded) { pl.toggleFly(true); ultimo = -9; }
  else if (pl.flying && rapido) { pl.toggleFly(false); ultimo = -9; } });
```
**Renascer em vez de perder** (cena com `"dieLoses": false`):
```js
g.on('death', () => g.after(1.2, () => { const p = g.player; if (p.flying) p.toggleFly(false); p.alive = true; p.health = p.maxHealth; p.teleport([0, 0, 10], 0); }));
```
**Mudar a cor da água em tempo real:**
```js
const corAgua = (id, hex) => g.find(id)?.object.traverse(o => { for (const m of [].concat(o.material || [])) if (m.userData?.water) m.color.set(hex); });
```
**Fio pendurado (catenária) entre dois pontos:**
```js
const catenaria = (a, b, sag, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t - sag*4*t*(1-t), a[2]+(b[2]-a[2])*t]; });
F.tube(catenaria([0,7,0], [0,7,-14], 0.9), 0.03).mat('blackPlastic').spawn({ collider: 'none' });
```
**Rótulos baratos:** `const r = []; r.push(F.text('nome', {size:0.2, depth:0.03}).rot(0, ry, 0).move(x, y, z)); … F.join(...r).mat('paint', {color:'#f4efe2'}).spawn({collider:'none'});`
**Vulcão:** `F.lathe([[32,0],[26,3],[19,7.5],[12.5,12.5],[8,17],[6.2,20],[5.4,20.2],[4.6,19],[0.01,18.4]], {seg:72}).noise(0.35,0.12,7).mat('rock',{color:'#4a3e38'})`
+ disco `mat('lava',{animate:{flow:1.2,glow:4.5}})` na cratera + `fire`/`smoke`/`sparks` + `fx.custom` em cone com `gravity:-9.8` (chafariz de lava)
+ `trigger` com `Hazard` + escada de caixas. Rio de lava: `F.tube(pts, 0.9).scale(1, 0.4, 1)` com os `y` do caminho divididos por 0,4.
**Painel HTML** (hora, clima, cor da água): crie elementos DOM com `position:fixed; z-index:50`, abra/feche com `g.key('KeyP', …)` usando o `cinemaMode`.
**Regerar vegetação:** guarde as entidades, `e.destroy()` em todas e crie de novo com outra `seed` (`G.tree`, `g.spawn({type:'biome', …})`).

---

<!-- referencia/cidade.md -->
# Cidade infinita

> Prédios que desabam, trânsito com semáforo, pedestres, lago com mergulho. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Tudo em uma chamada: `g.cidadePronta` (`nexo/cidade-pronta.js`)

```js
export default async function montar(g) {
  const M = await g.cidadePronta({ semente: 3, lago: true, ceu: 'nuvens', cor: 'quente' });
  g.key('fire', () => M.explode('bomba', M.mira().p));
}
```
| opção | valores |
|---|---|
| `semente` | número: outra cidade |
| `lago` | `true`, `false` ou `{ x0, x1, z0, z1, nivel }` |
| `ceu` · `cor` · `parques` | nome do céu · `quente neutro frio noite` · 0 a 1 |
| `relevo` | `(x, z) => altura`, para desenhar o seu lago |
| `direto: false` | necessário no celular se a cena tiver prefabs, personagens ou `F.*` comuns |
| `limites: false` | desliga a proteção que impede a câmera de entrar em prédio e no chão |

Devolve `M`: `M.explode(tipo, pos, { raio, dano, forca })` · `M.mira(máx)` → `{ p, chao, o }` · `M.D` (demolição) · `M.cidade` · `M.ceu` · `M.cinema` · `M.vegetacao` · `M.lago` · `M.relevo(x, z)`.
| carga | raio, dano, força padrão | tiros no térreo para derrubar 7 andares |
|---|---|---|
| `missil` | 7.5, 480, 13 | 3 |
| `bomba` | 13, 900, 18 | 2 |
| `combustivel` | 12, 430, 12 | 3 |
| `mega` | 32, 1500, 26 | 1 |

`M.explode` já chama `cidade.garante`. `M.mira()` devolve `p` e `o` como `Vector3`; olhando para o céu, `p` fica a 160 m.

**Prédio marcado, certo e errado:**
```js
const alvos = M.predios({ perto: [0, 0, 0], raio: 220, n: 30 }).filter((_, i) => i % 7 === 0).slice(0, 4);     // lotes: { x, z (centro), W, D, H em metros, k }
for (const L of alvos) L.sinal = await M.marca(L, { cor: '#ff2015' });                                       // luz no telhado, visível de dia
g.on('desabou', ({ lote }) => { if (alvos.includes(lote)) { lote.sinal.dispose(); certos++; } else errados++; });
```
`M.cidade.lote(i, j)` devolve o mesmo formato, um prédio por lote, e pode ser chamado antes do Jogar. `M.cidade.dentro(x, y, z)` vira `null` quando o prédio cai.
A hora vem de `environment.time`; céus como `poente` e `estrelado` impõem a própria hora. `tempestade` já traz som de chuva e trovão. Cor: use **um** caminho, `g.filtros` (vale no PC e no celular).
No celular o modo da cidade aceita `F.*` e `G.*` pequenos (projétil, marcador), mas a luz deles fica simples; com personagens e muitos prefabs, use `direto: false`.
Eventos: `desabando`, `desabou`, `explosao`. Ruas passam em `x = M.cidade.x0 + i·37` e `z = M.cidade.z0 + j·37`.
Comece pelo modelo pronto: `node ferramentas/novo.mjs meu-jogo --modelo cidade`. O resto deste guia é para montar peça por peça ou mexer por dentro.

## Peça por peça (`nexo/cidade.js`)

Exemplo completo: `nexo/cidade-pronta.js`. Nada é carregado de arquivo de mapa: cada quadra sai de uma conta com a semente, e é sempre a mesma quando se volta a ela.

```js
export default async function montar(g) {
  const leve = g.settings.quality <= 0, P = 37;                                  // P = lado da quadra (rua incluída)
  const D = await g.demolicao({ semente: 3, vagas: true });                      // prédios reais recicláveis (física em C++)
  await g.ceus({ tipo: 'nuvens' });                                              // `ceu.md`
  const C = g.cinematografia({ cor: 'quente', luzes: leve ? 190 : 900 });        // luzes dos postes
  const V = await g.vegetacao({ arvores: 0, matos: 0 });                         // fotos + modelos 3D das plantas
  const Q = await g.cidade({ D, V, C, P, x0: 0, z0: 0, semente: 3, excluir: { x0: -95, x1: 95, z0: 33, z1: 156 } }); // excluir = área sem cidade (lago, praça sua)
  await D.pronto(); Q.inicia();                                                  // nesta ordem
  const relva = await V.relva({ area: [-222, -222, 222, 222], onde: () => 1, no: xz => Q.chao(TSL.vec3(xz.x, 0, xz.y)).gramado, ganho: leve ? 2.1 : 1.35 });
  g.env.setFog(leve ? 0.0043 : 0.0031);                                          // a neblina esconde o fim do desenho: não tire
}
```
O chão é um material só, que segue a câmera: copie `chao()` de `nexo/cidade-pronta.js`. `Q.chao(positionWorld)` devolve os nós `{ dx, dz, d, gramado, fora }` (distância às ruas).

## O que aparece em cada distância
| faixa | prédios | árvores | carros | pessoas |
|---|---|---|---|---|
| perto | peças de verdade, desabam (9 no celular, 14 no PC) | modelo 3D com cada folha | veículo da engine, 2,6 mil triângulos | foto 16×8 com passo |
| médio | caixa com foto da fachada, 1 desenho para todos | foto que gira aos poucos | 560 triângulos | igual |
| longe | igual, sumindo na neblina | não desenha | caixa | não desenha |

## API
- `Q.garante(pos, raio)` — **chame antes de qualquer explosão** (`D.explode`): transforma em prédio real o que ainda era foto.
- `Q.raio(origem, direção, máx)` → distância ou −1: mira que acerta prédio real **e** distante. Não use `D.raio` sozinho.
- `Q.dentro(x, y, z)` → `[dx, dz]` para empurrar câmera/jogador para fora de prédio em pé, ou `null`.
- `Q.lote(i, j)` → `{ tipo: 'predio' | 'parque' | 'fora', x, z, W, D, H, spec }` · `Q.estado()` → contagens · `Q.tempo` → relógio do trânsito.
- Opções: `longe` (raio em quadras), `carros`, `gente`, `arvores` (raio em quadras de cada camada), `parques` (0–1).
- Explosão (`game.explosao`) já tira do trânsito os carros atingidos (voam e queimam), espanta os pedestres e derruba árvores e postes. Prédio derrubado vira ruína e continua ruína quando se volta.

## Veículos
`import { geoVeiculo } from '../nexo/cidade.js'` → `geoVeiculo('sedan' | 'hatch' | 'suv' | 'sport' | 'van' | 'pickup' | 'bus' | 'truck', 0 | 1)`: geometria leve pronta para instanciar.
Mudou `nexo/vehicles.js`? Rode `node ferramentas/assar-carros.mjs --refaz`. Para **dirigir** um carro use o completo: `G.car({ style, color }).at(x, 0, z).spawn({ scripts: ['Vehicle'] })` (≈95 mil triângulos: poucos por cena).

## Regras de desempenho (medidas num Adreno 610)
1. Folha é o que mais custa. Não aumente `perto3d` (árvores 3D) nem `raio3d` no celular sem medir.
2. Nada de ruído (`mx_noise_*`) no pixel de folha, grama ou chão no celular: use `game._ruido` ou calcule no vértice.
3. Coisa que se repete = 1 `InstancedBufferGeometry` com a conta no vertex shader; a CPU só reescreve a lista ao mudar de quadra, uma tarefa por quadro.
4. Meça: `node ferramentas/medir-apk.mjs com.nexo.<projeto> --reabrir "fase: js"` (fps) e `node ferramentas/perfil-apk.mjs com.nexo.<projeto> "js"` (CPU por função).

## Mapas de textura e pessoas (dez/2026)
- `nexo/mapas.js`: `mapaCidade(game, 'quadra')` pinta uma quadra inteira (asfalto, faixas, calçada, bueiros) e `'fachada'` pinta térreo e andar de 5 estilos de prédio. Rua e prédio distantes usam só esse mapa, sem geometria. Estilo novo: tabela `ESTILOS`. Ver: `ferramentas/bancadas/mapas.html`.
- `nexo/povo.js`: lista `POVO` das pessoas da rua (roupa, cabelo, boné). A caminhada é gravada em `nexo/vendor/gente.bin`; mudou alguém? `node ferramentas/assar-gente.mjs` e depois `node ferramentas/assar-fotos.mjs`.

## Semáforos e buzinas (dez/2026)
- Os semáforos aparecem sozinhos em cada cruzamento e leem a mesma conta que move os carros (`verde` em `nexo/cidade.js`): ciclo de 13 s, metade para cada rua, amarelo no fim. Explosão derruba o que estiver perto.
- Buzinas saem de carros reais por perto, mais quando o sinal abre. `cidade.nervoso(1)` deixa o trânsito irritado por alguns segundos (toda explosão já faz isso).

---

<!-- referencia/explosao.md -->
# Explosões, fluidos e demolição

> Fogo, fumaça, água, plasma e prédios que caem de verdade. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

Céu: `ceu.md` · cinema, camadas e ruídos: `cinema.md` · água, praia e plantas: `agua-vegetacao.md`.

`D.predio` = poucos prédios fixos. Cidade grande = `vagas: true` + `g.cidade` (`cidade.md`).
Exemplo completo: `projetos/demolicao/scripts/demolicao.js`.

## Explosões — `nexo/explosao.js`
```js
await g.pyro.preparar();                       // no build (g.demolicao já chama)
g.explosao('bomba', [x, y, z]);                // missil bomba combustivel mega plasma poeira agua liquido lava
g.explosao('missil', p, { tamanho: 1.4, normal: [0,0,1], cor: ['#2b4dff','#bff4ff'], fumacaCor: '#222', som: false, tremor: 0.5 });
g.registrarExplosao('acido', { base: 'liquido', cor: '#58ff3a', brilho: 0.6 });
g.pyro.fogo(p, { tamanho: 3, dur: 12 });  g.pyro.sopro('fumaca', { pos: p, tamanho: 8, dur: 5, vel: [1,2,0], cor: [.4,.37,.32] });
```
`game.explosao` é só visual + som + tremor. Dano: `D.explode` (prédios) ou `g.explode(p, { fx:false, sound:false, radius, damage })` (entidades).

### Gerar um fluido novo dentro da engine — `nexo/pyrogen.js`
```js
// antes de D.pronto()/pyro.preparar(): simula no carregamento (2–4 s no PC), vira 64 fotos e fica guardado no aparelho
g.registrarExplosao('nuclear', { base: 'fogo', r: 27, gerar: { forma: 'bola', semente: 21, empuxo: 3.1, calor: 2.5, esfria: .9, fuligem: 1.5, escala: 26 } });
g.registrarExplosao('acido', { base: 'agua', r: 11, cor: '#8fdc2e', gerar: { forma: 'jatos', jatos: 60, angulo: [14, 88], largura: .03 } });
await g.explosaoAleatoria();                   // com o jogo rodando: sorteia, simula e registra 'aleatoria'
```
Formas: `bola` (coluna/cogumelo) `ar` `fumaca` `chama` `jatos`. Ajustes principais: `forca empuxo calor esfria fuligem turbulencia redemoinho expansao filamentos escala irregular duracao semente fontes:[{x,y,z,raio}]`; jatos: `jatos angulo largura espuma nevoa gravidade`. Lista completa no topo do arquivo.
Bancada para afinar: `modulos/pyro/bancada/index.html?s=[{"forma":"bola"}]`.

Atlas prontos: `bola ar terra fumaca chama agua`, simulados em 3D por `python modulos/pyro/pyro.py [nome] --previa` (Taichi + GPU NVIDIA, ~10–40 s cada).

## Demolição — `nexo/demolicao.js`
```js
const D = await g.demolicao({ semente: 3, lago: [x0,x1,z0,z1], nivel: -0.7 });
D.predio({ x, z, nx: 4, nz: 3, andares: 9, estilo: 'escritorio', cor: '#b9a68c' });  // residencial duplo escritorio vertical cortina; vãos de 4,6 m
await D.agua({ x0, x1, z0, z1, nivel });  await D.pronto();       // nesta ordem; depois de pronto() não entram prédios novos
D.explode(p, { raio: 7, dano: 480, forca: 13 });  D.raio(origem, dir, 400);  g.on('desabando' | 'desabou', …);
```
Chão plano em y = 0. Núcleo C++ em `modulos/demolicao/` (`compilar.mjs`, `testar.mjs`, `pilha.mjs`): cargas por pilar → colapso progressivo → bloco que se esmaga → entulho. Roda num Worker (`?semworker` desliga). `RESIST` controla a velocidade da queda.

## Cinema e vegetação — `nexo/cinema.js`, `nexo/vegetacao.js`
```js
const C = g.cinematografia({ cor: 'quente' });        // neutro quente frio noite; blur: 1, distorcao: 1, ciscos: 0 desliga
C.luz([x,y,z], { cor:'#ffb765', tamanho: 2.6, feixe: 6, poca: 6.5, noite: true });   // halo + estrela + risco + feixe + luz no chão, tudo imagem
const V = await g.vegetacao({ arvores: 900, matos: 9000, onde: (r, tipo) => [x, z, escala, 'betula'] /* ou null */ });  // carvalho carvalho2 betula salgueiro arbusto mato capim
```
Grama no chão todo (conta no shader, sem lista de plantas): `const R = await V.relva({ area: [x0,z0,x1,z1], onde: (x, z) => 0..1 }); const { cor, mascara } = R.no(positionWorld)` → misture no material do chão. Explosões queimam o mapa.
Lente no PC: `g.post.set({ lente: 0..2 })` (barril, desfoque e aberração nos cantos).
**Água** (`await D.agua({ x0,x1,z0,z1,nivel, vento: 1 })`): marola + ondas simuladas + relevo fino, reflexo da cena, espuma e maresia automática quando agita; `D.bateAgua(x, z, raio, força)`.
Depois de `g.demolicao()` (a paleta do celular precisa existir). Explosões acendem clarão, onda de choque, calor e arrancam as plantas sozinhas.
Distorção e blur de câmera usam o pós-processamento: só com qualidade ≥ 1 (PC). `D.agua` já reflete a cena; em outro plano use `g.refletor(y, { resolution, every, hosts })`.

## Celular
- Qualidade 0 liga `nexo/direto.js`: tone mapping dentro dos materiais, sem buffer HDR nem luzes da engine. **Todo material visível precisa usar `g._direto.material(nome, cor)` ou `g._direto.saida(rgb)`**, e o céu `g._direto.ceu()`. Se o jogo usa prefabs/personagens comuns, passe `g.demolicao({ direto: false })`.
- `"celular": { "fpsMax": 60, "resolucao": 0.55, "resolucaoMax": 0.52 }` no scene.json ajusta só o toque (o que o jogador salvou nas Opções vence, menos `resolucaoMax`, que é teto).
- `"antialias": false` em `celular` dá ~5 fps nas cenas pesadas, mas serrilha as bordas (deixe ligado se couber).
- Som no toque: `audio.leve` toca só áudio já gravado (sem reverb/HRTF/worklet ao vivo — era o que chiava). Sons sintetizados ficam em cache no aparelho.
- APK: `modulos/nativo` (C++ + assembly ARM64) compilado com o NDK: prioridade e núcleos rápidos para a GPU do WebView, ADPF e arquivos na RAM. `NexoNative.nativo()` mostra o estado, `NexoNative.desempenho(false)` desliga.

## Testar
`node ferramentas/filme.mjs projetos/<nome> "boom('bomba',0,0,8);; +0.3;; +1"` → fotos com o tempo congelado (`--url "qualidade=0&gpu=webgl"` imita o celular).
Efeito que não é fluido (portal, magia, neve): `efeitos.md`. Sons: `som.md`.
`node ferramentas/medir-apk.mjs com.nexo.<nome> --reabrir "fase: js" --foto x.png` → fps, travadas e entulho no aparelho.
Fumaça + `post.ao` risca a imagem: use `"ao": false`.

---

<!-- referencia/agua-vegetacao.md -->
# Água viva, lago, praia e vegetação densa

> Ondas, reflexo, mergulho, árvores reais e gramado. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Água: `D.agua`

```js
const D = await g.demolicao({ lago: [x0, x1, z0, z1], nivel: -0.7 });
await D.agua({ x0, x1, z0, z1, nivel: -0.7, vento: 1, relevo: (x, z) => altura });   // antes de D.pronto()
D.bateAgua(x, z, raio, força);
```
`relevo` (opcional) devolve a altura do chão em metros. Onde passa do `nivel` vira areia: praia, ilha, margem torta. A engine cria a areia molhada, a água rasa transparente, as linhas de espuma, a onda quebrando (simulação própria) e a maresia. Ilha simples: `(x, z) => 2.5 - (Math.hypot(x - cx, z - cz) / 9) ** 2`, com `Math.max(-4.5, …)`.
Sem `relevo` = tanque com cais. Outro plano que reflita: `const R = g.refletor(y, { resolution, every, folga: 1.2, hosts: [malha] })` e, no material, `R.sample(R.uvMundo(TSL.positionWorld.xz, y))`. Use sempre `uvMundo`: prende o reflexo ao mundo e ele não atrasa quando a câmera gira, mesmo com `every: 3`.

## Vegetação — `nexo/vegetacao.js`
```js
const V = await g.vegetacao({ arvores: 900, matos: 3000, semente: 4, chao: (x, z) => y,
  onde: (r, tipo) => livre ? [x, z, escala, 'betula'] : null });       // r() = aleatório; tipo = 'arvore' | 'mato'
const R = await V.relva({ area: [x0, z0, x1, z1], onde: (x, z) => 0..1 });   // grama no chão todo
const { cor, mascara } = R.no(TSL.positionWorld);                            // misture no material do chão
```
Tipos: `carvalho carvalho2 betula salgueiro coqueiro arbusto mato capim`. Explosões queimam e arrancam sozinhas; `V.explode(pos, raio)` faz por código.
Referência no celular (Adreno 610): 340 árvores e 500 matos + relva.

## Como a vegetação aparece (desde dez/2026)
- **Perto** (11 m no celular, 19 m no PC): árvore e arbusto reais, com galhos e ramos de folhas modeladas uma a uma, presos onde o galho tem folha; por dentro, um miolo escuro tapa o fundo. **Médio** (até 42 / 90 m): mesmo esqueleto, folhas maiores e menos lados no galho. **Longe**: foto de 16 lados recortada no contorno. A passagem é gradual.
- Tudo é **opaco**. Nunca volte a cartões transparentes empilhados: era o que travava ao girar perto da árvore. O pontilhado da troca só existe nas árvores que estão mudando de nível (senão a GPU não descarta as folhas escondidas).
- `game.vegetacao({ …, raio3d, raioMedio, perto3d, medio3d })`: raios e máximo por espécie. No celular, cada 30 mil triângulos custam ~1 ms: aumente raio só medindo.
- Espécie nova ou ajuste: tabela `COPAS` em `nexo/vegetacao.js` (`v` cor, `dens` ramos, `fol` tamanho da folha, `longa` ramo pendente, `mio` miolo). Depois rode `node ferramentas/assar-fotos.mjs`.
- `V.conjunto(máx).poe([{ x, z, tipo, esc, giro, tom }])`: árvores que mudam de lugar (mundo infinito).
- `V.relva({ area, onde, no, ganho, altura, aneis })`: gramado de **lâminas opacas**, calculadas no vertex shader. Cada lâmina sobe do chão numa distância só dela e já com a cor do gramado; longe há menos lâminas e mais largas, então nada "aparece". O que está atrás da câmera não vai para a GPU. `no: xz => nó 0..1` diz onde há grama (rua, calçada). `altura` multiplica o tamanho. `ganho` = brilho (2.1 no celular, 1.35 no PC).
- **Regulador** `game._detalhe` (0,35–1): se o fps cai, encolhe sozinho o raio das árvores 3D e dos carros detalhados.
- As fotos do celular já vêm prontas em `nexo/vendor/fotos`. Mudou uma planta ou pessoa? `node ferramentas/assar-fotos.mjs`.
- **Praia**: `D.agua({ relevo })` usa a ressaca simulada (32 quadros). Areia e água leem o mesmo quadro, por isso não há emenda. Água com mais de 2 m de fundo usa um material mais barato.

## Lago natural e mergulho (dez/2026)
- `D.agua({ x0, x1, z0, z1, nivel, relevo })`: `relevo(x, z)` = altura do chão. Faça o contorno **orgânico** (distância até a margem + ruído) e chegue a 0 antes da borda da caixa: assim não há lado reto. Exemplo pronto em `projetos/demolicao/scripts/demolicao.js`.
- A onda sente o fundo: freia no raso e morre na praia. Sem `relevo` ela bate na borda da caixa. `cais: true` só se houver muro de verdade.
- Mergulho é automático quando a câmera entra na água: superfície vista de baixo, luz dançando no fundo, névoa de água, som abafado. `D.submerso` diz se está embaixo.
- `D.vesteMargem(w => cor)` faz a areia virar o gramado; em `V.relva` passe `altoChao: D.alturaNo` para o capim seguir o terreno.

---

<!-- referencia/ceu.md -->
# Céus

> Nuvens volumétricas, tempestade, poente, aurora e como criar o seu. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

```js
const C = await g.ceus({ tipo: 'nuvens' });     // no build, depois de g.demolicao() se o jogo usar o modo direto do celular
await C.muda('tempestade', 4);                  // transição em 4 s; luz, sombra do céu, neblina, chuva e raios acompanham
await C.hora(18.2);   g.setTime(9);             // mudar a hora refaz a foto sozinho
g.tiposDeCeu();                                 // limpo nuvens cumulos poente nublado tempestade empoeirado estrelado aurora
```
## Criar um céu novo (só números)
```js
g.registrarCeu('marte', { base: 'empoeirado', poeira: 1, cobertura: .1, cirros: .6, sol: .8, hora: 17.6 });
g.registrarCeu('frente_fria', { cobertura: .7, densidade: 1.6, topo: 5, escala: .7, sol: .4, neblina: 1.6, chuva: .5, raios: .3 });
await C.muda('marte', 3);
```
| ajuste | efeito | faixa |
|---|---|---|
| `cobertura` | quanto do céu tem nuvem | 0–1 |
| `densidade` | nuvem rala ↔ pesada | 0.3–3 |
| `base` `topo` | altura em km (grossas = tempestade). `base` também aceita o nome de um céu para herdar | 0.8–6 |
| `escala` | menor = nuvens maiores | 0.5–2 |
| `cirros` `poeira` `estrelas` `via` `aurora` | fios altos, bruma dourada, estrelas, Via Láctea, aurora | 0–1.5 |
| `sol` `ceu` `neblina` | multiplicam as luzes da cena | 0–3 |
| `chuva` `raios` | chuva na lente; relâmpago com trovão | 0–1 |
| `hora` | hora aplicada ao entrar nesse céu · `semente` = outras nuvens | 0–24 |

Tempo: ~0,3–1 s na 1ª vez por céu e hora, depois fica no aparelho. Ver todos lado a lado:
`node ferramentas/filme.mjs modulos/pyro/bancada "+0.1" --pagina ceus.html --tam 1536x768 --nome ceus --col 1`.
Sem `g.ceus()` a engine usa o céu antigo (`environment`).

---

<!-- referencia/cinema.md -->
# Acabamento de filme

> Cor, grão, lente, luzes prontas e câmera na mão. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

Tudo é gerado ANTES (num Worker), guardado no aparelho e só sobreposto. As mesmas camadas aparecem no PC e no celular.
```js
const C = g.cinematografia({ cor: 'quente' });   // neutro quente frio noite, ou [r,g,b,saturação,contraste]
const K = await C.camadas;                       // ajustes ao vivo: K.<nome>.value
```
`K`: `grao sujeira nevoa vazamento vinheta` (1 = padrão, 0 = desliga) · `K.molhar(1)` gotas na lente · `K.sujar(1)` salpico de terra · `K.brilho(2)` clarão na lente.
Texturas de definição alta para outros usos: `await g.texturaCamada('vidro' | 'barro' | 'lente' | 'filme' | 'ar', 1024)`. Regra de aparência: sujeira precisa de contorno nítido e forma reconhecível; use 1 texel ≈ 1 pixel (borrado parece defeito).
Automático: maresia perto da água, chuva pelo céu, gotas/terra/faíscas voando para a câmera em explosões próximas, falha de imagem e câmera na mão no `game.shake()`.
Desligar: `g.cinematografia({ camadas: false })` ou `{ camadas: { grao: 0, mao: 0 } }` (`mao` = câmera na mão).

## Criar uma camada, um ruído ou um efeito novo
Skill `efeitos.md` (`game.sobrepor`, `game.placa`, `game.registrarCamada`, `game.ruido`).

## Luzes prontas
`C.luz([x,y,z], { cor, tamanho, feixe, poca, noite: true, risco })` · `C.clarao(pos, cor, força)` · `C.onda(pos, raio)` e `C.calor(pos, raio, s)` (distorção, só PC) · PC: `g.post.set({ lente: 0..2 })`.

---

<!-- referencia/filtros.md -->
# Filtros de foto e LUTs

> Claridade, textura, estrutura, drama, `.cube`, com ajuste de %. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

Já vem em todo jogo: **Opções → Filtros de imagem** tem liga/desliga, prontos, um controle de % por efeito, as LUTs e "+ arquivo .cube". Desligado não custa nada.

## Na cena
```json
"filtros": { "ligado": true, "claridade": 0.3, "textura": 0.3, "lut": "cinema", "lutForca": 0.6 }
```
É só o valor inicial: o que o jogador mudar fica guardado.

## Em código
```js
game.filtros.usar({ claridade: 0.4, drama: 0.2, lut: 'dourado', lutForca: 0.7 });   // 0 a 1
game.filtros.preset('nitido');      // original nitido estruturado drama cinema ouro noir neon terror antigo
game.filtros.proximo();             // passa para o próximo e devolve o nome
```
- **claridade**: contraste nos tons médios · **textura**: só detalhe fino · **estrutura**: aspecto duro · **drama**: abre sombras, segura luzes.
- LUTs: `cinema dourado frio filme noir sepia prata neon terror verao pastel`.

## Criar
```js
game.filtros.registrarLut('gelo', 'Gelo', (r, g, b) => [r * 0.9, g, Math.min(1, b * 1.15)]);      // conta por cor (0 a 1)
await game.filtros.carregarLut('filme', 'Meu filme', 'luts/filme.cube');                          // LUT 3D de Resolve/Photoshop
const { mix, vec3 } = TSL;                                                                        // efeito novo: aparece sozinho nas Opções
game.filtros.registrar('desbota', { nome: 'Desbotar', no: ({ cor, luz, k }) => mix(cor, vec3(luz), k) });
```
`no({ cor, luz, k, uv, media, tempo, TSL })` devolve a cor nova. `media(nivel)` = cor média em volta (1 = 2 px … 5 = 32 px), a base de nitidez, brilho e contraste local. Use os níveis 1.1, 2.7, 4.4 e 5.2, que já são lidos pelos prontos.

## Custo medido no celular (Adreno 610, rua que dá 60 fps)
Só LUT 55 · Nítido 53 · Drama 54 · tudo ligado 45. No PC, 60 em todos. Deixe desligado por padrão em cena pesada.

---

<!-- referencia/efeitos.md -->
# Criar qualquer efeito visual

> Pré-renderizado em camadas: na tela, no mundo ou num material. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

**Ideia única:** a conta pesada roda UMA vez no carregamento (num Worker), vira uma folha de 16 quadros (4×4) guardada no aparelho, e o jogo só lê a imagem. Por isso qualquer efeito custa 1–2 leituras de textura e roda no celular.

## 1. Escolha o caminho
| quero | use | custo no celular |
|---|---|---|
| explosão, fogo, fumaça volumosa, jato, lava, plasma | `registrarExplosao({ gerar })` (simula fluido) → `explosao.md` | médio |
| efeito na TELA toda: neve, chuva, cinza, pólen, luz tremendo | `game.sobrepor(spec)` | ~0,5 ms |
| efeito num LUGAR do mundo: portal, brasas, vapor, aura | `game.placa(spec)` | pelo tamanho na tela |
| desenho que `spec` não descreve | `game.registrarCamada(nome, função)` e depois `sobrepor`/`placa` | igual |
| ruído ou desenho dentro de um material (chão, parede, água) | `game.ruido(spec)` + nó TSL | 1 leitura |
| grão, sujeira, gotas, cor de filme, luzes, tremor | já existe → `cinema.md` | incluso |
| céu, nuvens, tempestade | já existe → `ceu.md` | incluso |
| objeto 3D repetido centenas de vezes | foto de vários lados (veja `fotografa` em `nexo/vegetacao.js`) | 1 desenho para todos |

Tudo abaixo vai no script de build (`export default async function (g) { … }`) e foi testado nos dois modos.

## 2. Só descrevendo (sem escrever desenho)
```js
const neve = await g.sobrepor(
  { semente: 3, canais: [{ tipo: 'particulas', qtd: 260, raio: [.006, .014], vento: [1, -1], brilho: [.3, .9] }] },
  { cores: ['#ffffff'], forca: .7, fps: 18, segueCamera: 1 });
const brasas = await g.placa(
  { canais: [{ tipo: 'particulas', qtd: 140, raio: [.01, .03], vento: [0, 1], brilho: [.3, 1], balanco: .03 },
             { tipo: 'ruido', escala: 3, contraste: 1.2, brilho: [0, .4] }] },
  { pos: [2, 2.4, 24], tamanho: [4, 4.6], cores: ['#ffb347', '#ff5a1a'], forca: 1.2 });
const fumaca = await g.placa({ tipo: 'ruido', escala: 4, contraste: 2.2, brilho: [0, .9] },
  { pos: [9, 2.6, 24], tamanho: [6, 5], cor: '#9aa0a8', modo: 'cobre', forca: .9 });
```
`canais`: até 4, cada um com a sua cor em `cores`. Campos:
- `tipo`: `particulas` (pontos) · `bolhas` (anéis) · `riscos` (chuva, faísca) · `cintila` (pisca) · `ruido` (nuvem) · `feixes` (luz em faixas)
- `qtd` · `raio` [mín, máx] e `balanco`, `comprimento`: fração do quadro (abaixo de .006 fica quadriculado)
- `vento` [x, y] em voltas inteiras por ciclo (`[0, 1]` sobe, `[0, -1]` cai) · `brilho` [mín, máx] · `escala`, `contraste` (ruído e feixes) · `semente`

Opções comuns: `cor`/`cores`, `forca`, `fps`, `modo: 'soma'` (luz: fogo, magia) ou `'cobre'` (matéria: fumaça, poeira), `lado` (textura; 1024).
`placa` aceita também `pos`, `tamanho` [largura, altura] em metros, `gira: 'livre' | 'pe'` (em pé, para chama e portal), `dura` (segundos: aparece, some e se apaga), `borda: false`, `ordem`.
Ao vivo: `x.forca.value = .4` · `placa.pos.set(x, y, z)` · `x.cores[0].value.set('#f00')` · `x.dispose()`.

## 3. Receita própria (qualquer desenho)
```js
g.registrarCamada('portal', (n, r) => {                      // n = lado da folha · r() = sorteio com semente · devolve RGBA n×n
  const q = n / 4, d = new Uint8Array(n * n * 4), B = Array.from({ length: 7 }, () => [1 + Math.floor(r() * 5), r() * 6.283, r() < .5 ? 1 : -1]);
  for (let f = 0; f < 16; f++) for (let y = 0; y < q; y++) for (let x = 0; x < q; x++) {
    const u = (x + .5) / q * 2 - 1, v = (y + .5) / q * 2 - 1, R = Math.hypot(u, v), a = Math.atan2(v, u); let s = 0;
    for (const [k, p, z] of B) s += Math.sin(a * k + R * 9 * z + p + z * f / 16 * 6.283);        // tempo = f/16 × 2π → emenda sozinho
    const anel = Math.exp(-(((R - .66 - s * .018) / .05) ** 2)), miolo = clamp01(.5 + s * .11) * clamp01((.68 - R) * 5) * .55;
    const i = ((f >> 2) * q + y) * n * 4 + ((f % 4) * q + x) * 4; d[i] = clamp01(anel) * 255; d[i + 1] = miolo * 255;   // canal r = anel, g = miolo
  }
  return d; });
await g.placa('portal', { pos: [-6, 3.2, 24], tamanho: [6, 6], canais: 2, cores: ['#8fd0ff', '#3a5cff'], forca: 1.6, gira: 'pe' });
```
Regras da função (roda num Worker, como texto):
1. **Pura**: só usa `n`, `r`, `spec`, `clamp`, `clamp01`. Nada de THREE, DOM, `import` ou variáveis de fora; passe valores por `{ spec: {…} }`.
2. **Emenda no tempo**: tudo que depende de `f` usa `sin/cos(f / 16 * 2π * inteiro)` ou anda um número inteiro de voltas.
3. Quadro `f` fica na coluna `f % 4`, linha `f >> 2`. Guarde **intensidade** (0–255) por canal; a cor entra depois.
4. Para `sobrepor`, emende também nas bordas (use `x / q * inteiro`). Para `placa` não precisa: ela some nas bordas.
5. Mudou a função? O cache se refaz sozinho.

## 4. Dentro de um material
```js
const t = await g.ruido({ canais: [{ tipo: 'fbm' }, { tipo: 'rachaduras', escala: 8 }] }, 256);        // fbm crista turbulencia celulas rachaduras branco
const { positionWorld: w, vec3, texture, mix, time } = TSL, a = texture(t, w.xz.mul(.12));
const cor = mix(vec3(.2, .19, .17), vec3(1, .35, .05).mul(time.mul(2).sin().mul(.2).add(.8)), a.g);         // rachadura de lava que pulsa
const m = g._direto ? g._direto.material('lava', cor) : Object.assign(new THREE.MeshStandardNodeMaterial(), { colorNode: cor });
```
`g._direto` existe só no modo celular (depois de `g.demolicao()`); ele aplica luz, neblina e cor de filme. Brilho próprio: `g._direto.saida(rgb)`.

## 5. Como ficar realista
- **Some camadas de escalas diferentes**: corpo grande e lento + detalhe fino e rápido + poucos pontos bem brilhantes. Uma camada só parece desenho animado.
- **Luz soma, matéria cobre.** Fogo = `soma` + um pouco de fumaça `cobre` atrás.
- **O efeito mexe no mundo**: acompanhe com `C.luz`/`C.clarao` (luz no chão), `g.shake()`, `g.som3d()` e, se for forte, `K.sujar()`/`K.molhar()`.
- **Nitidez**: 1 texel ≈ 1 pixel na tela. Efeito grande de perto pede `lado: 2048`; pequeno, 512.
- **Nunca troque de golpe**: anime `forca` em 0,2–0,5 s para entrar e sair.
- Contra céu claro a luz somada quase some: baixe a hora, ponha algo escuro atrás ou use `modo: 'cobre'`.
- Cor quente no centro → fria na borda; branco só no ponto mais forte.

## 6. Limites e conferência
- Celular: até 2 `sobrepor` e ~10 `placa` à vista. O que pesa é a **área coberta na tela**, não a quantidade de pontos.
- Proibido no pixel no celular: `mx_noise_*`, laços, `pow` repetido. Use `g.ruido` ou calcule no vértice (`TSL.varying`).
- Partículas soltas que nascem e morrem: `g.fx` (`materiais-particulas.md`) ou `g.pyro.sopro`.
- Veja nos dois modos antes de entregar:
```
node ferramentas/filme.mjs projetos/<nome> "cam(0,3,12,0,-2);; +1;; +0.4" --nome efeito --url "qualidade=2"
node ferramentas/filme.mjs projetos/<nome> "cam(0,3,12,0,-2);; +1;; +0.4" --nome efeito-cel --url "qualidade=0&gpu=webgl"
```

---

<!-- referencia/som.md -->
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

---

<!-- referencia/mapas.md -->
# Mapas procedurais

> Ruas, prédios, luz, vegetação, NPCs, recursos, muros e mapa infinito. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Princípios de Geração Procedural

### 1.1 Regra de Ouro: Nunca Sobrepor

Antes de posicionar qualquer objeto, mantenha uma lista `ocupados = []` de retângulos `[x0,z0,x1,z1]`. Toda função de colocação verifica colisão:

```js
function livre(x, z, w, d, margem = 1) {
  const r = [x - w/2 - margem, z - d/2 - margem, x + w/2 + margem, z + d/2 + margem];
  for (const o of ocupados) {
    if (r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]) return false;
  }
  return true;
}
function ocupar(x, z, w, d, margem = 1) {
  ocupados.push([x - w/2 - margem, z - d/2 - margem, x + w/2 + margem, z + d/2 + margem]);
}
```

Sempre chame `ocupar()` após colocar algo. Margem mínima 1 m entre construções.

### 1.2 Passagem Livre e Posição das Coisas (obrigatório)

O jogador é um corpo de **0,60 m de largura e 1,75 m de altura**, sobe degrau de até **0,42 m** e pula cerca de **1 m**. Tudo que você posiciona tem que deixar esse corpo passar.

| Situação | Regra | Erro que já aconteceu |
|---|---|---|
| Frente e fundo de porta | 1,0 m livre dos dois lados, na largura do vão | balcão a 0,41 m atrás da porta: só entrava pulando nele |
| Bancada, estante, balcão | nunca de parede a parede; deixe 1,1 m do lado da porta | pia de 6,9 m fechou o banheiro inteiro |
| Balcão de loja | no fundo ou de lado, nunca no eixo da porta | mercadinho com o caixa tampando a entrada |
| Entre móveis | 0,9 m no caminho principal, nunca menos de 0,7 m | robô e jogador presos em quinas |
| Corredor e porta | corredor 1,6 m ou mais; vão de porta 0,95 m ou mais | |
| Escada | 1,2 m livres embaixo e em cima; degrau até 0,35 m; nada sobre os degraus | |
| Móvel alto (armário, estante) | encostado na parede; nunca no meio, nem na frente de janela que ilumina | |
| Item, bilhete, chave | no piso livre ou sobre móvel, a até 2 m de onde dá para pisar | bilhete preso em sala fechada |
| Personagem, zumbi, carro parado | fora de porta, escada e corredor estreito | |

**Ordem para montar uma sala:** 1) portas, 2) reserve a área livre das portas e ligue uma porta à outra, 3) móveis grandes nas paredes sem porta, 4) móveis do meio com 0,9 m em volta, 5) enfeites, 6) itens. Se um móvel não cabe, **tire o móvel**, não aperte a passagem.

**A engine já garante isso** em `facility`, `house`, `store`, `mall`, `hospital`, `school` e `ship`: cada móvel é testado e, se fecha a porta ou isola parte da sala, é deslocado ou não entra. Prefira esses tipos a mobiliar à mão.

**Móveis soltos em script** (`spawn` de prefab) não passam por essa garantia. Reserve as portas antes e confira no fim:

```js
const livres = [];                                   // retângulos proibidos [x0, z0, x1, z1]
const reservarPorta = (x, z, eixo = 'z', vao = 1) => livres.push(eixo === 'z' ? [x - vao / 2, z - 1, x + vao / 2, z + 1] : [x - 1, z - vao / 2, x + 1, z + vao / 2]);
function movel(prefab, x, z, rot, w, d) {            // w, d = tamanho no chão já com a rotação
  const c = [x - w / 2, z - d / 2, x + w / 2, z + d / 2];
  if (livres.some(q => c[0] < q[2] && c[2] > q[0] && c[1] < q[3] && c[3] > q[1])) return null; // não cabe: fica sem
  livres.push([c[0] - 0.7, c[1] - 0.7, c[2] + 0.7, c[3] + 0.7]);                               // passagem em volta
  return g.spawn({ type: 'prefab', position: [x, 0, z], rotation: [0, rot, 0], params: { prefab } });
}
```

**Confira andando de verdade** (mesma régua do robô; não atravessa laje, parede nem vão estreito):

```js
const r = await g.alcance({ ate: ['chave', 'bilhete-1', 'saida'] });   // ids, entidades ou [x, y, z]; parte do jogador
if (!r.ok) console.warn('inalcançável:', r.presos);                    // mude a semente ou tire o que bloqueia
```

### 1.3 Chaves, Bombas e Ordem do Jogo

- **A chave vem antes da porta que ela abre**, num lugar aonde se chega sem abrir essa porta. O mesmo vale para bomba e entulho.
- Monte a corrente no papel: início → item A → obstáculo A → item B → obstáculo B → saída. Cada item fica **antes** do seu obstáculo.
- Dê mais de uma bomba quando ela for obrigatória: o jogador erra o arremesso. O raio é 6 m; ela derruba paredes e portas num raio de uns 3 m, então não deixe portão com chave tão perto do entulho.
- Não crie ida sem volta: se o jogador cair ou descer de um lugar, precisa haver caminho de volta ou nada obrigatório lá atrás.
- Mochila tem limite (12 tipos). Não obrigue a carregar mais que isso para vencer.
- O `Goal` leva `params.requer`; a saída nunca fica aberta desde o começo.

### 1.4 Grid de Células

Divida o mapa em células de 8-12 m. Cada célula recebe um tipo:

```js
const CELULA = 10;
function celula(x, z) { return [Math.floor(x / CELULA), Math.floor(z / CELULA)]; }
```

Tipos de célula: `vazio`, `construcao`, `rua`, `parque`, `agua`, `vegetacao`, `npc`, `item`, `inimigo`.

### 1.5 Zonas do Mapa

Todo mapa tem zonas concêntricas:

- **Centro (raio 0-30 m):** área principal, base do jogador, spawn.
- **Anel 1 (30-80 m):** construções residenciais e comerciais.
- **Anel 2 (80-150 m):** construções grandes (escolas, hospitais, igrejas), parques.
- **Borda (150-250 m):** natureza, montanhas, água, inimigos.
- **Além (250+ m):** fronteira do mundo, montanhas, mar.

Nunca coloque construções no centro a menos que seja a base do jogador.

### 1.6 Altura do Terreno

Sempre use `g.physics.groundAt(x, z)` para posicionar objetos no chão. Em áreas `flat`, a altura é 0.

```js
const y = (x, z) => g.physics.groundAt(x, z) ?? 0;
```

Para construções em áreas flat, `y = 0`. Para objetos na natureza, `y = groundAt(x, z)`.

### 1.7 Semente Determinística

Use uma semente para geração reprodutível:

```js
function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const r = rng(scene.seed || 42);
```

Toda decisão de colocação usa `r()` para ser reprodutível.

## Geração de Ruas

### 2.1 Grade de Ruas

```js
function gerarRuas(cx, cz, raio, espacamento = 30) {
  const ruas = [];
  for (let x = -raio; x <= raio; x += espacamento) {
    ruas.push({ from: [x, -raio], to: [x, raio], width: 6, sidewalk: 1.5 });
    ocupar(x, 0, 6, raio * 2, 3);
  }
  for (let z = -raio; z <= raio; z += espacamento) {
    ruas.push({ from: [-raio, z], to: [raio, z], width: 6, sidewalk: 1.5 });
    ocupar(0, z, raio * 2, 6, 3);
  }
  return ruas;
}
```

### 2.2 Ruas Curvas e Orgânicas
Para mapas naturais ou orgânicos, use caminhos curvos:

```js
function ruaCurva(from, to, width, segmentos = 8) {
  const pts = [];
  for (let i = 0; i <= segmentos; i++) {
    const t = i / segmentos;
    const x = from[0] + (to[0] - from[0]) * t + Math.sin(t * Math.PI) * 3;
    const z = from[1] + (to[1] - from[1]) * t + Math.cos(t * Math.PI) * 2;
    pts.push([x, z]);
  }
  return g.pista({ pontos: pts, largura: width });                 // road só faz trechos retos; curva é com pista
}
```

### 2.3 Interseções

Em cada interseção, coloque um sinal de trânsito ou poste de luz:

```js
function colocarSinal(x, z) {
  g.spawn({ id: 'sinal-' + x + '-' + z, type: 'prefab', position: [x, 0, z], params: { prefab: 'sign' } });
  // ou poste de luz
  g.spawn({ id: 'poste-' + x + '-' + z, type: 'prefab', position: [x + 2, 0, z + 2], params: { prefab: 'streetLamp', on: Math.random() > 0.3 } });
}
```

> **Atenção à posição:** `building`, `house`, `store`, `facility`, `hospital`, `school` são postos pelo **canto**. Para centrar em `(cx, cz)` com largura `w` e profundidade `d`, use `position: [cx - w / 2, 0, cz - d / 2]`.

## Geração de Construções

### 3.1 Tipos de Construção e Tamanhos

| Tipo | Tamanho (w×d) | Andares | Uso |
|---|---|---|---|
| Casa pequena | 8×7 | 1 | Residencial |
| Casa média | 10×9 | 1-2 | Residencial |
| Casa grande | 14×11 | 2 | Residencial |
| Apartamento | 16×12 | 3-4 | Residencial |
| Loja | 12×8 | 1 | Comercial |
| Mercado | 18×12 | 1 | Comercial |
| Escola | 22×16 | 2 | Educação |
| Hospital | 24×18 | 2-3 | Saúde |
| Igreja | 16×20 | 1 | Religião |
| Biblioteca | 20×14 | 2 | Cultura |
| Prefeitura | 20×16 | 2 | Governo |
| Fábrica | 26×20 | 1 | Indústria |
| Galpão | 18×14 | 1 | Armazenamento |

### 3.2 Posicionamento em Lotes

Cada construção ocupa um lote de 20×20 m (construção + jardim/estacionamento):

```js
function gerarLotes(cx, cz, raio) {
  const lotes = [];
  const esp = 24;
  for (let x = cx - raio; x <= cx + raio; x += esp) {
    for (let z = cz - raio; z <= cz + raio; z += esp) {
      if (Math.hypot(x - cx, z - cz) < 20) continue; // não no centro
      if (Math.hypot(x - cx, z - cz) > raio) continue;
      lotes.push({ x, z, tipo: escolherTipo(x, z, cx, cz) });
    }
  }
  return lotes;
}
```

### 3.3 Escolha de Tipo por Zona

```js
function escolherTipo(x, z, cx, cz) {
  const dist = Math.hypot(x - cx, z - cz);
  const r = rng(x * 1000 + z);
  if (dist < 50) return r() > 0.5 ? 'casa_pequena' : 'casa_media';
  if (dist < 100) return r() > 0.4 ? 'casa_grande' : 'loja';
  if (dist < 150) {
    const tipos = ['escola', 'hospital', 'igreja', 'biblioteca', 'mercado', 'apartamento'];
    return tipos[Math.floor(r() * tipos.length)];
  }
  return r() > 0.6 ? 'galpao' : 'fabrica';
}
```

### 3.4 Preenchimento de Interiores

Prefira `house` (já vem mobiliada com a passagem garantida). Para mobiliar à mão, use `reservarPorta` e `movel` da seção 1.2:

```js
function mobiliarCasa(cx, cz, rot, tamanho) {
  reservarPorta(cx, cz + 4);                       // primeiro a porta: 1 m livre de cada lado
  movel('bed', cx - 2, cz - 2, rot, 1.6, 2.1);     // depois os móveis, dos grandes para os pequenos, encostados nas paredes
  movel('table', cx + 2.2, cz, rot, 1.4, 0.8);
  movel('wardrobe', cx - 3, cz + 1.5, 90, 0.6, 1.2);
  // estante (chance)
  if (Math.random() > 0.5) movel('bookshelf', cx + 3, cz - 2.6, rot, 1, 0.35);
  movel('plant', cx + 0.6, cz - 3, 0, 0.4, 0.4);
}
```

### 3.5 Itens Colecionáveis em Casas

Distribua itens em casas de forma procedural:

```js
const ITENS_CASA = ['moeda', 'comida', 'municao', 'chave', 'nota', 'remedio'];
function colocarItensCasa(cx, cz, rot) {
  const n = 1 + Math.floor(Math.random() * 3); // 1-3 itens
  for (let i = 0; i < n; i++) {
    const lx = (Math.random() - 0.5) * 4;
    const lz = (Math.random() - 0.5) * 4;
    const item = ITENS_CASA[Math.floor(Math.random() * ITENS_CASA.length)];
    g.spawn({ type: 'prefab', position: [cx + lx, 0.9, cz + lz], rotation: [0, rot, 0],
      params: { prefab: 'chest' }, scripts: [{ name: 'Pickup', params: { item, sound: 'pickup', effect: 'stars' } }],
      collider: 'trigger' });
  }
}
```

### 3.6 Inimigos em Construções
Algumas construções podem ter inimigos dentro (dungeons, casas assombradas, etc.):

```js
function colocarInimigoCasa(cx, cz, rot, chance = 0.3) {
  if (Math.random() > chance) return;
  const n = 1 + Math.floor(Math.random() * 2);
  for (let i = 0; i < n; i++) {
    g.spawn({ type: 'character', position: [cx + (Math.random()-0.5)*3, 0, cz + (Math.random()-0.5)*3],
      params: { sex: 'm', ai: 'wander', tags: ['inimigo'], health: 30 } });
  }
}
```

## Iluminação Noturna

### 4.1 Postes de Luz

Coloque postes a cada 25-30 m nas ruas. Alguns acesos, outros quebrados:

```js
function iluminarRuas(ruas) {
  for (const rua of ruas) {
    const dx = rua.to[0] - rua.from[0];
    const dz = rua.to[1] - rua.from[1];
    const len = Math.hypot(dx, dz);
    const n = Math.floor(len / 28);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x = rua.from[0] + dx * t + (Math.random() > 0.5 ? 4 : -4);
      const z = rua.from[1] + dz * t;
      const aceso = Math.random() > 0.35; // 65% acesos
      g.spawn({ id: 'poste-' + x.toFixed(0) + '-' + z.toFixed(0), type: 'prefab',
        position: [x, 0, z], params: { prefab: 'streetLamp', on: aceso } });
      if (aceso) {
        g.spawn({ type: 'light', position: [x, 4, z], params: { kind: 'point', color: '#ffcc88', intensity: 0.8, distance: 18, flicker: 0.05 } });
      }
    }
  }
}
```

### 4.2 Luzes em Construções

Construções com `lights: true` já têm iluminação interna. Adicione luzes externas em portas:

```js
function luzPorta(cx, cz, rot) {
  const [lx, lz] = girar(rot, 0, 3); // frente da casa
  g.spawn({ type: 'light', position: [cx + lx, 2.5, cz + lz], params: { kind: 'point', color: '#ffaa66', intensity: 0.5, distance: 8 } });
}
```

### 4.3 Luzes de Emergência

Em hospitais e prédios públicos, adicione luzes de emergência vermelhas:

```js
g.spawn({ type: 'light', position: [cx, 3, cz], params: { kind: 'point', color: '#ff3333', intensity: 0.4, distance: 6, flicker: 0.3 } });
```

## Vegetação e Decoração

### 5.1 Vegetação Procedural
Distribua vegetação de forma natural:

```js
function vegetacao(cx, cz, raio, densidade = 0.5) {
  const r = rng(99);
  const n = Math.floor(densidade * raio * raio * 0.01);
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * raio * 2;
    const z = (r() - 0.5) * raio * 2;
    const y = g.physics.groundAt(x, z);
    if (y === null) continue;
    const tipo = r() > 0.7 ? 'tree' : r() > 0.4 ? 'bush' : 'grassPatch';
    g.spawn({ type: 'prefab', position: [x, y, z], params: { prefab: tipo }, scale: 0.6 + r() * 1.2 });
  }
}
```

### 5.2 Objetos Decorativos
```js
function decoracao(cx, cz, raio) {
  const r = rng(55);
  const n = 10 + Math.floor(r() * 20);
  const tipos = ['rock', 'crate', 'barrel', 'bush', 'flower'];
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * raio * 2;
    const z = (r() - 0.5) * raio * 2;
    const y = g.physics.groundAt(x, z);
    if (y === null) continue;
    const tipo = tipos[Math.floor(r() * tipos.length)];
    g.spawn({ type: 'prefab', position: [x, y, z], params: { prefab: tipo }, rotation: [0, r() * 360, 0] });
  }
}
```

## NPCs

### 6.1 Tipos de NPC

| Tipo | Comportamento | Função |
|---|---|---|
| Comerciante | Fica em loja, interage com E | Vende/compra itens |
| Guarda | Patrulha área, ataca inimigos | Proteção |
| Sobrevivente | Vaga, pede ajuda | Missões, resgate |
| Médico | Fica em hospital | Cura |
| Prefeito/Governador | Fica no centro de comando | Decisões, governo |
| Trabalhador | Coleta recursos, constrói | Economia |
| Soldado | Patrulha, ataca | Defesa |
| Cientista | Fica em laboratório | Pesquisa, upgrades |

### 6.2 NPC com Diálogo

```js
g.spawn({ type: 'character', name: 'Comerciante João', position: [x, 0, z],
  params: { sex: 'm', hair: { style: 'short' }, outfit: { shirt: '#8a6a44', pants: '#4a4a4a' },
    ai: 'wander', lines: ['Tenho suprimentos frescos!', 'O que você precisa?'],
    chatter: [['João', 'Chegue mais perto...']] } });
```

### 6.3 NPC com Missão

```js
g.spawn({ type: 'character', name: 'Sobrevivente Maria', position: [x, 0, z],
  params: { sex: 'f', hair: { style: 'long' }, outfit: { shirt: '#aa4444', pants: '#333' },
    lines: ['Por favor, me ajude! Preciso de comida.'],
    choices: [
      { label: 'Dar comida', action: 'dar_comida' },
      { label: 'Ignorar', action: 'ignorar' }
    ] } });
```

### 6.4 NPC que Anda e Trabalha

```js
// Trabalhador que coleta madeira
const trabalhador = g.spawn({ type: 'character', name: 'Trabalhador', position: [x, 0, z],
  params: { sex: 'm', outfit: { shirt: '#6a8a44', pants: '#555' }, ai: 'patrol' } });
trabalhador.path([[x, 0, z], [x + 20, 0, z], [x + 20, 0, z + 10], [x, 0, z + 10]], 1.2, { loop: true });
```

### 6.5 NPC Guarda com Patrulha

```js
const guarda = g.spawn({ type: 'character', name: 'Guarda', position: [x, 0, z],
  params: { sex: 'm', outfit: { shirt: '#3a5a8a', pants: '#222' }, ai: 'patrol', tags: ['aliado'] } });
guarda.path([[x, 0, z], [x + 15, 0, z], [x + 15, 0, z + 15], [x, 0, z + 15]], 1.5, { loop: true });
```

## Distribuição de Recursos

### 8.1 Recursos por Zona

```js
const RECURSOS_ZONA = {
  floresta: ['madeira', 'comida', 'pele'],
  montanha: ['ferro', 'pedra', 'ouro'],
  cidade: ['metal', 'plastico', 'eletronico'],
  deserto: ['areia', 'petroleo', 'cristal'],
  pantano: ['erva', 'lama', 'toxina'],
};
```

### 8.2 Respawn de Recursos

```js
function respawnRecursos() {
  g.every(60, () => {
    // regenerar nós de madeira
    for (const no of NOS_RECURSO) {
      if (no.qtd <= 0) {
        no.qtd = 50 + Math.floor(Math.random() * 100);
        // recriar visual
        g.spawn({ type: 'prefab', position: [no.x, no.y, no.z], params: { prefab: 'tree' } });
      }
    }
  });
}
```

### 8.3 Itens Espalhados

```js
function espalharItens(cx, cz, raio, n) {
  const r = rng(123);
  const itens = ['moeda', 'vida', 'municao', 'chave', 'bateria', 'antidoto'];
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * raio * 2;
    const z = (r() - 0.5) * raio * 2;
    const y = g.physics.groundAt(x, z);
    if (y === null) continue;
    const item = itens[Math.floor(r() * itens.length)];
    g.spawn({ type: 'prefab', position: [x, y + 0.5, z], params: { prefab: 'chest' },
      scripts: [{ name: 'Pickup', params: { item, sound: 'pickup', effect: 'stars' } }],
      collider: 'trigger' });
  }
}
```

## Barreiras e Muros

### 9.1 Muro Simples

```js
function criarMuro(from, to, altura = 2, espessura = 0.3) {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const len = Math.hypot(dx, dz);
  const ang = Math.atan2(dx, dz) * 180 / Math.PI;
  g.spawn({ type: 'box', position: [(from[0]+to[0])/2, altura/2, (from[1]+to[1])/2],
    rotation: [0, ang, 0], params: { size: [len, altura, espessura] }, material: 'concrete' });
}
```

### 9.2 Cerca com Portão

```js
function criarCercaComPortao(rect, estilo = 'metal') {
  const [x0, z0, x1, z1] = rect;
  g.spawn({ type: 'fenceRect', params: { rect, style: estilo, gate: { side: 'south', width: 3 } } });
}
```

## Mapa Infinito / Expansão

**Cidade?** Não escreva isto à mão: `game.cidade()` já faz ruas, prédios que desabam, trânsito, pedestres e neblina sem fim (`cidade.md`). O que segue serve para outros mapas.

### 10.1 Chunks

Para mapas grandes/infinitos, use chunks de 100×100 m:

```js
const CHUNKS = new Map();
function getChunk(cx, cz) {
  const key = cx + ',' + cz;
  if (CHUNKS.has(key)) return CHUNKS.get(key);
  const chunk = gerarChunk(cx * 100, cz * 100);
  CHUNKS.set(key, chunk);
  return chunk;
}
function gerarChunk(ox, oz) {
  const objetos = [];
  // gerar construções, vegetação, inimigos neste chunk
  // ...
  return objetos;
}
```

### 10.2 Carregamento Dinâmico

```js
g.on('update', () => {
  const p = g.player.position;
  const cx = Math.floor(p.x / 100);
  const cz = Math.floor(p.z / 100);
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      getChunk(cx + dx, cz + dz);
    }
  }
});
```

## Checklist de Qualidade

Antes de entregar um jogo, verifique:

- [ ] Todo objeto tem `id` único
- [ ] Terreno tem `flat` onde há construções
- [ ] Água usa `forma:'organico'`
- [ ] Construções não se sobrepõem
- [ ] Toda porta tem 1 m livre dos dois lados; nenhum móvel vai de parede a parede (seção 1.2)
- [ ] Cada chave/bomba está antes do obstáculo que ela abre (seção 1.3)
- [ ] Recursos estão acessíveis a pé (`g.alcance` sem `presos`)
- [ ] Inimigos estão distribuídos (não todos no mesmo lugar)
- [ ] Iluminação está presente (noturna se aplicável)
- [ ] NPCs têm diálogos e funções
- [ ] HUD mostra informações relevantes
- [ ] Objetivo principal está claro (Goal com requer)
- [ ] Save funciona (servidor KV)
- [ ] Multijogador sincroniza estado
- [ ] Robô passa com nota ≥ 90
- [ ] Console sem erros
- [ ] FPS ≥ 30 em qualidade média
- [ ] Draw calls ≤ 800

## Escolas, Bibliotecas e Prédios Públicos

### Escola
```js
function criarEscola(cx, cz, rot) {
  const e = g.spawn({ id: 'escola', type: 'facility', position: [cx, 0, cz], rotation: [0, rot, 0],
    params: { bay: 7, roomDepth: 6, corridor: 3, sign: 'ESCOLA', furnish: true,
      floorsRooms: [
        { rooms: ['classroom', 'classroom', 'lobby'], back: ['storage', 'bathroom'] },
        { rooms: ['classroom', 'library', 'office'], back: ['storage', 'bathroom'] }
      ] } });
  ocupar(cx, cz, 24, 18, 3);
  // NPCs professores
  for (let i = 0; i < 3; i++) {
    g.spawn({ type: 'character', name: 'Professor ' + i, position: [cx + (i-1)*4, 0, cz + 2],
      params: { sex: i % 2 === 0 ? 'm' : 'f', outfit: { shirt: '#8a6a44', pants: '#4a4a4a' }, ai: 'patrol',
        lines: ['Bem-vindo à escola!', 'Estude bastante!'] } });
  }
  // alunos
  for (let i = 0; i < 8; i++) {
    g.spawn({ type: 'character', name: 'Aluno ' + i, position: [cx + (i%4-1.5)*3, 0, cz + 8 + Math.floor(i/4)*3],
      params: { sex: i % 2 === 0 ? 'm' : 'f', outfit: { shirt: '#4a6a8a', pants: '#333' }, ai: 'wander' } });
  }
  return e;
}
```

### Biblioteca
```js
function criarBiblioteca(cx, cz, rot) {
  const e = g.spawn({ id: 'biblioteca', type: 'facility', position: [cx, 0, cz], rotation: [0, rot, 0],
    params: { bay: 8, roomDepth: 7, corridor: 3, sign: 'BIBLIOTECA', furnish: 'objects',
      floorsRooms: [
        { rooms: ['library', 'library', 'lobby'], back: ['storage', 'bathroom'] },
        { rooms: ['library', 'office', 'meeting'], back: ['storage'] }
      ] } });
  ocupar(cx, cz, 26, 20, 3);
  // Bibliotecário
  g.spawn({ type: 'character', name: 'Bibliotecário', position: [cx, 0, cz + 5],
    params: { sex: 'm', outfit: { shirt: '#5a4a3a', pants: '#2a2a2a' }, ai: 'patrol',
      lines: ['Silêncio, por favor.', 'Posso ajudar a encontrar um livro?'] } });
  // Livros coletáveis
  for (let i = 0; i < 5; i++) {
    g.spawn({ type: 'prefab', position: [cx + (i-2)*3, 0.9, cz - 3], params: { prefab: 'bookshelf' },
      scripts: [{ name: 'Pickup', params: { item: 'nota', score: 10, sound: 'pickup' } }], collider: 'trigger' });
  }
  return e;
}
```

### Hospital
```js
function criarHospital(cx, cz, rot) {
  const e = g.spawn({ id: 'hospital', type: 'facility', position: [cx, 0, cz], rotation: [0, rot, 0],
    params: { bay: 8, roomDepth: 7, corridor: 4, sign: 'HOSPITAL', furnish: true,
      floorsRooms: [
        { rooms: ['ward', 'ward', 'lobby'], back: ['storage', 'bathroom', 'bathroom'] },
        { rooms: ['ward', 'lab', 'office'], back: ['storage', 'bathroom'] }
      ] } });
  ocupar(cx, cz, 28, 22, 3);
  // Médicos
  for (let i = 0; i < 2; i++) {
    g.spawn({ type: 'character', name: 'Médico ' + i, position: [cx + (i)*6 - 3, 0, cz + 3],
      params: { sex: i % 2 === 0 ? 'm' : 'f', outfit: { shirt: '#ffffff', pants: '#e0e0e0' }, ai: 'patrol',
        lines: ['Precisa de atendimento?', 'Aqui fazemos curativos.'] } });
  }
  // Luzes de emergência
  g.spawn({ type: 'light', position: [cx, 4, cz], params: { kind: 'point', color: '#ff3333', intensity: 0.5, distance: 10, flicker: 0.2 } });
  return e;
}
```

## Anti-Sobreposição e Validação

### Verificação de Colisão em Runtime
```js
function verificarSobreposicao() {
  const erros = [];
  const entidades = [...g.entities].filter(e => e.alive && e.object);
  for (let i = 0; i < entidades.length; i++) {
    for (let j = i + 1; j < entidades.length; j++) {
      const a = entidades[i].object.position;
      const b = entidades[j].object.position;
      const dist = Math.hypot(a.x - b.x, a.z - b.z);
      if (dist < 1.5) {
        erros.push('SOBREPOSIÇÃO: ' + entidades[i].id + ' e ' + entidades[j].id + ' dist=' + dist.toFixed(2));
      }
    }
  }
  if (erros.length) console.warn(erros.join('\n'));
  return erros;
}
```

### Snap to Grid
```js
function snap(x, z, grid = 2) {
  return [Math.round(x / grid) * grid, Math.round(z / grid) * grid];
}
```

### Validação de Acessibilidade
Use a função da engine, que anda de verdade pela grade do robô (checar só `groundAt` não enxerga parede nem móvel):
```js
const r = await g.alcance({ ate: [...ids] }); // { ok, presos: [{ alvo, onde }] }
```

---

<!-- referencia/generos.md -->
# Modelos por gênero de jogo

> Plataforma, RPG, estratégia, FPS, terror, corrida, puzzle, esporte, ritmo, roguelike, defesa de torres. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Templates por Gênero de Jogo

### 7.1 Plataforma 3D

**Estrutura:** Níveis lineares com plataformas, inimigos, coletáveis, ponto de chegada.

**Elementos obrigatórios:**
- Plataformas (caixas empilhadas, escadas)
- Inimigos (patrulha, atira, persegue)
- Coletáveis (moedas, vidas, power-ups)
- Checkpoints (salvam posição)
- Ponto de chegada (Goal com requer)
- Chefão (a cada 3-5 níveis)
- HUD (vidas, moedas, tempo)

**Geração procedural:**
```js
function gerarNivelPlataforma(nivel) {
  const plataformas = [];
  let x = 0, y = 0, z = 0;
  const n = 15 + nivel * 5;
  for (let i = 0; i < n; i++) {
    const gap = 2 + Math.random() * 3;
    const altura = (Math.random() - 0.5) * 2;
    x += gap + 2;
    y = Math.max(0, y + altura);
    z += (Math.random() - 0.5) * 4;
    plataformas.push({ x, y, z, w: 2 + Math.random() * 3, d: 2 + Math.random() * 3 });
    // inimigo (chance)
    if (Math.random() > 0.6) colocarInimigo(x, y + 1, z);
    // coletável (chance)
    if (Math.random() > 0.5) colocarColetavel(x, y + 1.5, z);
  }
  // ponto de chegada
  const ultima = plataformas[plataformas.length - 1];
  colocarGoal(ultima.x, ultima.y + 2, ultima.z);
  return plataformas;
}
```

**Checkpoints:**
```js
function colocarCheckpoint(x, y, z) {
  g.spawn({ type: 'prefab', position: [x, y, z], params: { prefab: 'column' },
    scripts: [{ name: 'Trigger', params: { event: 'checkpoint', message: 'Checkpoint!' } }] });
}
```

**Chefão:**
```js
function colocarChefe(x, y, z) {
  g.spawn({ type: 'character', position: [x, y, z], params: { sex: 'm', health: 300 + nivel * 100,
    tags: ['chefe', 'inimigo'], ai: 'follow', lines: ['Você não passará!'] } });
}
```

### 7.2 RPG / Aventura

**Estrutura:** Mundo aberto com quests, NPCs, inventário, combate, progressão.

**Elementos obrigatórios:**
- Mundo com zonas (floresta, cidade, montanha, caverna)
- NPCs com diálogos e quests
- Itens (armas, armaduras, poções, chaves)
- Inimigos por zona (nível crescente)
- Chefões (um por zona)
- Sistema de nível/experiência
- Inventário e equipamento
- Pontos de save
- Mapa (minimap)

**Geração de zonas:**
```js
const ZONAS = [
  { nome: 'Vila Inicial', tipo: 'cidade', raio: 60, nivel: 1, inimigos: ['lobo', 'slime'] },
  { nome: 'Floresta Sombria', tipo: 'floresta', raio: 100, nivel: 5, inimigos: ['orc', 'aranha'] },
  { nome: 'Montanhas Geladas', tipo: 'montanha', raio: 80, nivel: 10, inimigos: ['yeti', 'golem'] },
  { nome: 'Castelo do Rei', tipo: 'castelo', raio: 50, nivel: 15, inimigos: ['cavaleiro', 'mago'] },
  { nome: 'Caverna do Dragão', tipo: 'caverna', raio: 40, nivel: 20, inimigos: ['dragao'] },
];
```

**Quests em cadeia:**
```js
const QUESTS = [
  { id: 'q1', titulo: 'O Início', passos: ['Fale com o prefeito', 'Colete 5 ervas', 'Entregue ao curandeiro'] },
  { id: 'q2', titulo: 'A Floresta', passos: ['Entre na floresta', 'Derrote o orc chefe', 'Resgate o prisioneiro'] },
  { id: 'q3', titulo: 'O Castelo', passos: ['Consiga a chave do castelo', 'Entre no castelo', 'Derrote o rei'] },
];
```

### 7.3 Estratégia (Age of Empires)

**Estrutura:** Base, recursos, construções, unidades, tecnologia, combate.

**Elementos obrigatórios:**
- Base do jogador e do inimigo
- Recursos (madeira, ferro, comida, ouro) em nós espalhados
- Construções (quartel, forja, laboratório, torre, muro, portão)
- Unidades (trabalhador, soldado, arqueiro, cavaleiro, cerco)
- Tecnologia (eras, upgrades)
- IA do inimigo (coleta, constrói, ataca)
- Minimap com fog of war
- Seleção múltipla (clique e arraste)
- Comandos (mover, atacar, patrulhar, parar)

**Geração de recursos:**
```js
const NOS_RECURSO = [];
function gerarNos(cx, cz, raio) {
  const tipos = ['madeira', 'ferro', 'comida', 'ouro'];
  const n = 20 + Math.floor(Math.random() * 15);
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const dist = 40 + Math.random() * (raio - 40);
    const x = cx + Math.cos(ang) * dist;
    const z = cz + Math.sin(ang) * dist;
    const y = g.physics.groundAt(x, z);
    if (y === null) continue;
    const tipo = tipos[Math.floor(Math.random() * tipos.length)];
    NOS_RECURSO.push({ tipo, x, y, z, qtd: 100 + Math.floor(Math.random() * 200) });
    g.spawn({ type: 'prefab', position: [x, y, z], params: { prefab: 'tree' } }); // visual
  }
}
```

**IA do inimigo:**
```js
function iaInimigo(dt) {
  // 1. Coletar recursos
  if (R.rec.madeira < 100) enviarTrabalhadores('madeira');
  // 2. Construir se tiver recursos
  if (R.rec.madeira > 200 && R.slots.length < 8) construirInimigo();
  // 3. Treinar unidades
  if (R.rec.comida > 50 && R.tropas.length < 20) treinarInimigo('soldado');
  // 4. Atacar se tiver força suficiente
  if (R.tropas.length >= 10 && S.tempo > 300) atacarJogador();
  // 5. Avançar de era
  if (R.rec.ouro > 500 && R.era < 4) avancarEraInimigo();
}
```

**Seleção múltipla:**
```js
let selecionados = [];
g.on('click', (ev) => {
  if (ev.button === 0) {
    const rect = calcularRetangulo(ev);
    selecionados = [];
    for (const u of unidades) {
      if (dentroDoRetangulo(u, rect)) selecionados.push(u);
    }
    atualizarAnelSelecao();
  } else if (ev.button === 2) {
    // comando de movimento/ataque
    for (const u of selecionados) {
      u.moveTo(ev.point);
    }
  }
});
```

### 7.4 FPS / Shooter

**Armas, munição, inimigos e mochila já existem:** `combate.md`. Comece pelo modelo `terror` ou `aventura` com `"mode": "fps"`.

**Estrutura:** Níveis ou mundo aberto com combate, armas, inimigos, objetivos.

**Elementos obrigatórios:**
- Armas (pistola, rifle, shotgun, sniper, bazuca, faca)
- Inimigos (patrulha, atira, persegue, chefão)
- Cobertura (caixas, muros, carros)
- Power-ups (vida, munição, armadura)
- Objetivos (destruir, defender, escoltar)
- HUD (vida, munição, minimap, score)

**Geração de arena:**
```js
function gerarArena(cx, cz, raio) {
  // muros de cobertura
  const n = 8 + Math.floor(Math.random() * 6);
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const dist = 10 + Math.random() * (raio - 20);
    const x = cx + Math.cos(ang) * dist;
    const z = cz + Math.sin(ang) * dist;
    const y = g.physics.groundAt(x, z) ?? 0;
    const w = 3 + Math.random() * 4;
    const h = 1.2 + Math.random() * 1;
    g.spawn({ type: 'box', position: [x, y, z], params: { size: [w, h, 0.4] }, material: 'concrete' });
  }
  // pontos de spawn de inimigos
  const spawns = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const dist = raio - 5;
    spawns.push([cx + Math.cos(ang) * dist, cz + Math.sin(ang) * dist]);
  }
  return spawns;
}
```

### 7.5 Terror / Survival Horror

**Pronto para usar:** `node ferramentas/novo.mjs meu-terror --modelo terror` e o guia `combate.md` (inimigo que persegue, lanterna, armas, sustos).

**Estrutura:** Ambiente fechado, escuridão, inimigos que aparecem, recursos escassos.

**Elementos obrigatórios:**
- Escuridão (fog denso, luzes poucas)
- Lanterna (recurso limitado)
- Inimigos que aparecem de surpresa
- Recursos escassos (munição, vida, pilhas)
- Jump scares (gatilhos de som/visual)
- Atmosfera (sons, música tensa)
- Objetivo (escapar, encontrar saída)
- Puzzles (chaves, códigos, portas)

**Configuração de ambiente:**
```js
// scene.json
{
  "environment": { "time": 0, "fog": 0.015, "fogColor": "#0a0a0a", "exposure": 0.7 },
  "post": { "bloom": false, "vignette": 0.6, "ao": true, "contrast": 1.2 }
}
```

### 7.6 Simulação / Cidade

**Estrutura:** Cidade com tráfego, NPCs, economia, eventos.

**Elementos obrigatórios:**
- Ruas com tráfego de veículos
- NPCs com rotinas (trabalho, casa, lazer)
- Economia (lojas, preços, estoque)
- Eventos (acidentes, clima, crimes)
- Construção/zoneamento
- Serviços (polícia, bombeiro, hospital)

### 7.7 Corrida

**Estrutura:** Pista, veículos, checkpoints, voltas, posições.

**Elementos obrigatórios:**
- Pista com curvas e retas
- Checkpoints (marcam progresso)
- Posição (1º, 2º, etc.)
- Voltas
- Nitro/power-ups
- Oponentes (IA)
- HUD (velocidade, posição, tempo, volta)

**Pista pronta:** `node ferramentas/novo.mjs minha-corrida --modelo corrida` (pista com curvas, checkpoints, relógio, carro). Troque `pontos` e o visual; a pista vem de `g.pista` (`codigo.md`).

### 7.8 Puzzle

**Estrutura:** Salas com puzzles, mecânicas de interação, progressão.

**Elementos obrigatórios:**
- Mecânicas (botões, alavancas, portas, caixas)
- Feedback visual/sonoro
- Dificuldade crescente
- Timer (opcional)
- HUD (movimentos, tempo)

## Mais Gêneros de Jogo

### Esporte
**Elementos:** Arena/campo, times, bola, placar, timer, regras.
```js
function gerarCampo(cx, cz) {
  // campo retangular
  g.spawn({ type: 'box', position: [cx, 0.05, cz], params: { size: [40, 0.1, 60] }, material: 'grass' });
  // linhas
  g.spawn({ type: 'box', position: [cx, 0.1, cz], params: { size: [40, 0.05, 0.2] }, material: 'paint' }); // meio
  // gols
  g.spawn({ type: 'box', position: [cx - 15, 1, cz - 28], params: { size: [8, 2, 0.2] }, material: 'fabric' });
  g.spawn({ type: 'box', position: [cx + 15, 1, cz + 28], params: { size: [8, 2, 0.2] }, material: 'fabric' });
}
```

### Ritmo / Música
**Elementos:** Notas que caem, julgamento de timing, combo, pontuação.
```js
function gerarPistaRitmo(cx, cz) {
  const pistas = 4;
  for (let i = 0; i < pistas; i++) {
    g.spawn({ type: 'box', position: [cx + (i-1.5)*2, 0, cz], params: { size: [1.8, 0.1, 40] }, material: 'rubber' });
  }
  // zona de julgamento
  g.spawn({ type: 'box', position: [cx, 0.15, cz + 18], params: { size: [8, 0.05, 1] }, material: 'neon' });
}
```

### Roguelike / Dungeon
**Elementos:** Salas conectadas, inimigos, loot, portas, boss, progressão.
```js
function gerarDungeon(cx, cz, nSalas = 8) {
  const salas = [];
  let x = cx, z = cz;
  for (let i = 0; i < nSalas; i++) {
    const w = 8 + Math.floor(Math.random() * 6);
    const d = 8 + Math.floor(Math.random() * 6);
    salas.push({ x, z, w, d, tipo: i === nSalas - 1 ? 'boss' : 'normal' });
    ocupar(x, z, w, d, 2);
    // próxima sala em direção aleatória
    const dir = Math.floor(Math.random() * 4);
    const dist = 15 + Math.random() * 10;
    if (dir === 0) z += dist;
    else if (dir === 1) z -= dist;
    else if (dir === 2) x += dist;
    else x -= dist;
  }
  // conectar salas com corredores
  for (let i = 1; i < salas.length; i++) {
    const a = salas[i-1], b = salas[i];
    g.spawn({ type: 'room', position: [(a.x+b.x)/2, 0, (a.z+b.z)/2],
      params: { w: 2, d: Math.hypot(a.x-b.x, a.z-b.z), height: 3, floor: 'stone' } });
  }
  return salas;
}
```

### Tower Defense
**Elementos:** Caminho de inimigos, torres, upgrades, ondas, recursos.
```js
function gerarCaminho(cx, cz, nPontos = 10) {
  const pts = [];
  let x = cx - 80, z = cz;
  for (let i = 0; i < nPontos; i++) {
    pts.push([x, z]);
    x += 15 + Math.random() * 10;
    z += (Math.random() - 0.5) * 20;
  }
  // desenhar caminho
  for (let i = 0; i < pts.length - 1; i++) {
    g.spawn({ type: 'road', params: { from: pts[i], to: pts[i+1], width: 4, sidewalk: 0, lines: false } });
  }
  return pts;
}
```

## Sistema de NPC Avançado

### Estados de NPC
```js
const ESTADOS_NPC = {
  IDLE: 'idle',
  PATROL: 'patrol',
  FOLLOW: 'follow',
  FLEE: 'flee',
  ATTACK: 'attack',
  WORK: 'work',
  TALK: 'talk',
  SLEEP: 'sleep',
};
```

### NPC com Rotina Diária
```js
function npcComRotina(nome, pos, rotina) {
  // rotina: [{ hora: 8, acao: 'trabalho', pos: [x,y,z] }, { hora: 12, acao: 'almoco', pos: [...] }, ...]
  const npc = g.spawn({ type: 'character', name: nome, position: pos,
    params: { sex: 'm', outfit: { shirt: '#6a6a6a', pants: '#444' }, ai: 'wander' } });
  g.on('update', () => {
    const hora = g.env.time;
    for (const r of rotina) {
      if (Math.abs(hora - r.hora) < 0.5) {
        npc.teleport(r.pos, 0);
        break;
      }
    }
  });
  return npc;
}
```

### NPC com Inventário e Troca
```js
function npcComerciante(nome, pos, estoque) {
  const npc = g.spawn({ type: 'character', name: nome, position: pos,
    params: { sex: 'f', outfit: { shirt: '#8a6a44', pants: '#555' },
      lines: ['Tenho bons preços!', 'O que você precisa?'],
      choices: [
        { label: 'Comprar', action: 'comprar' },
        { label: 'Vender', action: 'vender' },
        { label: 'Sair', action: 'sair' }
      ] } });
  npc.estoque = estoque; // { madeira: 10, ferro: 5, preco: { madeira: 5, ferro: 8 } }
  return npc;
}
```

## Problemas Comuns e Soluções

### Objetos Piscando (Sobreposição)
**Causa:** Dois objetos na mesma posição ou muito próximos.
**Solução:** Use a função `livre()` antes de posicionar. Mantenha margem mínima de 1 m.
**Detecção:** Rode `verificarSobreposicao()` no final do build.

### Água Flutuando
**Causa:** Água posicionada acima do terreno ou terreno com altura natural diferente.
**Solução:** Sempre use `y = g.physics.groundAt(x, z)` para a posição Y da água. Em áreas flat, `y = 0`. Para lagos, use `profundidade` adequada (6% do menor lado para orgânico).
**Verificação:** A água deve estar no mesmo nível do terreno ao redor.

### Áreas Isoladas (Robô)
**Causa:** Terreno com `height` alto cria paredões ao redor de áreas flat.
**Solução:** Use `height: 1-1.5` e `mountains: 0` para mapas com várias áreas a pé. Ou use `flatHeight: 'auto'`.

### Objetos Inacessíveis
**Causa:** móvel a menos de 0,7 m da porta ou de parede a parede, degrau > 0,42 m, objeto em plataforma alta. A porta de 0,95 m não é o problema: o jogador tem 0,60 m.
**Solução:** tire ou afaste o móvel (seção 1.2), degraus de até 0,35 m ou rampa. Confirme com `g.alcance`.

### Performance Baixa
**Causa:** Muitos draw calls, triângulos, partículas.
**Solução:** Use `biome` em vez de `scatter` para florestas. Junte objetos estáticos com `F.join()`. Use `cull` em objetos distantes. Desligue sombras em objetos pequenos.

### NPCs Não Funcionam
**Causa:** Falta de `ai` ou `lines` nos params.
**Solução:** Sempre defina `ai` ('wander', 'patrol', 'follow', 'flee') e `lines` array. Para diálogos, use `choices` com `action`.

### Iluminação Insuficiente
**Causa:** Poucas luzes ou luzes muito fracas.
**Solução:** Postes a cada 25-30 m nas ruas. Luzes internas em construções. Luzes de emergência em prédios públicos. Use `flicker` para realismo.

### Recursos Não Respawnam
**Causa:** Falta de lógica de respawn.
**Solução:** Use `g.every(60, () => { ... })` para regenerar recursos periodicamente.

## Estrutura de projeto procedural por gênero

Para jogos com mundo procedural + regras, use a estrutura modular (igual a `scripts/`): `dados.js` (tabelas puras), `mundo.js` (gera cenário e devolve `M`), `painel.js` (só UI, chama `acao`), `principal.js` (estado `S`, regras, update). Nunca ponha regra de jogo dentro de `painel.js` e nunca desenhe UI dentro de `mundo.js`.
Cada gênero tem seu template de mundo:
- **Cidade / base**: quarteirões 20×20, ruas a cada 25–30 m, lotes com `house`/`store`/`facility`, bueiros/esgoto, carros nas ruas, lago/rio nas bordas com `water` `forma:'organico'`.
- **Sobrevivência**: base fechada (muro + portão que abre/fecha), zona rural + cidade arruinada, nós de recursos, hospital/escola como locais de missão.
- **Aventura / RPG**: zonas concêntricas, NPCs com diálogo, masmorras com `sewer`/`facility`, tesouros (Pickup), Goal com `requer`.
- **Corrida / ação com veículos**: pista longa com `road`, checkpoints `Trigger`, obstáculos, rampas e cidade ao fundo.
- **Praia / lazer**: areia, `water` com `agua` calma (`calma:true`), guarda-sóis, pranchas, barracas, salva-vidas.

## Referência Rápida de Funções de Geração

```js
// Posição no chão
const Y = (x, z) => g.physics.groundAt(x, z) ?? 0;

// Distância
const D = (a, b) => Math.hypot(a[0]-b[0], a[2]-b[2]);

// Ângulo entre dois pontos
const ANG = (from, to) => Math.atan2(to[0]-from[0], to[2]-from[2]) * 180/Math.PI;

// Girar ponto
const GIR = (rot, x, z) => {
  const r = rot * Math.PI / 180;
  return [x * Math.cos(r) - z * Math.sin(r), x * Math.sin(r) + z * Math.cos(r)];
};

// Colisão retangular
const COL = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

// Grid
const GRID = (x, z, size) => [Math.floor(x/size), Math.floor(z/size)];
```

---

<!-- referencia/teste.md -->
# Testar: robô, fotos e correções

> Rode antes de dizer que está pronto. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Testar (robô integrado — não invente outro teste)

```
node ferramentas/robo.mjs projetos/<nome>            # testa tudo: joga, mapa, portas, interface (PC e celular), sons, fps, fotos
node ferramentas/robo.mjs projetos/<nome> --mapa     # não joga (rápido, no meio do trabalho)
node ferramentas/robo.mjs projetos/<nome> --perf "0,14,0;-38,-12,90"   # só mede fps/draw calls em cada x,z,yaw (--js "expr" inspeciona a página)
```
**Um teste, uma imagem, uma correção:** leia `projetos/<nome>/testes/robo-analise.md` (o que corrigir, agrupado, com erros de console) e abra
**a imagem única** `projetos/<nome>/testes/robo-prancha.jpg` (mapa numerado + erros + telas + lugares + objetos). Julgue nela também o que o robô não sabe
(parece o que foi pedido? forma, escala, luz) e corrija **tudo de uma vez**. Para ampliar a foto 17: `testes/robo-fotos/017-*.jpg`. Saída 0 = sem problemas.
A grade cobre sozinha até o alvo mais distante (máximo 170 m); em mapa maior passe `--raio`, senão o resto aparece como "isolado".
Outras formas: `?robo` na URL, `game.robo({…})` no console, aba Robô do Studio. Vídeo: `node ferramentas/gravar-video.mjs projetos/<nome> 8 video.mp4`.
**No celular (USB com depuração ativa):** `node ferramentas/celular.mjs projetos/<nome> --limpar --jogar --esperar 10 --foto teste`
(Chrome do aparelho) ou `--apk` para o APK instalado (gere com `nexo-studio.exe apk projetos/<nome>`). Mede fps/draw calls/pixelRatio,
`--js "expr"` avalia no aparelho, fotos em `projetos/<nome>/testes/celular/`. **Depois de mudar a engine rode `nexo-studio.exe preparar projetos/<nome>`**
— o jogo e o APK usam a cópia `projetos/<nome>/nexo/`.
Correções comuns: inalcançável → caminho/porta/escada; brecha → `fenceRect`/parede invisível; `AGUA_RETANGULAR` → `forma:'organico'`;
"objetivo sem params.requer" → cadeia no `Goal`; prefab/efeito/material inexistente → o aviso do console lista os nomes válidos.

## Fotos rápidas: `filme.mjs`

`node ferramentas/filme.mjs projetos/<nome> "roteiro" [--nome x] [--col 2] [--tam 1280x720] [--url "qualidade=0&gpu=webgl"]` → `projetos/<nome>/testes/filme-x.jpg`. Uns 10 s por rodada.
- Passos separados por `;;`: `+1` anda 1 s e fotografa · `~1` só anda · o resto é JavaScript; `return` imprime no terminal.
- `cam(x, y, z, yaw, pitch)`: em `fps` e `third` leva o **jogador** (y = pés, com colisão: dentro de casa use o piso, `y` 0). Em `fly` é câmera livre. Vista de cima em qualquer modo: `game.player.setMode('fly');; cam(0,30,40,0,-40);; +0.5`.
- Devolva só o necessário: `const a = await game.alcance({ ate: ['chave'] }); return a.presos`.
- Pode ignorar no terminal: `404`, `powerPreference`, `Oscillator.frequency`.

## Robô em detalhe

### Fluxo: um teste, uma imagem, uma correção

```
node ferramentas/robo.mjs projetos/<nome>
```

1. Leia `projetos/<nome>/testes/robo-analise.md`: problemas agrupados por causa, com objeto, posição, nº da foto e como corrigir (sai também no terminal).
2. Abra **a imagem** `projetos/<nome>/testes/robo-prancha.jpg`, uma só. Ela traz o mapa visto de cima, os erros, as telas (menu, HUD, pausa, celular), os lugares e os objetos.
3. Corrija **tudo de uma vez**: o que está no texto e o que você viu na imagem.
4. Rode de novo só para confirmar. Meta: sem problemas e nota ≥ 90.

Não tire fotos à parte nem escreva outro teste. Para ampliar uma foto, abra `testes/robo-fotos/NNN-*.jpg` (NNN = número na prancha).

### Como ler a imagem

- **Bordas:** vermelha = erro, amarela = observação, cinza = nada detectado. **Cantos brancos** marcam o objeto fotografado.
- **Mapa:** verde = dá para chegar a pé, cinza = isolado, linha azul = caminho do robô, ponto amarelo = alvo, ponto vermelho = alvo inalcançável, anel = início. Os números são os das fotos.
- **O que só você julga:** se parece o que foi pedido, escala, materiais, luz, espaços vazios, água e poças com forma natural, texto legível.

### Opções

| opção | efeito |
|---|---|
| `todos` ou vários projetos | testa um por um e resume as notas |
| `--mapa` | não joga: mapa, alcance, estrutura e fotos |
| `--rapido` | joga até 45 s e tira menos fotos |
| `--tempo 240` | segundos máximos jogando |
| `--raio 200` | força o raio da grade; por padrão ela cobre até o alvo mais distante, no máximo 170 m |
| `--area x0,z0,x1,z1` | retângulo exato da grade |
| `--sem-celular`, `--sem-fotos`, `--completo` | pula a tela de celular; sem imagens; imprime o relatório longo |
| `--perf "x,z,yaw;…"` | não roda o robô: mede fps, draw calls e triângulos em cada ponto (`--perfil`, `--js "expr"`, `--qualidade 0\|1\|2`) |

Outros caminhos: aba **Robô** do Studio, ferramentas `rodar_robo` e `ver_foto_robo` da IA, `?robo` na URL, ou no console:

```js
const r = await game.robo({ jogar: true, tempoMax: 240 });  // r.prancha (imagem), r.analise (texto), r.problemas, r.nota, r.ok
```

Opções de `game.robo`: `jogar, interface, multiplayer, tempoMax, tempoLuta, raio, area, fotos, maxFotosObjeto, maxPrancha` (30), `tourPontos, velocidade` (2.5), `bake`.

### O que ele testa

- **Mapa:** o que é alcançável a pé (andares, degraus, pulos), brechas para cair do mapa, alvos presos.
- **Chaves e bombas:** porta trancada com `key` e entulho de escada (`rubble`) contam como etapa: o robô só passa com o item, busca-o e volta; se o item não existir antes dali, avisa `PROGRESSO_BLOQUEADO`.
- **Estrutura:** abre cada porta, sobe cada desnível, acha parede sem passagem.
- **Jogo:** coleta, lê, conversa, luta, demole e vai ao objetivo com os controles do jogador. Se trava, anota e segue. Compara com `meta.tempo` e avisa se o `Goal` não tem `params.requer`.
- **Objetos:** enterrado, flutuando, dentro de parede, sem geometria, pés abaixo do piso, água quadrada.
- **Imagem:** tela preta, escura, estourada ou sem detalhe.
- **Interface:** botões cobertos, cortados ou sem clique, no PC e em tela de celular; menu, pausa e HUD pedidos na cena.
- **Sons:** ids citados na cena que não existem.
- **Desempenho:** fps em velocidade normal no início e no ponto mais pesado, engasgos com o lugar.
- **Erros** do console e **multijogador** (2º jogador numa janela interna; precisa do servidor do Studio).

Alvos: `Pickup` recurso · `NPC` personagem · `Note` bilhete · `Interactable` interação · `Door` porta · `Vehicle` veículo · `Trigger` gatilho · `Goal` objetivo · `Health` + tag `inimigo` ·
`Health.max` ≥ 300 ou tag `chefe` · tag `demolir` estrutura para derrubar com bombas. Tags para calar achados intencionais: `flutuante`, `subterraneo`, `no_parede`, `nao_inspecionar`.

### Correções mais comuns

| código | correção |
|---|---|
| `NAV_INALCANCAVEL` | porta, `stairs`, rampa, ou mover para a área verde |
| `PROGRESSO_BLOQUEADO` | a chave/bomba que abre o obstáculo está atrás dele mesmo: ponha o item antes, em lugar alcançável |
| `MAPA_BRENCHA` | `fenceRect`, parede invisível ou mais chão |
| `ESCADA_*`, `PAREDE_SEM_ABERTURA` | degraus mais baixos ou com colisor; `Door`/`openings` |
| `OBJETIVO_NAO_ZEROU`, "sem params.requer" | complete a cadeia do `Goal` e confira se ele é alcançável |
| `OBJ_ENTERRADO`, `OBJ_FLUTUANDO`, `PES_ENTERRADOS` | acerte `position.y` ou aplaine com `terrain.params.flat` |
| `AGUA_RETANGULAR`, `POCA_QUADRADA` | `params.forma: "organico"`; `shape` com `F.disc(1).noise(...)` |
| `VIS_*` | luz, `environment.time`, `post.exposure`, câmera dentro de geometria |
| `SOM_DESCONHECIDO` | id do catálogo (`som.md`) |
| `DESEMPENHO` | `scatter`, `instances`, menos luzes, `cullDistance` |

**Luz assada (experimental):** `game.robo({ bake: true })` ou "assar luz" no Studio grava `scripts/bake-luz.json` para o jogo rodar leve no celular (`docs/BAKE-CELULAR.md`).

---

<!-- referencia/desempenho.md -->
# Desempenho: 60 fps no PC e no celular

> O que já é automático, como achar o gargalo e o que corrigir. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Desempenho sem perder qualidade (faça assim desde o início)

Meça antes e depois com `node ferramentas/robo.mjs projetos/<nome> --perf "x,z,yaw;x,z,yaw"`: fps, draw calls, triângulos,
luzes e a câmera em cada ponto. Metas no desktop em qualidade média: **≤ 800 draw calls e ≤ 2 M triângulos em qualquer ponto**.
**A engine já faz sozinha (não reimplemente):**
- **Culling automático por distância** de toda entidade (a cada 30 quadros): alcance pela qualidade — baixa **70 m**, média **130 m**,
  alta **220 m** — + 3× o raio do objeto (prédios/vulcões aparecem de mais longe). Terreno, água, biomas, grama e objetos com raio > 60 m
  ficam de fora (têm LOD próprio). Cena: `"cullDistance": n` troca o alcance base; `"autoCull": false` desliga; numa entidade,
  `"cull": n` fixa o alcance dela (escalado pela qualidade) e `"cull": false` nunca some.
- **Alcance adaptativo:** fps < 38 encolhe todos os alcances até 50%; fps > 55 devolve. PC fraco = só o que está perto.
- **Corte por tamanho na tela:** em objetos com ≥ 8 malhas (carros, máquinas), peças pequenas que ocupariam < 3/2/1,2 px
  (baixa/média/alta) não são desenhadas. Personagens ficam de fora.
- **Partículas:** emissores além de `game.fx.alcance` (45/90/150 m × `scale` do efeito) não geram partículas, inclusive rajadas
  (`burst`). Efeito que deve aparecer sempre: `g.fx.emit(nome, { …, semCorte: true })`.
- **Texturas animadas** só são redesenhadas se visíveis a < 40/80/120 m. **Águas na mesma altura** compartilham um refletor.
- Testar como PC fraco: `?qualidade=0` na URL ou `--qualidade 0` no `robo.mjs --perf`.

Além disso, no seu jogo, sem baixar resolução, segmentos, sombras de objetos grandes nem alcance de vegetação, corte só o **desperdício**:

1. **Culling por distância em tudo que é exposição/detalhe:** `e.cull = 85` (m) na entidade (ou `"cull": 85` no scene.json).
   O culling mede a distância até a **origem do objeto** (`e.object.position`), então peças juntadas com `F.join` precisam de origem
   no centro do grupo: junte **por bloco de ~40 m** e use `.move(-cx, 0, -cz)` nas peças + `.at(cx, 0, cz)` no conjunto
  . Deixe sem cull só o que se vê de longe (vulcão, títulos, prédios).
   Marcar tudo de uma vez: `const antes = new Set(g.entities)` no início do build e, no fim, `for (const e of g.entities) if (!antes.has(e) && !e.cull) e.cull = 85`.
2. **Floresta grande = `biome`, nunca `scatter`.** `scatter` desenha árvores completas sempre (2 florestas de 70 árvores = 1,1 M triângulos);
   `biome` é instanciado e usa LOD: malha completa perto → **foto realista (billboard) com crossfade de alpha** até a neblina (`nearDistance`, padrão 52 m).
   A neblina da cena agora é derivada do `cullDistance` (a distância em que as entidades somem fica dentro da névoa → nada some à vista).
   Vários blocos de 55–70 m com `spread:'even'`; não ponha `fog` manual muito fraco (ex.: 0,001) ou o corte aparecerá antes da névoa.
3. **Partículas:** a engine já troca emissores distantes por fotos animadas e corta rajadas além do alcance. Você só precisa de
   `light:false` nos emissores em massa.
4. **Sombras só onde aparecem:** rótulos, textos, fios finos e enfeites com `castShadow = false`; em veículos/objetos com muitas peças,
   desligue a sombra das peças com raio < 0,35 m (receita `sombraSoPecasGrandes`): mesma imagem, um draw call a menos por peça no mapa de sombras.
5. **Juntar o que é estático:** `F.join(...).mat()` = 1 malha por material. Pedestais, molduras, postes, cabos, rótulos: sempre juntados.
   Repetições iguais: `spawn({ reuse: true })` ou `g.add.instances`.
6. **Água:** reflexo custa um render do mundo. A engine **já compartilha** um refletor entre águas na **mesma altura** — ponha lagos e
   poças vizinhos no mesmo `y` (ex.: 0,05). Não precisa desligar `reflect`.
7. **Texturas animadas (`video`)** — a engine já só redesenha as que estão visíveis a < 80 m; não precisa reduzir `videoSize`.
8. **Muitos veículos dirigíveis pesam** (~70 peças móveis cada, já otimizadas). Numa exposição, prefira 6–10 dirigíveis; para carros que
   só enfeitam ou caem, `G.carDesign.pool(n, nome, { optimize: 'all' })` funde tudo numa malha por material.
9. Poucas luzes com sombra (o `LightPool` liga só as próximas).

### 13.1 Celular, configurações e multijogador (já prontos — não reimplemente)
- **Tela "Antes de jogar"** no celular (1ª vez): perfis **Leve / Equilíbrio / Qualidade** sugeridos pelo aparelho, resolução, FPS máx.,
  texturas, partículas (`todas`/`fotos`/`eco`), árvores (`perto`/`medio`/`longe`), sombras. As mesmas opções ficam em Pausa → Opções, onde
  também há **"Mover e redimensionar…"** os botões de toque (salvo no aparelho). Pular a tela: `?nopre`; forçar qualidade: `?qualidade=0|1|2`.
- Botões de toque são ícones SVG pela ação (`jump use fire reload throw inventory nextWeapon map sprint crouch`); o minimapa mostra o
  chão andável em quadrados (água azul, bloqueio escuro) no canto sem botões.
- **APK:** WebView com prioridade alta, toque sem buffer, taxa de tela pelo FPS escolhido (`NexoNative.refresh(hz)`).
- **Multijogador sem configurar:** `jogar.bat` sobe o `servidor.mjs` do projeto (salas WebSocket + `/__net/info`) em todas as interfaces e
  imprime o endereço da Wi-Fi; **o APK traz o próprio servidor** (porta 8765, ou 8790) — o celular vira o servidor. No jogo,
  `"multiplayer": true` na cena (ou `g.multiplayer({ room:'sala', name:'Ana' })` / `g.net.join('sala')`) usa automaticamente o servidor de onde o jogo abriu (PC ou celular) e mostra "Na mesma Wi-Fi: http://…" para os outros
  entrarem; `g.net.discover()` acha servidores na rede.
- **Armadilha de engine:** nunca use `material.clone()` em materiais Nexo (o NodeMaterial perde cor/rugosidade): use `clonarMaterial(m)`
  de `nexo/materials.js`.

Visual bonito sem esforço: hora dourada (17–18,5) ou noite com luzes `flicker`; `clouds` 0,3–0,6; `fog` 0,003–0,01; `post` bloom+ao+vinheta;
`random`/`seed` para variar; `grass` perto do jogador e `biome` no horizonte; lagos com `forma:'organico'`.

## Medir e corrigir a fundo

### 1. O que já vem pronto (não reimplemente)
| camada | o que faz | onde |
|---|---|---|
| Texturas ETC2/ASTC | no celular a GPU lê a textura já comprimida: 1/4 do tráfego de memória, mesma imagem. Compressor em C++/SIMD, resultado guardado no aparelho | `nexo/compressor.js` · `modulos/texturas` |
| Núcleo C++/SIMD | céu/IBL (439 → 35 ms), nuvens, síntese e leitura dos sons | `nexo/nucleo.js` · `modulos/nucleo` |
| Física de demolição | C++/SIMD num Worker | `modulos/demolicao` |
| Ordem de desenho | prédios, carros, árvores e grama vão do mais perto ao mais longe; céu por último | `cidade.js`, `vegetacao.js`, `ceus.js` |
| Recorte | cartão de planta segue a silhueta; areia e água caras só na beira | `vegetacao.js`, `demolicao.js` |
| Trabalho em fatias | céu novo, sons, troca de prédio e de quadra: um pedaço por quadro | `ceus-pintor.js`, `audio.js`, `cidade.js` |
| Regulador | `game._detalhe` (0,35–1) encolhe sozinho o raio do detalhe máximo se o fps cai | `vegetacao.js` |
| Android | prioridade, núcleos rápidos, ADPF e arquivos em RAM (C++/assembly) | `modulos/nativo` |

### 2. Descubra o gargalo ANTES de mexer
```
node ferramentas/medir-apk.mjs com.nexo.<nome> --reabrir "rua: game.player.teleport([0,3,-8])" "lago: …"   # fps no celular
node ferramentas/perfil-apk.mjs com.nexo.<nome> "game.explosao('bomba',[0,0,8])" 5                         # CPU por função no celular
node ferramentas/lab-apk.mjs com.nexo.<nome> hipotese.js "rua: …"                                          # injeta código antes do jogo e mede, sem gerar APK
node ferramentas/travadas.mjs projetos/<nome> --tam 1920x1080                                              # PC: piores quadros e o culpado de cada um
```
1. **Reduza a resolução à metade** (`game.renderer.setPixelRatio`). Subiu a 60? É GPU por pixel. Não mudou? É CPU ou número de desenhos.
2. **Esconda um tipo de objeto por vez** (`o.layers.mask = 0`) e anote os ms (1000/fps). Ataque o maior.
3. JS acima de ~10 ms por quadro no celular quase sempre é número de desenhos (~0,07 ms cada), não a sua lógica.
4. Meça depois de 8 s parado (o regulador leva esse tempo) e repita: diferença menor que 1 fps é ruído.
5. No PC, veja `nvidia-smi` antes de culpar o jogo: outro programa usando a placa derruba o fps.

### 3. O que corrigir
| gargalo | remédio |
|---|---|
| leitura de textura | `await texturaGPU(game, 'nome', px, l, a, { dados })` ou `game.texturaCamada(n, lado, { gpu: true })`; pule a leitura com `TSL.If` onde o peso é 0; 1 canal → `RedFormat` |
| pixel pintado à toa | `renderOrder` do perto para o longe; geometria justa ao desenho; nada de transparente grande |
| muitos desenhos | mesma geometria e material → um `InstancedMesh` só, com um trecho do buffer por dono (veja `compacta` em `demolicao.js`) |
| laço JS > 4 ms | C++ em `modulos/<nome>` (copie `compilar.mjs` e `testar.mjs` de `modulos/nucleo`) ou fatias por quadro |
| travada ao trocar algo | shader novo: crie e aqueça no carregamento; mantenha Worker e contexto vivos |
| ruído no pixel | `mx_noise_*` nunca no celular: `game.ruido` ou `TSL.varying` |

`texturaGPU`: `dados: false` = cor + recorte (ETC2) · `dados: true` = RGB opaco, normais, ruídos (ASTC). Não comprima 4 canais independentes com detalhe fino (ex.: gotas de vidro). Confira o erro: `node modulos/texturas/testar.mjs arquivo.rgba 512 512 etc2` (≥ 38 dB é invisível, < 30 aparece).

### 4. Já testado e SEM ganho (não repita)
- Shaders em 16 bits (`mediump`) na Adreno 610: 0 fps. O limite é memória, não conta.
- `alpha: false` e `desynchronized` no canvas: nada, e piora o ritmo dos quadros.
- Desligar a suavização: +5 fps, mas serrilha tudo. Fica ligada.

### Lições medidas no celular (Adreno 610, dez/2026)
- **Compare sempre no mesmo ponto**: num mundo infinito, a posição só existe depois que o lugar carrega. Vá, espere, e só então escolha o alvo. Aparelho quente também engana: repita a medida isolada.
- ~30 mil triângulos ≈ 1 ms. Liste quem gasta antes de cortar.
- `alphaTest`/recorte num material impede o descarte do que está escondido: use só em quem precisa.
- Camada de tela macia (névoa, poeira) vai num quadro de meia resolução, com uma leitura na tela: ~1,5 ms a menos.
- Constante que muda por espécie vira `uniform`: 24 shaders viraram 4 e o preparo no PC caiu de 11 s para 2 s.
- Jogo não abre no teste? `filme.mjs` agora mostra a etapa e os shaders que ainda compilam.

- Média de 60 fps com travadinhas? `node ferramentas/filme.mjs projetos/<nome> "<js que provoca>;; ~0.02" --perfil --url "qualidade=2"` mostra o que rodou dentro de cada quadro que passou de 16 ms.

---

<!-- referencia/aparelho-rede-apk.md -->
# Celular, sensores, rede, multijogador e APK

> Do sensor do aparelho ao aplicativo instalado. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## APK Android e iOS

No editor: **📱 APK / iOS** → o editor encontra sozinho o SDK Android e o Java (procura em `C:\Android`,
`%LOCALAPPDATA%\Android\Sdk`, `ANDROID_HOME`, `ANDROID_SDK_ROOT`, Android Studio, `JAVA_HOME`…). Se faltar algo, há botões para
baixar (SDK de linha de comando, JDK 17, Android Studio) e para **instalar plataforma + build-tools** pelo `sdkmanager`.
Escolha nome, pacote, versão, orientação, **qualidade (automática lê RAM/núcleos do celular)**, tela sempre acesa,
câmera/microfone, GPS → **📦 Gerar APK**. Com o celular ligado por USB (depuração USB ativa) ele instala e abre sozinho.

* O APK roda **offline**: engine + three.js vão dentro; tela cheia imersiva, cabe em qualquer tela (paisagem/retrato/livre).
* Linha de comando: `studio\\target\\release\\nexo-studio.exe apk projetos/meujogo` (nome = pasta; pacote `com.nexo.<nome>`; instala se houver celular no USB).
* Os sons são sintetizados no próprio aparelho: não há arquivos de som para gravar no APK.
* **O app nunca fica em tela preta muda:** uma camada nativa mostra "Carregando… N%" até o jogo chamar `NexoNative.ready()`; se der erro
  (script, WebView antigo sem import maps, WebView que caiu por memória/GPU, nada em 30 s) ela mostra o motivo, os erros do console,
  o modelo do aparelho e a versão do WebView. Toque para tentar de novo. No PC: `adb logcat -s NexoJogo` e `chrome://inspect`.
* GPU de celular: o céu/IBL usa textura half-float (float32 filtrada não existe em muitas Mali/Adreno e deixava tudo preto) e o WebView usa WebGL2.
* Ícone: coloque `icone.png` na pasta do projeto. APK sai em `projeto/build/`.
* **iOS:** **🍏 Gerar projeto iOS** cria `app-ios/` (XcodeGen + Swift/WKWebView, jogo offline). Num Mac: `brew install xcodegen`,
  `cd app-ios && xcodegen`, abrir no Xcode, escolher a equipe de assinatura e rodar. (Compilar para iOS exige Mac.)

## Dispositivo e sensores

`game.device`:
```js
device.screen            // { width, height, dpr, orientation, landscape }
device.touches           // dedos na tela agora
device.motion / device.orientation / device.tilt   // acelerômetro, giroscópio, inclinação -1..1 (controle por inclinação)
device.sensor('light'|'temperature'|'pressure'|'humidity'|'proximity'|'magnetometer'|'gyroscope'|'accelerometer', v => ...)
await device.battery()   // { level, charging, temperature (no APK) }
device.vibrate([50, 30, 50]); device.keepAwake(); device.fullscreen(); device.lockOrientation('landscape');
await device.location(cb, { watch: true });   await device.camera({ facing: 'environment' }) // → { video, texture }
await device.mic(v => volume);  device.say('Olá'); device.listen(texto => ...);
device.share({ title, url }); device.copy(txt); device.notify('Título', 'texto'); device.openFile(); device.saveFile('a.json', obj); device.screenshot();
await device.ble({ name: 'ESP32', onLine: l => ... })     // Bluetooth LE serial (ESP32, HM-10) → { send(txt) }
await device.serial({ baud: 115200, onLine: l => ... })    // USB serial (Arduino/ESP) → { send(txt) }
await device.midi(msg => ...)
device.info / device.network / device.online / device.quality   // { level 0|1|2, gpu, cores, mem, mobile }
```
Qualidade automática: `quality: "auto"` (padrão) escolhe pelo hardware e a resolução se ajusta sozinha se o FPS cair.
No APK, sensores extras (temperatura, pressão, umidade, luz, proximidade, temperatura da bateria) vêm pela ponte nativa.

## Rede, multijogador, IoT e bancos de dados

Servidor (usado pelo robô e pelo teste no celular): `node ferramentas/servidor-rede.mjs [porta]` — serve o jogo, salas multijogador,
broker **MQTT** (WebSocket `/mqtt` e TCP **1883** para ESP32/Arduino), chave-valor, **SQL** e ponte **FTP**. Mostra o endereço na
rede Wi-Fi para outros aparelhos entrarem.

```js
const sala = game.net.join('sala1', { name: 'Ana' });     // mesma rede, internet ou nuvem (o servidor onde o jogo está)
sala.on('enter', p => ...); sala.on('tiro', (dados, de) => ...); sala.send('tiro', { x: 1 }); sala.set({ placar: 3 });
// os outros jogadores aparecem e se movem sozinhos (avatars:true, sync:true)
game.net.use('http://192.168.0.10:8765');                // apontar para outro servidor (LAN ou nuvem)
const m = game.net.mqtt();                               // ou game.net.mqtt('wss://broker.hivemq.com:8884/mqtt')
m.subscribe('casa/+/temperatura', (v, topico) => ...); m.publish('casa/luz', 'on', { retain: true });
await game.net.get(url); await game.net.post(url, dados); game.net.ws('wss://...').on('message', ...).send({...});
await game.net.kv.set('recorde', 120); await game.net.kv.get('recorde');
await game.net.sql('create table if not exists pts(nome text, n int)');
await game.net.sql('insert into pts values(?,?)', ['ana', 5]); const linhas = await game.net.sql('select * from pts');
// MySQL/Postgres: defina NEXO_MYSQL / NEXO_PG no servidor e use { db:'mysql' } / { db:'postgres' }
await game.net.ftp.list('/', { host, user, pass }); await game.net.ftp.put('/save.json', texto, {...});
const p2p = game.net.p2p(sala, idDoOutro); await p2p.call(); p2p.send({...});   // WebRTC direto
game.net.controller('controle');                         // celulares viram controles (nexo/controle.html)
game.save(); game.load();                                // salvamento local
```
Segurança: defina `NEXO_TOKEN` no servidor para exigir senha nas rotas de dados quando publicar na internet.

---

<!-- referencia/studio.md -->
# Dentro do Nexo Studio

> Ferramentas da IA do editor. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

O usuário vê três coisas ao mesmo tempo:

- o jogo rodando (centro);
- a lista de objetos (esquerda);
- o inspetor (direita).

Cada arquivo que você grava aparece **na hora** no jogo:

- `scene.json` atualiza só o que mudou, sem recarregar;
- `.js` e `.html` recarregam a página mantendo a câmera.

## Ferramentas

| ferramenta | uso |
|---|---|
| `editar_cena` | **principal**: adicionar, alterar e remover objetos e mudar a configuração da cena. Use várias chamadas pequenas para o usuário ver o jogo nascer. |
| `escrever_arquivo` | scripts (`scripts/Nome.js`), `index.html`, ou o `scene.json` inteiro de uma vez |
| `ler_arquivo` | arquivos do projeto, ou docs e fontes da engine com caminho absoluto (`/README.md`, `/skills/...`, `/nexo/scene.js`, `/modelos/aventura/scripts/jogo.js`) |
| `listar_arquivos` | o que existe no projeto |
| `ver_tela` | imagem do jogo + `game.describe()`. Confira o visual depois de mudanças grandes. |
| `ler_console` | erros e avisos (a engine sugere nomes válidos) |
| `executar_js` | inspecionar ou testar no jogo rodando: `return game.find('porta').object.position` |
| `rodar_robo` | testa tudo e devolve **uma imagem** (mapa + fotos numeradas) com o que corrigir (`teste.md`) |
| `ver_foto_robo` | amplia até 4 fotos da última rodada pelo número: `{ "numeros": [3, 17] }` |
| `escanear_fotos` | fotos anexadas → ambiente 3D (`scanner.md`) |

## editar_cena

```json
{ "operacoes": [
  { "op": "cena", "campos": { "environment": { "time": 18 }, "meta": { "tempo": 8 } } },
  { "op": "adicionar", "objeto": { "id": "casa", "type": "building", "position": [0, 0, -8], "params": { "w": 10, "d": 8 } } },
  { "op": "adicionar", "dentro": "casa", "objeto": { "id": "lampada", "type": "light", "position": [0, 2.5, 0] } },
  { "op": "alterar", "id": "casa", "campos": { "params": { "roof": "hip" } } },
  { "op": "remover", "id": "cubo_teste" }
] }
```

Regras de `editar_cena`:

- `alterar` mescla os campos e também mescla `params`. Para apagar um campo, mande `null`.
- `dentro` põe o objeto como filho de outro (a posição fica relativa ao pai).
- Cada chamada devolve os erros do console. Se houver, corrija antes de seguir.

## Fluxo recomendado

1. `ler_arquivo scene.json` (e `/skills/nexo/SKILL.md` se ainda não leu).
2. Planeje em 1–3 frases para o usuário.
3. Monte em etapas com `editar_cena`: mundo → estrutura → detalhes → vida → jogo → interface.
4. `ver_tela`, olhe a imagem e ajuste: escala, posições, luz, espaços vazios.
5. `rodar_robo` uma vez, olhe a imagem inteira e corrija tudo junto; rode de novo só para confirmar.
6. Resuma o que fez e como jogar.

## Limites

- Só dá para gravar dentro da pasta do projeto aberto.
- Projeto novo: o usuário clica em **Novo**.
- Posições mexidas pelo usuário com o gizmo vão direto para o `scene.json`. Releia antes de sobrescrever o arquivo inteiro.

---

<!-- referencia/scanner.md -->
# Recriar um lugar real por fotos

> Scanner PRISMA. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

O scanner analisa 1 ou mais fotos do mesmo lugar e gera um `scene_ir.json` em metros. Ele traz:

- o piso, com tamanho e material;
- o teto;
- as paredes, com portas e janelas;
- cada objeto, com rótulo, posição, tamanho, rotação, cor, material e sub-peças;
- a luz principal estimada.

## Pelo Nexo Studio

- **Aba Scanner de fotos:** arraste as fotos, clique em **Escanear**, depois em **Adicionar à cena**.
- **IA:** o usuário anexa as fotos (📎) e você chama `escanear_fotos { nome: "sala" }`. O scan é gravado em `scans/sala.json`. Depois:

```json
{ "op": "adicionar", "objeto": { "id": "scan_sala", "type": "scan", "position": [0, 0, 0], "params": { "src": "scans/sala.json" } } }
```

Qualidade:

- `fast`: ~2 s, padrão;
- `balanced` e `ultra`: mais objetos e mais precisão, mas mais lentos. Se falharem, o servidor cai para `fast`.

## Em código

```js
const ir = await game.scan.photo(arquivos, { mode: 'fast' });   // precisa do Studio aberto
game.scan.load(ir, { at: [0, 0, 0] });                          // cria cômodo + móveis
const objetos = game.scan.toScene(ir, { at: [5, 0, 0] });       // só a lista para o scene.json
```

O cômodo vira `scanRoom` (piso, paredes e teto com colisão por peça). Cada móvel vira `scanObject`, que pode ser movido, girado, apagado ou trocado por um `prefab` melhor.

## Como a IA deve usar o resultado

1. **Medidas são verdade.** Não mude o tamanho do cômodo nem a posição das paredes sem motivo.
2. **Complete o que a foto não mostra:**
   - a parede atrás da câmera;
   - o lado oculto dos móveis;
   - a iluminação: `light` nas lâmpadas detectadas e `environment.time` coerente com a janela.
3. **Troque peças pobres por prefabs** quando o rótulo bater (`sofa`, `bed`, `tv`, `plant`). Copie `position`, `rotation` e a escala aproximada.
4. **Transforme em jogo:**
   - recursos escondidos nos móveis (`Pickup`);
   - uma porta detectada vira `Door` com chave;
   - `note` na mesa;
   - `trigger` com `Goal` na saída;
   - som 3D coerente: `night` na janela, `hinge-creak` nas portas.
5. Rode o robô: ele confirma se dá para andar pelo cômodo (móveis bloqueando a passagem viram aviso).

---

<!-- referencia/catalogo.md -->
# Catálogo: todos os nomes válidos

> Gerado da engine em funcionamento por `node ferramentas/skill.mjs`. **Se um nome não está aqui, ele não existe.** Não edite à mão.

## Tipos de objeto (`type`)
`empty` `group` `box` `sphere` `cylinder` `cone` `capsule` `plane` `torus` `wall` `walls` `room` `building` `roof` `stairs` `slab` `prefab` `character` `light` `effect` `terrain` `water` `sign` `note` `trigger` `spawn` `model` `kit` `facility` `road` `fenceRect` `scatter` `shape` `grass` `cloth` `car` `airplane` `bus` `truck` `spaceship` `rifle` `pistol` `animal` `bird` `fish` `cup` `mug` `plate` `glass` `bottle` `vase` `flower` `pottedPlant` `mushroom` `cactus` `crystal` `rock` `scanObject` `scanRoom` `scan` `house` `store` `mall` `hospital` `school` `ship` `tank` `sewer` `elevator` `tower` `biome`

## Materiais (`material`, `.mat()`)
`default` `plaster` `paint` `brick` `brickWhite` `concrete` `wood` `woodDark` `woodVarnish` `planks` `floorWood` `parquet` `tiles` `terrazzo` `marble` `stone` `cobblestone` `rockWall` `metal` `steel` `brushedSteel` `chrome` `gold` `copper` `brass` `iron` `rust` `diamondPlate` `asphalt` `grass` `dirt` `sand` `snow` `rock` `bark` `leaves` `foliage` `fabric` `velvet` `carpet` `leather` `roofTiles` `roofMetal` `ceiling` `plastic` `rubber` `matte` `ceramic` `paper` `leafCard` `needleCard` `fernCard` `glass` `frostedGlass` `ice` `mirror` `water` `skin` `hair` `eye` `emissive` `neon` `lava` `screen` `carGlass` `lens` `carInterior` `seatFabric` `softPlastic` `brakeDisc` `caliper` `mirrorGlass` `carPaint` `tintGlass` `chromeTrim` `blackPlastic` `tire` `gunMetal` `polymer` `hull` `fur`

## Texturas
`plaster` `brick` `brickWhite` `concrete` `wood` `planks` `parquet` `tiles` `terrazzo` `marble` `stone` `cobblestone` `rockWall` `metal` `diamondPlate` `rust` `asphalt` `grass` `dirt` `sand` `snow` `rock` `bark` `leaves` `fabric` `carpet` `leather` `roofTiles` `roofMetal` `ceiling` `water` `skin` `hair` `paper`

## Scripts prontos (com os valores padrão)
- `Rotate` { speed: [0,45,0] }
- `Bob` { height: 0.15, speed: 2 }
- `Oscillate` { axis: [1,0,0], distance: 2, speed: 1 }
- `MovingPlatform` { to: [0,3,0], speed: 1.5, wait: 1.5 }
- `Door` { angle: 95, locked: false, key: "", auto: false, label: "Abrir", sound: true }
- `Pickup` { item: "moeda", icon: "●", count: 1, score: 0, sound: "pickup", effect: "pickup", auto: true, label: "Pegar", heal: 0 }
- `Interactable` { label: "Usar", message: "", event: "", once: false, sound: "click" }
- `Note` { title: "Bilhete", text: "" }
- `Trigger` { event: "trigger", message: "", once: true, size: [2,2,2] }
- `Goal` { message: "Você chegou!", title: "Vitória", anyone: false, requer: null, bloqueado: "" }
- `Hazard` { damage: 25, interval: 0.6 }
- `Teleport` { to: [0,0,0], yaw: null, label: "Entrar" }
- `LookAt` { target: "player", speed: 4 }
- `Flicker` { mode: "broken" }
- `Spawner` { prefab: "crate", type: "prefab", interval: 3, max: 5, radius: 2, params: {} }
- `Health` { max: 100, destroyOnDeath: true, effect: "explosion" }
- `NPC` { name: "Personagem", lines: ["Olá!"], face: true, choices: null }
- `Agent` { mode: "wander", speed: 1.2, runSpeed: 3.2, points: [], radius: 6, distance: 2.2, sight: 12, wait: [1,4] }
- `Fn` {  }
- `Rig` {  }
- `Motion` {  }
- `PathFollow` { points: [], speed: 2, loop: true, face: true, pingpong: false }
- `Follow` { target: "player", distance: 2, speed: 3, face: true }
- `Orbit` { center: [0,0,0], radius: 4, speed: 30, height: null, face: true }
- `Wander` { speed: 1.2, radius: 8, fly: false, height: 4 }
- `Vehicle` {  }
- `Airplane` {  }
- `Chatter` { lines: [], radius: 9, every: [10,18], loop: true }
- `Zombie` { hp: 100, speed: 0.9, runSpeed: 2.5, damage: 12, rate: 1.2, reach: 1.35, sight: 13, hearing: 24, floorTol: 1.6, imortal: false }
- `Explosive` { hp: 20, radius: 6, damage: 130, force: 20, delay: 0.12 }

## Partículas (`effect`, `g.fx.emit`, `g.fx.burst`)
`fire` `torch` `candle` `smoke` `steam` `sparks` `dust` `magic` `fountain` `leaves` `explosion` `hit` `blood` `stars` `shockwave` `flare` `fireworks` `confetti` `fireflies` `portal` `splash` `waterfall` `mist` `heal` `electric` `debris` `pickup`

## Explosões (`g.explosao`)
`missil` `bomba` `combustivel` `mega` `plasma` `poeira` `agua` `liquido` `lava`

## Céus (`g.ceus`)
`limpo` `nuvens` `cumulos` `poente` `nublado` `tempestade` `empoeirado` `estrelado` `aurora`

## Cor da imagem
- `g.look` (só PC): `neutro` `cinema` `quente` `frio` `noir` `sepia` `vintage` `neon` `noite` `terror` `sonho` `deserto`
- LUTs de `g.filtros` (PC e celular): `nenhum` `cinema` `dourado` `frio` `filme` `noir` `sepia` `prata` `neon` `terror` `verao` `pastel`
- Prontos de `g.filtros.preset`: `original` `nitido` `estruturado` `drama` `cinema` `ouro` `noir` `neon` `terror` `antigo` · efeitos: `claridade` `textura` `estrutura` `drama`

## Sons (↻ = laço)
- **passos**: `footstep` `footstep-wood` `footstep-stone` `footstep-metal` `footstep-grass` `footstep-dirt` `footstep-snow` `footstep-water` `leaves-walk↻`
- **porta**: `door-creak` `hinge-creak` `door-slam` `door-knock`
- **madeira**: `wood-thud` `wood-break`
- **golpe**: `punch` `swing`
- **arma**: `gunshot` `missil-lanca` `missil-voo↻` `bomba-assobio` `laser`
- **metal**: `metal-click` `metal-hit` `metal-chain`
- **vidro**: `glass-shatter` `vidro-quebra`
- **explosão**: `explosion` `explosao-perto` `explosao-media` `explosao-mega` `explosao-fogo` `explosao-abafada` `explosao-plasma` `explosao-longe` `explosao-distante` `explosao-sub` `explosao-agua` `desabamento` `impacto-massa` `concreto-cai` `estrutura-geme` `collapse`
- **água**: `splash` `drip` `droplet` `bubbles↻` `waterfall↻` `beach↻` `wave-break` `foam-hiss`
- **clima**: `rain↻` `rain-far↻` `thunder` `thunder-close` `thunder-far` `wind-gust↻`
- **fogo**: `fire↻`
- **natureza**: `bushes↻` `bush-pass` `night↻` `bird-call` `gull-cry` `bats↻` `cave-drips↻` `cave-ambience↻`
- **gente**: `crowd-chatter↻` `hurt`
- **criatura**: `zombie-groan`
- **máquina**: `robot` `hum↻` `motor↻` `helice↻` `car-horn` `buzina` `buzina-caminhao`
- **interface**: `ui-click` `ui-hover` `bell` `ding` `pickup` `powerup` `success` `error` `beep` `pop`
- **apelidos**: `step` `jump` `land` `click` `hover` `hit` `explosion` `laser` `shoot` `door` `doorClose` `splash` `glass` `thud` `wood` `break` `metal` `ding` `knock` `shot` `gun` `rifle` `shotgun` `whoosh` `swing` `groan` `zombie` `coin` `pickup` `powerup` `success` `error` `beep` `pop` `hurt` `thunder` `collapse` `engine` `reload` `horn` `buzina`
- **ambientes** (`audio.ambience`): `wind` `rain` `night` `hum` `ocean` `fire` `city` `cave` `forest` `waterfall` · **músicas** (`audio.music`): `calm` `tense` `adventure` `dark` `happy`

## Outros
- Câmeras (`player.mode`): `fps` `third` `top` `orbit` `fly` `none` · horas: `dawn` `sunrise` `morning` `noon` `day` `afternoon` `golden` `sunset` `dusk` `evening` `night` `midnight`
- Salas de `facility`: `empty` `classroom` `office` `library` `bathroom` `storage` `lobby` `cafeteria` `ward` `lab` `bedroom` `kitchen` `living` `meeting` `store` `foodcourt` `market` `control` `reception` `emergency` `stairs`
- Peles: `pale` `light` `fair` `medium` `tan` `brown` `dark` `deep` · cabelos: `black` `darkBrown` `brown` `auburn` `blonde` `platinum` `red` `grey` `white` · vídeos de material: `static` `plasma` `caustics` `scanlines` `fireplace`
- Árvores de `G.tree`: `oak` `birch` `pine` `palm` `willow` `dead` `bush` · carros: `sedan` `hatch` `suv` `sport` `van` `pickup`
- Ajustes (`config` na cena ou `g.tune`): `player` { speed runSpeed jump distance fov sensitivity headBob fpsBody flySpeed flyRunSpeed } · `vehicle` { maxSpeed accel brake turn reverse grip camDistance camHeight camStiffness camLookAhead camFovBoost shakeOnHit vibrateOnHit view } · `airplane` { thrust maxSpeed takeoff stall roll pitch yaw camDistance camHeight camStiffness camFovBoost view } · `camera` { shakeScale vibrate fovBase } · `grab` { maxMass distance throwForce }

## Prefabs (307)
`{ "type": "prefab", "params": { "prefab": "nome", … } }`. Entre parênteses, os parâmetros.

`table`(w, d, h, material, color, legs, legColor) · `desk`(w, d, h, color, drawers) · `chair`(color, frame, seat) · `officeChair`(color) · `stool`(color, h) · `sofa`(w, color, material, cushions) · `armchair`(color, material) · `bed`(w, l, color, blanket, frame) · `bookshelf`(w, h, d, shelves, color, fill) · `cabinet`(w, h, d, color, material) · `wardrobe`(w, h, d, color) · `counter`(w, d, h, color, top, topColor, sink) · `fridge`(color) · `stove`(color) · `floorLamp`(color, light, intensity) · `tableLamp`(color, light) · `ceilingLamp`(color, intensity, drop) · `tv`(size, on) · `computer`(on) · `rug`(w, d, color, border) · `pictureFrame`(w, h, color, seed) · `plant`(size, pot, leaves) · `tree`(kind, height, leaves, bark, seed, autumn, density) · `pine`(height, color, bark, seed, density) · `palm`(height, leaves, seed) · `birch`(height, leaves, seed, autumn) · `willow`(height, leaves, seed) · `deadTree`(height, seed) · `bush`(size, color, flowers, flowerColor, seed) · `rock`(size, color, seed, flat) · `grassPatch`(w, d, density, color, seed, height) · `crate`(size, color) · `barrel`(color, material) · `chest`(color) · `trashCan`(color) · `bench`(l, color, frame) · `fence`(l, h, color, material, style) · `streetLamp`(h, color, light, intensity, on) · `column`(h, r, material, color) · `fireplace`(color, fire) · `car`(color, seed) · `sign`(text, sub, bg, fg, w, h, post) · `note`(title, text, color) · `well` · `cushion`(size, color, color2) · `cushionRound`(size, color, color2) · `cushionLong`(size, color, color2) · `throwBlanket`(color, color2) · `coffeeTable`(w, d, h, color) · `sideTable`(h, r, color) · `tvStand`(w, h, d, color, color2) · `soundbar`(w, color) · `speaker`(color) · `vaseTall`(color, size) · `vaseRound`(color, size) · `vaseBranches`(color) · `booksStack` · `magazineFan` · `wallClock`(r, color) · `wallClockModern`(color) · `wallPaintingA`(w, h, color, color2, color3) · `wallPaintingB`(w, h, color, color2) · `wallPaintingTrio`(color) · `wallMirror`(w, h, color) · `wallShelf`(w, color) · `wallShelfBooks`(w, color) · `curtainPanel`(h, w, color) · `windowBlind`(w, h, color) · `candleSet`(color) · `photoFrameSmall`(color) · `globe`(color) · `sculpture`(color) · `basketBlanket`(color) · `basketToy` · `slippersPair`(color, color2) · `robotVacuum`(color) · `airPurifier`(color) · `fanStanding`(color) · `radiator`(w, color) · `firewoodStack` · `petBed`(color, color2) · `petBowl`(color) · `guitar`(color) · `dartboard`(color) · `chessSet`(color) · `boardGameStack` · `remoteControl`(color) · `tissueBox`(color) · `paperLamp`(color) · `lantern`(color) · `footstool`(color) · `beanBag`(color) · `foldingChair`(color) · `barCart`(color) · `wineRack`(color) · `fruitBowl`(color) · `breadBoard`(color) · `kettle`(color) · `toaster`(color) · `microwave`(color) · `coffeeMachine`(color) · `blender`(color) · `dishRack`(w) · `plateStack`(color) · `mug`(color) · `potSaucepan`(color) · `panFrying`(color) · `cuttingBoard`(color) · `knifeBlock`(color) · `spiceRack`(color) · `bottleOil` · `jarSet` · `dishTowel`(color, color2) · `compostBin`(color) · `paperTowel` · `ovenMitt`(color) · `dishSoap`(color) · `fruitCrate`(w, color) · `vegetableBasket` · `teapot`(color) · `cakeStand` · `cookieJar`(color) · `pillow`(color) · `pillowLong`(color) · `foldedClothes` · `laundryBasket`(color) · `shoesPair`(color) · `alarmClock`(color) · `nightstand`(w, h, d, color, color2) · `clothesRack`(w) · `toyBlocks` · `toyCar`(color) · `teddyBear`(color) · `mirrorStand`(color) · `jewelryBox`(color) · `perfumeSet` · `towelStack`(color, color2) · `towelHanging`(color, color2) · `soapDispenser`(color) · `toothbrushCup`(color) · `toiletPaperRoll` · `bathMat`(color, color2) · `shampooBottles` · `laundryDetergent`(color) · `bathScale`(color) · `hairdryer`(color) · `showerCaddy` · `medicineCabinet`(color) · `firstAidBox`(color) · `curtainShower`(color) · `diffuserBottle`(color) · `trashBinBath`(color) · `deskOrganizer`(color) · `penHolder`(color) · `paperStack` · `binderRow` · `laptop`(color, glow) · `keyboard`(color) · `mouse`(color, color2) · `printer`(color) · `router`(color) · `deskPhone`(color) · `deskLamp`(color, color2) · `pinboard`(w, h, color) · `wallMap`(w, h, color) · `wallCalendar`(color) · `wallCertificate`(color) · `microscope`(color) · `telescope`(color) · `labFlask`(size, color) · `labBeakers` · `labRack` · `ivStand`(color) · `medicalMonitor`(color) · `wheelchair`(color) · `medicalCart`(color) · `crutchPair`(color) · `oxygenTank`(color) · `lockerUnit`(n, color, color2) · `backpack`(color, color2) · `pencilCase`(color) · `geometrySet` · `fireExtinguisher`(color) · `waterCooler`(color) · `wallPoster`(w, h, color, color2) · `trophyShelf`(color) · `schoolBell`(color) · `bookCart`(color) · `bollard`(color, faixa) · `bollardChain`(w, color) · `benchModern`(l, color) · `benchConcrete`(l, color) · `planterBox`(w, color) · `planterConcrete`(size, color, planta) · `trashBinStreet`(color, color2) · `recycleBin`(color, color2) · `mailbox`(color) · `newspaperBox`(color) · `bikeRack`(n, color) · `bicycle`(color) · `trafficCone`(color) · `barrierPlastic`(w, color) · `barricadeWood`(w, color) · `roadSignStop`(color) · `roadSignWarning`(color) · `roadSignSpeed`(color) · `streetSignName`(color) · `utilityBox`(color) · `phoneBooth`(color) · `kiosk`(color, color2) · `pallet`(color, color2) · `palletStack`(color) · `shoppingCart`(color, color2) · `adPoster`(color, color2, color3) · `sandwichBoard`(color, color2) · `flowerPlanter`(color) · `treeGuard`(color) · `drainGrate`(color) · `parkingMeter`(color) · `cameraCCTV`(color) · `satelliteDish`(color, color2) · `solarPanel`(color) · `waterTankRoof`(color) · `ventPipe`(color) · `streetBanner`(color, color2) · `flagPole`(color, color2) · `stringLights`(w) · `wallLamp`(color) · `fountainSmall`(color) · `statue`(color) · `flowerBed` · `hedgeBox`(w, color, color2) · `lawnGnome`(color, color2) · `produceCrate`(w, color, fruta) · `fruitStandTier`(color) · `breadBasket` · `bottleShelf`(color) · `cannedStack` · `priceSign`(color) · `shoppingBasket`(color) · `cashRegister`(color) · `scaleWeigh`(color) · `awningStriped`(w, color, color2) · `hangingSign`(color, color2) · `displayCase`(w, color) · `mannequin`(color, roupa) · `shopClothesRack`(w) · `shoeRack`(color) · `giftBoxStack` · `balloonBunch` · `iceCreamFreezer`(color) · `butcherBlock`(color) · `flowerBucket`(color) · `trayStack`(color, color2) · `magazineRack`(color) · `shopBag` · `umbrellaRack`(color) · `doormatShop`(color, color2) · `sandcastle`(color) · `beachChair`(color) · `sunbed`(color, color2) · `lifeguardChair`(color) · `lifeRing`(color) · `shellCluster` · `driftwoodLog`(color) · `beachBall`(color, color2) · `snorkelSet`(color, color2) · `kayak`(color, color2) · `beachSign`(color) · `outdoorShower`(color) · `iceCreamCart`(color) · `cargoCrate`(w, h, d, color, marca) · `ropeCoil`(color, color2) · `buoy`(color, color2) · `anchor`(color) · `deckChair`(color) · `radarDish`(color) · `marineBollard`(color) · `lifeJacket`(color) · `luggageCase`(color, color2) · `snackTray`(color) · `airplaneCart`(color) · `ammoCrate`(color) · `jerryCan`(color) · `tankTarp`(color, color2) · `sewerPipeBroken`(color) · `sewerValve`(color, volante) · `sewerBarrel`(color) · `toolBox`(color, color2) · `sandbagWall`(n, color) · `ambulance`(color, faixa) · `trafficLight`(h, color, state) · `manhole`(r, open) · `storeShelf`(w, d, h, color, seed) · `marketStall`(w, d, h, color, color2, seed) · `beachUmbrella`(color, color2) · `beachTowel`(color, color2, w, l) · `surfboard`(color) · `cooler`(color) · `hydrant`(color) · `busStop`(w, color) · `dumpster`(color) · `vendingMachine`(color) · `acUnit` · `console`(w, color, glow) · `planeSeat`(color) · `escalator`(rise, run, width, material, color)

---

<!-- referencia/api.md -->
# API: todas as funções, com os parâmetros reais

> Gerado da engine em funcionamento por `node ferramentas/skill.mjs`. Use para conferir um nome; os exemplos estão nos outros guias. Não edite à mão.

## O jogo (`g` = `game`)

### g

`g.rng()` · `g.key(code, fn, o = {})` · `g.group(q)` · `g.field(o)` · `g.spring(a, b, o)` · `g.rope(anchor, e, o = {})` · `g.explode(pos, o = {})` · `g.shatter(e, o = {})` · `g.shoot(o = {})` · `g.trajectory(from, vel, gravity = -9.8, steps = 40, dt = 0.05)` · `g.raycastMesh(from, dir, far = 100, o = {})` · `g.meshHit(e, point, into, reach = 1.2)` · `g.dent(e, point, into, o = {})` · `g.vibrate(p = 80, o = {})` · `g.shake()` · `g.grade(o = {})` · `g.look(name = 'cinema', amount = 1)` · `g.fog(o)` · `g.multiplayer(o = {})` · `g.tune(section, values = {})` · `g.refletor(y, o = {})` · `g.mirror(o = {})` · `g.reflectWater(mesh, p = {})` · `g.reflectPuddles(meshes)` · `g.timeOfDay(t)` · `g.weather(w)` · `g.worldKeys(o = {})` · `g.som3d(id, where, o = {})` · `g.fala(who, text, o = {})` · `g.conversa(lines, o = {})` · `g.alcance({ de, ate = [], margem = 12, ...o } = {})` · `g.robo(o = {})` · `g.roboCelular(rep, o)` · `g.bakeLuz(o = {})` · `g.lobby(o = {})` · `g.melee(game, o)` · `g.hitscan(game, o)` · `g.throwBomb(o)` · `g.coop(game, room)` · `g.authority()` · `g.explosao(tipo = 'bomba', pos, o = {})` · `g.registrarExplosao(n, o)` · `g.explosaoAleatoria(semente = Math.floor(Math.random() * 1e6) + 1, o = {})` · `g.texturaCamada(nome, n, o = {})` · `g.ruido(spec = {}, lado = 256, o = {})` · `g.registrarCamada(nome, f)` · `g.placa(spec, o = {})` · `g.sobrepor(spec = {}, o = {})` · `g.camadas(o = {})` · `g.registrarCeu(n, o)` · `g.tiposDeCeu()` · `g.ceus(o = {})` · `g.cidade(o = {})` · `g.cidadePronta(o = {})` · `g.pista({ pontos, largura = 10, fechada = false, material: mat = 'asphalt', linhas = true, zebra = false, y = 0.05 } = {})` · `g.cinematografia(o = {})` · `g.vegetacao(o = {})` · `g.demolicao(o = {})` · `g.cena(spec, o = {})` · `g.gravar(game, o)` · `g.setTime(!C.tipo)` · `g.init()` · `g.spawn(spec)` · `g.wrap(object, o = {})` · `g.find(q)` · `g.findAll(q)` · `g.destroy(q)` · `g.join(a, sa, b, sb, opts)` · `g.placeOnGround(q, offset = 0)` · `g.mainMenu()` · `g.options(back)` · `g.applySetting(k, v)` · `g.play()` · `g.pause()` · `g.win(o = {})` · `g.lose(o = {})` · `g.read(o)` · `g.say(lines)` · `g.toast(t, s)` · `g.objective(text)` · `g.cloth(o = {})` · `g.grass(o = {})` · `g.spawner(o = {})` · `g.after(s, fn)` · `g.every(s, fn)` · `g.tween(obj, props, secs, easing)` · `g.setClouds(c)` · `g.setWeather(o = {})` · `g.teleport(p, yaw)` · `g.save(slot = 'auto')` · `g.load(slot = 'auto')` · `g.resize()` · `g.pisoEm(p)` · `g.cutAbove(y = null)` · `g.exportMeshes(onlyChanged = false)` · `g.reloadScene(src)` · `g.toJSON()` · `g.describe()` · `g.stats()` · `g.pick(nx = 0, ny = 0)` · `g.raycast(origin, dir, max, filter)` · `g.debugColliders(on = true)` · `g.optimize()` · `g.dispose()` · `g.on(evt, fn)` · `g.once(evt, fn)` · `g.off(evt, fn)` · `g.emit(evt, data)`

Campos: `opts` `entities` `byId` `characters` `mixers` `state` `score` `vars` `time` `frame` `stateData` `state_` `add` `build` `sceneUrl` `spec` `settings` `quality` `ui` `renderer` `backend` `compilador` `filtros` `scene` `camera` `env` `lights` `physics` `fx` `audio` `input` `timeline` `device` `net` `cloths` `grasses` `updaters` `cameraFx` `timeScale` `debris` `config` `cam` `reflectors` `agua` `grab` `sons3d` `legendas` `vozes` `scan` `bake` `inventory` `quests` `nav` `items` `weapons` `backpack` `pyro` `structures` `anim` `cinema` `cinemaDuration` `player` `scriptBase` `predios` `cid` `veg` `D` `mundo` `post` `ro` `pixelScale` `ready` `warmupCompileMs` `warmupMs` `last` `realDt` `started` `focus` `fps`

### Jogador · g.player

`g.player.setCharacter(o)` · `g.player.setMode(m)` · `g.player.teleport(p, yaw)` · `g.player.damage(n, src)` · `g.player.heal(n)` · `g.player.flashlight(on)` · `g.player.update(dt, active)` · `g.player.toggleFly(on)`

Campos: `game` `o` `mode` `ctrl` `yaw` `pitch` `health` `maxHealth` `stamina` `crouch` `bob` `stepAcc` `dist` `camYaw` `camPitch` `alive` `fly` `orbitTarget` `orbitDist` `invuln` `position` `forward`

### Controles · g.input

`g.input.lock()` · `g.input.unlock()` · `g.input.bind(action, keys)` · `g.input.held(a)` · `g.input.pressed(a)` · `g.input.released(a)` · `g.input.virtual(a)` · `g.input.move()` · `g.input.look()` · `g.input.endFrame()` · `g.input.dispose()`

Campos: `canvas` `down` `pressedSet` `releasedSet` `mouse` `locked` `enabled` `bindings` `stick` `virtualSet` `touchHeld` `drag` `touch` `sensitivity` `invertY` `abort` `gamepad`

### Som · g.audio

`g.audio.registrar(id, receita)` · `g.audio.existe(id)` · `g.audio.carregar(id, k = 1)` · `g.audio.preload(nomes)` · `g.audio.prontos(max = 25000, aviso)` · `g.audio.preparar(texto = '')` · `g.audio.init()` · `g.audio.applyVolumes()` · `g.audio.setVolume(ch, v)` · `g.audio.mute(m = !this.muted)` · `g.audio.setListener(pos, fwd)` · `g.audio.submerso(on)` · `g.audio.interior(k, ja)` · `g.audio.play(nome, o = {})` · `g.audio.passo(piso, o = {})` · `g.audio.ambience(nome, volume = 0.5)` · `g.audio.stopAmbience(nome)` · `g.audio.motor(dono, { position, rpm = 1, volume = 0.4, som = 'motor' } = {})` · `g.audio.music(mood = 'calm', o = {})` · `g.audio.stopMusic()` · `g.audio.file(url, o = {})` · `g.audio.source(o = {})` · `g.audio.resumePending()` · `g.audio.dispose()`

Campos: `ctx` `engine` `vol` `muted` `loops` `buffers` `listener` `pasta` `vozes` `motores` `taxa` `leve` `lp` `bus` `abafa` `envio` `pronto` `reverb`

### Partículas · g.fx

`g.fx.emit(type, o = {})` · `g.fx.burst(type, position, o = {})` · `g.fx.stopOwner(owner)` · `g.fx.custom(o = {})` · `g.fx.trail(a, b, w = 0.04, c = [3, 2.2, 1.2])` · `g.fx.setRain(v)` · `g.fx.setSnow(v)` · `g.fx.setLuz(env)` · `g.fx.update(dt, camera)` · `g.fx.clear()`

Campos: `scene` `lights` `add` `alpha` `weather` `fotos` `fotoAdd` `fotoAlpha` `modoFotos` `soFotos` `taxa` `chuvaK` `emitters` `parts` `wind` `rain` `snow` `drops` `flakes` `t` `tmpLights` `waters`

### Interface · g.ui

`g.ui.say(l)` · `g.ui.on(evt, fn)` · `g.ui.emit(evt, d)` · `g.ui.screen(name, cls = 'nx-scrim')` · `g.ui.show(name)` · `g.ui.hideScreens()` · `g.ui.loading(pct, text, title)` · `g.ui.menu(name, o)` · `g.ui.options(settings, onChange, back, extra = {})` · `g.ui.preJogo(settings, onChange, info = {})` · `g.ui.icon(name, size = 20)` · `g.ui.panel(o = {})` · `g.ui.actionBar(id, items, o = {})` · `g.ui.showHUD(on = true)` · `g.ui.crosshair(on = true, hot = false)` · `g.ui.setStats(html)` · `g.ui.objective(text, label = 'Objetivo')` · `g.ui.setScore(v)` · `g.ui.meters(o)` · `g.ui.inventory(items, sel = -1)` · `g.ui.minimap(draw, size = 150)` · `g.ui.toast(text, secs = 2.6)` · `g.ui.prompt(html)` · `g.ui.read(o, onClose)` · `g.ui.conversation(lines)` · `g.ui.dialogue(o)` · `g.ui.fade(to = 1, secs = 0.6)` · `g.ui.end(o)` · `g.ui.touchControls(on, input)` · `g.ui.touchButton(label, action, slot = 'alt', o = {})` · `g.ui.aplicarLayout(L = this._layoutSalvo())` · `g.ui.editarLayout(onFim)` · `g.ui.dispose()`

Campos: `root` `canvas` `hud` `cross` `stats` `obj` `score` `bars` `inv` `minimapC` `toastEl` `promptEl` `reader` `dlg` `fadeEl` `layer` `screens` `stack` `state` `o` `handlers` `touch` `current` `blocking`

### Câmera · g.cam

`g.cam.shake(k, o)` · `g.cam.flash(c = '#ffffff', secs = 0.25, k = 0.85)` · `g.cam.fade(c = 'black', secs = 1)` · `g.cam.letterbox(on = true, size = 0.11)` · `g.cam.zoom(fov = null, secs = 0.35)` · `g.cam.kick(deg = 2.5)` · `g.cam.tilt(deg = 0, secs = 0.5)` · `g.cam.slowmo(scale = 0.3, secs = 1.5)`

Campos: `layers` `trauma`

### Física · g.physics

`g.physics.addBox(matrixWorld, size = [1, 1, 1], owner = null, o = {})` · `g.physics.addSphere(center, r, owner = null, o = {})` · `g.physics.addObject(obj, owner = null, o = {})` · `g.physics.updateObject(obj, colliders)` · `g.physics.remove(owner)` · `g.physics.removeCollider(c)` · `g.physics.query(aabb)` · `g.physics.groundAt(x, z)` · `g.physics.moveCharacter(ctrl, dt)` · `g.physics.addBody(o)` · `g.physics.applyImpulse(b, imp, point)` · `g.physics.addField(f)` · `g.physics.addSpring(a, b, o = {})` · `g.physics.step(dt)` · `g.physics.raycast(origin, dir, max = 100, filter = null)` · `g.physics.overlapSphere(center, r)` · `g.physics.updateTriggers(agents)` · `g.physics.stats()`

Campos: `gravity` `fields` `springs` `waters` `statics` `grid` `bodies` `triggers` `ground` `groundMin` `agents`

### Ambiente · g.env

`g.env.sunDirection(h, o)` · `g.env.update(dt, f)` · `g.env.setShadowQuality(q)` · `g.env.setTime(h, soft = false)` · `g.env.setClouds(c)` · `g.env.setFog(d)` · `g.env.follow(target)`

Campos: `scene` `renderer` `o` `cullBase` `time` `W` `H` `sun` `shadowExtent` `hemi` `sunDir` `lightDir` `focus` `last` `lastClouds` `N` `half` `cloud` `tex` `stars` `isNight` `night` `elevation` `params` `semFundo` `fatias`

### Inventário · g.inventory

`g.inventory.canAdd(name)` · `g.inventory.add(name, n = 1, icon)` · `g.inventory.remove(name, n = 1)` · `g.inventory.has(name, n = 1)` · `g.inventory.count(name)` · `g.inventory.list()` · `g.inventory.toJSON()` · `g.inventory.fromJSON(a)` · `g.inventory.on(evt, fn)` · `g.inventory.once(evt, fn)` · `g.inventory.off(evt, fn)` · `g.inventory.emit(evt, data)`

Campos: `items` `selected` `capacity`

### Missões · g.quests

`g.quests.add(q)` · `g.quests.complete(id, step)` · `g.quests.current()` · `g.quests.toJSON()` · `g.quests.fromJSON(a)` · `g.quests.on(evt, fn)` · `g.quests.once(evt, fn)` · `g.quests.off(evt, fn)` · `g.quests.emit(evt, data)`

Campos: `list`

### Pegar objetos · g.grab

`g.grab.drop()` · `g.grab.throw(force = 12)`

Campos: `held` `enabled` `maxMass` `distance` `throwForce`

### Armas · g.weapons

`g.weapons.give(id, o = {})` · `g.weapons.has(id)` · `g.weapons.equip(id)` · `g.weapons.next(dir = 1)` · `g.weapons.drop(id)` · `g.weapons.reload()` · `g.weapons.attack()` · `g.weapons.throw(o = {})` · `g.weapons.update(dt)`

Campos: `game` `owned` `current` `cool` `swing` `kick` `reloading` `raise` `models` `view` `sway` `ammoEl` `def` `list` `reserve`

### Itens · g.items

`g.items.define(name, def)` · `g.items.get(/^chave/i.test(name) ? { icon: '🔑', key: true, model: M.key, desc: 'Abre uma porta.' } : { icon: '•', model: () => F.cube(0.12).mat('paint', '#888')` · `g.items.spawn(name, pos, o = {})`

### Mochila · g.backpack

`g.backpack.toggle()` · `g.backpack.open()` · `g.backpack.close()` · `g.backpack.drop(name)`

Campos: `game`

### Criar · g.add

`g.add.box(o = {})` · `g.add.sphere(o = {})` · `g.add.cylinder(o = {})` · `g.add.cone(o = {})` · `g.add.capsule(o = {})` · `g.add.plane(o = {})` · `g.add.torus(o = {})` · `g.add.prefab(name, o = {})` · `g.add.character(o = {})` · `g.add.light(o = {})` · `g.add.effect(kind, o = {})` · `g.add.terrain(o = {})` · `g.add.water(o = {})` · `g.add.sign(o = {})` · `g.add.note(o = {})` · `g.add.trigger(o = {})` · `g.add.model(url, o = {})` · `g.add.empty(o = {})` · `g.add.mesh(geometry, mat, o = {})` · `g.add.instances(geoOrPrefab, items, o = {})`

### Construir · g.build

`g.build.wall(o = {})` · `g.build.walls(o = {})` · `g.build.room(o = {})` · `g.build.building(o = {})` · `g.build.house(o = {})` · `g.build.roof(o = {})` · `g.build.stairs(o = {})` · `g.build.slab(o = {})` · `g.build.kit(fn, o = {})` · `g.build.snap(v, g = 0.5)` · `g.build.facility(o = {})` · `g.build.road(o = {})` · `g.build.fence(o = {})` · `g.build.scatter(o = {})`

Campos: `layout`

### Filtros e LUTs · g.filtros

`g.filtros.atualiza()` · `g.filtros.usar(o = {})` · `g.filtros.preset(id)` · `g.filtros.proximo()` · `g.filtros.registrar(id, { nome = id, dica = '', no, valor = 0 })` · `g.filtros.registrarLut(id, nome, f)` · `g.filtros.carregarLut(id, nome, fonte, { guardar = false } = {})` · `g.filtros.textura(id)` · `g.filtros.render(desenha, pos)`

Campos: `game` `luts` `efeitos` `presets` `u` `rt` `quad` `erro` `ativo`

### Fogo e fumaça · g.pyro

`g.pyro.gerar(nome, spec, progresso)` · `g.pyro.sopro(nome, o = {})` · `g.pyro.fogo(pos, o = {})` · `g.pyro.solido(p, v, o = {})` · `g.pyro.marca(p, r)` · `g.pyro.onda(p, R)` · `g.pyro.luz(p, c, I, d, dur)` · `g.pyro.som(p, id, o = {})` · `g.pyro.preparar(nomes = ORDEM)`

Campos: `atlas` `carga` `t` `vivos`

### Rede · g.net

`g.net.play(o = {})` · `g.net.rooms(o = {})` · `g.net.discover(o = {})` · `g.net.use(url)` · `g.net.request(url, o = {})` · `g.net.get(url, o = {})` · `g.net.post(url, body, o = {})` · `g.net.put(url, body, o = {})` · `g.net.del(url, o = {})` · `g.net.sql(query, params = [], o = {})` · `g.net.ws(url, o = {})` · `g.net.join(room = 'geral', o = {})` · `g.net.mqtt(url, o = {})` · `g.net.controller(room = 'controle')` · `g.net.p2p(room, peerId)`

Campos: `game` `server` `kv` `ftp`

### Aparelho · g.device

`g.device.now()` · `g.device.requestMotion()` · `g.device.battery()` · `g.device.sensor(kind, cb, o = {})` · `g.device.vibrate(p = 50)` · `g.device.keepAwake(on = true)` · `g.device.fullscreen(on = true)` · `g.device.lockOrientation(kind = 'landscape')` · `g.device.location(cb, o = {})` · `g.device.camera(o = {})` · `g.device.mic(cb)` · `g.device.say(text, o = {})` · `g.device.listen(cb, o = {})` · `g.device.share(o)` · `g.device.copy(text)` · `g.device.paste()` · `g.device.notify(title, body = '')` · `g.device.openFile(o = {})` · `g.device.saveFile(name, data)` · `g.device.screenshot(name = 'captura.png')` · `g.device.ble(o = {})` · `g.device.serial(o = {})` · `g.device.midi(cb)` · `g.device.dispose()`

Campos: `game` `touches` `motion` `orientation` `sensors` `quality` `screen` `isMobile` `isApp` `online` `network` `info` `tilt`

### Legendas · g.legendas

`g.legendas.show(speaker, text, dur = null)` · `g.legendas.hide(d)` · `g.legendas.clear()` · `g.legendas.voice(speaker, text, o = {})`

Campos: `on` `max` `speed` `minTime` `history` `element`

### Vozes · g.vozes

`g.vozes.script()`

Campos: `provider` `tts` `lang` `folder` `volume` `map` `rate`

### Scanner · g.scan

`g.scan.toScene(ir, o = {})` · `g.scan.objectModel(o)` · `g.scan.roomModel(arch, o = {})` · `g.scan.material(id, fallback = 'default')` · `g.scan.load(ir, o = {})` · `g.scan.photo(files, o = {})`

## Entidade (o que `.spawn()`, `g.spawn()` e `g.find()` devolvem)

### e

`e.setPosition(x, y, z)` · `e.setRotation(x, y, z)` · `e.lookAt(target)` · `e.hasTag(t)` · `e.addScript(name, params = {})` · `e.getScript(name)` · `e.interact(player)` · `e.damage(n, src)` · `e.move(vel, dt)` · `e.syncColliders()` · `e.socket(name)` · `e.join(mySocket, other, otherSocket, opts)` · `e.destroy()` · `e.physics(o = {})` · `e.push(v, at)` · `e.spin(v = [0, 90, 0])` · `e.update(fn)` · `e.motion(f)` · `e.path(points, speed = 2, o = {})` · `e.follow(target = 'player', o = {})` · `e.orbit(center = [0, 0, 0], radius = 4, speed = 30, o = {})` · `e.every(s, fn)` · `e.after(s, fn)` · `e.lifetime(s)` · `e.sound(o)` · `e.breakable(o = {})` · `e.break(o = {})` · `e.clone(o = {})` · `e.part(name)` · `e.animatePart(name, to = {}, secs = 0.6)` · `e.openPart(name, k = 1, secs = 0.6)` · `e.closePart(name, secs = 0.5)` · `e.drive()` · `e.som3d(id, o = {})` · `e.fala(text, o = {})` · `e.deformable(o = {})` · `e.on(evt, fn)` · `e.once(evt, fn)` · `e.off(evt, fn)` · `e.emit(evt, data)`

Campos: `game` `object` `id` `type` `tags` `scripts` `colliders` `lights` `effects` `body` `data` `alive` `spec` `character` `ctrl` `shape` `position` `rotation` `interactLabel`

### Personagem · e.character

`r()` · `play(name, dur)` · `lookAt(target)` · `say(seconds = 2)` · `pose(p)` · `lod(level)` · `update(dt)` · `wear(obj, bone = 'head', offset = [0, 0, 0], rot = [0, 0, 0], scale = 1)` · `clip(name, keys, o = {})` · `bonePosition(name, target = new THREE.Vector3())` · `hold(name, obj, offset = [0, 0, 0])`

Campos: `o` `female` `style` `mats` `humano` `J` `height` `bones` `mesh` `eyes` `lids` `jaw` `head` `root` `rest` `speed` `phase` `time` `action` `actionT` `blinkT` `look` `lookYaw` `lookPitch` `grounded` `vy` `talking` `extra` `jeito`

## Modelar

### F: criar formas

`F.design(name, spec)` · `F.model(name)` · `F.from(geo, o)` · `F.cube(w = 1, h = w, d = w, o = {})` · `F.box(...a)` · `F.sphere(r = 0.5, o = {})` · `F.ico(r = 0.5, detail = 2)` · `F.cyl(rt = 0.5, rb = rt, h = 1, o = {})` · `F.cone(r = 0.5, h = 1, o = {})` · `F.pyramid(w = 1, h = 1)` · `F.prism(n = 6, r = 0.5, h = 1)` · `F.torus(R = 0.5, r = 0.15, o = {})` · `F.capsule(r = 0.3, len = 1, o = {})` · `F.plane(w = 1, d = 1, o = {})` · `F.disc(r = 0.5, o = {})` · `F.ring(r1 = 0.3, r2 = 0.5, o = {})` · `F.tetra(r = 0.5)` · `F.octa(r = 0.5)` · `F.dodeca(r = 0.5)` · `F.lathe(pts, o = {})` · `F.extrude(pts, depth = 0.2, o = {})` · `F.sweep(profile, path, o = {})` · `F.tube(path, r = 0.05, o = {})` · `F.loft(sections, o = {})` · `F.surface(w = 4, d = 4, fn = () => 0, seg = 64)` · `F.sdf(field, o = {})` · `F.text(str, o = {})` · `F.join(...a)` · `F.group([])` · `F.fromObject(obj)`

Campos: `Model` `Shape`

### Métodos de toda forma

`.clone()` · `.at(x = 0, y = 0, z = 0)` · `.face(ry = 0, rx = 0, rz = 0)` · `.worldScale(s)` · `.move(x = 0, y = 0, z = 0)` · `.rot(x = 0, y = 0, z = 0)` · `.scale(x = 1, y, z)` · `.shear(xy = 0, xz = 0, yz = 0)` · `.mirror(axis = 'x')` · `.symmetry(axis = 'x')` · `.center(axes = 'xyz')` · `.ground()` · `.align(axis = 'y', where = 'min', value = 0)` · `.fit(w, h, d, keep = true)` · `.add(...others)` · `.array(n, step = [1, 0, 0], rotStep = [0, 0, 0])` · `.grid(nx, nz, dx = 1, dz = 1)` · `.radial(n, axis = 'y', radius = 0, total = 360)` · `.along(path, n, orient = true)` · `.union(...o)` · `.sub(...o)` · `.intersect(...o)` · `.slice(n = [0, 1, 0], d = 0)` · `.split(n = [0, 1, 0], d = 0)` · `.volume(t)` · `.fracture(n = 8, seed = 1, o = {})` · `.fractureBSP(n = 8, seed = 1)` · `.shards(n = 8, seed = 1)` · `.warp(fn)` · `.lattice(fn)` · `.twist(deg = 90, axis = 'y')` · `.bend(deg = 90, axis = 'y', toward = 'x')` · `.taper(k = 0.5, axis = 'y')` · `.stretch(k = 1.5, axis = 'y')` · `.wave(amp = 0.1, freq = 4, axis = 'y', along = 'x', phase = 0)` · `.displace(fn)` · `.noise(amp = 0.05, freq = 3, seed = 1)` · `.inflate(d = 0.02)` · `.spherify(k = 1)` · `.subdivide(n = 1)` · `.smooth(iter = 2, k = 0.5)` · `.solidify(t = 0.02)` · `.decimate(cell = 0.05)` · `.weld(eps = 1e-3)` · `.apply(def, t = 0)` · `.live(def)` · `.mat(preset = 'default', opts = {})` · `.color(c)` · `.glow(c = '#ffffff', intensity = 3)` · `.paint(fn)` · `.gradient(c1, c2, axis = 'y')` · `.mottle(amount = 0.15, freq = 4, seed = 3)` · `.flat()` · `.smoothShade(angle = 180)` · `.uv(mode = 'box', scale = 1)` · `.mod(m, ...args)` · `.stack(list = [])` · `.geometry(fn)` · `.vertices(fn)` · `.flip()` · `.wireframe(r = 0.02, angle = 1, sides = 5)` · `.socket(name, pos, dir = [0, 0, 1])` · `.mesh()` · `.spawn(o = {})`

Campos: `parts` `place` `label` `liveDef` `smoothAngle` `uvMode` `uvScale` `sockets` `id` `box` `size` `center3` `triangles` `openEdges`

### G: objetos prontos

`G.tree(o = {})` · `G.car(o = {})` · `G.carSimple(o = {})` · `G.airplane(o = {})` · `G.plane(o = {})` · `G.bus(o = {})` · `G.truck(o = {})` · `G.spaceship(o = {})` · `G.rifle(o = {})` · `G.pistol(o = {})` · `G.wheel(o = {})` · `G.cup(o = {})` · `G.mug(o = {})` · `G.plate(o = {})` · `G.glass(o = {})` · `G.bottle(o = {})` · `G.vase(o = {})` · `G.flower(o = {})` · `G.pottedPlant(o = {})` · `G.mushroom(o = {})` · `G.cactus(o = {})` · `G.crystal(o = {})` · `G.rock(o = {})` · `G.animal(kind = 'dog', o = {})` · `G.bird(o = {})` · `G.fish(o = {})` · `G.alien(o = {})`

Campos: `TREE_KINDS` `carDesign` `part` `SPECIES` `CAR_STYLES`

### P: perfis 2D

`P.rect(w = 1, h = 1)` · `P.circle(r = 0.5, n = 32)` · `P.ngon(n = 6, r = 0.5)` · `P.star(n = 5, r1 = 0.5, r2 = 0.22)` · `P.round(w = 1, h = 1, r = 0.1, seg = 6)` · `P.superellipse(w = 1, h = 1, e = 3, n = 32)` · `P.arc(r = 1, a0 = 0, a1 = 180, n = 16)`

### S: campos (SDF)

`S.ball(c = [0, 0, 0], r = 0.5)` · `S.ellipsoid(c = [0, 0, 0], r = [0.5, 0.3, 0.4])` · `S.box(c = [0, 0, 0], s = [1, 1, 1], round = 0)` · `S.capsule(a, b, r1 = 0.1, r2 = r1)` · `S.torus(c = [0, 0, 0], R = 0.5, r = 0.15)` · `S.cyl(c = [0, 0, 0], r = 0.3, h = 1)` · `S.union(...a)` · `S.smooth(k, ...a)` · `S.sub(a, ...b)` · `S.smoothSub(k, a, b)` · `S.intersect(...a)` · `S.fn(f, min, max)`

### D: deformação viva

`D.num('scalar', () => v, () => T_().float(v))` · `D.time(speed = 1)` · `D.x()` · `D.y()` · `D.z()` · `D.height(a = 0, b = 1)` · `D.radial(a = 0, b = 1)` · `D.offset('vec', () => v.slice(), () => T_().vec3(...v))` · `D.along(axis, s)` · `D.wave({ amp = 0.1, freq = 4, speed = 2, axis = 'y', along = 'x' } = {})` · `D.ripple({ amp = 0.08, freq = 8, speed = 3, center = [0, 0], axis = 'y' } = {})` · `D.pulse({ amp = 0.05, speed = 3 } = {})` · `D.noise({ amp = 0.05, freq = 3, speed = 0.5 } = {})` · `D.twist({ angle = 45, speed = 1, oscillate = true } = {})` · `D.sway({ amp = 0.15, speed = 1.6, height = 1, freq = 0.5 } = {})` · `D.flag({ amp = 0.12, freq = 3, speed = 4, length = 1 } = {})` · `D.jiggle({ amp = 0.03, speed = 8 } = {})` · `D.melt({ amount = 0.3, speed = 0.5 } = {})` · `D.inflate(d = 0.02)` · `D.when(cond, a, b)` · `D.custom(js, tsl)`

## Cidade (`const M = await g.cidadePronta()`)

### M

`M.predios({ perto, raio = 260, n = 99 } = {})` · `M.marca(L, { cor = '#ff2015', tamanho = 1 } = {})` · `M.relevo(x, z)` · `M.mira(mx = 420)` · `M.explode(tipo, pos, q = {})`

Campos: `D` `cidade` `ceu` `cinema` `vegetacao` `relva` `lago` `P`

### M.D · demolição

`predio(q = {})` · `monta(v, q)` · `troca(v, q, ja)` · `pronto()` · `agua(q = {})` · `naAgua(x, z)` · `explode(pos, q = {})` · `raio(a, d, m = 400)` · `relevo(x, z)` · `alturaNo(tMar, xz.sub(vec2(x0, z0)).div(vec2(W, H)).clamp(0.004, 0.996))` · `vesteMargem(-0.36, -0.13, w.y.add(n2.r.sub(0.5).mul(0.3)))` · `maresia(px, dt)` · `margem(x, z)` · `bateAgua(x, z, rr, f)`

Campos: `predios` `C` `raiz` `gravidade` `ms` `lago` `ruido` `vagas` `iniciais` `entulho` `agitacao` `submerso` `ligado` `acordados`

### M.cidade

`lote(i, j)` · `nervoso(1, Math.max(nervoso, k))` · `garante(p, R = 10)` · `raio(o2, d, mx = 420)` · `dentro(x, y, z, m = 1.2)` · `chao(w.x.sub(x0).div(P))` · `inicia()` · `estado()`

Campos: `tempo` `ruinas` `x0` `z0` `P`

### M.ceu

`muda(tipo, seg = 3)` · `hora(h, seg = 2.5)`

Campos: `tipo` `lado` `p` `raios` `chuva` `texturas` `ms`

### M.cinema

`luz(p, q = {})` · `grupo(mx)` · `clarao(p, c = '#ffb066', k = 1)` · `cor(n = 'quente')` · `onda(p, R)` · `calor(p, R, dur = 4)`

Campos: `raiz` `noite` `poeira` `camadas` `alvoP`

### M.vegetacao

`relva(q = {})` · `conjunto(mxn)` · `explode(pos, R)`

Campos: `L` `mesh` `n` `modelos` `tri3d` `mRelva` `mRelva2`

## Nexo

### Nexo

`Nexo.create(opts = {})` · `Nexo.validate(spec)` · `Nexo.catalog()` · `Nexo.script(name, def)` · `Nexo.prefab(name, build, params = {})` · `Nexo.registerMaterial(name, preset)` · `Nexo.registerTexture(name, fn, meters = 1, normalStrength = 2)` · `Nexo.material(preset = 'default', o = {})` · `Nexo.glowMaterial(hex = 0xffffff, intensity = 2)` · `Nexo.texture(name, p = {})` · `Nexo.textTexture(o = {})` · `Nexo.animatedTexture(name, size = 256)` · `Nexo.registerAnimatedTexture(name, draw)` · `Nexo.randomCharacter(seed = 1, extra = {})` · `Nexo.jointPoints(o = {})` · `Nexo.rng(seed = 1)` · `Nexo.noise3(x, y, z, s = 0)` · `Nexo.fbm3(x, y, z, oct = 4, s = 0)` · `Nexo.autoQuality()`

Campos: `version` `Script` `Kit` `complex` `FURNISH` `ROOM_TYPES` `geometry` `builder` `Character` `StateMachine` `Timeline` `NavGrid` `Save` `Entity` `Game` `Physics` `ease` `math` `noise` `THREE` `TSL` `TIME_PRESETS` `EFFECTS` `MATERIALS` `PREFABS` `SCRIPTS` `F` `D` `P` `S` `G` `Shape` `Model` `Rig` `Group` `Cloth` `Grass` `SPRITES` `Device` `Net`

Exporta de `nexo.js`: `CONFIG_DEFAULTS` `Character` `D` `Design` `F` `G` `Game` `LOOK_NAMES` `MODIFIERS` `Model` `Nexo` `ONDA_SOUNDS` `P` `Rig` `S` `SONS` `Script` `Shape` `SoundEngine` `THREE` `TSL` `V` `default` `design` `registerModifier` `registerObjectType` `registerScript` `registrarSom` `runRobo` `scanToScene` `tracosHumanos`
