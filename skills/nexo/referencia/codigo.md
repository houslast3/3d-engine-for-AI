# Código: script do jogo, mundo, câmera, jogador e eventos

> O que existe em `game` (aqui `g`) e como escrever lógica. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Script de build (`scripts/<nome>.js`)

```js
import { Nexo, F, D, S, P, G, THREE, LOOK_NAMES } from '../nexo/nexo.js';
export default function montar(g) {          // roda ANTES do jogo começar (g.ready = false); pode ser async
  const chao = (x, z) => g.physics.groundAt(x, z) ?? 0;
  // ... cria coisas com F/G/g.spawn/g.fx, liga teclas com g.key, eventos com g.on
}
```
Exports de `nexo.js`: `Nexo, THREE, TSL, F, D, P, S, G, Shape, Model, Rig, Character, Script, registerScript, registerModifier, MODIFIERS,
CONFIG_DEFAULTS, LOOK_NAMES, SONS, registrarSom, tracosHumanos, Design, design, V, scanToScene, runRobo, registerObjectType`.
`Nexo.*`: `MATERIALS` (presets), `EFFECTS` (partículas), `PREFABS`, `SCRIPTS`, `TIME_PRESETS`, `catalog()` (tudo que existe),
`registerMaterial(n,{…})`, `registerTexture`, `registerAnimatedTexture`, `script(nome,{…})`, `material`, `glowMaterial`, `rng`, `noise`.

**Pegadinhas de JS que já quebraram jogos:**
- `let/const` usados por funções chamadas **antes** da linha da declaração → `ReferenceError: Cannot access … before initialization`.
  Declare todo o estado no topo da função de build, antes de chamar as funções que montam o mundo.
- Script próprio anexado por nome na cena (`"scripts": ["Torre"]`) fica em `scripts/Torre.js` com `export default { params, start(), update(dt), onInteract(player), onTrigger(other, entered), onDamage(n, src), onDestroy() }` (`this.game`, `this.object`, `this.entity`, `this.params`).

## Ciclo do jogo e eventos

`g.state`: `loading` → `menu` → `playing` ⇄ `paused` → `ended`. A função do script roda **uma vez**, antes do menu. "Jogar de novo" recarrega a página, então o script recomeça limpo.

| para rodar a cada quadro | detalhe |
|---|---|
| `g.on('update', ({ dt, time }) => …)` ou `g.updaters.push(dt => …)` | iguais: param na pausa, `dt` já vem com câmera lenta. Confira `g.state === 'playing'` se contar tempo |
| `g.after(s, fn)` · `g.every(s, fn)` · `g.tween(…)` | seguem o tempo do jogo (pausa e câmera lenta) |

| evento (`g.on`) | recebe |
|---|---|
| `play` | nada. **Uma vez**, quando o jogador clica em Jogar: comece aqui (`carro.drive()`, `g.objective`) |
| `resume` · `pause` | nada. Toda vez que volta ou pausa |
| `update` | `{ dt, time }` |
| `pickup` | `{ item, count, entity }` |
| `talk` | `{ entity, answers }` ao falar com NPC |
| `door` | `{ entity, open }` |
| `interact` | `{ entity }` |
| `trigger` (ou o nome em `Trigger.event`) | `{ entity, other }`; só o jogador a pé dispara. Para veículo, meça a distância no `update` |
| `damage` · `death` | `{ amount, source, health }` · `{ entity }` (morreu alguém com `Health`) |
| `hit` · `break` · `explode` | impacto · `{ entity }` · `{ position, radius, damage, force }` |
| `explosao` · `desabou` | `{ tipo, position, raio }` · `{ predio, lote, position }` (cidade; uma vez por prédio) |
| `vehicleEnter` `vehicleExit` · `vehicleHit` | `{ vehicle }` · `{ vehicle, speed, hit }` |
| `win` · `lose` | o que foi passado a `g.win` / `g.lose` |

