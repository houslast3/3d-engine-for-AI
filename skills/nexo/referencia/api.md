# API: todas as funções, com os parâmetros reais

> Gerado da engine em funcionamento por `node ferramentas/skill.mjs`. Use para conferir um nome; os exemplos estão nos outros guias. Não edite à mão.

## O jogo (`g` = `game`)

### g

`g.rng()` · `g.key(code, fn, o = {})` · `g.group(q)` · `g.field(o)` · `g.spring(a, b, o)` · `g.rope(anchor, e, o = {})` · `g.explode(pos, o = {})` · `g.shatter(e, o = {})` · `g.shoot(o = {})` · `g.trajectory(from, vel, gravity = -9.8, steps = 40, dt = 0.05)` · `g.raycastMesh(from, dir, far = 100, o = {})` · `g.meshHit(e, point, into, reach = 1.2)` · `g.dent(e, point, into, o = {})` · `g.vibrate(p = 80, o = {})` · `g.shake()` · `g.grade(o = {})` · `g.look(name = 'cinema', amount = 1)` · `g.fog(o)` · `g.multiplayer(o = {})` · `g.tune(section, values = {})` · `g.refletor(y, o = {})` · `g.mirror(o = {})` · `g.reflectWater(mesh, p = {})` · `g.reflectPuddles(meshes)` · `g.timeOfDay(t)` · `g.weather(w)` · `g.worldKeys(o = {})` · `g.som3d(id, where, o = {})` · `g.fala(who, text, o = {})` · `g.conversa(lines, o = {})` · `g.alcance({ de, ate = [], margem = 12, ...o } = {})` · `g.robo(o = {})` · `g.roboCelular(rep, o)` · `g.bakeLuz(o = {})` · `g.lobby(o = {})` · `g.melee(game, o)` · `g.hitscan(game, o)` · `g.throwBomb(o)` · `g.coop(game, room)` · `g.authority()` · `g.explosao(tipo = 'bomba', pos, o = {})` · `g.registrarExplosao(n, o)` · `g.explosaoAleatoria(semente = Math.floor(Math.random() * 1e6) + 1, o = {})` · `g.texturaCamada(nome, n, o = {})` · `g.ruido(spec = {}, lado = 256, o = {})` · `g.registrarCamada(nome, f)` · `g.placa(spec, o = {})` · `g.sobrepor(spec = {}, o = {})` · `g.camadas(o = {})` · `g.registrarCeu(n, o)` · `g.tiposDeCeu()` · `g.ceus(o = {})` · `g.cidade(o = {})` · `g.cidadePronta(o = {})` · `g.pista({ pontos, largura = 10, fechada = false, material: mat = 'asphalt', linhas = true, zebra = false, y = 0.05 } = {})` · `g.cinematografia(o = {})` · `g.vegetacao(o = {})` · `g.demolicao(o = {})` · `g.cena(spec, o = {})` · `g.gravar(game, o)` · `g.setTime(!C.tipo)` · `g.init()` · `g.spawn(spec)` · `g.wrap(object, o = {})` · `g.find(q)` · `g.findAll(q)` · `g.destroy(q)` · `g.join(a, sa, b, sb, opts)` · `g.placeOnGround(q, offset = 0)` · `g.mainMenu()` · `g.options(back)` · `g.applySetting(k, v)` · `g.play()` · `g.pause()` · `g.win(o = {})` · `g.lose(o = {})` · `g.read(o)` · `g.say(lines)` · `g.toast(t, s)` · `g.objective(text)` · `g.cloth(o = {})` · `g.grass(o = {})` · `g.spawner(o = {})` · `g.after(s, fn)` · `g.every(s, fn)` · `g.tween(obj, props, secs, easing)` · `g.setClouds(c)` · `g.setWeather(o = {})` · `g.teleport(p, yaw)` · `g.save(slot = 'auto')` · `g.load(slot = 'auto')` · `g.resize()` · `g.pisoEm(p)` · `g.cutAbove(y = null)` · `g.exportMeshes(onlyChanged = false)` · `g.reloadScene(src)` · `g.toJSON()` · `g.describe()` · `g.stats()` · `g.pick(nx = 0, ny = 0)` · `g.raycast(origin, dir, max, filter)` · `g.debugColliders(on = true)` · `g.optimize()` · `g.dispose()` · `g.on(evt, fn)` · `g.once(evt, fn)` · `g.off(evt, fn)` · `g.emit(evt, data)`

