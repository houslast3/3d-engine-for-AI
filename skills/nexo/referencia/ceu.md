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
