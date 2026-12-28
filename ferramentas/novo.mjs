// Cria um jogo que já funciona, a partir de um modelo.   Não precisa do executável do Studio.
//   node ferramentas/novo.mjs <nome> [--modelo aventura|cidade|vazio] [--titulo "Meu Jogo"]      cria projetos/<nome>/
//   node ferramentas/novo.mjs <nome> --atualizar                                                 só copia de novo a engine (rode depois de mudar nexo/)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), a = process.argv.slice(2), op = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; }, tem = n => { const i = a.indexOf('--' + n); return i >= 0 && !!a.splice(i, 1); };
const modelos = fs.readdirSync(path.join(raiz, 'modelos')).filter(m => m[0] !== '_'), atualizar = tem('atualizar'), modelo = op('modelo', 'aventura'), titulo = op('titulo'), nome = (a[0] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const sai = m => { console.error('✖ ' + m); process.exit(1); }; if (!nome) sai(`diga o nome: node ferramentas/novo.mjs meu-jogo --modelo ${modelos.join('|')}`);
const destino = path.join(raiz, 'projetos', nome), engine = () => { const o = path.join(raiz, 'nexo'), d = path.join(destino, 'nexo'); let n = 0; const copia = (x, y) => { fs.mkdirSync(y, { recursive: true }); for (const e of fs.readdirSync(x, { withFileTypes: true })) { const p = path.join(x, e.name), q = path.join(y, e.name); if (e.isDirectory()) { copia(p, q); continue; } const s = fs.statSync(p), t = fs.existsSync(q) && fs.statSync(q); if (t && t.size === s.size && t.mtimeMs >= s.mtimeMs) continue; fs.copyFileSync(p, q); n++; } }; copia(o, d); return n; };
if (atualizar) { if (!fs.existsSync(destino)) sai(`projetos/${nome} não existe`); console.log(`✔ engine atualizada em projetos/${nome}/nexo (${engine()} arquivos)`); process.exit(0); }
if (!modelos.includes(modelo)) sai(`modelo "${modelo}" não existe; use: ${modelos.join(', ')}`); if (fs.existsSync(destino)) sai(`projetos/${nome} já existe; escolha outro nome ou use --atualizar`);
const T = titulo || nome.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()), troca = s => s.replaceAll('{{NOME}}', nome).replaceAll('{{TITULO}}', T), poe = (de, para) => { for (const e of fs.readdirSync(de, { withFileTypes: true })) { const p = path.join(de, e.name), q = path.join(para, e.name === 'jogo.js' ? nome + '.js' : e.name); if (e.isDirectory()) { fs.mkdirSync(q, { recursive: true }); poe(p, q); } else if (/\.(html|json|js|mjs|bat|txt|md)$/.test(e.name)) fs.writeFileSync(q, troca(fs.readFileSync(p, 'utf8'))); else fs.copyFileSync(p, q); } };
fs.mkdirSync(destino, { recursive: true }); poe(path.join(raiz, 'modelos/_base'), destino); poe(path.join(raiz, 'modelos', modelo), destino); engine();
console.log(`✔ projetos/${nome} criado (modelo ${modelo})
  editar:  projetos/${nome}/scene.json  e  projetos/${nome}/scripts/${nome}.js
  jogar:   projetos/${nome}/jogar.bat   (ou: node projetos/${nome}/servidor.mjs 8090)
  foto:    node ferramentas/filme.mjs projetos/${nome} "+1"          → projetos/${nome}/testes/filme-x.jpg
  testar:  node ferramentas/robo.mjs projetos/${nome} --rapido`);
