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
