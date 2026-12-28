// Testa um jogo Nexo NO CELULAR ligado por USB (depuração USB ativa), pelo Chrome do aparelho — sem instalar APK.
//   node ferramentas/celular.mjs projetos/<nome> [opções]
//     --apk [pacote]     testa o APK INSTALADO (WebView) em vez do Chrome; pacote padrão com.nexo.<nome-sem-hífen>
//     --url "a=1&b"      parâmetros extras na URL do jogo (ex.: nopre, qualidade=0)
//     --limpar           apaga as configurações salvas do jogo no aparelho (mostra de novo a tela "Antes de jogar")
//     --jogar            toca em "Jogar" na tela "Antes de jogar" (se aparecer) e depois no menu
//     --toque "x,y;..."  toques simulados em frações da tela (0–1), na ordem, com 1,2 s entre eles
//     --esperar 8        segundos medindo FPS depois de jogar
//     --js "expr"        avalia na página do celular e imprime
//     --foto nome        salva <projeto>/testes/celular/<nome>.jpg (sempre salva uma foto final)
// O que faz: sobe ferramentas/servidor-rede.mjs (porta 8765), "adb reverse" para o celular enxergar o PC como localhost,
// abre a URL no Chrome do celular, conecta no DevTools remoto (adb forward …chrome_devtools_remote) e mede/fotografa.
import { spawn, execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import net from 'node:net'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf('--' + n); if (i < 0) return d; const v = args[i + 1]; return v === undefined || v.startsWith('--') ? true : v; }, has = n => args.includes('--' + n);
const proj = args.find(a => !a.startsWith('--') && fs.existsSync(path.resolve(a, 'index.html')));
if (!proj) { console.log('uso: node ferramentas/celular.mjs projetos/<nome> [--url ...] [--limpar] [--jogar] [--toque "x,y;..."] [--esperar 8] [--js "expr"] [--foto nome]'); process.exit(1); }
const adb = [process.env.ANDROID_HOME && path.join(process.env.ANDROID_HOME, 'platform-tools', 'adb.exe'), 'C:/Android/platform-tools/adb.exe', path.join(process.env.LOCALAPPDATA || '', 'Android/Sdk/platform-tools/adb.exe'), 'adb'].find(p => p && (p === 'adb' || fs.existsSync(p)));
const A = (...a) => { try { return execFileSync(adb, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); } catch (e) { return 'ERRO ' + (e.stderr || e.message); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dev = A('devices').split('\n').slice(1).filter(l => /\tdevice$/.test(l)); if (!dev.length) { console.error('nenhum celular em "adb devices" (ative a depuração USB e aceite a chave no aparelho)'); process.exit(1); }
console.log(`celular: ${A('shell', 'getprop', 'ro.product.model')} · Android ${A('shell', 'getprop', 'ro.build.version.release')}`);
const porta = 8765, livre = await new Promise(r => { const s = net.createServer(); s.once('error', () => r(false)); s.listen(porta, () => s.close(() => r(true))); });
const server = livre ? spawn(process.execPath, [path.join(root, 'ferramentas', 'servidor-rede.mjs'), String(porta)], { env: { ...process.env, NEXO_MQTT_PORT: '18833' }, stdio: 'ignore' }) : null;
await sleep(livre ? 1200 : 0); A('reverse', `tcp:${porta}`, `tcp:${porta}`);
const rel = path.relative(root, path.resolve(proj)).split(path.sep).join('/'), extra = flag('url', ''), url = `http://localhost:${porta}/${rel}/index.html${extra ? '?' + extra : ''}`;
const apk = has('apk') ? (typeof flag('apk') === 'string' ? flag('apk') : 'com.nexo.' + path.basename(path.resolve(proj)).replace(/[^a-z0-9]/gi, '').toLowerCase()) : null;
let alvo = null;
if (apk) { // APK: abre o app e conecta no DevTools do WebView dele (socket webview_devtools_remote_<pid>)
  if (has('limpar')) A('shell', 'pm', 'clear', apk);
  A('shell', 'am', 'force-stop', apk); A('shell', 'monkey', '-p', apk, '-c', 'android.intent.category.LAUNCHER', '1'); await sleep(2500);
  const pid = A('shell', 'pidof', apk).split(/\s+/)[0]; const sock = (A('shell', 'cat', '/proc/net/unix').match(new RegExp('@(webview_devtools_remote_' + pid + ')')) || [])[1];
  if (!sock) { console.error(`WebView do ${apk} sem depuração (pid ${pid || '?'}). O APK precisa ser gerado pelo Nexo Studio.`); server && server.kill(); process.exit(1); }
  A('forward', 'tcp:9334', 'localabstract:' + sock);
  for (let i = 0; i < 40 && !alvo; i++) { await sleep(500); try { const l = await (await fetch('http://127.0.0.1:9334/json/list')).json(); alvo = l.find(t => t.type === 'page'); } catch { } }
} else {
  A('shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', url, 'com.android.chrome');
  A('forward', 'tcp:9333', 'localabstract:chrome_devtools_remote');
  for (let i = 0; i < 40 && !alvo; i++) { await sleep(500); try { const l = await (await fetch('http://127.0.0.1:9333/json/list')).json(); alvo = l.find(t => t.type === 'page' && t.url.includes(`/${rel}/index.html`)); } catch { } }
}
if (!alvo) { console.error('não achei a aba do jogo no Chrome do celular'); server && server.kill(); process.exit(1); }
const ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map(), log = [];
const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result ?? m.error); pend.delete(m.id); return; }
  if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning')) log.push(m.params.type + ': ' + m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 300));
  if (m.method === 'Runtime.exceptionThrown') log.push('EXCEÇÃO: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 400)); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result && r.result.value; };
const fotosDir = path.join(path.resolve(proj), 'testes', 'celular'); fs.mkdirSync(fotosDir, { recursive: true });
// APK: a captura do DevTools do WebView sai preta no canvas WebGL → usa a captura de tela do próprio Android
const foto = async nome => { if (apk) { const f = path.join(fotosDir, nome + '.png'); try { fs.writeFileSync(f, execFileSync(adb, ['exec-out', 'screencap', '-p'], { maxBuffer: 64 << 20 })); console.log('foto: ' + f); } catch (e) { console.log('foto falhou: ' + e.message); } return; }
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); if (r && r.data) { const f = path.join(fotosDir, nome + '.jpg'); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); console.log('foto: ' + f); } };
const tocar = async (fx, fy) => { const [w, h] = await ev('[innerWidth, innerHeight]'); const x = fx * w, y = fy * h, tp = [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }];
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp }); await sleep(60); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
await send('Runtime.enable'); await send('Page.enable');
if (apk) { /* já aberto do zero */ }
else if (has('limpar')) { await ev("localStorage.removeItem('nexo:settings'), localStorage.removeItem('nexo:layout'), 1"); await send('Page.reload', { ignoreCache: true }); await sleep(1500); }
else await send('Page.reload', { ignoreCache: true });
const t0 = Date.now(); let estado = '';
for (let i = 0; i < 360; i++) { await sleep(1000); estado = await ev(`(() => { const p = document.querySelector('.nx-pre.on'); if (p) return 'prejogo'; return window.game ? String(game.state) : (globalThis.__nexoStage || 'carregando'); })()`).catch(() => ''); if (estado && !/^(loading|carregando)/.test(estado) && !/%$/.test(estado)) break; }
console.log(`estado: ${estado} em ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (estado === 'prejogo') { await foto('prejogo'); if (has('jogar')) { await ev("[...document.querySelectorAll('.nx-pre .nx-btn')].pop().click(), 1"); const t1 = Date.now(); for (let i = 0; i < 360; i++) { await sleep(1000); estado = await ev('window.game ? String(game.state) : "carregando"').catch(() => ''); if (estado && estado !== 'loading' && estado !== 'carregando') break; } console.log(`carregou depois da escolha em ${((Date.now() - t1) / 1000).toFixed(1)} s (${estado})`); } }
if (has('jogar') && estado !== 'playing') { await ev("(window.game && game.play && game.play(), 1)"); await sleep(1500); }
for (const p of String(flag('toque', '') || '').split(';').filter(Boolean)) { const [x, y] = p.split(',').map(Number); await tocar(x, y); await sleep(1200); }
const esperar = +flag('esperar', 0); if (esperar > 0 && estado !== 'prejogo') { const a = []; for (let i = 0; i < esperar; i++) { await sleep(1000); a.push(await ev('(() => { const s = game.stats(); return [s.fps, s.drawCalls, s.triangles, game.renderer.getPixelRatio ? +game.renderer.getPixelRatio().toFixed(2) : 0]; })()').catch(() => [0, 0, 0, 0])); }
  const m = k => Math.round(a.reduce((s, v) => s + (+v[k] || 0), 0) / a.length); console.log(`fps ${m(0)} (mín ${Math.min(...a.map(v => v[0]))}) · draw calls ${m(1)} · triângulos ${m(2)} · pixelRatio ${a[a.length - 1][3]}`);
  console.log('config: ' + JSON.stringify(await ev('(() => { const s = game.settings; return { quality: s.quality, resolucao: s.resolucao, fpsMax: s.fpsMax, particulas: s.particulas, arvores: s.arvores, texturas: s.texturas, sombras: s.sombras, backend: game.backend }; })()').catch(() => null))); }
const js = flag('js', null); if (js) { try { console.log('js →', JSON.stringify(await ev(js), null, 1)); } catch (e) { console.log('js falhou: ' + e.message.split('\n')[0]); } }
await foto(flag('foto', 'final'));
if (log.length) console.log('--- console (erros/avisos) ---\n' + [...new Set(log)].slice(0, 20).join('\n'));
ws.close(); server && server.kill(); process.exit(0);
