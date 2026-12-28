// Nexo · ROBÔ DE TESTES pelo terminal (game.robo, nexo/robo.js), sem abrir janela. Um comando testa tudo e deixa pronto para a IA:
//   node ferramentas/robo.mjs projetos/<nome>        → projetos/<nome>/testes/robo-prancha.jpg  UMA imagem: mapa numerado, erros, telas, lugares, objetos
//                                                      projetos/<nome>/testes/robo-analise.md    o que corrigir, agrupado por causa, com o nº da foto
//                                                      projetos/<nome>/testes/robo-fotos/NNN-*.jpg  as fotos grandes, se precisar ampliar uma
//                                                      projetos/<nome>/testes/robo-relatorio.json   tudo, sem imagens
//   node ferramentas/robo.mjs todos  (ou vários projetos) → testa um por um e resume as notas
//     --mapa        só o mapa/alcance e as fotos (rápido, não joga)
//     --rapido      joga no máximo 45 s e tira menos fotos
//     --sem-fotos   sem fotos nem prancha · --sem-celular  não repete a interface em tela de celular
//     --completo    imprime também o relatório longo
//     --tempo N     segundos máximos jogando (padrão 240)
//     --raio N      metros da grade em volta do jogador (padrão: até o alvo mais distante, máximo 170)
//     --area x0,z0,x1,z1  retângulo exato da grade (alternativa ao raio)
//     --perf "x,z;x,z"  NÃO roda o robô: visita cada ponto (x,z[,yaw[,pitch]]) e mede fps/draw calls/triângulos/luzes; fotos em testes/perf/
//     --js "expr"   com --perf: avalia a expressão na página depois das medições · --antes "expr" antes do Jogar · --prep "expr" antes de medir
//     --perfil      com --perf: perfil de CPU, lista as funções que mais pesam
//     --url "a=1&b" parâmetros extras na URL (ex.: gpu=webgl, sincrono) · --qualidade 0|1|2 força a qualidade · --cache mantém o cache de shaders
//     --visivel     mostra o navegador · --cpu renderiza por software (lento, sem GPU)
// Código de saída: 0 sem problemas · 1 com problemas ou falha.
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import net from 'node:net';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf('--' + n); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; }, has = n => { const i = args.indexOf('--' + n); if (i < 0) return false; args.splice(i, 1); return true; };
const antes = flag('antes', null), urlExtra = flag('url', ''), perfil = has('perfil'), mapa = has('mapa'), rapido = has('rapido'), semCelular = has('sem-celular'), completo = has('completo'), semFotos = has('sem-fotos'), visivel = has('visivel'), cpu = has('cpu'), tempo = +flag('tempo', rapido ? 45 : 240), fotosArg = flag('fotos', ''), perf = flag('perf', null), prep = flag('prep', ''), qualidade = flag('qualidade', ''), jsExpr = flag('js', ''), raio = flag('raio', ''), area = flag('area', '');
if (!args.length) { console.log('uso: node ferramentas/robo.mjs projetos/<nome> | todos  [--mapa] [--rapido] [--sem-fotos] [--sem-celular] [--completo] [--tempo 240] [--raio 70] [--area x0,z0,x1,z1] [--perf "x,z;x,z"] [--visivel] [--cpu]'); process.exit(1); }
// vários projetos: um processo por vez (dois jogos disputando a GPU falseariam o fps)
if (args[0] === 'todos' || args.length > 1) {
  const lista = args[0] === 'todos' ? fs.readdirSync(path.join(root, 'projetos')).filter(n => fs.existsSync(path.join(root, 'projetos', n, 'index.html'))).map(n => 'projetos/' + n) : args.slice(), extra = process.argv.slice(2).filter(a => a !== 'todos' && !lista.includes(a)), linhas = []; let ruim = 0;
  for (const p of lista) { const t = Date.now(), c = await new Promise(r => spawn(process.execPath, [fileURLToPath(import.meta.url), p, ...extra], { stdio: ['ignore', 'ignore', 'inherit'] }).on('exit', r)); let q = null; try { const f = path.join(root, p, 'testes', 'robo-relatorio.json'); if (fs.statSync(f).mtimeMs > t) q = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { } if (c) ruim = 1;
    linhas.push(q ? `${String(q.nota).padStart(3)}/100  ${p}  ${q.problemas.length} problema(s), fps ${q.fps.medio}` : `  ---   ${p}  não terminou`); console.log(linhas.at(-1)); }
  process.exit(ruim);
}
const proj = args[0];
const projDir = path.resolve(proj); if (!fs.existsSync(path.join(projDir, 'index.html'))) { console.error('não achei index.html em ' + projDir); process.exit(1); }
const rel = path.relative(root, projDir).split(path.sep).join('/'); if (rel.startsWith('..')) { console.error('o projeto precisa estar dentro de ' + root); process.exit(1); }
const testes = path.join(projDir, 'testes'), fotosDir = path.resolve(fotosArg || path.join(testes, 'robo-fotos')); fs.mkdirSync(testes, { recursive: true });
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/Application/chrome.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && fs.existsSync(p));
if (!chrome) { console.error('instale o Google Chrome ou o Microsoft Edge'); process.exit(1); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const freePort = () => new Promise(r => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });

