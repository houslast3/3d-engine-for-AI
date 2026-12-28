//! Projetos: pasta com index.html + scene.json + scripts/. Criar, preparar (engine + jogar.bat), exportar.
//!
//! Toda pasta de jogo Nexo (projeto ou export) é autossuficiente:
//!   - `nexo/`          cópia da engine (o index.html importa ./nexo/nexo.js)
//!   - `jogar.bat`      sobe um servidor local e abre o jogo no navegador (dois cliques)
//!   - `servidor.mjs`   servidor estático local sem dependências (usado pelo jogar.bat quando há Node)
//!   - `LEIA-ME.txt`    instruções de teste local e de publicação em servidor estático

use serde_json::{json, Value};
use std::path::{Path, PathBuf};

pub const SCENE_FILE: &str = "scene.json";
/// pastas/arquivos que nunca entram numa pasta de distribuição
const LIXO: &[&str] = &["nexo", "build", "app-ios", "export", "testes", "prints", "target", "node_modules"];

/// procura a pasta da engine (nexo/nexo.js) perto do executável ou do diretório atual
pub fn find_engine_dir() -> Option<PathBuf> {
    let mut starts = vec![];
    if let Ok(e) = std::env::current_exe() {
        starts.push(e);
    }
    if let Ok(c) = std::env::current_dir() {
        starts.push(c);
    }
    for s in starts {
        let mut p: Option<&Path> = Some(s.as_path());
        while let Some(d) = p {
            let cand = d.join("nexo");
            if cand.join("nexo.js").is_file() {
                return Some(cand);
            }
            p = d.parent();
        }
    }
    None
}

pub fn index_html(title: &str) -> String {
    let t = title.replace('<', "&lt;");
    format!(
        r#"<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<title>{t}</title>
<script type="importmap">
{{ "imports": {{
  "three": "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.webgpu.min.js",
  "three/webgpu": "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.webgpu.min.js",
  "three/tsl": "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.tsl.min.js",
  "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/"
}} }}
</script>
</head>
<body style="margin:0;background:#07090d">
<script type="module">
  // Gerado pelo Nexo Editor. A cena fica em scene.json; scripts em scripts/Nome.js
  import {{ Nexo }} from './nexo/nexo.js';
  window.game = await Nexo.create({{ scene: 'scene.json' }});
  // ganchos de jogo extras podem ser escritos aqui, ex.: game.on('read', e => game.toast(e.title));
</script>
</body>
</html>
"#
    )
}

pub const SCRIPT_TEMPLATE: &str = r#"// Script do Nexo: anexe ao objeto no Inspetor (Scripts > +).
// this.entity = objeto, this.game = jogo, this.params = parâmetros do inspetor.
export default {
  params: { velocidade: 1 },
  start() {
    // chamado uma vez quando o jogo começa
  },
  update(dt) {
    // chamado todo quadro; dt em segundos
    this.entity.object.rotation.y += dt * this.params.velocidade;
  },
  onInteract(player) {
    // jogador apertou E olhando para o objeto
    this.game.toast('Você usou ' + this.entity.name);
  },
  onTrigger(other, entered) {
    // para objetos do tipo trigger
  },
};
"#;

pub fn create_project(dir: &Path, title: &str, scene: &Value, engine: &Path) -> Result<(), String> {
    std::fs::create_dir_all(dir.join("scripts")).map_err(|e| e.to_string())?;
    std::fs::write(dir.join("index.html"), index_html(title)).map_err(|e| e.to_string())?;
    let mut s = scene.clone();
    s["title"] = json!(title);
    std::fs::write(dir.join(SCENE_FILE), serde_json::to_string_pretty(&s).unwrap()).map_err(|e| e.to_string())?;
    let ex = dir.join("scripts").join("Girar.js");
    if !ex.exists() {
        std::fs::write(ex, SCRIPT_TEMPLATE).map_err(|e| e.to_string())?;
    }
    prepare(dir, engine)?; // já nasce jogável e publicável: nexo/ + jogar.bat + servidor.mjs
    Ok(())
}

fn copy_dir(src: &Path, dst: &Path) -> std::io::Result<usize> {
    std::fs::create_dir_all(dst)?;
    let mut n = 0;
    for e in std::fs::read_dir(src)? {
        let e = e?;
        let p = e.path();
        let nome = e.file_name().to_string_lossy().to_string();
        if nome.starts_with('.') {
            continue;
        }
        if p.is_dir() {
            n += copy_dir(&p, &dst.join(e.file_name()))?;
        } else {
            std::fs::copy(&p, dst.join(e.file_name()))?;
            n += 1;
        }
    }
    Ok(n)
}

/// copia só o que falta ou mudou (tamanho diferente ou origem mais nova que o destino)
fn copy_if_changed(src: &Path, dst: &Path) -> std::io::Result<()> {
    if let (Ok(a), Ok(b)) = (std::fs::metadata(src), std::fs::metadata(dst)) {
        if a.len() == b.len() {
            if let (Ok(ta), Ok(tb)) = (a.modified(), b.modified()) {
                if ta <= tb {
                    return Ok(());
                }
            }
        }
    }
    if let Some(p) = dst.parent() {
        std::fs::create_dir_all(p)?;
    }
    std::fs::copy(src, dst)?;
    Ok(())
}

