# Acabamento de filme

> Cor, grão, lente, luzes prontas e câmera na mão. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

Tudo é gerado ANTES (num Worker), guardado no aparelho e só sobreposto. As mesmas camadas aparecem no PC e no celular.
```js
const C = g.cinematografia({ cor: 'quente' });   // neutro quente frio noite, ou [r,g,b,saturação,contraste]
const K = await C.camadas;                       // ajustes ao vivo: K.<nome>.value
```
`K`: `grao sujeira nevoa vazamento vinheta` (1 = padrão, 0 = desliga) · `K.molhar(1)` gotas na lente · `K.sujar(1)` salpico de terra · `K.brilho(2)` clarão na lente.
Texturas de definição alta para outros usos: `await g.texturaCamada('vidro' | 'barro' | 'lente' | 'filme' | 'ar', 1024)`. Regra de aparência: sujeira precisa de contorno nítido e forma reconhecível; use 1 texel ≈ 1 pixel (borrado parece defeito).
Automático: maresia perto da água, chuva pelo céu, gotas/terra/faíscas voando para a câmera em explosões próximas, falha de imagem e câmera na mão no `game.shake()`.
Desligar: `g.cinematografia({ camadas: false })` ou `{ camadas: { grao: 0, mao: 0 } }` (`mao` = câmera na mão).

## Criar uma camada, um ruído ou um efeito novo
Skill `efeitos.md` (`game.sobrepor`, `game.placa`, `game.registrarCamada`, `game.ruido`).

## Luzes prontas
`C.luz([x,y,z], { cor, tamanho, feixe, poca, noite: true, risco })` · `C.clarao(pos, cor, força)` · `C.onda(pos, raio)` e `C.calor(pos, raio, s)` (distorção, só PC) · PC: `g.post.set({ lente: 0..2 })`.
