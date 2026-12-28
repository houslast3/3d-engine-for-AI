# Modelos por gênero de jogo

> Plataforma, RPG, estratégia, FPS, terror, corrida, puzzle, esporte, ritmo, roguelike, defesa de torres. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Templates por Gênero de Jogo

### 7.1 Plataforma 3D

**Estrutura:** Níveis lineares com plataformas, inimigos, coletáveis, ponto de chegada.

**Elementos obrigatórios:**
- Plataformas (caixas empilhadas, escadas)
- Inimigos (patrulha, atira, persegue)
- Coletáveis (moedas, vidas, power-ups)
- Checkpoints (salvam posição)
- Ponto de chegada (Goal com requer)
- Chefão (a cada 3-5 níveis)
- HUD (vidas, moedas, tempo)

**Geração procedural:**
```js
function gerarNivelPlataforma(nivel) {
  const plataformas = [];
  let x = 0, y = 0, z = 0;
  const n = 15 + nivel * 5;
  for (let i = 0; i < n; i++) {
    const gap = 2 + Math.random() * 3;
    const altura = (Math.random() - 0.5) * 2;
    x += gap + 2;
    y = Math.max(0, y + altura);
    z += (Math.random() - 0.5) * 4;
    plataformas.push({ x, y, z, w: 2 + Math.random() * 3, d: 2 + Math.random() * 3 });
    // inimigo (chance)
    if (Math.random() > 0.6) colocarInimigo(x, y + 1, z);
    // coletável (chance)
    if (Math.random() > 0.5) colocarColetavel(x, y + 1.5, z);
  }
  // ponto de chegada
  const ultima = plataformas[plataformas.length - 1];
  colocarGoal(ultima.x, ultima.y + 2, ultima.z);
  return plataformas;
}
```

**Checkpoints:**
```js
function colocarCheckpoint(x, y, z) {
  g.spawn({ type: 'prefab', position: [x, y, z], params: { prefab: 'column' },
    scripts: [{ name: 'Trigger', params: { event: 'checkpoint', message: 'Checkpoint!' } }] });
}
```

**Chefão:**
```js
function colocarChefe(x, y, z) {
  g.spawn({ type: 'character', position: [x, y, z], params: { sex: 'm', health: 300 + nivel * 100,
    tags: ['chefe', 'inimigo'], ai: 'follow', lines: ['Você não passará!'] } });
}
```

### 7.2 RPG / Aventura

**Estrutura:** Mundo aberto com quests, NPCs, inventário, combate, progressão.

**Elementos obrigatórios:**
- Mundo com zonas (floresta, cidade, montanha, caverna)
- NPCs com diálogos e quests
- Itens (armas, armaduras, poções, chaves)
- Inimigos por zona (nível crescente)
- Chefões (um por zona)
- Sistema de nível/experiência
- Inventário e equipamento
- Pontos de save
- Mapa (minimap)

**Geração de zonas:**
```js
const ZONAS = [
  { nome: 'Vila Inicial', tipo: 'cidade', raio: 60, nivel: 1, inimigos: ['lobo', 'slime'] },
  { nome: 'Floresta Sombria', tipo: 'floresta', raio: 100, nivel: 5, inimigos: ['orc', 'aranha'] },
  { nome: 'Montanhas Geladas', tipo: 'montanha', raio: 80, nivel: 10, inimigos: ['yeti', 'golem'] },
  { nome: 'Castelo do Rei', tipo: 'castelo', raio: 50, nivel: 15, inimigos: ['cavaleiro', 'mago'] },
  { nome: 'Caverna do Dragão', tipo: 'caverna', raio: 40, nivel: 20, inimigos: ['dragao'] },
];
```

**Quests em cadeia:**
```js
const QUESTS = [
  { id: 'q1', titulo: 'O Início', passos: ['Fale com o prefeito', 'Colete 5 ervas', 'Entregue ao curandeiro'] },
  { id: 'q2', titulo: 'A Floresta', passos: ['Entre na floresta', 'Derrote o orc chefe', 'Resgate o prisioneiro'] },
  { id: 'q3', titulo: 'O Castelo', passos: ['Consiga a chave do castelo', 'Entre no castelo', 'Derrote o rei'] },
];
```

