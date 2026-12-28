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
