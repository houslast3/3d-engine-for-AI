# Mapas procedurais

> Ruas, prédios, luz, vegetação, NPCs, recursos, muros e mapa infinito. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## Princípios de Geração Procedural

### 1.1 Regra de Ouro: Nunca Sobrepor

Antes de posicionar qualquer objeto, mantenha uma lista `ocupados = []` de retângulos `[x0,z0,x1,z1]`. Toda função de colocação verifica colisão:

```js
function livre(x, z, w, d, margem = 1) {
  const r = [x - w/2 - margem, z - d/2 - margem, x + w/2 + margem, z + d/2 + margem];
  for (const o of ocupados) {
    if (r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]) return false;
  }
  return true;
}
function ocupar(x, z, w, d, margem = 1) {
  ocupados.push([x - w/2 - margem, z - d/2 - margem, x + w/2 + margem, z + d/2 + margem]);
}
```

Sempre chame `ocupar()` após colocar algo. Margem mínima 1 m entre construções.

### 1.2 Passagem Livre e Posição das Coisas (obrigatório)

O jogador é um corpo de **0,60 m de largura e 1,75 m de altura**, sobe degrau de até **0,42 m** e pula cerca de **1 m**. Tudo que você posiciona tem que deixar esse corpo passar.

| Situação | Regra | Erro que já aconteceu |
|---|---|---|
| Frente e fundo de porta | 1,0 m livre dos dois lados, na largura do vão | balcão a 0,41 m atrás da porta: só entrava pulando nele |
| Bancada, estante, balcão | nunca de parede a parede; deixe 1,1 m do lado da porta | pia de 6,9 m fechou o banheiro inteiro |
| Balcão de loja | no fundo ou de lado, nunca no eixo da porta | mercadinho com o caixa tampando a entrada |
| Entre móveis | 0,9 m no caminho principal, nunca menos de 0,7 m | robô e jogador presos em quinas |
| Corredor e porta | corredor 1,6 m ou mais; vão de porta 0,95 m ou mais | |
| Escada | 1,2 m livres embaixo e em cima; degrau até 0,35 m; nada sobre os degraus | |
| Móvel alto (armário, estante) | encostado na parede; nunca no meio, nem na frente de janela que ilumina | |
| Item, bilhete, chave | no piso livre ou sobre móvel, a até 2 m de onde dá para pisar | bilhete preso em sala fechada |
| Personagem, zumbi, carro parado | fora de porta, escada e corredor estreito | |

**Ordem para montar uma sala:** 1) portas, 2) reserve a área livre das portas e ligue uma porta à outra, 3) móveis grandes nas paredes sem porta, 4) móveis do meio com 0,9 m em volta, 5) enfeites, 6) itens. Se um móvel não cabe, **tire o móvel**, não aperte a passagem.

**A engine já garante isso** em `facility`, `house`, `store`, `mall`, `hospital`, `school` e `ship`: cada móvel é testado e, se fecha a porta ou isola parte da sala, é deslocado ou não entra. Prefira esses tipos a mobiliar à mão.

**Móveis soltos em script** (`spawn` de prefab) não passam por essa garantia. Reserve as portas antes e confira no fim:

```js
const livres = [];                                   // retângulos proibidos [x0, z0, x1, z1]
const reservarPorta = (x, z, eixo = 'z', vao = 1) => livres.push(eixo === 'z' ? [x - vao / 2, z - 1, x + vao / 2, z + 1] : [x - 1, z - vao / 2, x + 1, z + vao / 2]);
function movel(prefab, x, z, rot, w, d) {            // w, d = tamanho no chão já com a rotação
  const c = [x - w / 2, z - d / 2, x + w / 2, z + d / 2];
  if (livres.some(q => c[0] < q[2] && c[2] > q[0] && c[1] < q[3] && c[3] > q[1])) return null; // não cabe: fica sem
  livres.push([c[0] - 0.7, c[1] - 0.7, c[2] + 0.7, c[3] + 0.7]);                               // passagem em volta
  return g.spawn({ type: 'prefab', position: [x, 0, z], rotation: [0, rot, 0], params: { prefab } });
}
```

**Confira andando de verdade** (mesma régua do robô; não atravessa laje, parede nem vão estreito):