Campos: `opts` `entities` `byId` `characters` `mixers` `state` `score` `vars` `time` `frame` `stateData` `state_` `add` `build` `sceneUrl` `spec` `settings` `quality` `ui` `renderer` `backend` `compilador` `filtros` `scene` `camera` `env` `lights` `physics` `fx` `audio` `input` `timeline` `device` `net` `cloths` `grasses` `updaters` `cameraFx` `timeScale` `debris` `config` `cam` `reflectors` `agua` `grab` `sons3d` `legendas` `vozes` `scan` `bake` `inventory` `quests` `nav` `items` `weapons` `backpack` `pyro` `structures` `anim` `cinema` `cinemaDuration` `player` `scriptBase` `predios` `cid` `veg` `D` `mundo` `post` `ro` `pixelScale` `ready` `warmupCompileMs` `warmupMs` `last` `realDt` `started` `focus` `fps`

### Jogador · g.player

`g.player.setCharacter(o)` · `g.player.setMode(m)` · `g.player.teleport(p, yaw)` · `g.player.damage(n, src)` · `g.player.heal(n)` · `g.player.flashlight(on)` · `g.player.update(dt, active)` · `g.player.toggleFly(on)`

Campos: `game` `o` `mode` `ctrl` `yaw` `pitch` `health` `maxHealth` `stamina` `crouch` `bob` `stepAcc` `dist` `camYaw` `camPitch` `alive` `fly` `orbitTarget` `orbitDist` `invuln` `position` `forward`

### Controles · g.input

`g.input.lock()` · `g.input.unlock()` · `g.input.bind(action, keys)` · `g.input.held(a)` · `g.input.pressed(a)` · `g.input.released(a)` · `g.input.virtual(a)` · `g.input.move()` · `g.input.look()` · `g.input.endFrame()` · `g.input.dispose()`

Campos: `canvas` `down` `pressedSet` `releasedSet` `mouse` `locked` `enabled` `bindings` `stick` `virtualSet` `touchHeld` `drag` `touch` `sensitivity` `invertY` `abort` `gamepad`

### Som · g.audio

`g.audio.registrar(id, receita)` · `g.audio.existe(id)` · `g.audio.carregar(id, k = 1)` · `g.audio.preload(nomes)` · `g.audio.prontos(max = 25000, aviso)` · `g.audio.preparar(texto = '')` · `g.audio.init()` · `g.audio.applyVolumes()` · `g.audio.setVolume(ch, v)` · `g.audio.mute(m = !this.muted)` · `g.audio.setListener(pos, fwd)` · `g.audio.submerso(on)` · `g.audio.interior(k, ja)` · `g.audio.play(nome, o = {})` · `g.audio.passo(piso, o = {})` · `g.audio.ambience(nome, volume = 0.5)` · `g.audio.stopAmbience(nome)` · `g.audio.motor(dono, { position, rpm = 1, volume = 0.4, som = 'motor' } = {})` · `g.audio.music(mood = 'calm', o = {})` · `g.audio.stopMusic()` · `g.audio.file(url, o = {})` · `g.audio.source(o = {})` · `g.audio.resumePending()` · `g.audio.dispose()`

Campos: `ctx` `engine` `vol` `muted` `loops` `buffers` `listener` `pasta` `vozes` `motores` `taxa` `leve` `lp` `bus` `abafa` `envio` `pronto` `reverb`

### Partículas · g.fx

`g.fx.emit(type, o = {})` · `g.fx.burst(type, position, o = {})` · `g.fx.stopOwner(owner)` · `g.fx.custom(o = {})` · `g.fx.trail(a, b, w = 0.04, c = [3, 2.2, 1.2])` · `g.fx.setRain(v)` · `g.fx.setSnow(v)` · `g.fx.setLuz(env)` · `g.fx.update(dt, camera)` · `g.fx.clear()`

Campos: `scene` `lights` `add` `alpha` `weather` `fotos` `fotoAdd` `fotoAlpha` `modoFotos` `soFotos` `taxa` `chuvaK` `emitters` `parts` `wind` `rain` `snow` `drops` `flakes` `t` `tmpLights` `waters`

### Interface · g.ui