fn sync_dir(src: &Path, dst: &Path, only_changed: bool) -> std::io::Result<usize> {
    std::fs::create_dir_all(dst)?;
    let mut n = 0;
    for e in std::fs::read_dir(src)? {
        let e = e?;
        let p = e.path();
        let to = dst.join(e.file_name());
        if p.is_dir() {
            n += sync_dir(&p, &to, only_changed)?;
        } else {
            if only_changed {
                copy_if_changed(&p, &to)?;
            } else {
                std::fs::copy(&p, &to)?;
            }
            n += 1;
        }
    }
    Ok(n)
}

fn write_changed(path: &Path, content: &str) -> Result<(), String> {
    if std::fs::read_to_string(path).ok().as_deref() == Some(content) {
        return Ok(());
    }
    std::fs::write(path, content).map_err(|e| format!("gravar {}: {e}", path.display()))
}

fn sanitize_nome(s: &str) -> String {
    let n: String = s
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() || matches!(c, ' ' | '-' | '_' | '.') { c } else { '-' })
        .collect();
    let n = n.trim().trim_matches('.').to_string();
    if n.is_empty() { "jogo".into() } else { n }
}

fn scene_title(dir: &Path, fallback: &str) -> String {
    std::fs::read_to_string(dir.join(SCENE_FILE))
        .ok()
        .and_then(|t| serde_json::from_str::<Value>(&t).ok())
        .and_then(|v| v["title"].as_str().map(String::from))
        .unwrap_or_else(|| fallback.to_string())
}

/// atalho de dois cliques: sobe o servidor local (Node com servidor.mjs ou Python) e abre o navegador
pub fn jogar_bat(nome: &str) -> String {
    let nome = sanitize_nome(nome);
    r#"@echo off
chcp 65001 >nul
title Nexo - __NOME__
cd /d "%~dp0"
set PORTA=%~1
if "%PORTA%"=="" set PORTA=8090
echo.
echo  __NOME__ - Nexo
echo.
where node >nul 2>nul
if not errorlevel 1 goto node
where python >nul 2>nul
if not errorlevel 1 goto python
where py >nul 2>nul
if not errorlevel 1 goto py
echo  ERRO: nao encontrei Node.js nem Python.
echo  Instale um deles (nodejs.org ou python.org) e execute jogar.bat de novo.
pause
exit /b 1
:node
node servidor.mjs %PORTA%
goto fim
:python
echo  Abrindo http://127.0.0.1:%PORTA%/ no navegador...
start "" "http://127.0.0.1:%PORTA%/"
python -m http.server %PORTA% --bind 127.0.0.1
goto fim
:py
echo  Abrindo http://127.0.0.1:%PORTA%/ no navegador...
start "" "http://127.0.0.1:%PORTA%/"
py -m http.server %PORTA% --bind 127.0.0.1
:fim
pause
"#
    .replace("__NOME__", &nome)
    .replace('\n', "\r\n")
}

/// servidor estático local do jogo (Node.js, sem dependências): serve a pasta onde ele está
pub const SERVIDOR_MJS: &str = r##"// Servidor local do jogo Nexo (sem dependencias). Uso: node servidor.mjs [porta] [--sem-navegador] [--so-local]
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
"##;