const port = await freePort(), mqtt = await freePort(), dbg = await freePort();
const server = spawn(process.execPath, [path.join(root, 'ferramentas', 'servidor-rede.mjs'), String(port)], { env: { ...process.env, NEXO_MQTT_PORT: String(mqtt) }, stdio: 'ignore' });
// --cache: perfil fixo (cache de shaders do navegador sobrevive entre execuções = como um jogador que volta ao jogo)
const prof = has('cache') ? (fs.mkdirSync(path.join(os.tmpdir(), 'nexo-robo-cache'), { recursive: true }), path.join(os.tmpdir(), 'nexo-robo-cache')) : fs.mkdtempSync(path.join(os.tmpdir(), 'nexo-robo-'));
const gpu = cpu ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'];
const browser = spawn(chrome, [...(visivel ? [] : ['--headless=new']), `--remote-debugging-port=${dbg}`, `--user-data-dir=${prof}`, ...gpu, '--autoplay-policy=no-user-gesture-required', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const quit = code => { try { browser.kill(); } catch { } try { server.kill(); } catch { } setTimeout(() => { try { if (!has('cache')) fs.rmSync(prof, { recursive: true, force: true }); } catch { } process.exit(code); }, 500); };
process.on('SIGINT', () => quit(1));

let ws; for (let i = 0; i < 80 && !ws; i++) { try { const j = await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json(); const p = j.find(t => t.type === 'page'); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); } catch { } if (!ws) await sleep(250); }
if (!ws) { console.error('o navegador não abriu'); quit(1); }
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map(), console_ = [];
const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJS = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result ? r.result.value : undefined; };
ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result ?? m.error); pend.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; console_.push('[exceção] ' + (d.exception?.description || d.text).slice(0, 600)); }
  if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning')) console_.push(`[${m.params.type === 'error' ? 'erro' : 'aviso'}] ` + m.params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 500)); });
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
console.log(`robô: ${rel} · ${mapa ? 'só mapa' : 'jogando'} · ${cpu ? 'CPU' : 'GPU'}`);
await send('Page.navigate', { url: `http://127.0.0.1:${port}/${rel}/index.html${(() => { const q = [qualidade !== '' ? 'qualidade=' + qualidade : '', urlExtra].filter(Boolean).join('&'); return q ? '?' + q : ''; })()}` });

// espera o jogo carregar (Nexo.create terminou → window.game existe e saiu de 'loading')
const t0 = Date.now(); let pronto = false;
while (Date.now() - t0 < 240000) { await sleep(1000); const st = await evalJS('window.game ? String(window.game.state) : ""').catch(() => ''); if (st && st !== 'loading') { pronto = true; break; } }
if (!pronto) { console.error('o jogo não carregou em 240 s'); console.error(console_.join('\n')); quit(1); }
console.log(`carregou em ${((Date.now() - t0) / 1000).toFixed(1)} s`);