Fim por código: `g.win({ title, text })` e `g.lose({ title, text })` mostram a tela com "Jogar de novo". Jogos de voo, corrida ou tempo **não precisam** de `Goal`: o robô só cobra `requer` quando a cena tem `Goal`.
Missões: `g.quests.complete('id', 2)` conclui a 2ª etapa (aceita também `'s2'` ou o texto dela); sem o segundo valor, a próxima. Mudar o texto: `g.quests.current().step.text = 'Fusíveis: 1 de 2'`. Com missão na cena, `g.objective('…')` aparece até a etapa mudar.
Bilhete: `read` dispara quando o jogador **fecha** a leitura.

**Veículo:** WASD dirige, Espaço freia, E sai, V troca a câmera; no celular aparecem os botões. `e.drive()` entra de qualquer distância. `Vehicle{ maxSpeed (m/s, 19), accel 6, brake 16, turn 1.6 }`. Enquanto dirige, use `carro.object.position`. Reposicionar: `carro.getScript('Vehicle').speed = 0; carro.setPosition(x, y, z); carro.setRotation(0, graus, 0)`.
**Pista com curvas:** `const p = g.pista({ pontos: [[x, z], …], largura: 12, fechada: true, zebra: true })` → `p.em(t)` (posição e `ry`), `p.perto(x, z)`, `p.comprimento`. Jogo pronto: modelo `corrida`. (`road` só faz trechos retos.)
**Malha própria:** `g.add.mesh(geometria, Nexo.material('paint', { color }), { collider: 'none' })` devolve a entidade.

## Mundo, tempo, câmera, áudio (`game`)

- Hora: `g.setTime(h)` (0–24, instantâneo), `g.timeOfDay('manha'|'tarde'|'por-do-sol'|'noite'|h)`. Para um "relógio", guarde a hora numa variável e chame `setTime` no `g.on('update')`.
- Clima: `g.weather('limpo'|'nublado'|'chuva'|'tempestade'|'neve'|'nevasca'|'neblina'|'poeira')`, `g.setWeather({rain, snow})`, `g.setClouds(v)`, `g.fog({density,color})`/`g.fog(null)`.
- `g.worldKeys()` liga Digit1 manhã · 2 tarde · 3 pôr do sol · 4 noite · 5 chuva · 6 neve · 7 neblina · 8 poeira · 9 limpo · 0 tempestade.
- Cor da imagem: `g.look(nome|null)` — `LOOK_NAMES`: neutro cinema quente frio noir sepia vintage neon noite terror sonho deserto. `g.grade({exposure, contrast, saturation, temperature, vignette, grain, chromatic, bloomStrength})`.
- Câmera: `g.shake(força, {duration, freq})`, `g.cam.flash('#fff', 0.3)`, `g.cam.fade('black', 1)`, `g.cam.letterbox(true)`, `g.cam.zoom(40)`, `g.cam.slowmo(0.3, 2)`, `g.timeScale`.
- Reflexo: `g.mirror({ position, rotation, size:[w,h] })`. Ajustes: `g.tune('player'|'vehicle'|'airplane'|'camera'|'grab', {…})`.
- Mensagens: `g.toast(txt)`, `g.ui.toast(txt, segundos)`, `g.objective(txt)`, `g.read({title,text})`, `g.ui.say({speaker,text,choices})`, `g.win({title,text})`, `g.lose({…})`.
- Inventário/missões: `g.inventory.has(nome)`, `g.inventory.add({name, icon})`, `g.quests.complete(id)`.
- Achar/criar: `g.find('id'|'Nome'|'#tag')`, `g.findAll('#tag')`, `g.spawn(specJSON)` (mesmo formato do scene.json; funciona em tempo de jogo, inclusive `biome` e `trigger` com scripts), `g.destroy(q)`, `g.add.prefab('tree', {position, params})`, `g.add.instances(...)`.
- Tempo: `g.every(s, fn)` (devolve `{cancel()}`), `g.after(s, fn)`, `g.tween(obj, {'position.y': 3}, 1.2, 'outCubic')`, `g.on('update', ({dt, time}) => …)`.
- Combate: `g.shoot({ from, to | dir, speed, gravity, damage, force, explode:{radius,force,damage}, model: F.sphere(0.3).mat('lava'), owner, onHit })`, `g.explode(pos, {radius, force, damage})`, `g.field({type:'wind'|'attract'|'repel'|'vortex', position, radius, strength})`.
- Corda/mola: `g.rope([x,y,z] âncora, entidadeComFísica, { segments, color, k })`, `g.spring(a, b, {length, k})`, `g.spawner({every, max, make})`.
- Som: `g.audio.play('coin'|'pickup'|…)`, `g.som3d(id, [x,y,z])` (efeito no ponto), campo `som3d` nos objetos (laço). Ids: footstep(-wood -stone -metal -grass
  -dirt -snow -water) door-creak door-slam door-knock wood-thud wood-break punch swing gunshot laser metal-click metal-hit metal-chain glass-shatter
  explosion collapse splash drip bubbles waterfall beach rain thunder wind-gust fire bushes bush-pass leaves-walk night bird-call gull-cry bats cave-drips
  cave-ambience crowd-chatter hurt zombie-groan robot hum motor bell ding. Tudo sintetizado no jogo (sem WAV). Ambientes (`audio.ambience`): wind rain night ocean fire city cave forest waterfall. Mixagem: `som.md`.
