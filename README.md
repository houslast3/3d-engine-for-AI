# Nexo: engine 3D para criar jogos com poucas linhas

Jogos 3D completos no navegador, no celular e em APK Android, descritos em JSON com um pouco de JavaScript. Feita para uma IA (ou você) montar mapas, personagens, veículos, física, cidade infinita, explosões, água, sons e interface sem baixar modelos nem escrever shaders.

## Começar

1. Crie um jogo que já funciona:
   ```
   node ferramentas/novo.mjs meu-jogo --modelo aventura
   ```
   Modelos: `aventura` (a pé, com missão), `terror` (hospital à noite), `cidade` (voo e demolição), `corrida`, `vazio`.
2. Jogue: dois cliques em `projetos/meu-jogo/jogar.bat`.
3. Edite `projetos/meu-jogo/scene.json` e `projetos/meu-jogo/scripts/meu-jogo.js`, ou abra o editor visual em `Nexo Studio.bat`.
4. Teste: `node ferramentas/robo.mjs projetos/meu-jogo`.

Precisa de [Node.js](https://nodejs.org) e Google Chrome.

## Pedir para uma IA fazer

- **IA que abre pastas** (Claude Code, Cursor…): abra esta pasta e peça o jogo. Ela lê `skills/nexo/SKILL.md`.
- **IA de chat, sem acesso à pasta:** envie o arquivo `skills/NEXO-COMPLETA.md` e peça o `scene.json` e o script. Cole os dois no projeto criado no passo 1.
- **Enviar tudo para outro computador ou IA:** `node ferramentas/pacote.mjs` gera `nexo-para-ia.zip`.

## Onde está cada coisa

| pasta | conteúdo |
|---|---|
| `skills/nexo/` | o guia completo da engine, um arquivo por assunto |
| `modelos/` | jogos prontos para copiar |
| `projetos/` | os seus jogos |
| `nexo/` | a engine |
| `ferramentas/` | criar, testar, medir |
| `studio/` | editor visual e gerador de APK |
| `modulos/`, `docs/`, `backup/` | código-fonte dos binários, notas técnicas, cópias antigas |

APK Android: `studio\target\release\nexo-studio.exe apk projetos/meu-jogo`. Quem for mexer na engine: `AGENTS.md`.
