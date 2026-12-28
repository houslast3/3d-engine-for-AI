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
