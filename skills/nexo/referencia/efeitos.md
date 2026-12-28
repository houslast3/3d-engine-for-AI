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
