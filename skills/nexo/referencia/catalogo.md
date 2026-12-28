# Catálogo: todos os nomes válidos

> Gerado da engine em funcionamento por `node ferramentas/skill.mjs`. **Se um nome não está aqui, ele não existe.** Não edite à mão.

## Tipos de objeto (`type`)
`empty` `group` `box` `sphere` `cylinder` `cone` `capsule` `plane` `torus` `wall` `walls` `room` `building` `roof` `stairs` `slab` `prefab` `character` `light` `effect` `terrain` `water` `sign` `note` `trigger` `spawn` `model` `kit` `facility` `road` `fenceRect` `scatter` `shape` `grass` `cloth` `car` `airplane` `bus` `truck` `spaceship` `rifle` `pistol` `animal` `bird` `fish` `cup` `mug` `plate` `glass` `bottle` `vase` `flower` `pottedPlant` `mushroom` `cactus` `crystal` `rock` `scanObject` `scanRoom` `scan` `house` `store` `mall` `hospital` `school` `ship` `tank` `sewer` `elevator` `tower` `biome`

## Materiais (`material`, `.mat()`)
`default` `plaster` `paint` `brick` `brickWhite` `concrete` `wood` `woodDark` `woodVarnish` `planks` `floorWood` `parquet` `tiles` `terrazzo` `marble` `stone` `cobblestone` `rockWall` `metal` `steel` `brushedSteel` `chrome` `gold` `copper` `brass` `iron` `rust` `diamondPlate` `asphalt` `grass` `dirt` `sand` `snow` `rock` `bark` `leaves` `foliage` `fabric` `velvet` `carpet` `leather` `roofTiles` `roofMetal` `ceiling` `plastic` `rubber` `matte` `ceramic` `paper` `leafCard` `needleCard` `fernCard` `glass` `frostedGlass` `ice` `mirror` `water` `skin` `hair` `eye` `emissive` `neon` `lava` `screen` `carGlass` `lens` `carInterior` `seatFabric` `softPlastic` `brakeDisc` `caliper` `mirrorGlass` `carPaint` `tintGlass` `chromeTrim` `blackPlastic` `tire` `gunMetal` `polymer` `hull` `fur`

## Texturas
`plaster` `brick` `brickWhite` `concrete` `wood` `planks` `parquet` `tiles` `terrazzo` `marble` `stone` `cobblestone` `rockWall` `metal` `diamondPlate` `rust` `asphalt` `grass` `dirt` `sand` `snow` `rock` `bark` `leaves` `fabric` `carpet` `leather` `roofTiles` `roofMetal` `ceiling` `water` `skin` `hair` `paper`

## Scripts prontos (com os valores padrão)
- `Rotate` { speed: [0,45,0] }
- `Bob` { height: 0.15, speed: 2 }
- `Oscillate` { axis: [1,0,0], distance: 2, speed: 1 }
- `MovingPlatform` { to: [0,3,0], speed: 1.5, wait: 1.5 }
- `Door` { angle: 95, locked: false, key: "", auto: false, label: "Abrir", sound: true }
- `Pickup` { item: "moeda", icon: "●", count: 1, score: 0, sound: "pickup", effect: "pickup", auto: true, label: "Pegar", heal: 0 }
- `Interactable` { label: "Usar", message: "", event: "", once: false, sound: "click" }
- `Note` { title: "Bilhete", text: "" }
- `Trigger` { event: "trigger", message: "", once: true, size: [2,2,2] }
- `Goal` { message: "Você chegou!", title: "Vitória", anyone: false, requer: null, bloqueado: "" }
- `Hazard` { damage: 25, interval: 0.6 }
- `Teleport` { to: [0,0,0], yaw: null, label: "Entrar" }
- `LookAt` { target: "player", speed: 4 }
- `Flicker` { mode: "broken" }
- `Spawner` { prefab: "crate", type: "prefab", interval: 3, max: 5, radius: 2, params: {} }
- `Health` { max: 100, destroyOnDeath: true, effect: "explosion" }
- `NPC` { name: "Personagem", lines: ["Olá!"], face: true, choices: null }
- `Agent` { mode: "wander", speed: 1.2, runSpeed: 3.2, points: [], radius: 6, distance: 2.2, sight: 12, wait: [1,4] }
- `Fn` {  }
- `Rig` {  }
- `Motion` {  }
- `PathFollow` { points: [], speed: 2, loop: true, face: true, pingpong: false }
- `Follow` { target: "player", distance: 2, speed: 3, face: true }
- `Orbit` { center: [0,0,0], radius: 4, speed: 30, height: null, face: true }
- `Wander` { speed: 1.2, radius: 8, fly: false, height: 4 }
- `Vehicle` {  }
- `Airplane` {  }
- `Chatter` { lines: [], radius: 9, every: [10,18], loop: true }
- `Zombie` { hp: 100, speed: 0.9, runSpeed: 2.5, damage: 12, rate: 1.2, reach: 1.35, sight: 13, hearing: 24, floorTol: 1.6, imortal: false }
- `Explosive` { hp: 20, radius: 6, damage: 130, force: 20, delay: 0.12 }