- Eventos `g.on(nome, fn)`: ready play start pause resume update read interact pickup trigger door talk talked damage death hit break explode use weather vehicleHit vehicleExit flight throw drop win.

## Jogador, teclas, física (o que é preciso saber de cabeça)

- `g.player`: `position`, `teleport([x,y,z], yawGraus)`, `damage(n)`, `heal(n)`, `health`, `maxHealth`, `alive`, `setMode(m)`,
  `toggleFly(on?)` (voo: WASD, Espaço sobe, Ctrl desce, Shift rápido; pousa sozinho ao descer no chão), `flying`, `inVehicle`,
  `ctrl.grounded`, `ctrl.velocity`, `character`, `flashlight(on)`, `camYaw`.
- **Teclas:** `g.key(codigo|ação, fn(dt), { hold:true })` — `codigo` é `KeyboardEvent.code` (`KeyP`, `Digit1`, `BracketLeft`, `Space`…) ou uma ação
  (`forward back left right jump run crouch use fire aim pause inventory flashlight reload camera map slot1..5`). Só dispara com o jogo
  rodando e sem diálogo aberto. `g.input.held(a)`, `g.input.pressed(a)`, `g.input.move()`, `g.input.lock()`.
- **Mouse/pausa:** perder o pointer lock **pausa** o jogo. Para abrir uma interface HTML própria sem pausar: `g.cinemaMode = true;
  document.exitPointerLock()`; ao fechar: `g.cinemaMode = false; g.input.lock()`.
- **Colisão:** um objeto com collider `auto` ganha **uma caixa envolvente inteira** (OBB) — formas grandes, côncavas ou juntadas
  (vulcão, pedestais juntos num `F.join`, árvores com copa) viram um bloco invisível. Faça `spawn({ collider:'none' })` e adicione caixas certas:
  `g.physics.addBox(new THREE.Matrix4().compose(pos, quat, new THREE.Vector3(1,1,1)), [w,h,d], donoEntidade)` (o dono remove as caixas no `destroy`).
  Degrau máximo que o jogador sobe andando: **0,42 m** — empilhe caixas de 0,4 m de altura (girando 0/22,5/45/67,5°) para um morro ou vulcão escalável.
