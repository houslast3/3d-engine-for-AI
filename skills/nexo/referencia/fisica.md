# Física, tiros, forças, grama e tecido

> Tudo em uma linha por objeto. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Física em uma linha

Qualquer entidade (`e = forma.spawn()`, `game.find('Nome')`):

```js
e.physics({ mass: 1, bounce: 0.3, friction: 0.6, shape: 'box'|'sphere', velocity: [0,5,0], spin: [0,90,0],
            gravityScale: 1, drag: 0.02, buoyancy: 1, sound: 'thud',
            breakable: true | { strength: 5, pieces: 8, sound: 'glass', life: 5 },
            explodeOnHit: { radius: 6, force: 16, damage: 60 } });
e.push([0, 6, -3]);            // impulso
e.spin([0, 180, 0]);           // gira (com física: velocidade angular; sem: rotação contínua)
e.break({ force: 3 });         // quebra agora em pedaços com física (somem sozinhos)
e.damage(30);                  // dano (scripts Health/onDamage; quebráveis quebram com dano alto)
```
No JSON: `"physics": { "mass": 2, "breakable": { "strength": 8 }, "sound": "wood" }`.

**Mundo:**
```js
game.explode([x,y,z], { radius: 6, force: 14, damage: 60 });   // bola de fogo + onda de choque + empurra + quebra + treme a câmera
game.shoot({ from: [x,y,z], dir: [0,0,-1] | to: [x,y,z], speed: 80, gravity: -9.8, damage: 25, force: 4, bounce: 0,
             explode: { radius: 4 }, model: F.sphere(0.05), onHit: h => {} });   // projétil com trajetória e rastro
game.trajectory(origem, [vx,vy,vz], -9.8, 40, 0.05)            // pontos da parábola (mira)
game.field({ type: 'wind'|'attract'|'repel'|'vortex'|'gravity'|'drag', position, radius, strength, dir }) // campos de força
game.spring(a, b, { length, k, damping, rope })                // mola/corda entre corpos
game.rope([x,y,z], e, { segments: 6 })                         // corda pendurando uma entidade
game.spawner({ every: 1, max: 20, make: i => G.cup().at(0, 4, 0).spawn({ physics: { breakable: true, sound: 'glass' } }) });
game.timeScale = 0.3;                                          // câmera lenta
```
Água (`type:'water'`) faz corpos boiarem. Eventos: `hit`, `break`, `explode`.

## Natureza: grama e tecido

```js
game.grass({ size: [80, 80], center: [0, 0], density: 20, height: [0.25, 0.55], colors: ['#2c5418', '#93c04c'],
             dry: 0.2, flowers: 0.02, wind: 1, avoid: true, distance: 45 });   // milhares de lâminas, vento na GPU, o jogador amassa
const t = game.cloth({ position: [0, 1.6, 0], size: [1.9, 1.3], drop: true, color: '#c8463c' }); // toalha cai e cobre a mesa
game.cloth({ position: [x, 5, z], size: [1.8, 1.1], pin: 'left', color: '#1a8a4a', wind: 2 });   // bandeira no mastro
game.cloth({ ..., attach: entidade, pin: 'top' })   // capa/cortina presa a algo que se move
t.release(); t.setWind(3); t.addSphere(entidade, 0.4);
```
Árvores/arbustos/pedras em massa: `scatter`. Terreno com montanhas e água: `terrain`. Plantas balançando: `D.sway`.
Um bioma inteiro (floresta, outono, alienígena, árido) em 1 objeto: `{ type: 'biome', params: { preset: 'humid', seed: 7, size: 120 } }` — poucos draw calls (instanciado), reassenta no `terrain` de verdade.