## Partículas (`effect`, `g.fx.emit`, `g.fx.burst`)
`fire` `torch` `candle` `smoke` `steam` `sparks` `dust` `magic` `fountain` `leaves` `explosion` `hit` `blood` `stars` `shockwave` `flare` `fireworks` `confetti` `fireflies` `portal` `splash` `waterfall` `mist` `heal` `electric` `debris` `pickup`

## Explosões (`g.explosao`)
`missil` `bomba` `combustivel` `mega` `plasma` `poeira` `agua` `liquido` `lava`

## Céus (`g.ceus`)
`limpo` `nuvens` `cumulos` `poente` `nublado` `tempestade` `empoeirado` `estrelado` `aurora`

## Cor da imagem
- `g.look` (só PC): `neutro` `cinema` `quente` `frio` `noir` `sepia` `vintage` `neon` `noite` `terror` `sonho` `deserto`
- LUTs de `g.filtros` (PC e celular): `nenhum` `cinema` `dourado` `frio` `filme` `noir` `sepia` `prata` `neon` `terror` `verao` `pastel`
- Prontos de `g.filtros.preset`: `original` `nitido` `estruturado` `drama` `cinema` `ouro` `noir` `neon` `terror` `antigo` · efeitos: `claridade` `textura` `estrutura` `drama`

## Sons (↻ = laço)
- **passos**: `footstep` `footstep-wood` `footstep-stone` `footstep-metal` `footstep-grass` `footstep-dirt` `footstep-snow` `footstep-water` `leaves-walk↻`
- **porta**: `door-creak` `hinge-creak` `door-slam` `door-knock`
- **madeira**: `wood-thud` `wood-break`
- **golpe**: `punch` `swing`
- **arma**: `gunshot` `missil-lanca` `missil-voo↻` `bomba-assobio` `laser`
- **metal**: `metal-click` `metal-hit` `metal-chain`
- **vidro**: `glass-shatter` `vidro-quebra`
- **explosão**: `explosion` `explosao-perto` `explosao-media` `explosao-mega` `explosao-fogo` `explosao-abafada` `explosao-plasma` `explosao-longe` `explosao-distante` `explosao-sub` `explosao-agua` `desabamento` `impacto-massa` `concreto-cai` `estrutura-geme` `collapse`
- **água**: `splash` `drip` `droplet` `bubbles↻` `waterfall↻` `beach↻` `wave-break` `foam-hiss`
- **clima**: `rain↻` `rain-far↻` `thunder` `thunder-close` `thunder-far` `wind-gust↻`
- **fogo**: `fire↻`
- **natureza**: `bushes↻` `bush-pass` `night↻` `bird-call` `gull-cry` `bats↻` `cave-drips↻` `cave-ambience↻`
- **gente**: `crowd-chatter↻` `hurt`
- **criatura**: `zombie-groan`
- **máquina**: `robot` `hum↻` `motor↻` `helice↻` `car-horn` `buzina` `buzina-caminhao`
- **interface**: `ui-click` `ui-hover` `bell` `ding` `pickup` `powerup` `success` `error` `beep` `pop`
- **apelidos**: `step` `jump` `land` `click` `hover` `hit` `explosion` `laser` `shoot` `door` `doorClose` `splash` `glass` `thud` `wood` `break` `metal` `ding` `knock` `shot` `gun` `rifle` `shotgun` `whoosh` `swing` `groan` `zombie` `coin` `pickup` `powerup` `success` `error` `beep` `pop` `hurt` `thunder` `collapse` `engine` `reload` `horn` `buzina`
- **ambientes** (`audio.ambience`): `wind` `rain` `night` `hum` `ocean` `fire` `city` `cave` `forest` `waterfall` · **músicas** (`audio.music`): `calm` `tense` `adventure` `dark` `happy`