```js
const r = await g.alcance({ ate: ['chave', 'bilhete-1', 'saida'] });   // ids, entidades ou [x, y, z]; parte do jogador
if (!r.ok) console.warn('inalcançável:', r.presos);                    // mude a semente ou tire o que bloqueia
```

### 1.3 Chaves, Bombas e Ordem do Jogo

- **A chave vem antes da porta que ela abre**, num lugar aonde se chega sem abrir essa porta. O mesmo vale para bomba e entulho.
- Monte a corrente no papel: início → item A → obstáculo A → item B → obstáculo B → saída. Cada item fica **antes** do seu obstáculo.
- Dê mais de uma bomba quando ela for obrigatória: o jogador erra o arremesso. O raio é 6 m; ela derruba paredes e portas num raio de uns 3 m, então não deixe portão com chave tão perto do entulho.
- Não crie ida sem volta: se o jogador cair ou descer de um lugar, precisa haver caminho de volta ou nada obrigatório lá atrás.
- Mochila tem limite (12 tipos). Não obrigue a carregar mais que isso para vencer.
- O `Goal` leva `params.requer`; a saída nunca fica aberta desde o começo.

### 1.4 Grid de Células

Divida o mapa em células de 8-12 m. Cada célula recebe um tipo:

```js
const CELULA = 10;
function celula(x, z) { return [Math.floor(x / CELULA), Math.floor(z / CELULA)]; }
```

Tipos de célula: `vazio`, `construcao`, `rua`, `parque`, `agua`, `vegetacao`, `npc`, `item`, `inimigo`.

### 1.5 Zonas do Mapa

Todo mapa tem zonas concêntricas:

- **Centro (raio 0-30 m):** área principal, base do jogador, spawn.
- **Anel 1 (30-80 m):** construções residenciais e comerciais.
- **Anel 2 (80-150 m):** construções grandes (escolas, hospitais, igrejas), parques.
- **Borda (150-250 m):** natureza, montanhas, água, inimigos.
- **Além (250+ m):** fronteira do mundo, montanhas, mar.

Nunca coloque construções no centro a menos que seja a base do jogador.

### 1.6 Altura do Terreno

Sempre use `g.physics.groundAt(x, z)` para posicionar objetos no chão. Em áreas `flat`, a altura é 0.

```js
const y = (x, z) => g.physics.groundAt(x, z) ?? 0;
```

Para construções em áreas flat, `y = 0`. Para objetos na natureza, `y = groundAt(x, z)`.

### 1.7 Semente Determinística

Use uma semente para geração reprodutível:

```js
function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const r = rng(scene.seed || 42);
```

Toda decisão de colocação usa `r()` para ser reprodutível.

## Geração de Ruas

### 2.1 Grade de Ruas

```js
function gerarRuas(cx, cz, raio, espacamento = 30) {
  const ruas = [];
  for (let x = -raio; x <= raio; x += espacamento) {
    ruas.push({ from: [x, -raio], to: [x, raio], width: 6, sidewalk: 1.5 });
    ocupar(x, 0, 6, raio * 2, 3);
  }
  for (let z = -raio; z <= raio; z += espacamento) {
    ruas.push({ from: [-raio, z], to: [raio, z], width: 6, sidewalk: 1.5 });
    ocupar(0, z, raio * 2, 6, 3);
  }
  return ruas;
}
```

### 2.2 Ruas Curvas e Orgânicas
Para mapas naturais ou orgânicos, use caminhos curvos:

```js
function ruaCurva(from, to, width, segmentos = 8) {
  const pts = [];
  for (let i = 0; i <= segmentos; i++) {
    const t = i / segmentos;
    const x = from[0] + (to[0] - from[0]) * t + Math.sin(t * Math.PI) * 3;
    const z = from[1] + (to[1] - from[1]) * t + Math.cos(t * Math.PI) * 2;
    pts.push([x, z]);
  }
  return g.pista({ pontos: pts, largura: width });                 // road só faz trechos retos; curva é com pista
}
```

### 2.3 Interseções

Em cada interseção, coloque um sinal de trânsito ou poste de luz:

