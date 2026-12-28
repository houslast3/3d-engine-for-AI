# Lugares prontos e interface

> Casas, lojas, hospital, navio… e HUD, painéis e ícones. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Lugares prontos da engine (`nexo/lugares.js`) — use antes de modelar à mão

Todos são tipos de cena (`type` + `params`), registrados automaticamente. `house`, `store`, `mall`, `hospital`, `school`, `ship`, `plane`, `tank`, `elevator`, `sewer`.
```jsonc
{ "type": "house", "position": [20, 0, 10], "params": { "w": 9, "d": 7, "floors": 2, "seed": 3 } }
{ "type": "store", "position": [40, 0, 10], "params": { "tipo": "mercadinho", "nome": "MERCADINHO DO ZÉ", "seed": 5 } }
{ "type": "mall", "position": [80, 0, 0], "params": { "seed": 21, "sign": "SHOPPING CENTRAL" } }
{ "type": "hospital", "position": [-60, 0, 0] }   { "type": "school", "position": [-60, 0, 40] }
{ "type": "ship", "position": [0, 0, -120], "rotation": [0, 90, 0] }   { "type": "plane", "position": [60, 0, -120] }
{ "type": "tank", "position": [30, 0, 50] }   { "type": "elevator", "position": [10, 0, 20], "params": { "floors": 3 } }
{ "type": "sewer", "position": [0, -3, 20], "params": { "length": 16 } }
```
- **House**: 1 andar = 3 cômodos (sala, cozinha, quarto); 2+ andares = escada no lado leste + banheiro/escritório; materiais/telhado/cor aleatórios por `seed` (ou fixe `material`, `color`, `roof`, `floor`).
- **Facility com elevador/escada rolante**: `elevator:true` cria a plataforma móvel que vai do térreo ao último andar no corredor; `escalator:true` cria a escada rolante entre cada par de andares (abre os vãos na laje e no piso/forro do corredor corretamente). Use `elevator:{x,z,w}` para posicionar.
- **Interiores**: `FURNISH.store` (prateleiras + caixa + geladeira), `FURNISH.foodcourt` (mesas, balcão, máquinas), `FURNISH.market` (barracas + caixas), `FURNISH.control` (consoles, telas, cadeiras). Também pode usar put() no seu script: `put(k, 'storeShelf', x, z, 0, { w: 1.8, seed: 2 }, r)`.
- **Rua pronta**: `road` (motorista), `prefab:'trafficLight'` (parâmetro `state:'red'|'yellow'|'green'` — use 3 estados nos cruzamentos), `prefab:'manhole'` (`open:true` com buraco escuro), `prefab:'hydrant'`, `prefab:'busStop'`, `prefab:'dumpster'`, `prefab:'vendingMachine'`, `prefab:'acUnit'` (na parede/terraço).
- **Praia**: `prefab:'beachUmbrella'`, `beachTowel`, `surfboard`, `cooler`.
- **Mercado**: `prefab:'marketStall'` (barraca com toldo listrado e frutas), `crate`, `storeShelf`.
- **Esgoto / bueiros**: espalhe `manhole` (fechado nas ruas, `open:true` onde há acesso), e sob o chão ponha seções `sewer` alinhadas (mesmo `y` negativo) formando a rede; ligue com `trigger` + `Teleport` ou escadas. Sempre verifique que dá para entrar e sair (deixe uma escotilha aberta com escada).
- **Verificação obrigatória**: depois de gerar, pergunte “se um jogador entrar aqui, consegue andar, sair e usar tudo?”. Teste com `--mapa --raio 270` e chegue a pé nos ambientes (o robô acusa área isolada/inalcançável).
- **Decoração procedural (`nexo/decoracao.js`, carregado pela engine)**: 247 prefabs novos de enfeite (sala, cozinha, quarto, banheiro, escritório, escola, hospital, rua, mercado/loja, praia, navio, avião, tanque, esgoto) com cor, tamanho e semente variáveis. Ex.: `wallPaintingA/B/Trio`, `wallClock`, `cushion`, `coffeeTable`, `fruitBowl`, `kettle`, `toaster`, `microscope`, `ivStand`, `medicalMonitor`, `wheelchair`, `oxygenTank`, `lockerUnit`, `globe`, `wallMap`, `schoolBell`, `trophyShelf`, `cashRegister`, `mannequin`, `displayCase`, `shoppingCart`, `shopClothesRack`, `produceCrate`, `fruitStandTier`, `priceSign`, `awningStriped`, `sandwichBoard`, `benchModern`, `planterBox`, `trashBinStreet`, `bicycle`, `bikeRack`, `trafficCone`, `roadSignStop`, `phoneBooth`, `kiosk`, `ambulance`, `sandcastle`, `sunbed`, `lifeguardChair`, `cargoCrate`, `ropeCoil`, `anchor`, `sewerPipeBroken`, `sewerValve`.
- **Arrumação automática**: `facility` já chama `decorarSala` (por tipo de sala: living/kitchen/bedroom/bathroom/office/classroom/library/lobby/cafeteria/ward/lab/meeting/storage/store/foodcourt/market/control/reception/emergency), `decorarCorredor` (salas `tema:'escola'` → armários e murais; `tema:'hospital'` → cadeiras de rodas, soro, cruzes; `tema:'loja'|'shopping'|'mercado'` → bancos, vasos, cartazes) e `decorarFachada` (hospital: ambulância + PRONTO-SOCORRO; escola: mastro, bicicletário, bancos; loja: placas de calçada, vasos, carrinho; mercado: toldo e caixas de frutas). Passe `tema` no `facility` e `fachada:false` para desligar. `house`/`store`/`ship`/`sewer` também já saem decorados; `road` decora a calçada por padrão (`decor:false` desliga). Use `PREFABS` como sempre ou importe `_colocarPrefab`/`decorarSala` de `nexo/decoracao.js` se precisar.

