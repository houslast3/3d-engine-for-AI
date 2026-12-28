<img width="653" height="357" alt="Captura de tela 2026-12-27 122022" src="https://github.com/user-attachments/assets/008abae6-7c16-4d72-bb15-2695f21a117d" />
<img width="1577" height="879" alt="Captura de tela 2026-12-27 182248" src="https://github.com/user-attachments/assets/b7794ae2-f19d-4fe1-8caa-4a9ddda33de0" />
<img width="1500" height="850" alt="Captura de tela 2026-12-27 182153" src="https://github.com/user-attachments/assets/5ef9a9bd-6da3-4a31-a220-d692a0dd85d3" />
<img width="1899" height="907" alt="Captura de tela 2026-12-27 182109" src="https://github.com/user-attachments/assets/1ac8861c-4d71-412d-a7f4-154d4ab63712" />
<img width="1448" height="889" alt="Captura de tela 2026-12-27 181411" src="https://github.com/user-attachments/assets/64eea49b-cb88-45e2-90ea-25426a5b7c85" />
<img width="1895" height="894" alt="Captura de tela 2026-12-27 181330" src="https://github.com/user-attachments/assets/bc3da9e3-4f6c-4233-b6ba-e6732403d725" />
<img width="657" height="393" alt="Captura de tela 2026-12-27 175441" src="https://github.com/user-attachments/assets/238b757c-2be4-4558-965b-d56e09554673" />
<img width="909" height="788" alt="Captura de tela 2026-12-27 175358" src="https://github.com/user-attachments/assets/d29ec99b-3664-48cc-b7a1-4d3f4eb3be56" />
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