pub fn leia_me(titulo: &str, nome: &str) -> String {
    format!(
        r#"{titulo} — jogo Nexo pronto para jogar e publicar
=====================================================

JOGAR NO SEU PC
  Dê dois cliques em jogar.bat: ele sobe um servidor local (Node.js ou Python) e abre o jogo no navegador.
  Não abra index.html direto (file://): o navegador bloqueia módulos e fetch.

PUBLICAR NA INTERNET (qualquer servidor estático)
  Envie TODO o conteúdo desta pasta para a raiz (ou uma subpasta) do servidor:
  index.html, scene.json, scripts/, sons/ (e vozes/, scans/ se existirem), nexo/ ...
  GitHub Pages, Netlify, Vercel, Cloudflare Pages ou qualquer Nginx/Apache servem sem configuração extra.
  jogar.bat, servidor.mjs, LEIA-ME.txt e .nexo-export são só para teste local; pode enviar junto ou ignorar.

IMPORTANTE
  Mantenha a pasta nexo/ ao lado do index.html: o jogo importa ./nexo/nexo.js.
  Esta pasta ({nome}) já contém tudo o que o jogo precisa para rodar.
"#
    )
}

/// deixa a pasta do projeto pronta para rodar sozinha e para publicar:
/// sincroniza nexo/ com a engine e gera jogar.bat + servidor.mjs + LEIA-ME.txt
pub fn prepare(project: &Path, engine: &Path) -> Result<usize, String> {
    let _ = std::fs::remove_dir_all(project.join("nexo").join("vendor").join("onda")); // motor de som antigo, trocado pela SoundEngine
    if !project.join("index.html").is_file() || !project.join(SCENE_FILE).is_file() {
        return Err(format!("{} não é um projeto Nexo (precisa de index.html e scene.json)", project.display()));
    }
    if !engine.join("nexo.js").is_file() {
        return Err(format!("engine não encontrada em {}", engine.display()));
    }
    let nome = project.file_name().map(|s| s.to_string_lossy().to_string()).unwrap_or_else(|| "jogo".into());
    let titulo = scene_title(project, &nome);
    let n = sync_dir(engine, &project.join("nexo"), true).map_err(|e| format!("copiar engine para {}: {e}", project.join("nexo").display()))?;
    write_changed(&project.join("jogar.bat"), &jogar_bat(&nome))?;
    write_changed(&project.join("servidor.mjs"), SERVIDOR_MJS)?;
    write_changed(&project.join("LEIA-ME.txt"), &leia_me(&titulo, &nome))?;
    Ok(n)
}

/// exporta o jogo como pasta independente e pronta para publicar em qualquer servidor estático:
/// copia o projeto + engine (nexo/) + jogar.bat + servidor.mjs + LEIA-ME.txt.
/// Se `out` já existir, só é substituída quando foi criada antes pelo export (marcador .nexo-export) ou está vazia.
pub fn export(project: &Path, engine: &Path, out: &Path) -> Result<usize, String> {
    if !project.join("index.html").is_file() || !project.join(SCENE_FILE).is_file() {
        return Err(format!("{} não é um projeto Nexo (precisa de index.html e scene.json)", project.display()));
    }
    if !engine.join("nexo.js").is_file() {
        return Err(format!("engine não encontrada em {}", engine.display()));
    }
    let proj_abs = std::path::absolute(project).map_err(|e| e.to_string())?;
    let out_abs = std::path::absolute(out).map_err(|e| e.to_string())?;
    if out_abs == proj_abs || proj_abs.starts_with(&out_abs) || out_abs.starts_with(proj_abs.join("nexo")) {
        return Err("a pasta de saída não pode ser a pasta do projeto (nem ficar dentro de nexo/)".into());
    }
    if out_abs.exists() {
        let vazia = std::fs::read_dir(&out_abs).map(|mut r| r.next().is_none()).unwrap_or(false);
        if out_abs.join(".nexo-export").is_file() || vazia {
            std::fs::remove_dir_all(&out_abs).map_err(|e| e.to_string())?;
        } else {
            return Err(format!("a pasta de saída já existe e não foi criada pelo export: {} (use uma pasta nova ou vazia)", out_abs.display()));
        }
    }
    std::fs::create_dir_all(&out_abs).map_err(|e| e.to_string())?;
    let mut n = 0;
    for e in std::fs::read_dir(project).map_err(|e| e.to_string())? {
        let e = e.map_err(|e| e.to_string())?;
        let name = e.file_name().to_string_lossy().to_string();
        if name.starts_with('.') || LIXO.contains(&name.as_str()) {
            continue;
        }
        let p = e.path();
        if std::path::absolute(&p).map(|x| x == out_abs).unwrap_or(false) {
            continue;
        }
        if p.is_dir() {
            n += copy_dir(&p, &out_abs.join(&name)).map_err(|e| e.to_string())?;
        } else {
            std::fs::copy(&p, out_abs.join(&name)).map_err(|e| e.to_string())?;
            n += 1;
        }
    }
    n += copy_dir(engine, &out_abs.join("nexo")).map_err(|e| e.to_string())?;
    let nome = proj_abs.file_name().map(|s| s.to_string_lossy().to_string()).unwrap_or_else(|| "jogo".into());
    let titulo = scene_title(&proj_abs, &nome);
    write_changed(&out_abs.join("jogar.bat"), &jogar_bat(&nome))?;
    write_changed(&out_abs.join("servidor.mjs"), SERVIDOR_MJS)?;
    write_changed(&out_abs.join("LEIA-ME.txt"), &leia_me(&titulo, &nome))?;
    write_changed(&out_abs.join(".nexo-export"), "Pasta gerada pelo export do Nexo Studio.\n")?;
    Ok(n + 4)
}

/// lista recursiva de arquivos (para o navegador de projeto)
pub fn list_files(dir: &Path) -> Vec<(PathBuf, usize)> {
    let mut out = vec![];
    fn rec(d: &Path, depth: usize, out: &mut Vec<(PathBuf, usize)>) {
        let Ok(rd) = std::fs::read_dir(d) else { return };
        let mut v: Vec<PathBuf> = rd.flatten().map(|e| e.path()).collect();
        v.sort_by_key(|p| (!p.is_dir(), p.file_name().map(|s| s.to_string_lossy().to_lowercase())));
        for p in v {
            let name = p.file_name().map(|s| s.to_string_lossy().to_string()).unwrap_or_default();
            if name.starts_with('.') || name == "target" {
                continue;
            }
            out.push((p.clone(), depth));
            if p.is_dir() && depth < 4 {
                rec(&p, depth + 1, out);
            }
        }
    }
    rec(dir, 0, &mut out);
    out
}
