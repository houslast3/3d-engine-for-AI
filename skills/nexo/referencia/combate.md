# Combate: armas, inimigos, mochila e lanterna

> Tudo pronto na engine; não recrie. Jogo completo de exemplo: modelo `terror`. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Inimigo que persegue e machuca

```json
{ "id": "medico", "type": "character", "name": "Doutor", "position": [21, 0, 7], "tags": ["inimigo"],
  "params": { "sex": "m", "age": 62, "skin": "pale", "outfit": { "shirt": "#8f9a8c", "pants": "#6d776c" } },
  "scripts": [{ "name": "Zombie", "params": { "hp": 100, "speed": 0.9, "runSpeed": 2.9, "damage": 14, "rate": 1.4, "sight": 11, "hearing": 14 } }] }
```
| parâmetro | padrão | o que é |
|---|---|---|
| `hp` · `imortal` | 100 · `false` | vida · `true` = não morre |
| `speed` · `runSpeed` | 0.9 · 2.5 | m/s vagando · perseguindo (jogador anda a 3.4 e corre a 6.2) |
| `damage` · `rate` · `reach` | 12 · 1.2 · 1.35 | dano por golpe · segundos entre golpes · alcance em m |
| `sight` · `hearing` | 13 · 24 | enxerga até (m, precisa de linha de visão) · ouve tiro até |
| `floorTol` | 1.6 | só persegue no mesmo andar (diferença de altura em m) |

Vaga perto de onde nasceu, persegue quem vê, desiste sem linha de visão, geme sozinho e arromba porta fechada batendo. Serve para qualquer perseguidor (guarda, monstro, robô): mude a aparência do `character`. Ao morrer dispara `zombieDeath` com `{ entity }`. Vários de uma vez: até uns 12 visíveis.
**Chefe:** `hp` ≥ 300 ou tag `chefe`. **Só anda, sem atacar:** `Agent`. **Barril que explode:** script `Explosive{ hp, radius, damage }`.
Depois de um golpe o jogador fica um instante invulnerável. Lendo bilhete ninguém o acerta. `g.on('damage', () => g.cam.flash('#7a0000', 0.35, 0.35))`: o 3º número é a força do clarão (padrão 0.85).

## Armas (1ª pessoa)

```js
g.weapons.give('pistol', { ammo: 24 });          // já na mão; clique atira, R recarrega, roda do mouse ou 1 a 5 troca
g.items.spawn('Espingarda', [4, 0, -3]);         // item no chão: E pega e vira arma
g.items.spawn('Cartuchos', [5, 0, -3], { count: 12 });
```
| id | item | dano | munição |
|---|---|---|---|
| `fists` `knife` `bat` `axe` `sword` | Mãos, Faca, Taco, Machado, Espada | 12 40 55 80 110 | não usa |
| `pistol` | Pistola | 34 | Munição 9mm |
| `shotgun` | Espingarda | 8 × 15 | Cartuchos |
| `rifle` | Fuzil (automático) | 30 | Munição 5.56 |
| `rpg` | Bazuca | 260 + explosão | Foguetes |
| `bomb` | Bomba (G arremessa) | 150 em 6 m | o próprio item |

`g.weapons.equip('knife')` · `.next()` · `.drop('axe')` · `.current`. Por código: `g.melee({ range, arc, damage })` · `g.hitscan({ from, dir, damage, range })` · projétil visível: `g.shoot` (`fisica.md`).

## Itens e mochila

`g.items.spawn('Kit médico', [x, y, z])`. Prontos: `Bandagem` (cura 25) `Kit médico` (70) `Comida enlatada` (12) `Água` (6), armas e munições acima. Qualquer nome que comece com "Chave" vira chave e abre a porta com `key` igual.
Item próprio: `g.items.define('Fusível', { desc: 'Do quadro de força', model: () => F.cyl(0.05, 0.05, 0.2).mat('ceramic') })`.
`g.backpack.open()` ou a tecla **I**. `player.backpack: 12` = capacidade. `g.inventory.has('Nome', quantidade)` · `.add('Nome', 1)` · `.remove('Nome')`.
`Pickup.icon` aceita um caractere: sem ele, todos os itens aparecem como a mesma bolinha.

## Lanterna

`"player": { "flashlight": true }` começa com ela acesa; **F** liga e desliga. Por código `g.player.flashlight(true)`, estado em `g.player.flashOn`. Ela enfraquece sozinha no que está perto.
Ajustes em `player`: `flashlightIntensity` 14 · `flashlightDistance` 40 · `flashlightAngle` 32 · `flashlightColor` · `flashlightAuto: false`.

## Porta com mais de uma condição

```js
const porta = g.find('porta-leste').getScript('Door'), abrir = porta.onInteract.bind(porta);
porta.onInteract = (...a) => { if (temEnergia) return abrir(...a); g.toast('Sem energia.'); };
```

## Terror que funciona

- Noite (`time` 0 a 5), `fog` 0.012, `exposure` 0.8, `saturation` 0.8 e a lanterna. Prédio: `facility` com `"luzes": "flicker"` ou `false`.
- Um inimigo lento e `imortal` assusta mais que dez. Batimento do coração mais rápido quando ele chega perto, sons soltos em volta (`g.som3d('door-creak', pos)`), e uma porta que bate uma vez.
- Tudo isso está montado em `modelos/terror`: `node ferramentas/novo.mjs meu-terror --modelo terror`.

## Jogar em dupla

`"multiplayer": { "lobby": true }` na cena: todos veem os mesmos inimigos, itens, portas e tiros.
