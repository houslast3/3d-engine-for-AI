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