`g.ui.say(l)` · `g.ui.on(evt, fn)` · `g.ui.emit(evt, d)` · `g.ui.screen(name, cls = 'nx-scrim')` · `g.ui.show(name)` · `g.ui.hideScreens()` · `g.ui.loading(pct, text, title)` · `g.ui.menu(name, o)` · `g.ui.options(settings, onChange, back, extra = {})` · `g.ui.preJogo(settings, onChange, info = {})` · `g.ui.icon(name, size = 20)` · `g.ui.panel(o = {})` · `g.ui.actionBar(id, items, o = {})` · `g.ui.showHUD(on = true)` · `g.ui.crosshair(on = true, hot = false)` · `g.ui.setStats(html)` · `g.ui.objective(text, label = 'Objetivo')` · `g.ui.setScore(v)` · `g.ui.meters(o)` · `g.ui.inventory(items, sel = -1)` · `g.ui.minimap(draw, size = 150)` · `g.ui.toast(text, secs = 2.6)` · `g.ui.prompt(html)` · `g.ui.read(o, onClose)` · `g.ui.conversation(lines)` · `g.ui.dialogue(o)` · `g.ui.fade(to = 1, secs = 0.6)` · `g.ui.end(o)` · `g.ui.touchControls(on, input)` · `g.ui.touchButton(label, action, slot = 'alt', o = {})` · `g.ui.aplicarLayout(L = this._layoutSalvo())` · `g.ui.editarLayout(onFim)` · `g.ui.dispose()`

Campos: `root` `canvas` `hud` `cross` `stats` `obj` `score` `bars` `inv` `minimapC` `toastEl` `promptEl` `reader` `dlg` `fadeEl` `layer` `screens` `stack` `state` `o` `handlers` `touch` `current` `blocking`

### Câmera · g.cam

`g.cam.shake(k, o)` · `g.cam.flash(c = '#ffffff', secs = 0.25, k = 0.85)` · `g.cam.fade(c = 'black', secs = 1)` · `g.cam.letterbox(on = true, size = 0.11)` · `g.cam.zoom(fov = null, secs = 0.35)` · `g.cam.kick(deg = 2.5)` · `g.cam.tilt(deg = 0, secs = 0.5)` · `g.cam.slowmo(scale = 0.3, secs = 1.5)`

Campos: `layers` `trauma`

### Física · g.physics

`g.physics.addBox(matrixWorld, size = [1, 1, 1], owner = null, o = {})` · `g.physics.addSphere(center, r, owner = null, o = {})` · `g.physics.addObject(obj, owner = null, o = {})` · `g.physics.updateObject(obj, colliders)` · `g.physics.remove(owner)` · `g.physics.removeCollider(c)` · `g.physics.query(aabb)` · `g.physics.groundAt(x, z)` · `g.physics.moveCharacter(ctrl, dt)` · `g.physics.addBody(o)` · `g.physics.applyImpulse(b, imp, point)` · `g.physics.addField(f)` · `g.physics.addSpring(a, b, o = {})` · `g.physics.step(dt)` · `g.physics.raycast(origin, dir, max = 100, filter = null)` · `g.physics.overlapSphere(center, r)` · `g.physics.updateTriggers(agents)` · `g.physics.stats()`

Campos: `gravity` `fields` `springs` `waters` `statics` `grid` `bodies` `triggers` `ground` `groundMin` `agents`

### Ambiente · g.env

`g.env.sunDirection(h, o)` · `g.env.update(dt, f)` · `g.env.setShadowQuality(q)` · `g.env.setTime(h, soft = false)` · `g.env.setClouds(c)` · `g.env.setFog(d)` · `g.env.follow(target)`

Campos: `scene` `renderer` `o` `cullBase` `time` `W` `H` `sun` `shadowExtent` `hemi` `sunDir` `lightDir` `focus` `last` `lastClouds` `N` `half` `cloud` `tex` `stars` `isNight` `night` `elevation` `params` `semFundo` `fatias`

### Inventário · g.inventory

`g.inventory.canAdd(name)` · `g.inventory.add(name, n = 1, icon)` · `g.inventory.remove(name, n = 1)` · `g.inventory.has(name, n = 1)` · `g.inventory.count(name)` · `g.inventory.list()` · `g.inventory.toJSON()` · `g.inventory.fromJSON(a)` · `g.inventory.on(evt, fn)` · `g.inventory.once(evt, fn)` · `g.inventory.off(evt, fn)` · `g.inventory.emit(evt, data)`

