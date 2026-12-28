# AGENTS.md — como uma IA cria jogos com a engine Nexo

**Você é uma IA e vai criar um jogo? Leia um arquivo: `skills/nexo/SKILL.md`.** Ele tem o passo a passo, as armadilhas e diz qual guia abrir para cada assunto.
Comece por um jogo que já funciona: `node ferramentas/novo.mjs meu-jogo --modelo aventura` (ou `cidade`, `vazio`). Não edite `nexo/` nem leia `nexo/*.js` para fazer um jogo.
O resto deste arquivo serve para quem vai **mexer na engine**.

## O que é

Nexo é uma engine 3D em JavaScript (Three.js r180, WebGPU com recuo para WebGL2). Um jogo é uma **cena declarativa**
(`scene.json`) com poucos scripts. A engine monta a arquitetura, os personagens, a física, os sons, a interface e os efeitos.
Com poucas linhas de JSON o jogo já sai bonito: céu físico, sombras, AO, bloom, materiais PBR e personagens animados.

Você não precisa escrever shaders, modelar em 3D nem baixar arquivos. Use os tipos e os prefabs prontos.

## Pastas

```
skills/nexo/       a skill: SKILL.md (comece aqui) + referencia/ (um guia por assunto) · NEXO-COMPLETA.md = tudo num arquivo só, para IA de chat
modelos/           jogos prontos para copiar: aventura, terror, cidade, corrida, vazio (_base = arquivos comuns)
projetos/<nome>/   um jogo: index.html + scene.json + scripts/ + sons/ · testes/ = saída dos testes · nexo/ = CÓPIA da engine, nunca edite ali
nexo/              a engine · vendor/ = bibliotecas e dados gerados
ferramentas/       criar, testar, medir e gerar (tabela abaixo) · bancadas/ = páginas de teste
modulos/           código-fonte do que vira binário ou dado: demolicao, texturas e nucleo (C++→WASM), nativo (C++/assembly do APK), pyro (fluidos), cull-wasm, scanner
studio/            Nexo Studio: executável Rust + editor web
docs/              RECURSOS.md (lista de recursos) · BAKE-CELULAR.md (luz assada)
backup/            cópias antigas em zip (pode ignorar)
```

## Ferramentas

| comando (`node ferramentas/…`) | para quê |
|---|---|
| `novo.mjs <nome> --modelo aventura\|terror\|cidade\|corrida\|vazio` · `novo.mjs <nome> --atualizar` | cria um jogo que já funciona · copia de novo a engine para ele |
| `skill.mjs` | **depois de mudar a engine**: refaz o catálogo e a API da skill, confere os guias e junta o arquivo único |
| `pacote.mjs` | gera `nexo-para-ia.zip` (engine + skill + modelos + ferramentas) para enviar a outra IA |
| `robo.mjs projetos/<nome>` | testa o jogo inteiro e devolve uma imagem + o que corrigir |
| `filme.mjs projetos/<nome> "cam(x,y,z,yaw,pitch);; +1;; <js>;; +0.5"` | fotos com o tempo congelado. `+s` anda e fotografa, `~s` só anda, `--url "qualidade=0&gpu=webgl"` imita o celular |
| `ouvir.mjs <id…> [--de arquivo.js]` | mostra e mede sons (espectrograma + defeitos) |
| `medir-apk.mjs com.nexo.<nome> --reabrir "fase: js"` · `perfil-apk.mjs com.nexo.<nome> "js"` | fps e CPU no celular ligado por USB |
| `lab-apk.mjs com.nexo.<nome> hipotese.js "fase: js"` · `travadas.mjs projetos/<nome>` | testa hipóteses no celular sem gerar APK · acha as travadas no PC |
| `assar-gente.mjs` · `assar-fotos.mjs` · `assar-carros.mjs` | refazem a caminhada das pessoas, as fotos de plantas/pessoas com os mapas de rua e fachada, e os veículos leves (só se mudar a origem) |
| `celular.mjs` · `gravar-video.mjs` · `makehuman.mjs` · `servidor-rede.mjs` | jogo no navegador do celular · vídeo · corpos humanos · servidor local |

## Mapa dos fontes (para mexer na engine sem ler tudo)

Leia só o arquivo do assunto. Todos começam com um comentário que resume a API.

