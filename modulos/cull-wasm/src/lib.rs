//! Núcleo WebAssembly da Nexo: filtro de instâncias por distância (LOD/culling dos biomas) e
//! geradores de texturas animadas pixel a pixel (plasma, chuvisco de TV).
//!
//! A memória linear é importada do JavaScript (`env.memory`, 32 MB fixos, nunca cresce).
//! Buffers (ponteiros em bytes, f32):
//!   xz   [n * 2]  posições x,z das instâncias
//!   in_m [n * 16] matrizes 4×4 de todas as instâncias
//!   in_c [n * 3]  cores por instância (opcional)
//!   out_m/out_c   saída compactada
//! Regra: mantém a instância i quando min2 < d² ≤ max2 (min2 < 0 aceita todas as distâncias).
#![no_std]

use core::panic::PanicInfo;

#[panic_handler]
fn panic(_: &PanicInfo) -> ! {
    core::arch::wasm32::unreachable()
}

#[no_mangle]
pub unsafe extern "C" fn select(
    xz: *const f32,
    in_m: *const f32,
    in_c: *const f32,
    out_m: *mut f32,
    out_c: *mut f32,
    n: u32,
    cx: f32,
    cz: f32,
    min2: f32,
    max2: f32,
    has_color: u32,
) -> u32 {
    let n = n as usize;
    let mut k: usize = 0;
    let mut i: usize = 0;
    while i < n {
        let dx = *xz.add(i * 2) - cx;
        let dz = *xz.add(i * 2 + 1) - cz;
        let d2 = dx * dx + dz * dz;
        if d2 > min2 && d2 <= max2 {
            let si = i * 16;
            let di = k * 16;
            let mut j: usize = 0;
            while j < 16 {
                *out_m.add(di + j) = *in_m.add(si + j);
                j += 1;
            }
            if has_color != 0 {
                let sc = i * 3;
                let dc = k * 3;
                *out_c.add(dc) = *in_c.add(sc);
                *out_c.add(dc + 1) = *in_c.add(sc + 1);
                *out_c.add(dc + 2) = *in_c.add(sc + 2);
            }
            k += 1;
        }
        i += 1;
    }
    k as u32
}

/// conta quantas instâncias caem no anel (sem copiar nada): útil para diagnósticos
#[no_mangle]
pub unsafe extern "C" fn count(
    xz: *const f32,
    n: u32,
    cx: f32,
    cz: f32,
    min2: f32,
    max2: f32,
) -> u32 {
    let n = n as usize;
    let mut k: u32 = 0;
    let mut i: usize = 0;
    while i < n {
        let dx = *xz.add(i * 2) - cx;
        let dz = *xz.add(i * 2 + 1) - cz;
        let d2 = dx * dx + dz * dz;
        if d2 > min2 && d2 <= max2 {
            k += 1;
        }
        i += 1;
    }
    k
}

// matemática sem std (core não tem sin/sqrt): redução de intervalo + aproximação de Bhaskara e Newton
const PI: f32 = 3.14159265;
const TAU: f32 = 6.2831853;

#[inline]
fn sin_(x: f32) -> f32 {
    // reduz para [-π, π] e dobra para [-π/2, π/2]; polinômio até x⁹ (sem divisões)
    let k = x * 0.15915494309;
    let r = x - ((k + if k >= 0.0 { 0.5 } else { -0.5 }) as i32 as f32) * TAU;
    let half = PI * 0.5;
    let a = if r > half {
        PI - r
    } else if r < -half {
        -PI - r
    } else {
        r
    };
    let a2 = a * a;
    a * (1.0 - a2 * (0.16666667 - a2 * (0.008333334 - a2 * (0.0001984127 - a2 * 0.000002755732))))
}

#[inline]
fn sqrt_(x: f32) -> f32 {
    if x <= 0.0 {
        return 0.0;
    }
    let mut i = x.to_bits();
    i = (i >> 1) + 0x1fc00000;
    let mut r = f32::from_bits(i);
    r = 0.5 * (r + x / r);
    r = 0.5 * (r + x / r);
    r
}

#[inline]
fn clamp8(v: f32) -> u8 {
    let r = v + 0.5;
    if r <= 0.0 {
        0
    } else if r >= 255.0 {
        255
    } else {
        r as u8
    }
}

/// textura animada "plasma": RGBA (w × h) gravado em `ptr` — mesma fórmula do gerador JS
#[no_mangle]
pub unsafe extern "C" fn plasma(ptr: *mut u8, w: u32, h: u32, t: f32) {
    let wf = w as f32;
    let hf = h as f32;
    let pi = core::f32::consts::PI;
    let mut y: u32 = 0;
    while y < h {
        let v = (y as f32) / hf * 8.0;
        let dv = v - 4.0;
        let mut x: u32 = 0;
        while x < w {
            let u = (x as f32) / wf * 8.0;
            let du = u - 4.0;
            let s = sin_(u + t)
                + sin_(v * 1.3 - t * 1.1)
                + sin_((u + v + t) * 0.7)
                + sin_(sqrt_(du * du + dv * dv) * 1.5 - t * 2.0);
            let c = s * pi;
            let i = ((y * w + x) * 4) as usize;
            *ptr.add(i) = clamp8(128.0 + 127.0 * sin_(c));
            *ptr.add(i + 1) = clamp8(128.0 + 127.0 * sin_(c + 2.1));
            *ptr.add(i + 2) = clamp8(128.0 + 127.0 * sin_(c + 4.2));
            *ptr.add(i + 3) = 255;
            x += 1;
        }
        y += 1;
    }
}

/// textura animada "chuvisco de TV": RGBA (w × h) com ruído pseudoaleatório (xorshift32) gravado em `ptr`
#[no_mangle]
pub unsafe extern "C" fn static_noise(ptr: *mut u8, w: u32, h: u32, t: f32, seed: u32) {
    let n = (w * h) as usize;
    let mut st: u32 = seed | 1;
    let mut i: usize = 0;
    while i < n {
        st ^= st << 13;
        st ^= st >> 17;
        st ^= st << 5;
        let rnd = (st >> 8) as f32 / 16777216.0;
        let v = rnd * 255.0 * (0.6 + 0.4 * sin_(t * 30.0 + (i as f32) * 0.0001));
        let b = clamp8(v);
        let idx = i * 4;
        *ptr.add(idx) = b;
        *ptr.add(idx + 1) = b;
        *ptr.add(idx + 2) = b;
        *ptr.add(idx + 3) = 255;
        i += 1;
    }
}

#[no_mangle]
pub extern "C" fn version() -> u32 {
    1
}