## Outros
- Câmeras (`player.mode`): `fps` `third` `top` `orbit` `fly` `none` · horas: `dawn` `sunrise` `morning` `noon` `day` `afternoon` `golden` `sunset` `dusk` `evening` `night` `midnight`
- Salas de `facility`: `empty` `classroom` `office` `library` `bathroom` `storage` `lobby` `cafeteria` `ward` `lab` `bedroom` `kitchen` `living` `meeting` `store` `foodcourt` `market` `control` `reception` `emergency` `stairs`
- Peles: `pale` `light` `fair` `medium` `tan` `brown` `dark` `deep` · cabelos: `black` `darkBrown` `brown` `auburn` `blonde` `platinum` `red` `grey` `white` · vídeos de material: `static` `plasma` `caustics` `scanlines` `fireplace`
- Árvores de `G.tree`: `oak` `birch` `pine` `palm` `willow` `dead` `bush` · carros: `sedan` `hatch` `suv` `sport` `van` `pickup`
- Ajustes (`config` na cena ou `g.tune`): `player` { speed runSpeed jump distance fov sensitivity headBob fpsBody flySpeed flyRunSpeed } · `vehicle` { maxSpeed accel brake turn reverse grip camDistance camHeight camStiffness camLookAhead camFovBoost shakeOnHit vibrateOnHit view } · `airplane` { thrust maxSpeed takeoff stall roll pitch yaw camDistance camHeight camStiffness camFovBoost view } · `camera` { shakeScale vibrate fovBase } · `grab` { maxMass distance throwForce }

## Prefabs (307)
`{ "type": "prefab", "params": { "prefab": "nome", … } }`. Entre parênteses, os parâmetros.