| quero mexer em… | arquivo |
|---|---|
| inicialização do jogo, `Nexo.create`, carregamento, laço | `nexo/nexo.js` |
| renderer WebGPU/WebGL2, céu/IBL, sol, sombras, pós | `nexo/render.js` |
| entidades, scripts prontos, missões, inventário | `nexo/game.js` · formato da cena: `nexo/scene.js` |
| jogador e câmeras (fps/third/top/orbit/fly) | `nexo/controllers.js` |
| **pessoas** (esqueleto, animação, barba, acessórios, LOD) | `nexo/character.js` · corpo, rosto e roupas do MakeHuman: `nexo/makehuman.js` · cabelo em mechas: `nexo/cabelo.js` · dados (gerados por `ferramentas/makehuman.mjs`): `nexo/vendor/makehuman/` |
| **som**: canais, vozes, ambientes, música, motores (`game.audio`) | `nexo/audio.js` · receitas de síntese de cada som: `nexo/sons.js` · trovão por física: `nexo/trovao.js` · som 3D preso a objetos: `nexo/som3d.js` · SoundEngine (não editar): `nexo/vendor/som/` |
| **shaders sem travar**: compilação em paralelo · shader único para malhas instanciadas e câmeras de reflexo | `nexo/compilador.js` · `nexo/instancias.js` (`?diag` conta os shaders montados por material; `?sincrono` desliga) |
| **luz/reflexos assados** (experimental): o robô calcula sombras, ambiente, luzes, lanterna e reflexo por célula e grava `scripts/bake-luz.json`; o jogo aplica barato e liga modo leve (celular: **sombreamento móvel** — materiais viram shader leve com luz assada por vértice/mapa, especular molhado, céu refletido, água com estrias das velas, lanterna no shader, lote estático e halos em 1 draw call; ver `docs/BAKE-CELULAR.md` §0) | `nexo/bake.js` |
| **água**: bacia funda no terreno, nado, visão/som debaixo d'água, espuma da margem, ondinhas, poças que refletem o mundo | `nexo/agua.js` (+ refletor compartilhado em `camfx.js`) |
| materiais e texturas procedurais | `nexo/materials.js` (grafo de shader compartilhado) · `nexo/textures.js` (geração em workers) · receitas: `nexo/texgen.js` |
| prédios/salas/paredes · prédios prontos · prefabs · geradores (carro, arma, bicho) | `builder.js` · `complex.js` · `props.js` · `generators.js` |
| modelagem por código (Forja) · geometria base | `forge.js` · `geometry.js` |
| veículos com peças · dirigir/voar/pegar objetos · pista com curvas | `vehicles.js` · `drive.js` · `pista.js` |
| **combate**: armas, itens, mochila, inimigos, cooperativo | `combat.js` |
| física · dinâmica em uma linha · fratura · amassar | `physics.js` · `dynamics.js` · `volume.js` · `deform.js` |
| partículas/clima · tremor/flash/câmera lenta · tecido · grama · árvores | `fx.js` · `camfx.js` · `cloth.js` · `nature.js` · `trees.js` |
| **biomas** (vegetação procedural otimizada: floresta/outono/alien/árido, tipo `biome` na cena) | `biome.js` · dados vendorizados em `vendor/bioma/` (biblioteca BIOMA, só a parte de geração — não editar) |
| interface (menu, HUD, carregamento) · falas/legendas | `ui.js` · `legendas.js` |
| **filtros de imagem e LUTs** (claridade, textura, estrutura, drama, `.cube`; seção das Opções em `ui.js`) | `filtros.js` |
| **céus** pré-renderizados | `ceus.js` · pintor (GLSL, sem three): `ceus-pintor.js` |
| **cinema**: cor de filme, luzes/feixes prontos, ciscos, onda de choque, blur de câmera · **vegetação por fotos** · **gerador de explosões** (simula fluido na GPU) | `cinema.js` · camadas de tela geradas antes: `camadas.js` (+ trecho `cine` em `render.js`) · `vegetacao.js` · `pyrogen.js` |
| **explosões volumétricas** · **prédios que desabam** (Worker + C++/WASM) · planta dos prédios · saída direta no celular | `explosao.js` · `demolicao.js` + `demolicao-nucleo.js` · `planta.js` · `direto.js` · fontes: `modulos/pyro` (simulador de fluidos), `modulos/demolicao` (C++), `modulos/nativo` (C++/assembly do APK) |
| **cidade pronta em uma chamada** (`game.cidadePronta`) | `cidade-pronta.js` |
| **cidade infinita** (quadras por conta, trânsito, pedestres, prédios ao longe) | `cidade.js` · ruas e fachadas pintadas em mapa: `mapas.js` · pessoas da rua: `povo.js` + `vendor/gente.bin` (`ferramentas/assar-gente.mjs`) · veículos leves gerados: `vendor/carros.js` (`ferramentas/assar-carros.mjs`) · fps e CPU no celular: `ferramentas/medir-apk.mjs`, `perfil-apk.mjs` |
| **baixo nível**: texturas comprimidas para a GPU do celular · núcleo C++/SIMD (céu, nuvens, som) | `compressor.js` + `modulos/texturas` · `nucleo.js` + `modulos/nucleo` (cada um com `compilar.mjs` e `testar.mjs`) |
| **fotos prontas** de plantas e pessoas (o celular não fotografa) | `fotos.js` · `vendor/fotos/` · gerador: `ferramentas/assar-fotos.mjs` |
| sensores/celular · rede/multijogador · robô de testes (imagem única: `prancha.js`) · scanner · Studio ao vivo | `device.js` · `net.js` · `robo.js` · `scan.js` · `live.js` |
| **APK Android / iOS** (Java do WebView, manifesto, ícone, sons gravados) | `studio/src/apk.rs` |
| preparar e exportar projetos | `studio/src/project.rs` |
| servidor do Studio e APIs (`/api/…`) | `studio/src/server.rs` · CLI: `studio/src/main.rs` |
| editor web · painel de IA | `studio/web/app.js` · `studio/web/ia.js` |

