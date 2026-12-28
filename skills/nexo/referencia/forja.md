# Forja: modelar por código e geradores prontos

> `F` cria formas, `G` cria objetos completos, `P` perfis, `S` campos, `D` deformação viva. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Forja (`F`) — modelar por código

Toda forma é encadeável e termina em `.spawn(opções)` (entidade no jogo) ou `.mesh()` (Object3D).
**Primitivas:** `cube(w,h,d,{bevel,seg})` `sphere(r,{seg})` `ico(r,detail)` `cyl(rTopo,rBase,h,{seg,hseg,open})` `cone(r,h)` `pyramid(w,h)`
`prism(n,r,h)` `torus(R,r,{arc})` `capsule(r,len)` `plane(w,d,{seg})` (horizontal, XZ) `disc(r)` `ring(r1,r2)` `tetra(r)`
`lathe([[raio,y],…],{seg})` (vulcões, vasos: perfil de baixo para cima) `extrude(perfil2D,prof,{holes,bevel})` `sweep(perfil,caminho)`
`tube(caminho,r,{radial})` (caminho = `[[x,y,z],…]`; fios, cabos, nós) `loft` `surface(w,d,(x,z)=>y,seg)` `sdf(campo,{res})`
`text(str,{size,depth})` `join(...formas)` `fromObject(obj3D)` `model(nome)`.
**Perfis `P`:** `rect circle ngon star round superellipse arc`.
**Transformar (geometria):** `move rot(graus) scale shear mirror symmetry center ground align fit`. **Colocar (objeto):** `at(x,y,z)` `face(graus)`
`worldScale` `name`. `.rot()` gira a malha; `.face()` gira o objeto (use `.face()` em veículos; frente do veículo = +Z).
**Repetir:** `add array(n,[dx,dy,dz]) grid radial(n,eixo,raio) along`. **Booleanas:** `union sub intersect slice split fracture shards`.
**Modificadores:** `twist(graus,eixo) bend taper(k,eixo) stretch wave(amp,freq,eixo,aoLongo) noise(amp,freq,seed) displace warp lattice inflate
spherify subdivide smooth solidify decimate weld wireframe(espessura) vertices(fn) geometry(fn) flip stack mod`.
**Cor:** `mat(preset, opções|'#cor')` `color('#hex')` `glow('#cor', intensidade)` (brilha no bloom; ótimo p/ lâmpadas) `paint(fn)`
`gradient(c1,c2,'y')` `mottle` `flat` `smoothShade` `uv`.

**`.spawn(o)`:** `{ id, name, collider:'none'|…, physics:{…}, scripts:[…], tags:[…], reuse:true, position, rotation }`.
Entidade devolvida: `e.spin([x,y,z])` (sem física = gira para sempre), `e.motion({ y: t=>…, ry: t=>…, s: t=>… })` (y é deslocamento),
`e.update(fn)`, `e.every(s,fn)`, `e.after`, `e.path(pts,vel,{loop})`, `e.follow('player',{distance,speed})`, `e.orbit`, `e.lifetime(s)`,
`e.physics({…})`, `e.push([x,y,z])`, `e.break()`, `e.damage(n)`, `e.destroy()`, `e.object` (Object3D), `e.on('hit', fn)`.

**Deformadores ao vivo na GPU** `.live(D.x({…}))` (padrões entre parênteses):
`wave({amp .1,freq 4,speed 2,axis 'y',along 'x'})` `ripple({amp .08,freq 8,speed 3,center [0,0]})` `pulse({amp .05,speed 3})`
`noise({amp .05,freq 3,speed .5})` `twist({angle 45,speed 1,oscillate true})` `sway({amp .15,speed 1.6,height 1})` `flag({amp,freq,speed,length})`
`jiggle({amp .03,speed 8})` `melt({amount .3,speed .5})` `inflate(d)`; combinar: `.add .sub .mul .mix .mask`, peças `D.height(a,b) D.radial D.time D.x() …`.
Precisa de malha com segmentos (`{seg: 40+}`) para deformar bonito.

**SDF `S`:** `ball(c,r) ellipsoid box(c,[w,h,d],round) capsule torus(c,R,r) cyl union smooth(k,...) sub smoothSub intersect fn` + `.color('#hex')`.

**`F.text` é feito de cubinhos (voxel)** — cada letra tem dezenas de cubos. Junte todos os rótulos em **um** `F.join(...).mat(...).spawn({collider:'none'})`.
`F.text` fica de pé no plano XY, legível de +Z; `.rot(0, ry, 0)` antes do `.move()` para virar (ry 90 → legível de +X, 180 → de −Z).
Para virar algo de frente para (dx,dz): `ry = Math.atan2(dx, dz) * 180/Math.PI`.