Campos: `items` `selected` `capacity`

### Missões · g.quests

`g.quests.add(q)` · `g.quests.complete(id, step)` · `g.quests.current()` · `g.quests.toJSON()` · `g.quests.fromJSON(a)` · `g.quests.on(evt, fn)` · `g.quests.once(evt, fn)` · `g.quests.off(evt, fn)` · `g.quests.emit(evt, data)`

Campos: `list`

### Pegar objetos · g.grab

`g.grab.drop()` · `g.grab.throw(force = 12)`

Campos: `held` `enabled` `maxMass` `distance` `throwForce`

### Armas · g.weapons

`g.weapons.give(id, o = {})` · `g.weapons.has(id)` · `g.weapons.equip(id)` · `g.weapons.next(dir = 1)` · `g.weapons.drop(id)` · `g.weapons.reload()` · `g.weapons.attack()` · `g.weapons.throw(o = {})` · `g.weapons.update(dt)`

Campos: `game` `owned` `current` `cool` `swing` `kick` `reloading` `raise` `models` `view` `sway` `ammoEl` `def` `list` `reserve`

### Itens · g.items

`g.items.define(name, def)` · `g.items.get(/^chave/i.test(name) ? { icon: '🔑', key: true, model: M.key, desc: 'Abre uma porta.' } : { icon: '•', model: () => F.cube(0.12).mat('paint', '#888')` · `g.items.spawn(name, pos, o = {})`

### Mochila · g.backpack

`g.backpack.toggle()` · `g.backpack.open()` · `g.backpack.close()` · `g.backpack.drop(name)`

Campos: `game`

### Criar · g.add

`g.add.box(o = {})` · `g.add.sphere(o = {})` · `g.add.cylinder(o = {})` · `g.add.cone(o = {})` · `g.add.capsule(o = {})` · `g.add.plane(o = {})` · `g.add.torus(o = {})` · `g.add.prefab(name, o = {})` · `g.add.character(o = {})` · `g.add.light(o = {})` · `g.add.effect(kind, o = {})` · `g.add.terrain(o = {})` · `g.add.water(o = {})` · `g.add.sign(o = {})` · `g.add.note(o = {})` · `g.add.trigger(o = {})` · `g.add.model(url, o = {})` · `g.add.empty(o = {})` · `g.add.mesh(geometry, mat, o = {})` · `g.add.instances(geoOrPrefab, items, o = {})`

### Construir · g.build

`g.build.wall(o = {})` · `g.build.walls(o = {})` · `g.build.room(o = {})` · `g.build.building(o = {})` · `g.build.house(o = {})` · `g.build.roof(o = {})` · `g.build.stairs(o = {})` · `g.build.slab(o = {})` · `g.build.kit(fn, o = {})` · `g.build.snap(v, g = 0.5)` · `g.build.facility(o = {})` · `g.build.road(o = {})` · `g.build.fence(o = {})` · `g.build.scatter(o = {})`

Campos: `layout`

### Filtros e LUTs · g.filtros

`g.filtros.atualiza()` · `g.filtros.usar(o = {})` · `g.filtros.preset(id)` · `g.filtros.proximo()` · `g.filtros.registrar(id, { nome = id, dica = '', no, valor = 0 })` · `g.filtros.registrarLut(id, nome, f)` · `g.filtros.carregarLut(id, nome, fonte, { guardar = false } = {})` · `g.filtros.textura(id)` · `g.filtros.render(desenha, pos)`

Campos: `game` `luts` `efeitos` `presets` `u` `rt` `quad` `erro` `ativo`

### Fogo e fumaça · g.pyro

`g.pyro.gerar(nome, spec, progresso)` · `g.pyro.sopro(nome, o = {})` · `g.pyro.fogo(pos, o = {})` · `g.pyro.solido(p, v, o = {})` · `g.pyro.marca(p, r)` · `g.pyro.onda(p, R)` · `g.pyro.luz(p, c, I, d, dur)` · `g.pyro.som(p, id, o = {})` · `g.pyro.preparar(nomes = ORDEM)`

Campos: `atlas` `carga` `t` `vivos`

### Rede · g.net