`table`(w, d, h, material, color, legs, legColor) · `desk`(w, d, h, color, drawers) · `chair`(color, frame, seat) · `officeChair`(color) · `stool`(color, h) · `sofa`(w, color, material, cushions) · `armchair`(color, material) · `bed`(w, l, color, blanket, frame) · `bookshelf`(w, h, d, shelves, color, fill) · `cabinet`(w, h, d, color, material) · `wardrobe`(w, h, d, color) · `counter`(w, d, h, color, top, topColor, sink) · `fridge`(color) · `stove`(color) · `floorLamp`(color, light, intensity) · `tableLamp`(color, light) · `ceilingLamp`(color, intensity, drop) · `tv`(size, on) · `computer`(on) · `rug`(w, d, color, border) · `pictureFrame`(w, h, color, seed) · `plant`(size, pot, leaves) · `tree`(kind, height, leaves, bark, seed, autumn, density) · `pine`(height, color, bark, seed, density) · `palm`(height, leaves, seed) · `birch`(height, leaves, seed, autumn) · `willow`(height, leaves, seed) · `deadTree`(height, seed) · `bush`(size, color, flowers, flowerColor, seed) · `rock`(size, color, seed, flat) · `grassPatch`(w, d, density, color, seed, height) · `crate`(size, color) · `barrel`(color, material) · `chest`(color) · `trashCan`(color) · `bench`(l, color, frame) · `fence`(l, h, color, material, style) · `streetLamp`(h, color, light, intensity, on) · `column`(h, r, material, color) · `fireplace`(color, fire) · `car`(color, seed) · `sign`(text, sub, bg, fg, w, h, post) · `note`(title, text, color) · `well` · `cushion`(size, color, color2) · `cushionRound`(size, color, color2) · `cushionLong`(size, color, color2) · `throwBlanket`(color, color2) · `coffeeTable`(w, d, h, color) · `sideTable`(h, r, color) · `tvStand`(w, h, d, color, color2) · `soundbar`(w, color) · `speaker`(color) · `vaseTall`(color, size) · `vaseRound`(color, size) · `vaseBranches`(color) · `booksStack` · `magazineFan` · `wallClock`(r, color) · `wallClockModern`(color) · `wallPaintingA`(w, h, color, color2, color3) · `wallPaintingB`(w, h, color, color2) · `wallPaintingTrio`(color) · `wallMirror`(w, h, color) · `wallShelf`(w, color) · `wallShelfBooks`(w, color) · `curtainPanel`(h, w, color) · `windowBlind`(w, h, color) · `candleSet`(color) · `photoFrameSmall`(color) · `globe`(color) · `sculpture`(color) · `basketBlanket`(color) · `basketToy` · `slippersPair`(color, color2) · `robotVacuum`(color) · `airPurifier`(color) · `fanStanding`(color) · `radiator`(w, color) · `firewoodStack` · `petBed`(color, color2) · `petBowl`(color) · `guitar`(color) · `dartboard`(color) · `chessSet`(color) · `boardGameStack` · `remoteControl`(color) · `tissueBox`(color) · `paperLamp`(color) · `lantern`(color) · `footstool`(color) · `beanBag`(color) · `foldingChair`(color) · `barCart`(color) · `wineRack`(color) · `fruitBowl`(color) · `breadBoard`(color) · `kettle`(color) · `toaster`(color) · `microwave`(color) · `coffeeMachine`(color) · `blender`(color) · `dishRack`(w) · `plateStack`(color) · `mug`(color) · `potSaucepan`(color) · `panFrying`(color) · `cuttingBoard`(color) · `knifeBlock`(color) · `spiceRack`(color) · `bottleOil` · `jarSet` · `dishTowel`(color, color2) · `compostBin`(color) · `paperTowel` · `ovenMitt`(color) · `dishSoap`(color) · `fruitCrate`(w, color) · `vegetableBasket` · `teapot`(color) · `cakeStand` · `cookieJar`(color) · `pillow`(color) · `pillowLong`(color) · `foldedClothes` · `laundryBasket`(color) · `shoesPair`(color) · `alarmClock`(color) · `nightstand`(w, h, d, color, color2) · `clothesRack`(w) · `toyBlocks` · `toyCar`(color) · `teddyBear`(color) · `mirrorStand`(color) · `jewelryBox`(color) · `perfumeSet` · `towelStack`(color, color2) · `towelHanging`(color, color2) · `soapDispenser`(color) · `toothbrushCup`(color) · `toiletPaperRoll` · `bathMat`(color, color2) · `shampooBottles` · `laundryDetergent`(color) · `bathScale`(color) · `hairdryer`(color) · `showerCaddy` · `medicineCabinet`(color) · `firstAidBox`(color) · `curtainShower`(color) · `diffuserBottle`(color) · `trashBinBath`(color) · `deskOrganizer`(color) · `penHolder`(color) · `paperStack` · `binderRow` · `laptop`(color, glow) · `keyboard`(color) · `mouse`(color, color2) · `printer`(color) · `router`(color) · `deskPhone`(color) · `deskLamp`(color, color2) · `pinboard`(w, h, color) · `wallMap`(w, h, color) · `wallCalendar`(color) · `wallCertificate`(color) · `microscope`(color) · `telescope`(color) · `labFlask`(size, color) · `labBeakers` · `labRack` · `ivStand`(color) · `medicalMonitor`(color) · `wheelchair`(color) · `medicalCart`(color) · `crutchPair`(color) · `oxygenTank`(color) · `lockerUnit`(n, color, color2) · `backpack`(color, color2) · `pencilCase`(color) · `geometrySet` · `fireExtinguisher`(color) · `waterCooler`(color) · `wallPoster`(w, h, color, color2) · `trophyShelf`(color) · `schoolBell`(color) · `bookCart`(color) · `bollard`(color, faixa) · `bollardChain`(w, color) · `benchModern`(l, color) · `benchConcrete`(l, color) · `planterBox`(w, color) · `planterConcrete`(size, color, planta) · `trashBinStreet`(color, color2) · `recycleBin`(color, color2) · `mailbox`(color) · `newspaperBox`(color) · `bikeRack`(n, color) · `bicycle`(color) · `trafficCone`(color) · `barrierPlastic`(w, color) · `barricadeWood`(w, color) · `roadSignStop`(color) · `roadSignWarning`(color) · `roadSignSpeed`(color) · `streetSignName`(color) · `utilityBox`(color) · `phoneBooth`(color) · `kiosk`(color, color2) · `pallet`(color, color2) · `palletStack`(color) · `shoppingCart`(color, color2) · `adPoster`(color, color2, color3) · `sandwichBoard`(color, color2) · `flowerPlanter`(color) · `treeGuard`(color) · `drainGrate`(color) · `parkingMeter`(color) · `cameraCCTV`(color) · `satelliteDish`(color, color2) · `solarPanel`(color) · `waterTankRoof`(color) · `ventPipe`(color) · `streetBanner`(color, color2) · `flagPole`(color, color2) · `stringLights`(w) · `wallLamp`(color) · `fountainSmall`(color) · `statue`(color) · `flowerBed` · `hedgeBox`(w, color, color2) · `lawnGnome`(color, color2) · `produceCrate`(w, color, fruta) · `fruitStandTier`(color) · `breadBasket` · `bottleShelf`(color) · `cannedStack` · `priceSign`(color) · `shoppingBasket`(color) · `cashRegister`(color) · `scaleWeigh`(color) · `awningStriped`(w, color, color2) · `hangingSign`(color, color2) · `displayCase`(w, color) · `mannequin`(color, roupa) · `shopClothesRack`(w) · `shoeRack`(color) · `giftBoxStack` · `balloonBunch` · `iceCreamFreezer`(color) · `butcherBlock`(color) · `flowerBucket`(color) · `trayStack`(color, color2) · `magazineRack`(color) · `shopBag` · `umbrellaRack`(color) · `doormatShop`(color, color2) · `sandcastle`(color) · `beachChair`(color) · `sunbed`(color, color2) · `lifeguardChair`(color) · `lifeRing`(color) · `shellCluster` · `driftwoodLog`(color) · `beachBall`(color, color2) · `snorkelSet`(color, color2) · `kayak`(color, color2) · `beachSign`(color) · `outdoorShower`(color) · `iceCreamCart`(color) · `cargoCrate`(w, h, d, color, marca) · `ropeCoil`(color, color2) · `buoy`(color, color2) · `anchor`(color) · `deckChair`(color) · `radarDish`(color) · `marineBollard`(color) · `lifeJacket`(color) · `luggageCase`(color, color2) · `snackTray`(color) · `airplaneCart`(color) · `ammoCrate`(color) · `jerryCan`(color) · `tankTarp`(color, color2) · `sewerPipeBroken`(color) · `sewerValve`(color, volante) · `sewerBarrel`(color) · `toolBox`(color, color2) · `sandbagWall`(n, color) · `ambulance`(color, faixa) · `trafficLight`(h, color, state) · `manhole`(r, open) · `storeShelf`(w, d, h, color, seed) · `marketStall`(w, d, h, color, color2, seed) · `beachUmbrella`(color, color2) · `beachTowel`(color, color2, w, l) · `surfboard`(color) · `cooler`(color) · `hydrant`(color) · `busStop`(w, color) · `dumpster`(color) · `vendingMachine`(color) · `acUnit` · `console`(w, color, glow) · `planeSeat`(color) · `escalator`(rise, run, width, material, color)