## Geradores `G` (lista exata)

`G = { tree, TREE_KINDS, car, carDesign, carSimple, airplane, plane, part, bus, truck, spaceship, rifle, pistol, wheel, cup, mug, plate, glass,
bottle, vase, flower, pottedPlant, mushroom, cactus, crystal, rock, animal, bird, fish, alien, SPECIES, CAR_STYLES }` — todos devolvem formas da Forja.
- `G.tree({ kind, height, seed, autumn:0–1, leaves:'#cor', bark:'#cor', density })` — `G.TREE_KINDS = ['oak','birch','pine','palm','willow','dead','bush']`.
  **Não passe `height: undefined`** (monte o objeto de opções só com o que existe).
- `G.car({ style, color, rims, rimColor, caliper, glass })` — `G.CAR_STYLES = ['sedan','hatch','suv','sport','van','pickup']`. Peças: `carro.part('porta_fe')`, `e.openPart(...)`.
- `G.carDesign.many(n, seed)` → lista de variações; `G.carDesign.pool(n, nome, {optimize:'all'}, {delay})` → banco (`.pick()`).
- `G.bus({color, stripe})` · `G.truck({color, cargo})` · `G.spaceship({style:'fighter'|'shuttle'|'cruiser', color, accent, glow, seed})` · `G.airplane({color, stripe})` + `scripts:['Airplane']`.
- `G.rifle({furniture:'polymer'|'wood'|'tan', scope, stock})` · `G.pistol()` · `G.animal(kind,{color})` · `G.bird()` · `G.fish()` · `G.alien({color, headScale})`.
- `G.crystal({count})` · `G.rock({size})` · `G.cup/mug/plate/glass/bottle({color})/vase/flower/pottedPlant/mushroom/cactus()`.
Veículo dirigível: `.spawn({ name, scripts:['Vehicle'] })` (E entra/sai, V câmera de dentro). `e.deformable({radius,depth})` amassa ao bater.

## Exemplos e detalhes da Forja

`F` cria formas; cada método devolve a própria forma (encadeável). No fim, `.spawn()` coloca no jogo (ou `.mesh()` devolve o
`Object3D`). Tudo é feito na hora, no navegador.

```js
import { F, D, P, S } from './nexo/nexo.js';
F.cube(1, 1, 1, { bevel: 0.08 }).sub(F.cyl(0.3, 0.3, 2)).mat('wood').at(0, 0.5, 0).spawn();     // cubo chanfrado com furo
F.cyl(0.25, 0.25, 2, { hseg: 20 }).bend(90, 'y', 'x').mat('paint', { color: '#c33' }).spawn(); // cano dobrado
F.ico(0.6, 3).noise(0.12, 2).mat('rock').ground().spawn();                                      // pedra
F.text('NEXO', { size: 0.6, depth: 0.15 }).mat('neon', { color: '#3af' }).at(0, 2, 0).spawn();  // letreiro 3D
F.sphere(0.5, { seg: 48 }).live(D.wave({ amp: 0.08, freq: 6, speed: 3 })).mat('plastic').spawn(); // ondula na GPU
F.cube(0.3).radial(8, 'y', 1.2).mat('gold').spawn();                                            // 8 cópias em círculo
```

**Primitivas** `F.`: `cube(w,h,d,{bevel,seg})` `sphere(r,{seg})` `ico(r,detail)` `cyl(rTopo,rBase,h,{seg,hseg,open})` `cone(r,h)`
`pyramid(w,h)` `prism(n,r,h)` `torus(R,r,{arc})` `capsule(r,len)` `plane(w,d,{seg})` `disc(r)` `ring(r1,r2)` `tetra(r)`
`lathe([[raio,y],...],{seg})` (vasos, xícaras) `extrude(perfil2D,prof,{holes,bevel})` `sweep(perfil,caminho)` `tube(caminho,r)`
`loft([seção3D,...])` `surface(w,d,(x,z)=>y)` `sdf(campo,{res})` `text(str,{size,depth})` `join(...formas)` `fromObject(obj3D)`.

**Perfis 2D** `P.`: `rect(w,h)` `circle(r,n)` `ngon(n,r)` `star(n,r1,r2)` `round(w,h,r)` `superellipse(w,h,e)` `arc(r,a0,a1)`.

**Transformar:** `move(x,y,z)` `rot(x,y,z)` (graus) `scale(x,y,z)` `shear` `mirror('x')` `symmetry('x')` (espelha e junta)
`center()` `ground()` (apoia em y=0) `align(eixo,'min'|'max'|'center',valor)` `fit(w,h,d)`.
Colocação (não altera a malha): `at(x,y,z)` `face(graus)` `worldScale(s)` `name('nome')`.