## Interface bonita da engine (`game.ui`) — não recrie HUD do zero

A engine já tem menu, opções, pausa, HUD, diálogos, leitura, toasts e CSS de vidro escuro com acento âmbar (variáveis `--nx-accent`, `--nx-ink`, `--nx-dim`, `--nx-line`). Use estas APIs novas para deixar a UI legível e bonita:
```js
// ícones SVG inline (traço = currentColor, nítidos em qualquer tela). Nomes:
// health shield squad lock unlock home coin ammo chat hand sword info star flag target order follow hold move heal eye
// + ação: jump use fire reload throw inventory nextWeapon pause map sprint crouch alt
ui.prompt(`${ui.icon('hand', 16)} ${kbd('E')} Abrir baú`);
// painel de vidro no HUD (id atualiza o mesmo painel; remove:true apaga)
ui.panel({ id: 'base', side: 'left', title: 'Base', icon: 'home', html: `Vida <b>${hp}</b> · Pop <b>${pop}</b>` });
ui.panel({ id: 'base', remove: true });
// barra de botões/chips de comando (active = botão destacado)
ui.actionBar('ordens', [
  { label: 'Seguir', icon: 'follow', active: modo === 'seguir', onClick: () => ordem('seguir') },
  { label: 'Parar', icon: 'hold', active: modo === 'parado', onClick: () => ordem('parado') },
], { title: 'Ordens' });
ui.actionBar('ordens', [], { remove: true });
```
Regras de UI (siga sempre):
1. Nunca use emoji como ícone de HUD/botão (fica feio e muda por aparelho): use `ui.icon(nome)`, texto curto ou uma bolinha colorida com legenda.
2. Prompt de interação sempre com a tecla desenhada: `kbd('E')` + verbo (“Abrir portão”, “Coletar madeira (+8)”, “Entrar no carro”).
3. Ao clicar/selecionar um personagem, mostre **quem é + estado + botões de ordem** (`ui.panel` + `ui.actionBar`) no mesmo instante — nunca só um toast.
4. Painéis grandes (construir, exército, ajuda): abas com ícone SVG + texto, botões desabilitados com o motivo visível (custo/era/requisito), título em português claro.
5. No celular, prefira `ui.toast`/`ui.prompt` (já reposicionados) e evite painéis fixos muito largos; `ui.panel` tem max-width responsivo.

## Estrutura correta por tipo de jogo (siga esta organização)

