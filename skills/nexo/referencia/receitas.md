# Receitas prontas

> Trechos testados para copiar. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Receitas prontas (copie)

**Pulo duplo para voar (e pulo duplo para pousar):**
```js
let ultimo = -9; const pl = g.player;
g.key('jump', () => { const agora = performance.now() / 1000, rapido = agora - ultimo < 0.45; ultimo = agora; if (pl.inVehicle) return;
  if (!pl.flying && rapido && !pl.ctrl.grounded) { pl.toggleFly(true); ultimo = -9; }
  else if (pl.flying && rapido) { pl.toggleFly(false); ultimo = -9; } });
```
**Renascer em vez de perder** (cena com `"dieLoses": false`):
```js
g.on('death', () => g.after(1.2, () => { const p = g.player; if (p.flying) p.toggleFly(false); p.alive = true; p.health = p.maxHealth; p.teleport([0, 0, 10], 0); }));
```
**Mudar a cor da água em tempo real:**
```js
const corAgua = (id, hex) => g.find(id)?.object.traverse(o => { for (const m of [].concat(o.material || [])) if (m.userData?.water) m.color.set(hex); });
```
**Fio pendurado (catenária) entre dois pontos:**
```js
const catenaria = (a, b, sag, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t - sag*4*t*(1-t), a[2]+(b[2]-a[2])*t]; });
F.tube(catenaria([0,7,0], [0,7,-14], 0.9), 0.03).mat('blackPlastic').spawn({ collider: 'none' });
```
**Rótulos baratos:** `const r = []; r.push(F.text('nome', {size:0.2, depth:0.03}).rot(0, ry, 0).move(x, y, z)); … F.join(...r).mat('paint', {color:'#f4efe2'}).spawn({collider:'none'});`
**Vulcão:** `F.lathe([[32,0],[26,3],[19,7.5],[12.5,12.5],[8,17],[6.2,20],[5.4,20.2],[4.6,19],[0.01,18.4]], {seg:72}).noise(0.35,0.12,7).mat('rock',{color:'#4a3e38'})`
+ disco `mat('lava',{animate:{flow:1.2,glow:4.5}})` na cratera + `fire`/`smoke`/`sparks` + `fx.custom` em cone com `gravity:-9.8` (chafariz de lava)
+ `trigger` com `Hazard` + escada de caixas. Rio de lava: `F.tube(pts, 0.9).scale(1, 0.4, 1)` com os `y` do caminho divididos por 0,4.
**Painel HTML** (hora, clima, cor da água): crie elementos DOM com `position:fixed; z-index:50`, abra/feche com `g.key('KeyP', …)` usando o `cinemaMode`.
**Regerar vegetação:** guarde as entidades, `e.destroy()` em todas e crie de novo com outra `seed` (`G.tree`, `g.spawn({type:'biome', …})`).