**Juntar / repetir:** `add(...)` `array(n,[dx,dy,dz],[rx,ry,rz])` `grid(nx,nz,dx,dz)` `radial(n,eixo,raio,graus)` `along(caminho,n)`.

**Booleanas e corte:** `union(...)` `sub(...)` (vários cortadores) `intersect(...)` `slice([nx,ny,nz],d)` (mantém o lado de dentro)
`split(n,d)` → [a,b] `fracture(n)` → pedaços fechados `shards(n)` → pedaços rápidos.

**Modificadores:** `twist(graus,eixo)` `bend(graus,eixo,para)` `taper(k,eixo)` `stretch(k,eixo)` `wave(amp,freq,eixo,ao_longo)`
`noise(amp,freq,seed)` `displace((x,y,z,nx,ny,nz)=>d)` `warp((x,y,z)=>[x,y,z])` `lattice(fn)` `inflate(d)` `spherify(k)`
`subdivide(n)` `smooth(iter)` `solidify(espessura)` `decimate(célula)` `weld()` `apply(def,t)` (deformador fixo).
**Matemática composta:** modificadores podem ser multiplicados/condicionados com `D` (abaixo) e repetidos em laço:
`let s = F.cube(1,1,1,{seg:6}); for (let i=0;i<4;i++) s = s.twist(20).taper(0.95);`

**Cor e material:** `mat(preset, opções|'#cor')` (cor exata) · `color('#hex')` (tinge) · `glow('#cor', intensidade)` (brilha) ·
`paint((x,y,z)=>'#cor'|null)` (pinta por posição) · `gradient(c1,c2,'y')` · `mottle(qtd)` (manchas) · `flat()` / `smoothShade()` ·
`uv('box'|'sphere'|'cyl', escala)` · `socket(nome,[x,y,z],[dx,dy,dz])` (ponto de encaixe).

**Deformadores ao vivo na GPU** — `.live(def)` anima os vértices todo quadro sem custo de CPU. `D.`:
`wave({amp,freq,speed,axis,along})` `ripple({amp,freq,speed,center})` `pulse({amp,speed})` `noise({amp,freq,speed})`
`twist({angle,speed,oscillate})` `sway({amp,speed,height})` (plantas) `flag({amp,freq,speed,length})` `jiggle({amp,speed})`
`melt({amount,speed})` `inflate(d)`; peças: `num(v)` `time(vel)` `x()` `y()` `z()` `height(a,b)` `radial(a,b)` `offset([x,y,z])`
`along(eixo, escalar)` `when(cond, a, b)` `custom(jsFn, tslFn)`; operações: `.add .sub .mul .div .mask .mix .sin .cos .abs .gt .lt .pow`.
Ex.: `F.plane(2,1,{seg:30}).live(D.flag({amp:0.1}).mul(D.height(0,1)))` — bandeira que só balança na ponta.

**Esculpir com campos (SDF)** `S.`: `ball(c,r)` `ellipsoid(c,[rx,ry,rz])` `box(c,[w,h,d],round)` `capsule(a,b,r1,r2)` `torus(c,R,r)`
`cyl(c,r,h)` `union(...)` `smooth(k,...)` (funde macio) `sub(a,...)` `smoothSub(k,a,b)` `intersect(...)` `fn((x,y,z)=>d,min,max)`;
métodos `.color('#hex') .move() .rot() .mirror('x') .rough(amp) .inflate(d)`.
```js
F.sdf(S.smooth(0.15, S.ball([0,0.5,0],0.45).color('#e0a080'), S.capsule([0,0.5,0],[0,1.3,0],0.15).color('#4060c0'),
               S.ball([0,1.4,0],0.3).color('#e0a080'))).ground().spawn();   // boneco orgânico colorido
```


**Modificadores sem limite:** qualquer método vira passo de pilha e você pode registrar os seus.
```js
registerModifier('ondular', (s, amp = 0.1) => s.warp((x, y, z) => [x, y + Math.sin(z * 5) * amp, z]));   // import { registerModifier }
F.cube(1, 2, 0.4).subdivide(2).stack([['twist', 60], ['ondular', 0.08], ['noise', 0.02]]).spawn();     // pilha como dados
F.cyl(0.5, 0.5, 1.5).mod('taper', 0.4).mod(s => s.bend(30)).spawn();                                   // nome ou função
F.sphere(0.8).wireframe(0.02).mat('gold').spawn();                                                     // aramado sólido
F.cube(1).vertices(v => [v.x * (1 + 0.2 * Math.sin(v.y * 8)), v.y, v.z]);                              // por vértice (x,y,z,nx,ny,nz,u,v)
F.cube(1).geometry(geo => geo.rotateX(0.2));  F.sphere(1).flip();                                          // three.js direto; inverter faces
```