Compilar o Studio: `cd studio && cargo build --release`. APK pela linha de comando: `studio\target\release\nexo-studio.exe apk projetos/<nome>`.

## Skill

Uma só: `skills/nexo/SKILL.md`. Mudou ou criou algo na engine? Atualize o guia do assunto em `skills/nexo/referencia/` e rode `node ferramentas/skill.mjs` (tem de terminar com ✔).

## Regras de ouro

1. **Cena primeiro.** Tudo que der para declarar vai no `scene.json`. Use código (`scripts/Nome.js`) só para lógica própria.
2. **Todo objeto tem `id` único** (o editor e a recarga ao vivo dependem disso). Unidades em metros, Y para cima, rotação em graus.
3. **Use o que existe.** Para construções use `building`, `facility`, `room` e `walls`. Para móveis e natureza use `prefab`, `scatter` e `grass`.
   Para pessoas use `character`, para bichos `animal` e para veículos `car`. Para formas novas use `shape` com a Forja (`F.*`).
4. **Chão sob construções:** o `terrain` precisa de `flat: [[x, z, raio]]` onde houver casas, senão elas ficam no morro.
5. **Jogo de verdade** tem:
   - começo: `ui.menu` e `ui.intro`;
   - objetivo: `quests` e `game.objective`;
   - progresso: `Pickup`, `Door` com chave, `NPC` e notas;
   - perigo: `Hazard`, inimigos ou um chefe com `Health`;
   - fim: um `trigger` com `Goal` com `params.requer` (itens, notas, conversas): as etapas são obrigatórias e em sequência — a próxima só desbloqueia depois da anterior, e o jogador nunca vence indo direto ao final.
   Declare também `meta.tempo` com a duração estimada em minutos.
6. **Som em tudo que vive:**
   - sons 3D com o campo `som3d` (fogo, água, máquinas, multidão);
   - ambiente com `audio.ambience`;
   - eventos com `game.som3d(id, posição)`.
7. **Falas com legenda:** use `chatter` nos NPCs, ou `game.fala` / `game.conversa` em cenas roteirizadas.
8. **Desempenho:** mire em até 800 draw calls. Prefira `scatter`, `grass` e `instances`. Use poucas luzes com sombra.
9. **Confira sempre:**
   - `game.describe()` e o console (avisos listam os nomes válidos);
   - por fim, **rode o robô** (`node ferramentas/robo.mjs projetos/<nome>`), olhe a imagem única e corrija tudo de uma vez.
10. **Não invente APIs.** Na dúvida, veja `skills/nexo/referencia/api.md` e `catalogo.md`.

## Abrir e testar

- **Nexo Studio** (recomendado): dois cliques em `Nexo Studio.bat`. Ele abre o editor no navegador: projeto, jogo ao vivo, inspetor, IA, robô, scanner e sons.
- Só jogar um projeto: dois cliques em `projetos/<nome>/jogar.bat`.
- **Testar tudo:** `node ferramentas/robo.mjs projetos/<nome>` → uma imagem (`testes/robo-prancha.jpg`) + o que corrigir (`testes/robo-analise.md`). Guia: `skills/nexo/referencia/teste.md`.
- URL do jogo:
  - `?studio` liga o vínculo com o editor;
  - `?robo` roda o robô;
  - `?gpu=webgl` força WebGL2.
