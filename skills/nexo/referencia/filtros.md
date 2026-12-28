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