if (perf !== null) {
  // travadas: mede os quadros longos (>50 ms) desde o "Jogar" — é o que o usuário sente como "travou ao iniciar"
  await evalJS(`(() => { const T = window.__trav = { n: 0, max: 0, soma: 0, lista: [] }; let u = performance.now(); const t0 = u; const f = () => { const t = performance.now(), d = t - u; u = t; if (d > 50) { T.n++; T.soma += d; T.max = Math.max(T.max, d); if (T.lista.length < 40) T.lista.push([Math.round(t - d - t0), Math.round(d)]); } requestAnimationFrame(f); }; requestAnimationFrame(f); return 1; })()`);
  if (perfil) { await send('Profiler.enable'); await send('Profiler.setSamplingInterval', { interval: 500 }); await send('Profiler.start'); }
  if (antes) { try { console.log('antes →', JSON.stringify(await evalJS(antes))); } catch (e) { console.log('antes falhou: ' + e.message); } }
  await evalJS('game.play && game.play(), 1'); await sleep(3000);
  { const w = await evalJS('[game.warmupMs || 0, game.warmupCompileMs || 0]').catch(() => [0, 0]); const t = await evalJS('window.__trav').catch(() => ({})); console.log(`aquecimento de shaders: ${w[0]} ms (compileAsync ${w[1]} ms) · 3 s após Jogar: ${t.n} quadros >50 ms, pior ${Math.round(t.max)} ms, total ${Math.round(t.soma)} ms`); }
  if (prep) { try { console.log('prep →', JSON.stringify(await evalJS(prep))); } catch (e) { console.log('prep falhou: ' + e.message); } await sleep(1500); }
  const fotosPerf = path.join(testes, 'perf'); fs.mkdirSync(fotosPerf, { recursive: true }); let nf = 0;
  const pts = perf ? perf.split(';').map(p => p.split(',').map(Number)) : [null];
  console.log('ponto            fps   draw calls  triângulos  luzes  entidades  câmera   travada(ms)');
  for (const p of pts) {
    if (p) await evalJS(`(() => { const g = game, y = g.physics.groundAt(${p[0]}, ${p[1]}) ?? 0; g.player.teleport([${p[0]}, y + 0.2, ${p[1]}], ${p[2] ?? 0}); if (${p[3] ?? 'null'} !== null) { g.player.camPitch = ${(p[3] ?? 0)} * Math.PI / 180; g.player.pitch = g.player.camPitch; } return 1; })()`);
    await evalJS('Object.assign(window.__trav, { n: 0, max: 0, soma: 0 }), 1'); await sleep(3500); const trav = await evalJS('window.__trav').catch(() => ({})); const a = []; for (let i = 0; i < 6; i++) { a.push(await evalJS('(() => { const s = game.stats(); const c = game.camera.position; return [s.fps, s.drawCalls, s.triangles, s.lights, s.entities, [Math.round(c.x), Math.round(c.z)]]; })()')); await sleep(500); }
    const m = k => Math.round(a.reduce((s, v) => s + (+v[k] || 0), 0) / a.length);
    { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 }); if (r && r.data) fs.writeFileSync(path.join(fotosPerf, `${String(++nf).padStart(2, '0')}-${p ? p.join('_') : 'inicio'}.jpg`), Buffer.from(r.data, 'base64')); }
    console.log(`${(p ? p.join(',') : 'início').padEnd(16)} ${String(m(0)).padStart(4)}   ${String(m(1)).padStart(9)}  ${String(m(2)).padStart(10)}  ${String(m(3)).padStart(5)}  ${String(m(4)).padStart(8)}  ${a[a.length - 1][5].join(',').padEnd(8)} ${trav.n ? Math.round(trav.max) + ' (' + trav.n + 'x)' : '0'}`);
  }
  if (perfil) { // perfil de CPU de Jogar até o fim das medições: funções com mais tempo próprio (o que trava a thread principal)
    const { profile: pr } = await send('Profiler.stop'); const self = new Map(), byId = new Map(pr.nodes.map(n => [n.id, n])), dt = new Map();
    for (let i = 0; i < pr.samples.length; i++) dt.set(pr.samples[i], (dt.get(pr.samples[i]) || 0) + (pr.timeDeltas[i] || 0));
    for (const [id, us] of dt) { const n = byId.get(id), cf = n.callFrame, k = `${cf.functionName || '(anônima)'}  ${(cf.url || '').split('/').slice(-2).join('/')}:${cf.lineNumber + 1}`; self.set(k, (self.get(k) || 0) + us); }
    console.log('\nperfil de CPU (tempo próprio):'); for (const [k, us] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`${String(Math.round(us / 1000)).padStart(7)} ms  ${k}`); }
  if (jsExpr) { try { console.log('\njs →', JSON.stringify(await evalJS(jsExpr), null, 1)); } catch (e) { console.log('js falhou: ' + e.message); } }
  if (console_.length) console.log('\n--- console ---\n' + [...new Set(console_)].slice(0, 30).join('\n'));
  quit(0); await sleep(1e6);
}