- Física de corpos: `physics:{ mass, bounce, friction, shape:'box'|'sphere', velocity, spin, drag, buoyancy, sound, breakable:{strength,pieces}, explodeOnHit }`.
- `g.grab`: E pega objeto físico, E solta, clique arremessa.

## Lógica, tempo e controles

**Em uma linha por objeto:**
```js
e.update((dt, t, e) => { e.object.rotation.y += dt; });          // todo quadro
e.motion({ y: t => Math.sin(t*2)*0.5, ry: t => t*45, s: t => 1 + Math.sin(t)*0.1 }); // posição/rotação/escala em função do tempo
e.path([[0,0,0],[5,0,0],[5,0,5]], 2, { loop: true, pingpong: false });
e.follow('player', { distance: 2, speed: 3 });   e.orbit([0,0,0], 4, 30);
e.every(1, e => ...);  e.after(2, e => ...);  e.lifetime(5);      // some depois de 5 s
e.drive();                                                         // entra no veículo (script Vehicle)
game.group('#inimigos').follow('player').every(3, e => game.shoot({ from: e.object.position, to: game.player.position }));
game.key('KeyB', () => ...);  game.key('fire', () => ...);  game.key('jump', fn, { hold: true });
game.on('update', ({ dt, time }) => ...);  game.after(2, fn);  game.every(1, fn);  game.tween(obj, { 'position.y': 3 }, 1.2, 'outCubic');
```

Scripts prontos (`Rotate`, `Door`, `Pickup`…): tabela em `cena.md`, valores padrão em `catalogo.md`.

**Script próprio** (`scripts/Nome.js` no projeto ou `Nexo.script()`):
```js
Nexo.script('Torre', {
  params: { alcance: 15 },
  start() { this.every = 0; },
  update(dt) { this.every += dt; const p = this.game.player.position;
    if (this.every > 1 && p.distanceTo(this.object.position) < this.params.alcance) { this.every = 0;
      this.game.shoot({ from: this.object.position.clone().setY(2), to: p.clone().setY(1.2), speed: 40, gravity: 0, owner: this.entity }); } },
  onInteract(player) {}, onTrigger(other, entered) {}, onDamage(n, src) {}, onDestroy() {},
});
```

**Controles:** teclado/mouse (WASD, Espaço, Shift, E, F, mouse), **controle de videogame** (Gamepad API, Bluetooth/USB),
**joystick na tela** automático no celular, **celular como controle** (`game.net.controller('sala')` + abrir
`/nexo/controle.html?sala=sala` no celular). Ações: forward back left right jump run crouch use fire aim pause inventory
flashlight reload camera map slot1..5 — `bindings` no JSON troca as teclas. `game.input.held('run')`, `pressed('jump')`, `move()`.

## API do jogo (`game`)

```js
game.add.box({...}); game.add.prefab('tree', {...}); game.add.character({...}); game.add.light({...}); game.add.effect('fire', {...});
game.add.instances('rock', [{ position, rotation, scale }, ...]);
game.build.room({...}); game.build.house({...}); game.build.facility({...}); game.build.road({...}); game.build.kit(k => {...});
game.spawn(specJSON); game.wrap(object3D, { name }); game.find('id'|'Nome'|'#tag'); game.findAll('#tag'); game.destroy(q);
game.group('#tag'); game.join(a, 'soquete', b, 'soquete'); game.placeOnGround(q);
game.setTime(18.5); game.setClouds(0.8); game.setWeather({ rain: 1 }); game.cutAbove(2.2) /* ver dentro */;
game.toast('texto'); game.objective('Vá até a porta'); game.read({ title, text }); game.ui.say({ speaker, text, choices:[{text,value}] }) → Promise (escolha); game.ui.conversation([...]);
game.quests.add({...}); game.quests.complete('id'); game.inventory.add({ name, icon }); game.inventory.has('chave');
game.win({ title, text }); game.lose({...}); game.pause(); game.play();
game.raycast(origem, direção, dist); game.pick(); game.debugColliders(true);
game.player.teleport([x,y,z]); game.player.setMode('third'); game.player.damage(10); game.player.position;
game.describe(); game.stats(); game.toJSON(); game.optimize();
```
Eventos (`game.on`): ready start pause resume update read interact pickup trigger door talk talked damage death hit break
explode use load reload screen motion speech ble serial midi controller online.

