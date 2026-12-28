# Materiais, texturas e partículas

> Nomes válidos e opções. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Materiais e texturas

**Presets (`Nexo.MATERIALS`):** default plaster paint brick brickWhite concrete wood woodDark woodVarnish planks floorWood parquet tiles terrazzo
marble stone cobblestone rockWall metal steel brushedSteel chrome gold copper brass iron rust diamondPlate asphalt grass dirt sand snow rock bark
leaves foliage fabric velvet carpet leather roofTiles roofMetal ceiling plastic rubber matte ceramic paper glass frostedGlass ice mirror water skin
hair eye emissive neon lava screen · de veículos: carPaint tintGlass chromeTrim blackPlastic tire gunMetal polymer hull fur carGlass lens
carInterior seatFabric softPlastic brakeDisc caliper mirrorGlass · internos (não exponha): leafCard needleCard fernCard.

Opções (em `.mat(preset, {…})` ou `"material": {…}`): `color roughness metalness emissive emissiveIntensity opacity transparent clearcoat
transmission side:'double' scale world texture:'nome'|{name,…} hue saturation contrast brightness gamma invert posterize texRotate texOffset warp`.
**Animadas:** `animate: { scroll:[u,v], wave, waveSpeed, flow, glow, pulse, pulseDepth }` (lava já vem com flow/glow).
**Vídeo procedural:** `video: 'static'|'plasma'|'caustics'|'scanlines'|'fireplace'|<registrado>`, `videoGlow`, `videoSize`.
**Textura animada própria:** `Nexo.registerAnimatedTexture('nome', (ctx, t, w, h) => { … desenha no canvas 2D … })` — **a ordem é (ctx, t, w, h)**
(redesenha ~30×/s; o canvas não é limpo entre quadros, então pintar com alfa gera rastro). Depois use `{ video: 'nome' }`.
Material novo: `Nexo.registerMaterial('nome', { tex:'rock', c:0x2a1a14, emissive:0xff4a10, ei:2.5, r:0.9, animate:{…} })`.

## Partículas (`game.fx`)

Presets (`Nexo.EFFECTS`), **contínuos:** `fire torch candle smoke steam sparks dust magic fountain leaves fireflies portal waterfall heal electric`;
**de explosão única (burst):** `explosion hit blood stars shockwave flare fireworks confetti splash mist debris pickup`.
- `g.fx.emit(nome, { position:[x,y,z] | object, offset, scale, rate, color, light:false, override:{…} })` → emissor (`.stop()`).
  Vários presets acendem uma luz (fire, torch…): passe `light:false` quando houver muitos.
- `g.fx.burst(nome, [x,y,z], { scale, light })` — use com `g.every(2, …)` para repetir presets burst.
- `g.fx.custom({ position, rate, life:[a,b], size:[ini,fim], sprite:'soft'|'circle'|'star'|'spark'|'ring'|'square'|'smoke'|'flare',
  colors:['#fff',[r,g,b,a],…] (valores >1 brilham), shape:'sphere'|'box'|'cone'|'ring'|'disc'|'line', radius, angle, speed, vel:[x,y,z],
  gravity, drag, wind, swirl, vortex, attract, turbulence, collide, glow, size3:[w,h,d] })`.
**Fotos de partículas (automático):** com a configuração `particulas:'fotos'` (padrão), emissor contínuo longe vira uma "foto animada"
(8 quadros gravados uma vez, desenhados num quad só) e faz transição para as partículas reais ao chegar perto. `'eco'` = só fotos;
`'todas'` = sempre reais. Não precisa fazer nada no jogo; chuva/neve também escalam pela configuração.
Clima: `g.weather(...)`. Explosão completa: `g.explode(pos, {radius, force, damage})`.