`g.net.play(o = {})` · `g.net.rooms(o = {})` · `g.net.discover(o = {})` · `g.net.use(url)` · `g.net.request(url, o = {})` · `g.net.get(url, o = {})` · `g.net.post(url, body, o = {})` · `g.net.put(url, body, o = {})` · `g.net.del(url, o = {})` · `g.net.sql(query, params = [], o = {})` · `g.net.ws(url, o = {})` · `g.net.join(room = 'geral', o = {})` · `g.net.mqtt(url, o = {})` · `g.net.controller(room = 'controle')` · `g.net.p2p(room, peerId)`

Campos: `game` `server` `kv` `ftp`

### Aparelho · g.device

`g.device.now()` · `g.device.requestMotion()` · `g.device.battery()` · `g.device.sensor(kind, cb, o = {})` · `g.device.vibrate(p = 50)` · `g.device.keepAwake(on = true)` · `g.device.fullscreen(on = true)` · `g.device.lockOrientation(kind = 'landscape')` · `g.device.location(cb, o = {})` · `g.device.camera(o = {})` · `g.device.mic(cb)` · `g.device.say(text, o = {})` · `g.device.listen(cb, o = {})` · `g.device.share(o)` · `g.device.copy(text)` · `g.device.paste()` · `g.device.notify(title, body = '')` · `g.device.openFile(o = {})` · `g.device.saveFile(name, data)` · `g.device.screenshot(name = 'captura.png')` · `g.device.ble(o = {})` · `g.device.serial(o = {})` · `g.device.midi(cb)` · `g.device.dispose()`

Campos: `game` `touches` `motion` `orientation` `sensors` `quality` `screen` `isMobile` `isApp` `online` `network` `info` `tilt`

### Legendas · g.legendas

`g.legendas.show(speaker, text, dur = null)` · `g.legendas.hide(d)` · `g.legendas.clear()` · `g.legendas.voice(speaker, text, o = {})`

Campos: `on` `max` `speed` `minTime` `history` `element`

### Vozes · g.vozes

`g.vozes.script()`

Campos: `provider` `tts` `lang` `folder` `volume` `map` `rate`

### Scanner · g.scan

`g.scan.toScene(ir, o = {})` · `g.scan.objectModel(o)` · `g.scan.roomModel(arch, o = {})` · `g.scan.material(id, fallback = 'default')` · `g.scan.load(ir, o = {})` · `g.scan.photo(files, o = {})`

## Entidade (o que `.spawn()`, `g.spawn()` e `g.find()` devolvem)

### e

`e.setPosition(x, y, z)` · `e.setRotation(x, y, z)` · `e.lookAt(target)` · `e.hasTag(t)` · `e.addScript(name, params = {})` · `e.getScript(name)` · `e.interact(player)` · `e.damage(n, src)` · `e.move(vel, dt)` · `e.syncColliders()` · `e.socket(name)` · `e.join(mySocket, other, otherSocket, opts)` · `e.destroy()` · `e.physics(o = {})` · `e.push(v, at)` · `e.spin(v = [0, 90, 0])` · `e.update(fn)` · `e.motion(f)` · `e.path(points, speed = 2, o = {})` · `e.follow(target = 'player', o = {})` · `e.orbit(center = [0, 0, 0], radius = 4, speed = 30, o = {})` · `e.every(s, fn)` · `e.after(s, fn)` · `e.lifetime(s)` · `e.sound(o)` · `e.breakable(o = {})` · `e.break(o = {})` · `e.clone(o = {})` · `e.part(name)` · `e.animatePart(name, to = {}, secs = 0.6)` · `e.openPart(name, k = 1, secs = 0.6)` · `e.closePart(name, secs = 0.5)` · `e.drive()` · `e.som3d(id, o = {})` · `e.fala(text, o = {})` · `e.deformable(o = {})` · `e.on(evt, fn)` · `e.once(evt, fn)` · `e.off(evt, fn)` · `e.emit(evt, data)`

Campos: `game` `object` `id` `type` `tags` `scripts` `colliders` `lights` `effects` `body` `data` `alive` `spec` `character` `ctrl` `shape` `position` `rotation` `interactLabel`

### Personagem · e.character

