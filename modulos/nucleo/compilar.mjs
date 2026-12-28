// C++ → WebAssembly SIMD, sem Emscripten: clang do NDK do Android + rust-lld.   node modulos/nucleo/compilar.mjs
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
const aqui = path.dirname(fileURLToPath(import.meta.url)), raiz = path.resolve(aqui, '../..'), ndks = [process.env.ANDROID_HOME, 'C:/Android', path.join(process.env.LOCALAPPDATA || '', 'Android/Sdk')].filter(Boolean).map(p => path.join(p, 'ndk')).filter(fs.existsSync);
const ndk = path.join(ndks[0], fs.readdirSync(ndks[0]).sort().pop()), clang = path.join(ndk, 'toolchains/llvm/prebuilt/windows-x86_64/bin/clang.exe');
const tc = path.join(os.homedir(), '.rustup/toolchains'), lld = fs.readdirSync(tc).map(t => path.join(tc, t, 'lib/rustlib/x86_64-pc-windows-msvc/bin/rust-lld.exe')).find(fs.existsSync);
const o = path.join(os.tmpdir(), 'nexo-nucleo.o'), saida = path.join(raiz, 'nexo/vendor/nucleo.wasm');
execFileSync(clang, ['--target=wasm32', '-O3', '-ffp-contract=off', '-msimd128', '-mbulk-memory', '-nostdlib', '-ffreestanding', '-fno-builtin-memset', '-fno-builtin-memcpy', '-fno-exceptions', '-fno-rtti', '-std=c++17', '-c', path.join(aqui, 'nucleo.cpp'), '-o', o], { stdio: 'inherit' });
execFileSync(lld, ['-flavor', 'wasm', '--no-entry', '--export-memory', '--strip-all', '-z', 'stack-size=262144', o, '-o', saida], { stdio: 'inherit' });
console.log(saida, (fs.statSync(saida).size / 1024).toFixed(1) + ' KB');