## Mundo jogável: veículos, voo, mãos, clima, câmera, reflexos e ajustes

### Modelos com peças, carros e avião
```js
const carro = G.car({ style: 'sport', color: '#c21', rims: 'sport', caliper: '#f2c200' });   // sedan|hatch|suv|sport|van|pickup
carro.part('porta_fe').color('#111');                                                       // edita uma peça
carro.add('aerofolio', F.cube(1.4, 0.04, 0.25).mat('carPaint'), { at: [0, 1.05, -2] });       // acrescenta peça
const e = carro.at(0, 0, 0).face(90).spawn({ name: 'Esportivo', scripts: ['Vehicle'] });     // E entra, dirige, E sai
e.animatePart('porta_fe', { ry: -65 }, 0.6);  e.openPart('porta_fe');  e.closePart('porta_fe');
G.airplane({ color: '#fff', stripe: '#c22' }).at(60, 0, -58).spawn({ scripts: ['Airplane'] }); // W/S motor, A/D inclina, ↑↓ sobe/desce
F.model('robo').add('corpo', F.cube(1, 1.4, 0.6)).add('braco_e', F.cyl(0.1, 0.1, 0.8), { at: [0.6, 1, 0], pivot: [0.6, 1.4, 0] });
```
**Importante:** `.rot()` gira a *geometria*; `.face(graus)` gira o *objeto*. Para veículos use sempre `.face()` (a frente do
veículo é +z). Dentro do carro: **V** alterna câmera de fora/de dentro (visão do motorista), roda do mouse aproxima.

### Jogador: voar, pegar, soltar e arremessar
`game.player.toggleFly()` (ligue numa tecla: `game.key('KeyX', () => game.player.toggleFly())`) — WASD, Espaço sobe, Ctrl desce.
**E** pega o objeto com física mais próximo (≤ `game.grab.maxMass`), **E** solta, **clique** arremessa. `game.grab.held`,
`game.grab.drop()`, `game.grab.throw(força)`. Peças de dominó: `e.push([0, 0, 1], 'top')` empurra pelo topo.

### Hora do dia e clima
`game.timeOfDay('manha'|'tarde'|'por-do-sol'|'noite'|horas)` · `game.weather('limpo'|'nublado'|'chuva'|'tempestade'|'neve'|'nevasca'|'neblina'|'poeira')`
· `game.worldKeys()` liga as teclas 1–0 (manhã, tarde, pôr do sol, noite, chuva, neve, neblina, poeira, limpo, tempestade).
`game.fog({ density: 0.03, color: '#9aa4b0' })` · `game.fog(null)`.

### Efeitos de câmera, LUT e vibração
```js
game.shake(0.6, { duration: 0.5, freq: 18, roll: 2 });   // tremor (também vibra o celular/controle; vibrate:false desliga)
game.vibrate(200);  game.vibrate([100, 50, 100], { strong: 1, weak: 0.3 }); // celular, app nativo e controle (dual-rumble)
game.cam.flash('#fff', 0.3);  await game.cam.fade('black', 1);  game.cam.fade(null, 1);   // flash e fade
game.cam.letterbox(true);  game.cam.zoom(40, 0.4);  game.cam.zoom(null);                  // faixas de cinema, zoom suave
game.cam.kick(3);  game.cam.tilt(8, 0.5);  game.cam.slowmo(0.3, 2);                       // recuo, inclinação, câmera lenta
game.look('cinema');   // LUT: cinema quente frio noir sepia vintage neon noite terror sonho deserto (LOOK_NAMES)
game.look((r, g, b) => [g, r, b], 0.8);  game.look({ lut: 'minha-lut.png' });  game.look(null); // função, imagem 256×16, desliga
game.grade({ exposure: 1.1, contrast: 1.1, saturation: 0.9, temperature: 0.3, tint: 0, vignette: 0.4,
             grain: 0.3, chromatic: 0.5, lift: 0.02, gamma: 1, gain: 1, bloom: true, bloomStrength: 0.5, ao: true });
```
Partículas: `game.fx.emit('fire'|'smoke'|'sparks'|..., { position })` ou `game.fx.custom({ rate, life, size, speed, color, gravity, ... })`.