```js
function colocarSinal(x, z) {
  g.spawn({ id: 'sinal-' + x + '-' + z, type: 'prefab', position: [x, 0, z], params: { prefab: 'sign' } });
  // ou poste de luz
  g.spawn({ id: 'poste-' + x + '-' + z, type: 'prefab', position: [x + 2, 0, z + 2], params: { prefab: 'streetLamp', on: Math.random() > 0.3 } });
}
```

> **Atenção à posição:** `building`, `house`, `store`, `facility`, `hospital`, `school` são postos pelo **canto**. Para centrar em `(cx, cz)` com largura `w` e profundidade `d`, use `position: [cx - w / 2, 0, cz - d / 2]`.

## Geração de Construções

### 3.1 Tipos de Construção e Tamanhos

| Tipo | Tamanho (w×d) | Andares | Uso |
|---|---|---|---|
| Casa pequena | 8×7 | 1 | Residencial |
| Casa média | 10×9 | 1-2 | Residencial |
| Casa grande | 14×11 | 2 | Residencial |
| Apartamento | 16×12 | 3-4 | Residencial |
| Loja | 12×8 | 1 | Comercial |
| Mercado | 18×12 | 1 | Comercial |
| Escola | 22×16 | 2 | Educação |
| Hospital | 24×18 | 2-3 | Saúde |
| Igreja | 16×20 | 1 | Religião |
| Biblioteca | 20×14 | 2 | Cultura |
| Prefeitura | 20×16 | 2 | Governo |
| Fábrica | 26×20 | 1 | Indústria |
| Galpão | 18×14 | 1 | Armazenamento |

### 3.2 Posicionamento em Lotes

Cada construção ocupa um lote de 20×20 m (construção + jardim/estacionamento):

```js
function gerarLotes(cx, cz, raio) {
  const lotes = [];
  const esp = 24;
  for (let x = cx - raio; x <= cx + raio; x += esp) {
    for (let z = cz - raio; z <= cz + raio; z += esp) {
      if (Math.hypot(x - cx, z - cz) < 20) continue; // não no centro
      if (Math.hypot(x - cx, z - cz) > raio) continue;
      lotes.push({ x, z, tipo: escolherTipo(x, z, cx, cz) });
    }
  }
  return lotes;
}
```

### 3.3 Escolha de Tipo por Zona

```js
function escolherTipo(x, z, cx, cz) {
  const dist = Math.hypot(x - cx, z - cz);
  const r = rng(x * 1000 + z);
  if (dist < 50) return r() > 0.5 ? 'casa_pequena' : 'casa_media';
  if (dist < 100) return r() > 0.4 ? 'casa_grande' : 'loja';
  if (dist < 150) {
    const tipos = ['escola', 'hospital', 'igreja', 'biblioteca', 'mercado', 'apartamento'];
    return tipos[Math.floor(r() * tipos.length)];
  }
  return r() > 0.6 ? 'galpao' : 'fabrica';
}
```

### 3.4 Preenchimento de Interiores

Prefira `house` (já vem mobiliada com a passagem garantida). Para mobiliar à mão, use `reservarPorta` e `movel` da seção 1.2:

```js
function mobiliarCasa(cx, cz, rot, tamanho) {
  reservarPorta(cx, cz + 4);                       // primeiro a porta: 1 m livre de cada lado
  movel('bed', cx - 2, cz - 2, rot, 1.6, 2.1);     // depois os móveis, dos grandes para os pequenos, encostados nas paredes
  movel('table', cx + 2.2, cz, rot, 1.4, 0.8);
  movel('wardrobe', cx - 3, cz + 1.5, 90, 0.6, 1.2);
  // estante (chance)
  if (Math.random() > 0.5) movel('bookshelf', cx + 3, cz - 2.6, rot, 1, 0.35);
  movel('plant', cx + 0.6, cz - 3, 0, 0.4, 0.4);
}
```

### 3.5 Itens Colecionáveis em Casas

Distribua itens em casas de forma procedural:

```js
const ITENS_CASA = ['moeda', 'comida', 'municao', 'chave', 'nota', 'remedio'];
function colocarItensCasa(cx, cz, rot) {
  const n = 1 + Math.floor(Math.random() * 3); // 1-3 itens
  for (let i = 0; i < n; i++) {
    const lx = (Math.random() - 0.5) * 4;
    const lz = (Math.random() - 0.5) * 4;
    const item = ITENS_CASA[Math.floor(Math.random() * ITENS_CASA.length)];
    g.spawn({ type: 'prefab', position: [cx + lx, 0.9, cz + lz], rotation: [0, rot, 0],
      params: { prefab: 'chest' }, scripts: [{ name: 'Pickup', params: { item, sound: 'pickup', effect: 'stars' } }],
      collider: 'trigger' });
  }
}
```

### 3.6 Inimigos em Construções
Algumas construções podem ter inimigos dentro (dungeons, casas assombradas, etc.):

```js
function colocarInimigoCasa(cx, cz, rot, chance = 0.3) {
  if (Math.random() > chance) return;
  const n = 1 + Math.floor(Math.random() * 2);
  for (let i = 0; i < n; i++) {
    g.spawn({ type: 'character', position: [cx + (Math.random()-0.5)*3, 0, cz + (Math.random()-0.5)*3],
      params: { sex: 'm', ai: 'wander', tags: ['inimigo'], health: 30 } });
  }
}
```

## Iluminação Noturna

### 4.1 Postes de Luz

Coloque postes a cada 25-30 m nas ruas. Alguns acesos, outros quebrados:

```js
function iluminarRuas(ruas) {
  for (const rua of ruas) {
    const dx = rua.to[0] - rua.from[0];
    const dz = rua.to[1] - rua.from[1];
    const len = Math.hypot(dx, dz);
    const n = Math.floor(len / 28);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x = rua.from[0] + dx * t + (Math.random() > 0.5 ? 4 : -4);
      const z = rua.from[1] + dz * t;
      const aceso = Math.random() > 0.35; // 65% acesos
      g.spawn({ id: 'poste-' + x.toFixed(0) + '-' + z.toFixed(0), type: 'prefab',
        position: [x, 0, z], params: { prefab: 'streetLamp', on: aceso } });
      if (aceso) {
        g.spawn({ type: 'light', position: [x, 4, z], params: { kind: 'point', color: '#ffcc88', intensity: 0.8, distance: 18, flicker: 0.05 } });
      }
    }
  }
}
```

### 4.2 Luzes em Construções

Construções com `lights: true` já têm iluminação interna. Adicione luzes externas em portas:

```js
function luzPorta(cx, cz, rot) {
  const [lx, lz] = girar(rot, 0, 3); // frente da casa
  g.spawn({ type: 'light', position: [cx + lx, 2.5, cz + lz], params: { kind: 'point', color: '#ffaa66', intensity: 0.5, distance: 8 } });
}
```

### 4.3 Luzes de Emergência

Em hospitais e prédios públicos, adicione luzes de emergência vermelhas:

```js
g.spawn({ type: 'light', position: [cx, 3, cz], params: { kind: 'point', color: '#ff3333', intensity: 0.4, distance: 6, flicker: 0.3 } });
```

## Vegetação e Decoração

### 5.1 Vegetação Procedural
Distribua vegetação de forma natural:

```js
function vegetacao(cx, cz, raio, densidade = 0.5) {
  const r = rng(99);
  const n = Math.floor(densidade * raio * raio * 0.01);
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * raio * 2;
    const z = (r() - 0.5) * raio * 2;
    const y = g.physics.groundAt(x, z);
    if (y === null) continue;
    const tipo = r() > 0.7 ? 'tree' : r() > 0.4 ? 'bush' : 'grassPatch';
    g.spawn({ type: 'prefab', position: [x, y, z], params: { prefab: tipo }, scale: 0.6 + r() * 1.2 });
  }
}
```

### 5.2 Objetos Decorativos
```js
function decoracao(cx, cz, raio) {
  const r = rng(55);
  const n = 10 + Math.floor(r() * 20);
  const tipos = ['rock', 'crate', 'barrel', 'bush', 'flower'];
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * raio * 2;
    const z = (r() - 0.5) * raio * 2;
    const y = g.physics.groundAt(x, z);
    if (y === null) continue;
    const tipo = tipos[Math.floor(r() * tipos.length)];
    g.spawn({ type: 'prefab', position: [x, y, z], params: { prefab: tipo }, rotation: [0, r() * 360, 0] });
  }
}
```