`r()` · `play(name, dur)` · `lookAt(target)` · `say(seconds = 2)` · `pose(p)` · `lod(level)` · `update(dt)` · `wear(obj, bone = 'head', offset = [0, 0, 0], rot = [0, 0, 0], scale = 1)` · `clip(name, keys, o = {})` · `bonePosition(name, target = new THREE.Vector3())` · `hold(name, obj, offset = [0, 0, 0])`

Campos: `o` `female` `style` `mats` `humano` `J` `height` `bones` `mesh` `eyes` `lids` `jaw` `head` `root` `rest` `speed` `phase` `time` `action` `actionT` `blinkT` `look` `lookYaw` `lookPitch` `grounded` `vy` `talking` `extra` `jeito`

## Modelar

### F: criar formas

`F.design(name, spec)` · `F.model(name)` · `F.from(geo, o)` · `F.cube(w = 1, h = w, d = w, o = {})` · `F.box(...a)` · `F.sphere(r = 0.5, o = {})` · `F.ico(r = 0.5, detail = 2)` · `F.cyl(rt = 0.5, rb = rt, h = 1, o = {})` · `F.cone(r = 0.5, h = 1, o = {})` · `F.pyramid(w = 1, h = 1)` · `F.prism(n = 6, r = 0.5, h = 1)` · `F.torus(R = 0.5, r = 0.15, o = {})` · `F.capsule(r = 0.3, len = 1, o = {})` · `F.plane(w = 1, d = 1, o = {})` · `F.disc(r = 0.5, o = {})` · `F.ring(r1 = 0.3, r2 = 0.5, o = {})` · `F.tetra(r = 0.5)` · `F.octa(r = 0.5)` · `F.dodeca(r = 0.5)` · `F.lathe(pts, o = {})` · `F.extrude(pts, depth = 0.2, o = {})` · `F.sweep(profile, path, o = {})` · `F.tube(path, r = 0.05, o = {})` · `F.loft(sections, o = {})` · `F.surface(w = 4, d = 4, fn = () => 0, seg = 64)` · `F.sdf(field, o = {})` · `F.text(str, o = {})` · `F.join(...a)` · `F.group([])` · `F.fromObject(obj)`

Campos: `Model` `Shape`

### Métodos de toda forma

`.clone()` · `.at(x = 0, y = 0, z = 0)` · `.face(ry = 0, rx = 0, rz = 0)` · `.worldScale(s)` · `.move(x = 0, y = 0, z = 0)` · `.rot(x = 0, y = 0, z = 0)` · `.scale(x = 1, y, z)` · `.shear(xy = 0, xz = 0, yz = 0)` · `.mirror(axis = 'x')` · `.symmetry(axis = 'x')` · `.center(axes = 'xyz')` · `.ground()` · `.align(axis = 'y', where = 'min', value = 0)` · `.fit(w, h, d, keep = true)` · `.add(...others)` · `.array(n, step = [1, 0, 0], rotStep = [0, 0, 0])` · `.grid(nx, nz, dx = 1, dz = 1)` · `.radial(n, axis = 'y', radius = 0, total = 360)` · `.along(path, n, orient = true)` · `.union(...o)` · `.sub(...o)` · `.intersect(...o)` · `.slice(n = [0, 1, 0], d = 0)` · `.split(n = [0, 1, 0], d = 0)` · `.volume(t)` · `.fracture(n = 8, seed = 1, o = {})` · `.fractureBSP(n = 8, seed = 1)` · `.shards(n = 8, seed = 1)` · `.warp(fn)` · `.lattice(fn)` · `.twist(deg = 90, axis = 'y')` · `.bend(deg = 90, axis = 'y', toward = 'x')` · `.taper(k = 0.5, axis = 'y')` · `.stretch(k = 1.5, axis = 'y')` · `.wave(amp = 0.1, freq = 4, axis = 'y', along = 'x', phase = 0)` · `.displace(fn)` · `.noise(amp = 0.05, freq = 3, seed = 1)` · `.inflate(d = 0.02)` · `.spherify(k = 1)` · `.subdivide(n = 1)` · `.smooth(iter = 2, k = 0.5)` · `.solidify(t = 0.02)` · `.decimate(cell = 0.05)` · `.weld(eps = 1e-3)` · `.apply(def, t = 0)` · `.live(def)` · `.mat(preset = 'default', opts = {})` · `.color(c)` · `.glow(c = '#ffffff', intensity = 3)` · `.paint(fn)` · `.gradient(c1, c2, axis = 'y')` · `.mottle(amount = 0.15, freq = 4, seed = 3)` · `.flat()` · `.smoothShade(angle = 180)` · `.uv(mode = 'box', scale = 1)` · `.mod(m, ...args)` · `.stack(list = [])` · `.geometry(fn)` · `.vertices(fn)` · `.flip()` · `.wireframe(r = 0.02, angle = 1, sides = 5)` · `.socket(name, pos, dir = [0, 0, 1])` · `.mesh()` · `.spawn(o = {})`