### 7.3 Estratégia (Age of Empires)

**Estrutura:** Base, recursos, construções, unidades, tecnologia, combate.

**Elementos obrigatórios:**
- Base do jogador e do inimigo
- Recursos (madeira, ferro, comida, ouro) em nós espalhados
- Construções (quartel, forja, laboratório, torre, muro, portão)
- Unidades (trabalhador, soldado, arqueiro, cavaleiro, cerco)
- Tecnologia (eras, upgrades)
- IA do inimigo (coleta, constrói, ataca)
- Minimap com fog of war
- Seleção múltipla (clique e arraste)
- Comandos (mover, atacar, patrulhar, parar)

**Geração de recursos:**
```js
const NOS_RECURSO = [];
function gerarNos(cx, cz, raio) {
  const tipos = ['madeira', 'ferro', 'comida', 'ouro'];
  const n = 20 + Math.floor(Math.random() * 15);
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const dist = 40 + Math.random() * (raio - 40);
    const x = cx + Math.cos(ang) * dist;
    const z = cz + Math.sin(ang) * dist;
    const y = g.physics.groundAt(x, z);
    if (y === null) continue;
    const tipo = tipos[Math.floor(Math.random() * tipos.length)];
    NOS_RECURSO.push({ tipo, x, y, z, qtd: 100 + Math.floor(Math.random() * 200) });
    g.spawn({ type: 'prefab', position: [x, y, z], params: { prefab: 'tree' } }); // visual
  }
}
```

**IA do inimigo:**
```js
function iaInimigo(dt) {
  // 1. Coletar recursos
  if (R.rec.madeira < 100) enviarTrabalhadores('madeira');
  // 2. Construir se tiver recursos
  if (R.rec.madeira > 200 && R.slots.length < 8) construirInimigo();
  // 3. Treinar unidades
  if (R.rec.comida > 50 && R.tropas.length < 20) treinarInimigo('soldado');
  // 4. Atacar se tiver força suficiente
  if (R.tropas.length >= 10 && S.tempo > 300) atacarJogador();
  // 5. Avançar de era
  if (R.rec.ouro > 500 && R.era < 4) avancarEraInimigo();
}
```

**Seleção múltipla:**
```js
let selecionados = [];
g.on('click', (ev) => {
  if (ev.button === 0) {
    const rect = calcularRetangulo(ev);
    selecionados = [];
    for (const u of unidades) {
      if (dentroDoRetangulo(u, rect)) selecionados.push(u);
    }
    atualizarAnelSelecao();
  } else if (ev.button === 2) {
    // comando de movimento/ataque
    for (const u of selecionados) {
      u.moveTo(ev.point);
    }
  }
});
```

### 7.4 FPS / Shooter

**Armas, munição, inimigos e mochila já existem:** `combate.md`. Comece pelo modelo `terror` ou `aventura` com `"mode": "fps"`.

**Estrutura:** Níveis ou mundo aberto com combate, armas, inimigos, objetivos.

**Elementos obrigatórios:**
- Armas (pistola, rifle, shotgun, sniper, bazuca, faca)
- Inimigos (patrulha, atira, persegue, chefão)
- Cobertura (caixas, muros, carros)
- Power-ups (vida, munição, armadura)
- Objetivos (destruir, defender, escoltar)
- HUD (vida, munição, minimap, score)

**Geração de arena:**
```js
function gerarArena(cx, cz, raio) {
  // muros de cobertura
  const n = 8 + Math.floor(Math.random() * 6);
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const dist = 10 + Math.random() * (raio - 20);
    const x = cx + Math.cos(ang) * dist;
    const z = cz + Math.sin(ang) * dist;
    const y = g.physics.groundAt(x, z) ?? 0;
    const w = 3 + Math.random() * 4;
    const h = 1.2 + Math.random() * 1;
    g.spawn({ type: 'box', position: [x, y, z], params: { size: [w, h, 0.4] }, material: 'concrete' });
  }
  // pontos de spawn de inimigos
  const spawns = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const dist = raio - 5;
    spawns.push([cx + Math.cos(ang) * dist, cz + Math.sin(ang) * dist]);
  }
  return spawns;
}
```

