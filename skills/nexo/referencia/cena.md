# Cena: `scene.json`, tipos de objeto e scripts prontos

> Todo o formato declarativo. Monte o máximo do jogo aqui. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## `scene.json`

```jsonc
{
  "title": "Nome", "subtitle": "texto do menu", "seed": 1, "meta": { "tempo": 10 },          // tempo = minutos estimados (robô compara)
  "quality": "auto",
  "environment": { "time": 17.5, "clouds": 0.4, "fog": 0.004, "dayLength": 0, "stars": true, "exposure": 1, "fogColor": "#..." },
  "post": { "bloom": true, "ao": true, "vignette": 0.25, "bloomStrength": 0.35, "contrast": 1.04, "saturation": 1.05 },
  "player": { "mode": "third", "position": [0, 0, 8], "yaw": 0, "speed": 3.4, "runSpeed": 6.2, "jump": 4.8, "health": 100,
              "dieLoses": true, "flashlight": false, "fov": 72, "character": { /* `personagens.md` */ } },
  "config": { "player": { "flySpeed": 7, "flyRunSpeed": 16 }, "vehicle": { "maxSpeed": 14 } },
  "ui": { "menu": true, "intro": "texto", "hud": { "crosshair": true, "health": false, "stamina": false, "minimap": false, "score": false, "fps": false } },
  "audio": { "ambience": ["wind"], "music": "tense" },
  "quests": [{ "id": "q1", "title": "Título", "steps": ["Etapa 1", "Etapa 2"] }],
  "bindings": { "flashlight": ["KeyF"] }, "nav": true,
  "objects": [ /* ver Objeto */ ]
}
```
- `time`: 0–24 ou `dawn 6.1 sunrise 6.4 morning 9 noon 12.5 day 13 afternoon 15.5 golden 17.4 sunset 18.1 dusk 18.5 evening 19.3 night 22.5 midnight 0.5`.
- `player.mode`: `fps third top orbit fly none`. Frente do jogador = **−Z**; `yaw` em graus (90 → olha para −X, −90 → +X, 180 → +Z).
- `dieLoses:false` → morrer não perde o jogo (trate `game.on('death')`, receita em `receitas.md`).
- Unidades em metros, Y para cima, rotações em graus. **Todo objeto com `id` único.**

### Objeto
```jsonc
{ "id": "porta1", "name": "Porta", "type": "box", "position": [x,y,z], "rotation": [x,y,z], "scale": 1,
  "params": {}, "material": "brick" | { "preset": "brick", "color": "#aa5533" },
  "collider": "auto" | "box" | "none" | "trigger", "physics": { "mass": 1, "breakable": true, "sound": "wood" },
  "scripts": ["Rotate", { "name": "Door", "params": { "key": "chave" } }],
  "som3d": "fire" | { "id": "fire", "loop": true, "radius": 12 },
  "tags": ["inimigo"], "children": [], "visible": true, "cull": 80 }
```
`y` é a base (os tipos já assentam). **Terreno:** a altura das áreas `flat` é **0** (padrão `flatHeight: 0`), então dentro delas `y = 0`
é o chão. Fora delas use `game.physics.groundAt(x, z)` no código.
**Cuidado:** com `height` alto (≥ 3) o terreno natural fica acima de 0 e cada área plana vira um **buraco com paredão** — o robô acusa
"área isolada". Para mapas com várias áreas a pé use `height` 1–1,5 e `mountains: 0` (relevo grande = objeto próprio, ex. vulcão), ou
`flatHeight: 'auto'` (aí cada área fica na altura natural e você posiciona tudo com `groundAt`).
Mais regras que o robô cobra: **toda `water` com `forma:'organico'`** (até poças pequenas); árvores/formas geradas com `.ground()`
antes do `.at()` (senão ficam enterradas); `hud.crosshair` só em `fps` (em `third` o robô diz que a mira não apareceu);
coletáveis precisam estar alcançáveis **a pé** (o robô não voa).

**De onde o objeto é posicionado:** `building room house store facility mall hospital school roof` = **canto** (ocupam de `x` a `x+w` e de `z` a `z+d`); `prefab character car animal grass water biome` e `G.*` = **centro, apoiado no chão**; `box sphere cylinder cone capsule torus trigger` e `F.*` sem `.ground()` = **centro do volume** (cubo de 1 m no chão → `y: 0.5`); `wall walls road fenceRect scatter` usam as coordenadas em `params`, sem `position`.
**Portas de `room`:** `at` = distância do canto até o meio da porta.