Campos: `parts` `place` `label` `liveDef` `smoothAngle` `uvMode` `uvScale` `sockets` `id` `box` `size` `center3` `triangles` `openEdges`

### G: objetos prontos

`G.tree(o = {})` · `G.car(o = {})` · `G.carSimple(o = {})` · `G.airplane(o = {})` · `G.plane(o = {})` · `G.bus(o = {})` · `G.truck(o = {})` · `G.spaceship(o = {})` · `G.rifle(o = {})` · `G.pistol(o = {})` · `G.wheel(o = {})` · `G.cup(o = {})` · `G.mug(o = {})` · `G.plate(o = {})` · `G.glass(o = {})` · `G.bottle(o = {})` · `G.vase(o = {})` · `G.flower(o = {})` · `G.pottedPlant(o = {})` · `G.mushroom(o = {})` · `G.cactus(o = {})` · `G.crystal(o = {})` · `G.rock(o = {})` · `G.animal(kind = 'dog', o = {})` · `G.bird(o = {})` · `G.fish(o = {})` · `G.alien(o = {})`

Campos: `TREE_KINDS` `carDesign` `part` `SPECIES` `CAR_STYLES`

### P: perfis 2D

`P.rect(w = 1, h = 1)` · `P.circle(r = 0.5, n = 32)` · `P.ngon(n = 6, r = 0.5)` · `P.star(n = 5, r1 = 0.5, r2 = 0.22)` · `P.round(w = 1, h = 1, r = 0.1, seg = 6)` · `P.superellipse(w = 1, h = 1, e = 3, n = 32)` · `P.arc(r = 1, a0 = 0, a1 = 180, n = 16)`

### S: campos (SDF)

`S.ball(c = [0, 0, 0], r = 0.5)` · `S.ellipsoid(c = [0, 0, 0], r = [0.5, 0.3, 0.4])` · `S.box(c = [0, 0, 0], s = [1, 1, 1], round = 0)` · `S.capsule(a, b, r1 = 0.1, r2 = r1)` · `S.torus(c = [0, 0, 0], R = 0.5, r = 0.15)` · `S.cyl(c = [0, 0, 0], r = 0.3, h = 1)` · `S.union(...a)` · `S.smooth(k, ...a)` · `S.sub(a, ...b)` · `S.smoothSub(k, a, b)` · `S.intersect(...a)` · `S.fn(f, min, max)`

### D: deformação viva

`D.num('scalar', () => v, () => T_().float(v))` · `D.time(speed = 1)` · `D.x()` · `D.y()` · `D.z()` · `D.height(a = 0, b = 1)` · `D.radial(a = 0, b = 1)` · `D.offset('vec', () => v.slice(), () => T_().vec3(...v))` · `D.along(axis, s)` · `D.wave({ amp = 0.1, freq = 4, speed = 2, axis = 'y', along = 'x' } = {})` · `D.ripple({ amp = 0.08, freq = 8, speed = 3, center = [0, 0], axis = 'y' } = {})` · `D.pulse({ amp = 0.05, speed = 3 } = {})` · `D.noise({ amp = 0.05, freq = 3, speed = 0.5 } = {})` · `D.twist({ angle = 45, speed = 1, oscillate = true } = {})` · `D.sway({ amp = 0.15, speed = 1.6, height = 1, freq = 0.5 } = {})` · `D.flag({ amp = 0.12, freq = 3, speed = 4, length = 1 } = {})` · `D.jiggle({ amp = 0.03, speed = 8 } = {})` · `D.melt({ amount = 0.3, speed = 0.5 } = {})` · `D.inflate(d = 0.02)` · `D.when(cond, a, b)` · `D.custom(js, tsl)`

## Cidade (`const M = await g.cidadePronta()`)