### 7.5 Terror / Survival Horror

**Pronto para usar:** `node ferramentas/novo.mjs meu-terror --modelo terror` e o guia `combate.md` (inimigo que persegue, lanterna, armas, sustos).

**Estrutura:** Ambiente fechado, escuridão, inimigos que aparecem, recursos escassos.

**Elementos obrigatórios:**
- Escuridão (fog denso, luzes poucas)
- Lanterna (recurso limitado)
- Inimigos que aparecem de surpresa
- Recursos escassos (munição, vida, pilhas)
- Jump scares (gatilhos de som/visual)
- Atmosfera (sons, música tensa)
- Objetivo (escapar, encontrar saída)
- Puzzles (chaves, códigos, portas)

**Configuração de ambiente:**
```js
// scene.json
{
  "environment": { "time": 0, "fog": 0.015, "fogColor": "#0a0a0a", "exposure": 0.7 },
  "post": { "bloom": false, "vignette": 0.6, "ao": true, "contrast": 1.2 }
}
```

### 7.6 Simulação / Cidade

**Estrutura:** Cidade com tráfego, NPCs, economia, eventos.

**Elementos obrigatórios:**
- Ruas com tráfego de veículos
- NPCs com rotinas (trabalho, casa, lazer)
- Economia (lojas, preços, estoque)
- Eventos (acidentes, clima, crimes)
- Construção/zoneamento
- Serviços (polícia, bombeiro, hospital)

### 7.7 Corrida

**Estrutura:** Pista, veículos, checkpoints, voltas, posições.

**Elementos obrigatórios:**
- Pista com curvas e retas
- Checkpoints (marcam progresso)
- Posição (1º, 2º, etc.)
- Voltas
- Nitro/power-ups
- Oponentes (IA)
- HUD (velocidade, posição, tempo, volta)

**Pista pronta:** `node ferramentas/novo.mjs minha-corrida --modelo corrida` (pista com curvas, checkpoints, relógio, carro). Troque `pontos` e o visual; a pista vem de `g.pista` (`codigo.md`).

### 7.8 Puzzle

**Estrutura:** Salas com puzzles, mecânicas de interação, progressão.

**Elementos obrigatórios:**
- Mecânicas (botões, alavancas, portas, caixas)
- Feedback visual/sonoro
- Dificuldade crescente
- Timer (opcional)
- HUD (movimentos, tempo)

## Mais Gêneros de Jogo

### Esporte
**Elementos:** Arena/campo, times, bola, placar, timer, regras.
```js
function gerarCampo(cx, cz) {
  // campo retangular
  g.spawn({ type: 'box', position: [cx, 0.05, cz], params: { size: [40, 0.1, 60] }, material: 'grass' });
  // linhas
  g.spawn({ type: 'box', position: [cx, 0.1, cz], params: { size: [40, 0.05, 0.2] }, material: 'paint' }); // meio
  // gols
  g.spawn({ type: 'box', position: [cx - 15, 1, cz - 28], params: { size: [8, 2, 0.2] }, material: 'fabric' });
  g.spawn({ type: 'box', position: [cx + 15, 1, cz + 28], params: { size: [8, 2, 0.2] }, material: 'fabric' });
}
```

### Ritmo / Música
**Elementos:** Notas que caem, julgamento de timing, combo, pontuação.
```js
function gerarPistaRitmo(cx, cz) {
  const pistas = 4;
  for (let i = 0; i < pistas; i++) {
    g.spawn({ type: 'box', position: [cx + (i-1.5)*2, 0, cz], params: { size: [1.8, 0.1, 40] }, material: 'rubber' });
  }
  // zona de julgamento
  g.spawn({ type: 'box', position: [cx, 0.15, cz + 18], params: { size: [8, 0.05, 1] }, material: 'neon' });
}
```

