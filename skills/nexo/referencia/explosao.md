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
