// Servidor local do jogo Nexo (sem dependencias). Uso: node servidor.mjs [porta] [--sem-navegador] [--so-local]
// Ja e o servidor MULTIJOGADOR: salas por WebSocket em /__net/room (mesmo protocolo do servidor-rede da engine) e lista em /__net/rooms.
// Escuta na rede local: outros PCs/celulares no mesmo Wi-Fi abrem o endereco http://<ip-deste-pc>:<porta>/ mostrado abaixo.
import http from 'node:http';
import crypto from 'node:crypto';
import os from 'node:os';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';

const root = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const base = parseInt(args.find(a => /^\d+$/.test(a)) || process.env.PORTA || '8090', 10) || 8090;
const abrir = !args.includes('--sem-navegador'), host = args.includes('--so-local') ? '127.0.0.1' : '0.0.0.0';
const lanIPs = () => Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);

// ---- WebSocket minimo (RFC 6455) + salas
function wsAceitar(req, sock, onMsg, onFim) {
  const acc = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${acc}\r\n\r\n`); sock.setNoDelay(true);
  let buf = Buffer.alloc(0), frag = []; const c = { vivo: true,
    send(d) { if (!c.vivo) return; const p = Buffer.from(typeof d === 'string' ? d : JSON.stringify(d)); let h; if (p.length < 126) h = Buffer.from([0x81, p.length]); else if (p.length < 65536) { h = Buffer.alloc(4); h[0] = 0x81; h[1] = 126; h.writeUInt16BE(p.length, 2); } else { h = Buffer.alloc(10); h[0] = 0x81; h[1] = 127; h.writeBigUInt64BE(BigInt(p.length), 2); } sock.write(Buffer.concat([h, p])); },
    fechar() { if (!c.vivo) return; c.vivo = false; try { sock.end(Buffer.from([0x88, 0])); } catch (e) { } onFim(); } };
  sock.on('data', d => { buf = Buffer.concat([buf, d]);
    for (;;) { if (buf.length < 2) break; const fin = buf[0] & 0x80, op = buf[0] & 15, mask = buf[1] & 0x80; let len = buf[1] & 127, o = 2;
      if (len === 126) { if (buf.length < 4) break; len = buf.readUInt16BE(2); o = 4; } else if (len === 127) { if (buf.length < 10) break; len = Number(buf.readBigUInt64BE(2)); o = 10; }
      const mk = mask ? buf.subarray(o, o + 4) : null; o += mask ? 4 : 0; if (buf.length < o + len) break; let p = Buffer.from(buf.subarray(o, o + len)); if (mk) for (let i = 0; i < p.length; i++) p[i] ^= mk[i & 3]; buf = buf.subarray(o + len);
      if (op === 8) { c.fechar(); return; } if (op === 9) { sock.write(Buffer.concat([Buffer.from([0x8a, p.length]), p])); continue; } if (op === 10) continue;
      frag.push(p); if (!fin) continue; const tudo = Buffer.concat(frag); frag = []; onMsg(tudo); } });
  sock.on('close', () => { if (c.vivo) { c.vivo = false; onFim(); } }); sock.on('error', () => c.fechar());
  return c;
}
const salas = new Map(); let proxId = 1;
function entrarSala(req, sock, q) {
  const nome = q.get('room') || 'geral', id = 'p' + (proxId++), jogador = { id, name: q.get('name') || 'jogador' };
  try { const m = q.get('meta'); if (m) jogador.meta = JSON.parse(m); } catch (e) { }
  if (!salas.has(nome)) salas.set(nome, new Map()); const sala = salas.get(nome);
  const c = wsAceitar(req, sock, buf => { let m; try { m = JSON.parse(buf.toString('utf8')); } catch (e) { return; }
      if (m.type === 'msg') { const out = JSON.stringify({ type: 'msg', event: m.event, data: m.data, from: id }); for (const [pid, o] of sala) if (pid !== id && (!m.to || m.to === pid)) o.c.send(out); } },
    () => { sala.delete(id); for (const o of sala.values()) o.c.send({ type: 'leave', id }); if (!sala.size) salas.delete(nome); console.log(`  sala "${nome}": ${jogador.name} saiu (${sala.size})`); });
  c.send({ type: 'welcome', id, players: [...sala.values()].map(o => o.player) }); for (const o of sala.values()) o.c.send({ type: 'enter', player: jogador }); sala.set(id, { c, player: jogador });
  console.log(`  sala "${nome}": ${jogador.name} entrou (${sala.size})`);
}
const MIME = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.wasm': 'application/wasm', '.bin': 'application/octet-stream',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.csv': 'text/csv; charset=utf-8', '.xml': 'application/xml',
};

const servidor = http.createServer(async (req, res) => {
  try {
    const u0 = new URL(req.url, 'http://localhost');
    if (u0.pathname === '/__net/rooms' || u0.pathname === '/__net/info') {
      const lista = [...salas].map(([n, r]) => { const ps = [...r.values()].map(o => o.player); return { room: n, players: ps, meta: (ps[0] && ps[0].meta) || null }; });
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify({ server: 'nexo-jogo', ips: lanIPs(), port: porta, lan: lanIPs().map(ip => `http://${ip}:${porta}/`), rooms: lista }));
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('405 Metodo nao permitido');
    }
    let rel = '/';
    try { rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch (e) { }
    const alvo = path.normalize(path.join(root, rel));
    if (alvo !== root && !alvo.startsWith(root + path.sep)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('403');
    }
    let arq = alvo, st = await stat(arq).catch(() => null);
    if (st && st.isDirectory()) { arq = path.join(alvo, 'index.html'); st = await stat(arq).catch(() => null); }
    if (!st || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 - nao encontrado: ' + rel);
    }
    const ext = path.extname(arq).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': ext === '.html' || ext === '.json' ? 'no-store' : 'no-cache',
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(arq).on('error', () => res.destroy()).pipe(res);
  } catch (e) {
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(String((e && e.message) || e));
  }
});

function abrirNavegador(url) {
  const cmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => { });
}

servidor.on('upgrade', (req, sock) => { const u = new URL(req.url, 'http://localhost'); if (u.pathname === '/__net/room') entrarSala(req, sock, u.searchParams); else sock.destroy(); });
let porta = base, tentativas = 0;
servidor.on('error', (e) => {
  if (e.code === 'EADDRINUSE' && tentativas++ < 20) { porta++; servidor.listen(porta, host); }
  else { console.error('ERRO no servidor local: ' + e.message); process.exit(1); }
});
servidor.on('listening', () => {
  const url = `http://127.0.0.1:${porta}/`;
  console.log(`\n  Jogo disponivel em ${url}\n  Deixe esta janela aberta enquanto joga. Feche-a (ou Ctrl+C) para desligar.\n`);
  if (host !== '127.0.0.1') { const ips = lanIPs(); if (ips.length) console.log(`  MULTIJOGADOR: o servidor de salas ja esta ligado. Na mesma rede Wi-Fi, abra:\n${ips.map(ip => `    http://${ip}:${porta}/`).join('\n')}\n  (se o Windows perguntar, permita o Node.js na rede privada)\n`); }
  if (abrir) abrirNavegador(url);
});
servidor.listen(porta, host);