Jogos pequenos: 1 arquivo `scripts/<nome>.js`. Jogos médios/grandes (base, sobrevivência, RTS, mundo aberto): **separe em módulos** assim:
```
dados.js    // tabelas puras: RECURSOS, CONSTRUCOES, UNIDADES, ERAS, MISSOES (sem engine)
mundo.js    // monta o cenário procedural com engine (g.spawn/F/biome/facility/house) e devolve dados (M)
painel.js   // toda a UI/DOM (HUD, painel, seleção, botões) — recebe ctx com g, S, M e funções de ação
principal.js// estado S, regras (simular/update), rede (snapshot/aplicarEstado), eventos e liga tudo (ctx)
```
Regras da estrutura: (1) `dados.js` não importa engine; (2) `mundo.js` recebe `g` e devolve o mapa; (3) `painel.js` **só desenha e chama `acao({a:'...'})`**, nunca altera o estado direto; (4) `principal.js` concentra as regras e o estado `S`; (5) um arquivo só importa engine de `../nexo/nexo.js`; (6) evite variáveis globais.
Padrões por gênero (o que DEVE existir):
- **FPS / tiro**: câmera 1ª pessoa, mira, recarga/munição, portas com chave, ~3 inimigos + chefe (Health ≥ 300) e Goal com `requer`.
- **Base / estratégia (RTS)**: 36+ espaços, **cada construção com visual próprio** (silhueta/cor por tipo, nunca o mesmo prédio), painel em abas, treino de tropas, seleção de esquadrão por clique com **botões de ordem** (Seguir, Parar, Mover, Atacar), modo estrategista (V) com anel de seleção, portão que **começa fechado, abre por E ou perto do jogador e fecha ao afastar** (nunca sempre aberto), recursos coletáveis alcançáveis a pé.
- **Sobrevivência / zumbi**: ciclos dia/noite, horda noturna, bases fechadas, vida/munição, renascimento.
- **Aventura / exploração**: mapa com zonas, pontos de interesse (cidade, hospital, escola, praia, porto), missões rastreadas com marcador, NPCs com diálogo.
- **Corrida / veículos**: pista/objetos com `road`, carros `Vehicle` (scripts), checkpoints com `Trigger`, voltas e tempo no HUD (`ui.setStats`).
- **Terror / suspense**: luzes fracas com `flicker`, som ambiente, portas trancadas com chave, diário (notas) e fuga (Goal com `requer`).
- **Plataforma / puzzle**: escadas e plataformas móveis (`MovingPlatform`), checkpoints, colecionáveis, Goal ao final.

## Antes de entregar: pense como jogador (“se eu fizer isso, vai dar certo?”)

Faça esta revisão em cada jogo — é obrigatória:
- [ ] **Portão/parede**: começa fechado onde deve; dá para abrir (E ou automático) e passa-se por ele? Zumbis/inimigos ficam do lado de fora quando fechado?
- [ ] **Seleção**: clicar num personagem/veículo/esquadrão mostra **opções** (botões de ordem/ação) e elas funcionam? O anel de seleção aparece no lugar certo?
- [ ] **Construções**: cada tipo tem visual diferente e é reconhecível de longe? Nada fica idêntico nem flutuando; o jogador não fica preso dentro de paredes?
- [ ] **Passagens**: 1 m livre na frente e atrás de cada porta; 0,9 m entre móveis; nenhum móvel de parede a parede; nada sobre escada.
- [ ] **Ordem**: cada chave/bomba está antes do obstáculo dela; quem desce ou cai consegue voltar, ou não deixou nada obrigatório para trás.
- [ ] **Interiores**: portas têm 1 m+ de vão, escadas levam ao andar de cima, elevador/escada rolante levam e trazem, móveis não bloqueiam a passagem, há luz para enxergar.
- [ ] **Recursos e objetivos**: tudo que a missão pede está alcançável a pé (ou de carro/barco); nada do outro lado de parede/cerca sem porta.
- [ ] **UI**: textos em português, ícones SVG (`ui.icon`), prompt com `kbd('E')`, botões desabilitados explicam o motivo, nada de emoji feio no HUD.
- [ ] **Noite/performance**: 60 FPS no PC e no celular (perfil Equilíbrio); nada aparece do nada à vista (neblina casada com cull); sem erros no console; robô `ok:true` e nota ≥ 90.