### Tipos (`type` → `params`)
| tipo | params |
|---|---|
| `terrain` | `size`, `height`, `scale`, `seed`, `mountains` 0–1, `flat:[[x,z,raio],…]` (**obrigatório onde houver construção**), `flatHeight` (número ou `'auto'`), `water` |
| `water` | `size:[w,d]`, `color`, `forma:'organico'` (lago natural; sem isso é retângulo e o robô reclama), `profundidade` (bacia; orgânica padrão 6% do menor lado), `margem`, `espuma:false`, `reflect` (padrão on), `reflectivity`, `waveDistort`, `opacity`, `waves`, `speed`. Físicos boiam; o jogador nada |
| `grass` | `size:[w,d]`, `density`, `height:[min,max]`, `colors:[c1,c2]`, `flowers`, `dry`, `wind` — use `position` para o centro |
| `biome` | `preset:'humid'\|'autumn'\|'alien'\|'arid'`, `seed`, `size`, `trees` (≤400), `understory`, `density`, `spread:'even'`, `avoid:[[x,z,r]]`, `solid`, `viewDistance` — instanciado, barato; `position` = centro |
| `scatter` | `prefab:'tree'\|[...]`, `count`, `area:[x0,z0,x1,z1]`, `avoid:[[x0,z0,x1,z1]]`, `scale:[min,max]`, `seed` |
| `prefab` | `prefab:` table desk chair officeChair stool sofa armchair bed bookshelf cabinet wardrobe counter fridge stove floorLamp tableLamp ceilingLamp tv computer rug pictureFrame plant tree birch pine willow palm bush rock grassPatch crate barrel chest trashCan bench fence streetLamp column fireplace car sign note well **+ novos:** trafficLight manhole storeShelf marketStall beachUmbrella beachTowel surfboard cooler hydrant busStop dumpster vendingMachine acUnit console planeSeat escalator |
| `building` | `w`, `d`, `floors`, `floorHeight`, `material`, `color`, `windows`, `door`, `roof:'gable'\|'hip'\|'flat'\|'shed'`, `stairs`, `rooms` |
| `facility` | `rooms:[…]`, `back`, `floors`, `corridor`, `sign`, `furnish:true\|'objects'`, **`elevator:true\|{x,z,w}`** (plataforma `MovingPlatform` + poço de vidro), **`escalator:true\|{x,z,run,w}`** (escada rolante entre andares, com vão na laje) — salas: empty classroom office library bathroom storage lobby cafeteria ward lab bedroom kitchen living meeting stairs **+ store foodcourt market control** |
| `house` | `w`, `d`, `floors`, `floorHeight`, `material`, `color`, `roof`, `seed`, `furnish:false` — casa procedural com cômodos (sala/cozinha/quarto/banho/escritório), móveis e escada funcional em 2+ andares |
| `store` | `tipo:'loja'\|'mercadinho'`, `nome`, `seed`, `w`, `d`, `color` — loja com prateleiras, caixa, geladeira e letreiro |
| `mall` | `seed`, `sign` — shopping de 3 andares com lojas, praça de alimentação, escada rolante e elevador |
| `hospital` `school` | `seed`, `sign` — prédios públicos de 2 andares com quartos/salas mobiliados e elevador (hospital) |
| `ship` | `length`, `width`, `color` — navio com convés, ponte de comando (controles), cabine e refeitório |
| `plane` | `length`, `seed`, `color` — avião comercial com cabine por dentro (poltronas, bagageiro, cozinha, cockpit) e exterior completo |
| `tank` | `color`, `seed` — tanque com esteiras, torre, canhão e cabine interna |
| `elevator` | `floors`, `floorHeight`, `w` — elevador avulso (caixa de vidro + cabine que sobe/desce) |
| `sewer` | `length`, `width`, `height` — seção de túnel de esgoto com tubos, lâmpadas e escada |
| `room` | `w`, `d`, `height`, `doors:[{side,at,width,locked,key}]`, `windows`, `floor`, `ceiling`, `light` (north=z−, south=z+, west=x−, east=x+) |
| `wall` / `walls` | `from:[x,z]`,`to:[x,z]` / `path:[[x,z]…]`, `height`, `thickness`, `openings` |
| `road` | `from:[x,z]`, `to:[x,z]`, `width`, `sidewalk`, `lines`, `crosswalk` |
| `fenceRect` | `rect:[x0,z0,x1,z1]`, `style:'picket'\|'metal'\|'wall'\|'hedge'`, `gate` |
| `roof` `stairs` `slab` | telhado / escada / laje |
| `box sphere cylinder cone capsule plane torus` | `size`, `radius`, `height` + `material` |
| `shape` | `code: "F.ico(0.4,1).mat('gold')"` (variáveis `F D P S G p`) |
| `car` | `style:'sedan'\|'hatch'\|'suv'\|'sport'\|'van'\|'pickup'`, `color`, `rims:'spokes'\|'sport'\|'steel'` + `scripts:['Vehicle']` |
| `bus` `truck` `spaceship` `rifle` `pistol` | ver G |
| `animal` | `kind:'dog'\|'cat'\|'horse'\|'cow'\|'pig'\|'sheep'\|'deer'\|'bear'\|'fox'\|'rabbit'`, `color`, `size`, `ai:false` |
| `bird` `fish` · `cup mug plate glass bottle vase flower pottedPlant mushroom cactus crystal rock` | objetos gerados |
| `character` | `personagens.md` |
| `light` | `kind:'point'\|'spot'`, `color`, `intensity`, `distance`, `angle`, `shadow`, `flicker` |
| `effect` | `effect:'<preset>'`, `scale`, `rate`, `color` |
| `trigger` | `size:[w,h,d]`, `visible:false` + scripts `Goal`/`Hazard`/`Trigger`/`Teleport` |
| `sign` `note` | `text`, `title` (note lê com E) |
| `empty` `group` `spawn` `model`(`url` glb) `cloth` `scan`(`src`) | |