### Roguelike / Dungeon
**Elementos:** Salas conectadas, inimigos, loot, portas, boss, progressão.
```js
function gerarDungeon(cx, cz, nSalas = 8) {
  const salas = [];
  let x = cx, z = cz;
  for (let i = 0; i < nSalas; i++) {
    const w = 8 + Math.floor(Math.random() * 6);
    const d = 8 + Math.floor(Math.random() * 6);
    salas.push({ x, z, w, d, tipo: i === nSalas - 1 ? 'boss' : 'normal' });
    ocupar(x, z, w, d, 2);
    // próxima sala em direção aleatória
    const dir = Math.floor(Math.random() * 4);
    const dist = 15 + Math.random() * 10;
    if (dir === 0) z += dist;
    else if (dir === 1) z -= dist;
    else if (dir === 2) x += dist;
    else x -= dist;
  }
  // conectar salas com corredores
  for (let i = 1; i < salas.length; i++) {
    const a = salas[i-1], b = salas[i];
    g.spawn({ type: 'room', position: [(a.x+b.x)/2, 0, (a.z+b.z)/2],
      params: { w: 2, d: Math.hypot(a.x-b.x, a.z-b.z), height: 3, floor: 'stone' } });
  }
  return salas;
}
```

### Tower Defense
**Elementos:** Caminho de inimigos, torres, upgrades, ondas, recursos.
```js
function gerarCaminho(cx, cz, nPontos = 10) {
  const pts = [];
  let x = cx - 80, z = cz;
  for (let i = 0; i < nPontos; i++) {
    pts.push([x, z]);
    x += 15 + Math.random() * 10;
    z += (Math.random() - 0.5) * 20;
  }
  // desenhar caminho
  for (let i = 0; i < pts.length - 1; i++) {
    g.spawn({ type: 'road', params: { from: pts[i], to: pts[i+1], width: 4, sidewalk: 0, lines: false } });
  }
  return pts;
}
```

## Sistema de NPC Avançado

### Estados de NPC
```js
const ESTADOS_NPC = {
  IDLE: 'idle',
  PATROL: 'patrol',
  FOLLOW: 'follow',
  FLEE: 'flee',
  ATTACK: 'attack',
  WORK: 'work',
  TALK: 'talk',
  SLEEP: 'sleep',
};
```

### NPC com Rotina Diária
```js
function npcComRotina(nome, pos, rotina) {
  // rotina: [{ hora: 8, acao: 'trabalho', pos: [x,y,z] }, { hora: 12, acao: 'almoco', pos: [...] }, ...]
  const npc = g.spawn({ type: 'character', name: nome, position: pos,
    params: { sex: 'm', outfit: { shirt: '#6a6a6a', pants: '#444' }, ai: 'wander' } });
  g.on('update', () => {
    const hora = g.env.time;
    for (const r of rotina) {
      if (Math.abs(hora - r.hora) < 0.5) {
        npc.teleport(r.pos, 0);
        break;
      }
    }
  });
  return npc;
}
```

### NPC com Inventário e Troca
```js
function npcComerciante(nome, pos, estoque) {
  const npc = g.spawn({ type: 'character', name: nome, position: pos,
    params: { sex: 'f', outfit: { shirt: '#8a6a44', pants: '#555' },
      lines: ['Tenho bons preços!', 'O que você precisa?'],
      choices: [
        { label: 'Comprar', action: 'comprar' },
        { label: 'Vender', action: 'vender' },
        { label: 'Sair', action: 'sair' }
      ] } });
  npc.estoque = estoque; // { madeira: 10, ferro: 5, preco: { madeira: 5, ferro: 8 } }
  return npc;
}
```

## Problemas Comuns e Soluções

### Objetos Piscando (Sobreposição)
**Causa:** Dois objetos na mesma posição ou muito próximos.
**Solução:** Use a função `livre()` antes de posicionar. Mantenha margem mínima de 1 m.
**Detecção:** Rode `verificarSobreposicao()` no final do build.