## NPCs

### 6.1 Tipos de NPC

| Tipo | Comportamento | Função |
|---|---|---|
| Comerciante | Fica em loja, interage com E | Vende/compra itens |
| Guarda | Patrulha área, ataca inimigos | Proteção |
| Sobrevivente | Vaga, pede ajuda | Missões, resgate |
| Médico | Fica em hospital | Cura |
| Prefeito/Governador | Fica no centro de comando | Decisões, governo |
| Trabalhador | Coleta recursos, constrói | Economia |
| Soldado | Patrulha, ataca | Defesa |
| Cientista | Fica em laboratório | Pesquisa, upgrades |

### 6.2 NPC com Diálogo

```js
g.spawn({ type: 'character', name: 'Comerciante João', position: [x, 0, z],
  params: { sex: 'm', hair: { style: 'short' }, outfit: { shirt: '#8a6a44', pants: '#4a4a4a' },
    ai: 'wander', lines: ['Tenho suprimentos frescos!', 'O que você precisa?'],
    chatter: [['João', 'Chegue mais perto...']] } });
```

### 6.3 NPC com Missão

```js
g.spawn({ type: 'character', name: 'Sobrevivente Maria', position: [x, 0, z],
  params: { sex: 'f', hair: { style: 'long' }, outfit: { shirt: '#aa4444', pants: '#333' },
    lines: ['Por favor, me ajude! Preciso de comida.'],
    choices: [
      { label: 'Dar comida', action: 'dar_comida' },
      { label: 'Ignorar', action: 'ignorar' }
    ] } });
```

### 6.4 NPC que Anda e Trabalha

```js
// Trabalhador que coleta madeira
const trabalhador = g.spawn({ type: 'character', name: 'Trabalhador', position: [x, 0, z],
  params: { sex: 'm', outfit: { shirt: '#6a8a44', pants: '#555' }, ai: 'patrol' } });
trabalhador.path([[x, 0, z], [x + 20, 0, z], [x + 20, 0, z + 10], [x, 0, z + 10]], 1.2, { loop: true });
```

### 6.5 NPC Guarda com Patrulha

```js
const guarda = g.spawn({ type: 'character', name: 'Guarda', position: [x, 0, z],
  params: { sex: 'm', outfit: { shirt: '#3a5a8a', pants: '#222' }, ai: 'patrol', tags: ['aliado'] } });
guarda.path([[x, 0, z], [x + 15, 0, z], [x + 15, 0, z + 15], [x, 0, z + 15]], 1.5, { loop: true });
```

## Distribuição de Recursos

### 8.1 Recursos por Zona

```js
const RECURSOS_ZONA = {
  floresta: ['madeira', 'comida', 'pele'],
  montanha: ['ferro', 'pedra', 'ouro'],
  cidade: ['metal', 'plastico', 'eletronico'],
  deserto: ['areia', 'petroleo', 'cristal'],
  pantano: ['erva', 'lama', 'toxina'],
};
```

### 8.2 Respawn de Recursos

```js
function respawnRecursos() {
  g.every(60, () => {
    // regenerar nós de madeira
    for (const no of NOS_RECURSO) {
      if (no.qtd <= 0) {
        no.qtd = 50 + Math.floor(Math.random() * 100);
        // recriar visual
        g.spawn({ type: 'prefab', position: [no.x, no.y, no.z], params: { prefab: 'tree' } });
      }
    }
  });
}
```

### 8.3 Itens Espalhados

```js
function espalharItens(cx, cz, raio, n) {
  const r = rng(123);
  const itens = ['moeda', 'vida', 'municao', 'chave', 'bateria', 'antidoto'];
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * raio * 2;
    const z = (r() - 0.5) * raio * 2;
    const y = g.physics.groundAt(x, z);
    if (y === null) continue;
    const item = itens[Math.floor(r() * itens.length)];
    g.spawn({ type: 'prefab', position: [x, y + 0.5, z], params: { prefab: 'chest' },
      scripts: [{ name: 'Pickup', params: { item, sound: 'pickup', effect: 'stars' } }],
      collider: 'trigger' });
  }
}
```

## Barreiras e Muros