### M

`M.predios({ perto, raio = 260, n = 99 } = {})` · `M.marca(L, { cor = '#ff2015', tamanho = 1 } = {})` · `M.relevo(x, z)` · `M.mira(mx = 420)` · `M.explode(tipo, pos, q = {})`

Campos: `D` `cidade` `ceu` `cinema` `vegetacao` `relva` `lago` `P`

### M.D · demolição

`predio(q = {})` · `monta(v, q)` · `troca(v, q, ja)` · `pronto()` · `agua(q = {})` · `naAgua(x, z)` · `explode(pos, q = {})` · `raio(a, d, m = 400)` · `relevo(x, z)` · `alturaNo(tMar, xz.sub(vec2(x0, z0)).div(vec2(W, H)).clamp(0.004, 0.996))` · `vesteMargem(-0.36, -0.13, w.y.add(n2.r.sub(0.5).mul(0.3)))` · `maresia(px, dt)` · `margem(x, z)` · `bateAgua(x, z, rr, f)`

Campos: `predios` `C` `raiz` `gravidade` `ms` `lago` `ruido` `vagas` `iniciais` `entulho` `agitacao` `submerso` `ligado` `acordados`

### M.cidade

`lote(i, j)` · `nervoso(1, Math.max(nervoso, k))` · `garante(p, R = 10)` · `raio(o2, d, mx = 420)` · `dentro(x, y, z, m = 1.2)` · `chao(w.x.sub(x0).div(P))` · `inicia()` · `estado()`

Campos: `tempo` `ruinas` `x0` `z0` `P`

### M.ceu

`muda(tipo, seg = 3)` · `hora(h, seg = 2.5)`

Campos: `tipo` `lado` `p` `raios` `chuva` `texturas` `ms`

### M.cinema

`luz(p, q = {})` · `grupo(mx)` · `clarao(p, c = '#ffb066', k = 1)` · `cor(n = 'quente')` · `onda(p, R)` · `calor(p, R, dur = 4)`

Campos: `raiz` `noite` `poeira` `camadas` `alvoP`

### M.vegetacao

`relva(q = {})` · `conjunto(mxn)` · `explode(pos, R)`

Campos: `L` `mesh` `n` `modelos` `tri3d` `mRelva` `mRelva2`

## Nexo

### Nexo

`Nexo.create(opts = {})` · `Nexo.validate(spec)` · `Nexo.catalog()` · `Nexo.script(name, def)` · `Nexo.prefab(name, build, params = {})` · `Nexo.registerMaterial(name, preset)` · `Nexo.registerTexture(name, fn, meters = 1, normalStrength = 2)` · `Nexo.material(preset = 'default', o = {})` · `Nexo.glowMaterial(hex = 0xffffff, intensity = 2)` · `Nexo.texture(name, p = {})` · `Nexo.textTexture(o = {})` · `Nexo.animatedTexture(name, size = 256)` · `Nexo.registerAnimatedTexture(name, draw)` · `Nexo.randomCharacter(seed = 1, extra = {})` · `Nexo.jointPoints(o = {})` · `Nexo.rng(seed = 1)` · `Nexo.noise3(x, y, z, s = 0)` · `Nexo.fbm3(x, y, z, oct = 4, s = 0)` · `Nexo.autoQuality()`

Campos: `version` `Script` `Kit` `complex` `FURNISH` `ROOM_TYPES` `geometry` `builder` `Character` `StateMachine` `Timeline` `NavGrid` `Save` `Entity` `Game` `Physics` `ease` `math` `noise` `THREE` `TSL` `TIME_PRESETS` `EFFECTS` `MATERIALS` `PREFABS` `SCRIPTS` `F` `D` `P` `S` `G` `Shape` `Model` `Rig` `Group` `Cloth` `Grass` `SPRITES` `Device` `Net`

Exporta de `nexo.js`: `CONFIG_DEFAULTS` `Character` `D` `Design` `F` `G` `Game` `LOOK_NAMES` `MODIFIERS` `Model` `Nexo` `ONDA_SOUNDS` `P` `Rig` `S` `SONS` `Script` `Shape` `SoundEngine` `THREE` `TSL` `V` `default` `design` `registerModifier` `registerObjectType` `registerScript` `registrarSom` `runRobo` `scanToScene` `tracosHumanos`