### Água Flutuando
**Causa:** Água posicionada acima do terreno ou terreno com altura natural diferente.
**Solução:** Sempre use `y = g.physics.groundAt(x, z)` para a posição Y da água. Em áreas flat, `y = 0`. Para lagos, use `profundidade` adequada (6% do menor lado para orgânico).
**Verificação:** A água deve estar no mesmo nível do terreno ao redor.

### Áreas Isoladas (Robô)
**Causa:** Terreno com `height` alto cria paredões ao redor de áreas flat.
**Solução:** Use `height: 1-1.5` e `mountains: 0` para mapas com várias áreas a pé. Ou use `flatHeight: 'auto'`.

### Objetos Inacessíveis
**Causa:** móvel a menos de 0,7 m da porta ou de parede a parede, degrau > 0,42 m, objeto em plataforma alta. A porta de 0,95 m não é o problema: o jogador tem 0,60 m.
**Solução:** tire ou afaste o móvel (seção 1.2), degraus de até 0,35 m ou rampa. Confirme com `g.alcance`.

### Performance Baixa
**Causa:** Muitos draw calls, triângulos, partículas.
**Solução:** Use `biome` em vez de `scatter` para florestas. Junte objetos estáticos com `F.join()`. Use `cull` em objetos distantes. Desligue sombras em objetos pequenos.

### NPCs Não Funcionam
**Causa:** Falta de `ai` ou `lines` nos params.
**Solução:** Sempre defina `ai` ('wander', 'patrol', 'follow', 'flee') e `lines` array. Para diálogos, use `choices` com `action`.

### Iluminação Insuficiente
**Causa:** Poucas luzes ou luzes muito fracas.
**Solução:** Postes a cada 25-30 m nas ruas. Luzes internas em construções. Luzes de emergência em prédios públicos. Use `flicker` para realismo.

### Recursos Não Respawnam
**Causa:** Falta de lógica de respawn.
**Solução:** Use `g.every(60, () => { ... })` para regenerar recursos periodicamente.

## Estrutura de projeto procedural por gênero

Para jogos com mundo procedural + regras, use a estrutura modular (igual a `scripts/`): `dados.js` (tabelas puras), `mundo.js` (gera cenário e devolve `M`), `painel.js` (só UI, chama `acao`), `principal.js` (estado `S`, regras, update). Nunca ponha regra de jogo dentro de `painel.js` e nunca desenhe UI dentro de `mundo.js`.
Cada gênero tem seu template de mundo:
- **Cidade / base**: quarteirões 20×20, ruas a cada 25–30 m, lotes com `house`/`store`/`facility`, bueiros/esgoto, carros nas ruas, lago/rio nas bordas com `water` `forma:'organico'`.
- **Sobrevivência**: base fechada (muro + portão que abre/fecha), zona rural + cidade arruinada, nós de recursos, hospital/escola como locais de missão.
- **Aventura / RPG**: zonas concêntricas, NPCs com diálogo, masmorras com `sewer`/`facility`, tesouros (Pickup), Goal com `requer`.
- **Corrida / ação com veículos**: pista longa com `road`, checkpoints `Trigger`, obstáculos, rampas e cidade ao fundo.
- **Praia / lazer**: areia, `water` com `agua` calma (`calma:true`), guarda-sóis, pranchas, barracas, salva-vidas.

## Referência Rápida de Funções de Geração

```js
// Posição no chão
const Y = (x, z) => g.physics.groundAt(x, z) ?? 0;

// Distância
const D = (a, b) => Math.hypot(a[0]-b[0], a[2]-b[2]);

// Ângulo entre dois pontos
const ANG = (from, to) => Math.atan2(to[0]-from[0], to[2]-from[2]) * 180/Math.PI;

// Girar ponto
const GIR = (rot, x, z) => {
  const r = rot * Math.PI / 180;
  return [x * Math.cos(r) - z * Math.sin(r), x * Math.sin(r) + z * Math.cos(r)];
};

// Colisão retangular
const COL = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

// Grid
const GRID = (x, z, size) => [Math.floor(x/size), Math.floor(z/size)];
```