### 9.1 Muro Simples

```js
function criarMuro(from, to, altura = 2, espessura = 0.3) {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const len = Math.hypot(dx, dz);
  const ang = Math.atan2(dx, dz) * 180 / Math.PI;
  g.spawn({ type: 'box', position: [(from[0]+to[0])/2, altura/2, (from[1]+to[1])/2],
    rotation: [0, ang, 0], params: { size: [len, altura, espessura] }, material: 'concrete' });
}
```

### 9.2 Cerca com Portão

```js
function criarCercaComPortao(rect, estilo = 'metal') {
  const [x0, z0, x1, z1] = rect;
  g.spawn({ type: 'fenceRect', params: { rect, style: estilo, gate: { side: 'south', width: 3 } } });
}
```

## Mapa Infinito / Expansão

**Cidade?** Não escreva isto à mão: `game.cidade()` já faz ruas, prédios que desabam, trânsito, pedestres e neblina sem fim (`cidade.md`). O que segue serve para outros mapas.

### 10.1 Chunks

Para mapas grandes/infinitos, use chunks de 100×100 m:

```js
const CHUNKS = new Map();
function getChunk(cx, cz) {
  const key = cx + ',' + cz;
  if (CHUNKS.has(key)) return CHUNKS.get(key);
  const chunk = gerarChunk(cx * 100, cz * 100);
  CHUNKS.set(key, chunk);
  return chunk;
}
function gerarChunk(ox, oz) {
  const objetos = [];
  // gerar construções, vegetação, inimigos neste chunk
  // ...
  return objetos;
}
```

### 10.2 Carregamento Dinâmico

```js
g.on('update', () => {
  const p = g.player.position;
  const cx = Math.floor(p.x / 100);
  const cz = Math.floor(p.z / 100);
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      getChunk(cx + dx, cz + dz);
    }
  }
});
```

## Checklist de Qualidade

Antes de entregar um jogo, verifique:

- [ ] Todo objeto tem `id` único
- [ ] Terreno tem `flat` onde há construções
- [ ] Água usa `forma:'organico'`
- [ ] Construções não se sobrepõem
- [ ] Toda porta tem 1 m livre dos dois lados; nenhum móvel vai de parede a parede (seção 1.2)
- [ ] Cada chave/bomba está antes do obstáculo que ela abre (seção 1.3)
- [ ] Recursos estão acessíveis a pé (`g.alcance` sem `presos`)
- [ ] Inimigos estão distribuídos (não todos no mesmo lugar)
- [ ] Iluminação está presente (noturna se aplicável)
- [ ] NPCs têm diálogos e funções
- [ ] HUD mostra informações relevantes
- [ ] Objetivo principal está claro (Goal com requer)
- [ ] Save funciona (servidor KV)
- [ ] Multijogador sincroniza estado
- [ ] Robô passa com nota ≥ 90
- [ ] Console sem erros
- [ ] FPS ≥ 30 em qualidade média
- [ ] Draw calls ≤ 800

## Escolas, Bibliotecas e Prédios Públicos

### Escola
```js
function criarEscola(cx, cz, rot) {
  const e = g.spawn({ id: 'escola', type: 'facility', position: [cx, 0, cz], rotation: [0, rot, 0],
    params: { bay: 7, roomDepth: 6, corridor: 3, sign: 'ESCOLA', furnish: true,
      floorsRooms: [
        { rooms: ['classroom', 'classroom', 'lobby'], back: ['storage', 'bathroom'] },
        { rooms: ['classroom', 'library', 'office'], back: ['storage', 'bathroom'] }
      ] } });
  ocupar(cx, cz, 24, 18, 3);
  // NPCs professores
  for (let i = 0; i < 3; i++) {
    g.spawn({ type: 'character', name: 'Professor ' + i, position: [cx + (i-1)*4, 0, cz + 2],
      params: { sex: i % 2 === 0 ? 'm' : 'f', outfit: { shirt: '#8a6a44', pants: '#4a4a4a' }, ai: 'patrol',
        lines: ['Bem-vindo à escola!', 'Estude bastante!'] } });
  }
  // alunos
  for (let i = 0; i < 8; i++) {
    g.spawn({ type: 'character', name: 'Aluno ' + i, position: [cx + (i%4-1.5)*3, 0, cz + 8 + Math.floor(i/4)*3],
      params: { sex: i % 2 === 0 ? 'm' : 'f', outfit: { shirt: '#4a6a8a', pants: '#333' }, ai: 'wander' } });
  }
  return e;
}
```

