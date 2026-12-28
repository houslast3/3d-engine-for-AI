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