### Planta do `facility`

Corredor no meio, ao longo de x. `position` = canto noroeste. Com `bay` (largura da sala, 7), `roomDepth` (6.5) e `corridor` (2.8):
```
z = 0 ................ salas de "back"  (norte), porta para o corredor
z = roomDepth ........ corredor, com uma porta externa em cada ponta: oeste (x = 0) e leste (x = largura)
z = roomDepth+corridor  salas de "rooms" (sul), janelas para a frente
largura = bay × número de salas · profundidade = 2 × roomDepth + corridor
```
- Sala `i` (de 0) vai de `x = i·bay` a `(i+1)·bay`. A porta fica a 1,2 m do lado oeste no norte e a 1,2 m do lado leste no sul.
- Portas têm nome fixo: `porta-leste`, `porta-oeste`, `porta-<sala>-n1` (norte, 1ª) e `porta-<sala>-s1` (sul). `g.find('porta-office-s4').getScript('Door').params.locked = true`.
- `"portas": { "leste": { "key": "Cartão" }, "oeste": false }` tranca ou tira as das pontas. Sala trancada: um objeto no lugar do nome: `{ type: "lab", locked: true, key: "Chave" }`.
- `"luzes": false` apaga tudo, `"flicker"` faz falhar · `"tema": "hospital" | "escola" | "loja"` · `"fachada": false` · andares diferentes: `"floorsRooms": [{ "rooms": […], "back": […] }, …]`.
- Com `lobby` em `rooms`, a entrada passa a ser pela frente (sul).
- Os móveis não são entidades soltas. Para pôr um item, coloque a sua própria mesinha (`prefab` `sideTable`, 0,6 m de altura) num canto livre, ou use `"furnish": "objects"`.
- `light` com `"flicker": true` falha como lâmpada ruim.

### Scripts prontos (`scripts`)
Movimento: `Rotate{speed:[x,y,z]}` `Bob{height,speed}` `Oscillate{axis,distance,speed}` `MovingPlatform{to,speed,wait}` `PathFollow{points,speed,loop}`
`Follow{target,distance}` `Orbit{center,radius,speed}` `Wander{speed,radius,fly}` `Agent{mode:'wander'|'patrol'|'follow'|'flee',speed,points}`.
Interação: `Door{angle,locked,key,auto}` `Pickup{item,score,sound,effect,heal}` `Interactable{label,message,event}` `Note{title,text}`
`NPC{name,lines,choices}` `Chatter{lines,radius,every}`. Regras: `Trigger{event,message,once}` `Goal{title,message,requer,bloqueado}`
`Hazard{damage,interval}` `Teleport{to}` `Health{max,destroyOnDeath}` `Spawner{prefab,interval,max}`. Veículos: `Vehicle{maxSpeed,accel,turn}` `Airplane`.
Chefe = `Health` com `max ≥ 300` ou tag `chefe`; inimigo = `Health` + tag `inimigo`.

### Regra obrigatória: etapas em sequência
O jogo tem começo (`ui.menu`, `ui.intro`), objetivo (`quests`, `game.objective`), progresso (Pickup/Door com chave/NPC/notas), perigo
(Hazard/inimigos/chefe) e fim: `trigger` com `Goal` e **`params.requer`** — sem isso o robô avisa que dá para vencer indo direto ao fim.
```jsonc
{ "id": "fim", "type": "trigger", "position": [0,1,0], "params": { "size": [3,2,3], "visible": false },
  "scripts": [{ "name": "Goal", "params": { "title": "Venceu", "message": "…", "bloqueado": "A porta não abre.",
    "requer": { "itens": ["Chave A", "Chave B"] /* ou {"Moeda":5} */, "notas": 3, "conversas": ["Guardião"] } } }] }
```
Coletável de exemplo (sempre com `"collider":"trigger"`: caixa sólida vira ilha e o robô acusa "área isolada"): `{ "type":"shape", "collider":"trigger", "params":{"code":"F.ico(0.35,1).mat('gold')"}, "scripts":[{"name":"Rotate","params":{"speed":[0,90,0]}},{"name":"Bob","params":{"height":0.2,"speed":2}},{"name":"Pickup","params":{"item":"Chave A","sound":"pickup","effect":"stars"}}] }`.