### Reflexos reais: espelho e água (inclusive do jogador em 1ª pessoa)
```js
game.mirror({ position: [0, 1.5, -3], rotation: [0, 0, 0], size: [1.6, 2.2], color: '#f4f6f8', resolution: 0.5 });
{ "type": "water", "params": { "size": [40, 40], "reflect": true, "reflectivity": 0.9, "waveDistort": 0.012 } }
```
Em 1ª pessoa o corpo do jogador fica na camada 1: a câmera não o vê, mas espelhos, água e sombras sim
(`game.tune('player', { fpsBody: false })` desliga). A água reflete por padrão quando a qualidade ≥ 1 (`reflect: false` desliga).

### Todos os parâmetros de jogabilidade editáveis: `game.config` e `game.tune`
```js
game.tune('vehicle',  { maxSpeed: 14, accel: 5, turn: 1.6, brake: 16, grip: 1, camDistance: 6, camHeight: 2.2,
                        camStiffness: 6, camLookAhead: 0.6, camFovBoost: 10, shakeOnHit: 0.5, vibrateOnHit: true, view: 'chase' });
game.tune('airplane', { thrust: 14, maxSpeed: 75, takeoff: 24, stall: 17, roll: 1.8, pitch: 1, yaw: 0.5, camDistance: 11 });
game.tune('player',   { speed: 3.4, runSpeed: 6.2, jump: 4.8, distance: 3.6, fov: 72, sensitivity: 1, flySpeed: 7, flyRunSpeed: 16 });
game.tune('camera',   { shakeScale: 1, vibrate: true });
game.tune('grab',     { maxMass: 60, distance: 1.7, throwForce: 12 });
```
Ou na cena: `"config": { "vehicle": { "maxSpeed": 14 } }`. Um veículo específico: `scripts: [{ name: 'Vehicle', params: { maxSpeed: 30 } }]`
(os `params` da entidade têm prioridade sobre `game.config`). A câmera de perseguição não fica para trás: ela gira atrás do
veículo com `camStiffness`, abre o campo de visão com a velocidade (`camFovBoost`) e olha à frente (`camLookAhead`).
Eventos: `vehicleHit`, `vehicleExit`, `flight`, `throw`, `drop`.

### Multiplayer na mesma rede Wi-Fi (1 linha)
1. No PC: `node ferramentas/servidor-rede.mjs` (mostra o endereço, ex.: `http://192.168.0.7:8765/`).
2. No jogo: `const sala = game.multiplayer({ room: 'sala1', name: 'Ana', avatar: { gender: 'f', shirt: '#c33' } });`
3. Cada pessoa (PC ou celular na mesma Wi-Fi) abre `http://<ip-do-pc>:8765/<seu-jogo>.html`.

Sincroniza posição, direção, velocidade, ações (acenar, pegar, sentar…), voo e o veículo que cada um dirige. Chat: tecla
**Enter** ou `sala.chat('oi')` (evento `chat`). Mensagens próprias: `sala.send('evento', dados)` / `sala.on('evento', (dados, de) => …)`,
estado compartilhado: `sala.set({ placar: 3 })` / `sala.on('state', s => …)`. `sala.players` lista os outros; `sala.lan` os endereços.