### Biblioteca
```js
function criarBiblioteca(cx, cz, rot) {
  const e = g.spawn({ id: 'biblioteca', type: 'facility', position: [cx, 0, cz], rotation: [0, rot, 0],
    params: { bay: 8, roomDepth: 7, corridor: 3, sign: 'BIBLIOTECA', furnish: 'objects',
      floorsRooms: [
        { rooms: ['library', 'library', 'lobby'], back: ['storage', 'bathroom'] },
        { rooms: ['library', 'office', 'meeting'], back: ['storage'] }
      ] } });
  ocupar(cx, cz, 26, 20, 3);
  // Bibliotecário
  g.spawn({ type: 'character', name: 'Bibliotecário', position: [cx, 0, cz + 5],
    params: { sex: 'm', outfit: { shirt: '#5a4a3a', pants: '#2a2a2a' }, ai: 'patrol',
      lines: ['Silêncio, por favor.', 'Posso ajudar a encontrar um livro?'] } });
  // Livros coletáveis
  for (let i = 0; i < 5; i++) {
    g.spawn({ type: 'prefab', position: [cx + (i-2)*3, 0.9, cz - 3], params: { prefab: 'bookshelf' },
      scripts: [{ name: 'Pickup', params: { item: 'nota', score: 10, sound: 'pickup' } }], collider: 'trigger' });
  }
  return e;
}
```

### Hospital
```js
function criarHospital(cx, cz, rot) {
  const e = g.spawn({ id: 'hospital', type: 'facility', position: [cx, 0, cz], rotation: [0, rot, 0],
    params: { bay: 8, roomDepth: 7, corridor: 4, sign: 'HOSPITAL', furnish: true,
      floorsRooms: [
        { rooms: ['ward', 'ward', 'lobby'], back: ['storage', 'bathroom', 'bathroom'] },
        { rooms: ['ward', 'lab', 'office'], back: ['storage', 'bathroom'] }
      ] } });
  ocupar(cx, cz, 28, 22, 3);
  // Médicos
  for (let i = 0; i < 2; i++) {
    g.spawn({ type: 'character', name: 'Médico ' + i, position: [cx + (i)*6 - 3, 0, cz + 3],
      params: { sex: i % 2 === 0 ? 'm' : 'f', outfit: { shirt: '#ffffff', pants: '#e0e0e0' }, ai: 'patrol',
        lines: ['Precisa de atendimento?', 'Aqui fazemos curativos.'] } });
  }
  // Luzes de emergência
  g.spawn({ type: 'light', position: [cx, 4, cz], params: { kind: 'point', color: '#ff3333', intensity: 0.5, distance: 10, flicker: 0.2 } });
  return e;
}
```

## Anti-Sobreposição e Validação

### Verificação de Colisão em Runtime
```js
function verificarSobreposicao() {
  const erros = [];
  const entidades = [...g.entities].filter(e => e.alive && e.object);
  for (let i = 0; i < entidades.length; i++) {
    for (let j = i + 1; j < entidades.length; j++) {
      const a = entidades[i].object.position;
      const b = entidades[j].object.position;
      const dist = Math.hypot(a.x - b.x, a.z - b.z);
      if (dist < 1.5) {
        erros.push('SOBREPOSIÇÃO: ' + entidades[i].id + ' e ' + entidades[j].id + ' dist=' + dist.toFixed(2));
      }
    }
  }
  if (erros.length) console.warn(erros.join('\n'));
  return erros;
}
```

### Snap to Grid
```js
function snap(x, z, grid = 2) {
  return [Math.round(x / grid) * grid, Math.round(z / grid) * grid];
}
```

### Validação de Acessibilidade
Use a função da engine, que anda de verdade pela grade do robô (checar só `groundAt` não enxerga parede nem móvel):
```js
const r = await g.alcance({ ate: [...ids] }); // { ok, presos: [{ alvo, onde }] }
```