// andamento: mostra cada etapa com o tempo gasto
const tR = Date.now(); let etapa = '', tE = tR; const andamento = setInterval(async () => { const e = await evalJS('window.__etapa || ""').catch(() => ''); if (e && e !== etapa) { if (etapa) console.log(`  ${String(Math.round((Date.now() - tE) / 1000)).padStart(3)} s  ${etapa}`); etapa = e; tE = Date.now(); } }, 400);
let rep; const leve = `(r => { const { fotos, prancha, ...x } = r; return { ...x, fotos: (fotos || []).map(({ imagem, ...f }) => f) }; })(window.__rep)`;
try {
  await evalJS(`(async () => { window.__rep = await game.robo({ progresso: p => { window.__etapa = p.etapa; }, mostrar: false, jogar: ${!mapa}, fotos: ${!semFotos}, prancha: ${semCelular}, tempoMax: ${tempo}${rapido ? ', maxFotosObjeto: 14, tourPontos: 5' : ''}${raio ? ', raio: ' + (+raio) : ''}${area ? ', area: [' + area.split(',').map(Number).join(',') + ']' : ''} }); return 1; })()`);
  // mesma interface em tela de celular deitado: botão cortado ou coberto só aparece aí
  if (!semFotos && !semCelular) { await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 1, mobile: false }); await sleep(500); await evalJS('game.roboCelular(window.__rep).then(() => 1)').catch(e => console.error('teste de celular: ' + e.message)); }
  rep = await evalJS(leve); clearInterval(andamento); if (etapa) console.log(`  ${String(Math.round((Date.now() - tE) / 1000)).padStart(3)} s  ${etapa} e montagem da imagem`); console.log(`teste completo em ${Math.round((Date.now() - tR) / 1000)} s`);
} catch (e) { console.error('o robô falhou: ' + e.message); console.error(console_.join('\n')); quit(1); await sleep(1e6); }

// fotos: uma por vez, para não estourar a mensagem
const grava = async (expr, arq) => { const u = await evalJS(expr).catch(() => ''), m = /^data:image\/\w+;base64,(.*)$/.exec(u || ''); if (m) fs.writeFileSync(arq, Buffer.from(m[1], 'base64')); return !!m; };
if (!semFotos && rep.fotos.length) {
  fs.mkdirSync(fotosDir, { recursive: true }); for (const f of fs.readdirSync(fotosDir)) if (/^\d{3}-.*\.jpg$/.test(f)) fs.unlinkSync(path.join(fotosDir, f)); // fotos da rodada anterior
  const limpo = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '_');
  for (let i = 0; i < rep.fotos.length; i++) { const f = rep.fotos[i], nome = `${String(f.n).padStart(3, '0')}-${limpo(f.erro ? f.erro.codigo : f.grupo)}-${limpo(f.objeto || f.rotulo).slice(0, 40)}.jpg`; if (await grava(`window.__rep.fotos[${i}].imagem`, path.join(fotosDir, nome))) f.arquivo = 'robo-fotos/' + nome; }
}
const prancha = path.join(testes, 'robo-prancha.jpg'), temPrancha = await grava('window.__rep.prancha || ""', prancha);
const cons = [...new Set(console_)].slice(0, 40); if (cons.length) rep.analise += '\n\n## Console\n' + cons.map(c => '- ' + c.replace(/\s+/g, ' ').slice(0, 300)).join('\n');
fs.writeFileSync(path.join(testes, 'robo-analise.md'), rep.analise + '\n'); fs.writeFileSync(path.join(testes, 'robo-relatorio.json'), JSON.stringify({ ...rep, console: console_ }, null, 1));
console.log('\n' + rep.analise); if (completo) console.log('\n' + rep.texto);
console.log(`\n${temPrancha ? 'IMAGEM ÚNICA PARA ANÁLISE: ' + prancha + ' (' + (rep.pranchaTam || []).join('×') + ')\n' : ''}texto: ${path.join(testes, 'robo-analise.md')}`);
quit(rep.ok ? 0 : 1);
