"""Nexo · PYRO: simulador 3D de fluidos (fogo, fumaça, poeira, água) na GPU, no estilo do Houdini, que gera os atlas usados por nexo/explosao.js.

    python modulos/pyro/pyro.py                 # gera todos em nexo/vendor/pyro/
    python modulos/pyro/pyro.py bola agua       # só alguns
    python modulos/pyro/pyro.py bola --previa   # + imagem de conferência em modulos/pyro/previa/

Cada efeito é uma simulação volumétrica completa (advecção MacCormack, pressão, combustão com expansão, empuxo, confinamento de
vorticidade; a água usa ~1 milhão de partículas espalhadas numa grade). O volume é renderizado por ray marching com sombra própria
e gravado em 4 canais, para o jogo iluminar em tempo real:
    r = luz do sol vindo da direita/cima   g = idem, da esquerda/cima   b = emissão (temperatura já espalhada na fumaça)   a = densidade
Atlas de 8×8 quadros, um arquivo .webp cinza por canal. Requer: pip install taichi numpy pillow (GPU NVIDIA; cai para CPU se faltar)."""
import sys, json, math, os, time
import numpy as np, taichi as ti
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__)); SAIDA = os.path.join(AQUI, '..', '..', 'nexo', 'vendor', 'pyro')
ti.init(arch=ti.gpu, random_seed=7, log_level=ti.WARN)
NX, NY, NZ = 192, 256, 192          # grade; o mundo tem 1 unidade de largura (NX células)
H = 1.0 / NX
SS, COL, PM = 2, 8, 768            # superamostragem, quadros por linha, maior imagem (384 px × 2)
F = lambda *s: ti.field(ti.f32, shape=s or (NX, NY, NZ)); V = lambda: ti.Vector.field(3, ti.f32, shape=(NX, NY, NZ))
vel, vel2, rot = V(), V(), V()
dens, temp, fuel, a1, a2, a3 = F(), F(), F(), F(), F(), F()
div, pr, luzR, luzL, brilho = F(), F(), F(), F(), F()
img = ti.Vector.field(4, ti.f32, shape=(PM, PM))
R1, R2, RT = V(), V(), V()        # coordenadas de repouso levadas pelo fluxo: o detalhe fino (crostas, filamentos) viaja com a fumaça
solo = ti.field(ti.i32, shape=())   # 1 = chão sólido na base; 0 = aberto

@ti.func
def lim(i, n): return ti.max(0, ti.min(n - 1, i))
@ti.func
def am(f, p):                       # amostra trilinear em coordenadas de célula
    p = ti.max(ti.Vector([0.0, 0.0, 0.0]), ti.min(p, ti.Vector([NX - 1.001, NY - 1.001, NZ - 1.001])))
    b = ti.cast(ti.floor(p), ti.i32); t = p - b; i, j, k = b[0], b[1], b[2]
    c00 = f[i, j, k] * (1 - t[0]) + f[i + 1, j, k] * t[0]; c10 = f[i, j + 1, k] * (1 - t[0]) + f[i + 1, j + 1, k] * t[0]
    c01 = f[i, j, k + 1] * (1 - t[0]) + f[i + 1, j, k + 1] * t[0]; c11 = f[i, j + 1, k + 1] * (1 - t[0]) + f[i + 1, j + 1, k + 1] * t[0]
    return (c00 * (1 - t[1]) + c10 * t[1]) * (1 - t[2]) + (c01 * (1 - t[1]) + c11 * t[1]) * t[2]
@ti.func
def hsh(p):
    q = ti.Vector([p.dot(ti.Vector([127.1, 311.7, 74.7])), p.dot(ti.Vector([269.5, 183.3, 246.1])), p.dot(ti.Vector([113.5, 271.9, 124.6]))])
    s = ti.sin(q) * 43758.5453; return s - ti.floor(s)
@ti.func
def ruido(p):                       # ruído de valor suave −1..1
    b = ti.floor(p); t = p - b; t = t * t * (3 - 2 * t); r = 0.0
    for i in range(2):
        for j in range(2):
            for k in range(2):
                o = ti.Vector([float(i), float(j), float(k)]); w = (t[0] if i else 1 - t[0]) * (t[1] if j else 1 - t[1]) * (t[2] if k else 1 - t[2]); r += w * hsh(b + o)[0]
    return r * 2 - 1
@ti.func
def fbm(p): return ruido(p) * 0.55 + ruido(p * 2.03 + 7.1) * 0.28 + ruido(p * 4.1 + 3.7) * 0.17

@ti.func
def celulas(p):                     # distância entre as 2 células mais próximas: ~0 na fronteira (filamento), alto no miolo
    b = ti.floor(p); f1, f2 = 9.0, 9.0
    for i in range(-1, 2):
        for j in range(-1, 2):
            for k in range(-1, 2):
                c = b + ti.Vector([float(i), float(j), float(k)]); d = (c + hsh(c) - p).norm()
                if d < f1: f2 = f1; f1 = d
                elif d < f2: f2 = d
    return f2 - f1
@ti.kernel
def repouso(q: ti.template()):
    for i, j, k in q: q[i, j, k] = ti.Vector([i, j, k], ti.f32) * H
@ti.kernel
def leva(q: ti.template(), dt: ti.f32):
    for i, j, k in q:
        p = ti.Vector([i, j, k], ti.f32); m = p - 0.5 * dt / H * vel[i, j, k]; RT[i, j, k] = am(q, p - dt / H * am(vel, m))
@ti.kernel
def poe_v(q: ti.template()):
    for I in ti.grouped(q): q[I] = RT[I]
@ti.kernel
def vmax() -> ti.f32:
    m = 0.0
    for I in ti.grouped(vel): ti.atomic_max(m, vel[I].norm())
    return m
@ti.kernel
def zera():
    for I in ti.grouped(dens):
        vel[I] = 0; dens[I] = 0; temp[I] = 0; fuel[I] = 0; pr[I] = 0

@ti.kernel
def advecta_vel(dt: ti.f32):
    for i, j, k in vel:
        p = ti.Vector([i, j, k], ti.f32); m = p - 0.5 * dt / H * vel[i, j, k]; vel2[i, j, k] = am(vel, p - dt / H * am(vel, m))
@ti.kernel
def copia_vel(k: ti.f32):
    for I in ti.grouped(vel): vel[I] = vel2[I] * k
@ti.kernel
def sl(src: ti.template(), dst: ti.template(), dt: ti.f32):
    for i, j, k in src:
        p = ti.Vector([i, j, k], ti.f32); m = p - 0.5 * dt / H * vel[i, j, k]; dst[i, j, k] = am(src, p - dt / H * am(vel, m))
@ti.kernel
def corrige(src: ti.template(), dt: ti.f32, perda: ti.f32):   # MacCormack com limitador: mantém o detalhe fino da fumaça
    for i, j, k in src:
        p = ti.Vector([i, j, k], ti.f32); q = p - dt / H * am(vel, p - 0.5 * dt / H * vel[i, j, k]); v = a1[i, j, k] + 0.5 * (src[i, j, k] - a2[i, j, k])
        b = ti.cast(ti.floor(q), ti.i32); lo, hi = 1e9, -1e9
        for a in range(2):
            for c in range(2):
                for d in range(2):
                    s = src[lim(b[0] + a, NX), lim(b[1] + c, NY), lim(b[2] + d, NZ)]; lo = ti.min(lo, s); hi = ti.max(hi, s)
        e = ti.min(ti.min(i, NX - 1 - i), ti.min(ti.min(k, NZ - 1 - k), NY - 1 - j)); borda = ti.min(1.0, e / 7.0)
        if solo[None] == 0: borda = ti.min(borda, j / 7.0)
        a3[i, j, k] = ti.max(lo, ti.min(hi, v)) * perda * (0.8 + 0.2 * borda)
@ti.kernel
def poe(dst: ti.template()):
    for I in ti.grouped(dst): dst[I] = a3[I]
def advecta(f, dt, perda): sl(f, a1, dt); sl(a1, a2, -dt); corrige(f, dt, perda); poe(f)

@ti.kernel
def forcas(dt: ti.f32, empuxo: ti.f32, peso: ti.f32, queima: ti.f32, calor: ti.f32, fuligem: ti.f32, expansao: ti.f32, frio: ti.f32, turb: ti.f32, t: ti.f32):
    for i, j, k in vel:
        f = fuel[i, j, k]; b = ti.min(f, queima * dt * (0.25 + temp[i, j, k])) if temp[i, j, k] > 0.05 else 0.0
        fuel[i, j, k] = f - b; T = temp[i, j, k] + b * calor; dens[i, j, k] += b * fuligem; div[i, j, k] = b / ti.max(dt, 1e-6) * expansao
        temp[i, j, k] = T / (1 + dt * frio * T * T * T + dt * frio * 0.12)
        p = ti.Vector([i, j, k], ti.f32) * H; w = ti.min(1.0, dens[i, j, k] + T)
        vel[i, j, k] += dt * (ti.Vector([0.0, empuxo * T - peso * dens[i, j, k], 0.0]) + turb * w * ti.Vector([fbm(p * 9 + ti.Vector([0.0, -t * 2, 0.0])), fbm(p * 9 + 31.0 + t), fbm(p * 9 + 57.0 - t)]))
@ti.kernel
def rotacional():
    for i, j, k in vel:
        x0, x1, y0, y1, z0, z1 = vel[lim(i - 1, NX), j, k], vel[lim(i + 1, NX), j, k], vel[i, lim(j - 1, NY), k], vel[i, lim(j + 1, NY), k], vel[i, j, lim(k - 1, NZ)], vel[i, j, lim(k + 1, NZ)]
        rot[i, j, k] = 0.5 * ti.Vector([(y1[2] - y0[2]) - (z1[1] - z0[1]), (z1[0] - z0[0]) - (x1[2] - x0[2]), (x1[1] - x0[1]) - (y1[0] - y0[0])])
@ti.kernel
def vorticidade(dt: ti.f32, eps: ti.f32):
    for i, j, k in vel:
        g = ti.Vector([rot[lim(i + 1, NX), j, k].norm() - rot[lim(i - 1, NX), j, k].norm(), rot[i, lim(j + 1, NY), k].norm() - rot[i, lim(j - 1, NY), k].norm(), rot[i, j, lim(k + 1, NZ)].norm() - rot[i, j, lim(k - 1, NZ)].norm()])
        n = g / (g.norm() + 1e-5); vel[i, j, k] += dt * eps * n.cross(rot[i, j, k]) / H * 0.1
@ti.kernel
def diverge():
    for i, j, k in vel:
        vy0 = vel[i, j - 1, k][1] if j > 0 else (0.0 if solo[None] == 1 else vel[i, j, k][1])
        d = 0.5 * (vel[lim(i + 1, NX), j, k][0] - vel[lim(i - 1, NX), j, k][0] + vel[i, lim(j + 1, NY), k][1] - vy0 + vel[i, j, lim(k + 1, NZ)][2] - vel[i, j, lim(k - 1, NZ)][2]) / H
        div[i, j, k] = (d - div[i, j, k]) * H * H
@ti.kernel
def pressao(cor: ti.i32, w: ti.f32):                          # Gauss-Seidel vermelho/preto com sobre-relaxação
    for i, j, k in pr:
        if (i + j + k) % 2 == cor:
            s = 0.0
            if i > 0: s += pr[i - 1, j, k]
            if i < NX - 1: s += pr[i + 1, j, k]
            if k > 0: s += pr[i, j, k - 1]
            if k < NZ - 1: s += pr[i, j, k + 1]
            if j < NY - 1: s += pr[i, j + 1, k]
            if j > 0: s += pr[i, j - 1, k]
            elif solo[None] == 1: s += pr[i, j, k]
            pr[i, j, k] += w * ((s - div[i, j, k]) / 6 - pr[i, j, k])
@ti.kernel
def projeta():
    for i, j, k in vel:
        px0 = pr[i - 1, j, k] if i > 0 else 0.0; px1 = pr[i + 1, j, k] if i < NX - 1 else 0.0; pz0 = pr[i, j, k - 1] if k > 0 else 0.0; pz1 = pr[i, j, k + 1] if k < NZ - 1 else 0.0
        py1 = pr[i, j + 1, k] if j < NY - 1 else 0.0; py0 = pr[i, j - 1, k] if j > 0 else (pr[i, j, k] if solo[None] == 1 else 0.0)
        vel[i, j, k] -= 0.5 / H * ti.Vector([px1 - px0, py1 - py0, pz1 - pz0])
        if j == 0 and solo[None] == 1: vel[i, j, k][1] = ti.max(0.0, vel[i, j, k][1])

def passo(dt, t, c):
    advecta_vel(dt); copia_vel(math.exp(-dt * c.get('arrasto', 0.3)))
    advecta(dens, dt, math.exp(-dt * c.get('some', 0.05))); advecta(temp, dt, 1.0)
    if c.get('queima', 0) > 0: advecta(fuel, dt, 1.0)
    forcas(dt, c.get('empuxo', 0), c.get('peso', 0), c.get('queima', 0), c.get('calor', 0), c.get('fuligem', 0), c.get('expansao', 0), c.get('frio', 0), c.get('turb', 0), t)
    rotacional(); vorticidade(dt, c.get('vort', 0)); diverge()
    for _ in range(c.get('iter', 26)): pressao(0, 1.75); pressao(1, 1.75)
    projeta()
    for q in (R1, R2): leva(q, dt); poe_v(q)

# ------------------------------------------------------------------------------------------------ fontes
@ti.kernel
def fonte_bola(cx: ti.f32, cy: ti.f32, cz: ti.f32, R: ti.f32, v: ti.f32, sobe: ti.f32, comb: ti.f32, cal: ti.f32, fum: ti.f32, semente: ti.f32, jatos: ti.f32):
    for i, j, k in dens:
        p = ti.Vector([i, j, k], ti.f32) * H - ti.Vector([cx, cy, cz]); L = p.norm(); n = p / (L + 1e-5); esp = fbm(n * 2.6 + semente); r = R * (1 + jatos * esp + 0.35 * fbm(p * 22 + semente)); m = ti.max(0.0, ti.min(1.0, (r - L) / (R * 0.22)))
        if m > 0:
            nn = 0.55 + 0.75 * (fbm(p * 30 + semente * 3) + 0.4); fuel[i, j, k] = ti.max(fuel[i, j, k], comb * m * nn); temp[i, j, k] = ti.max(temp[i, j, k], cal * m); dens[i, j, k] = ti.max(dens[i, j, k], fum * m * nn)
            vel[i, j, k] += m * (n * v * (1 + 1.6 * jatos * esp) * (0.35 + L / R) + ti.Vector([0.0, sobe, 0.0]))
@ti.kernel
def fonte_cone(cy: ti.f32, R: ti.f32, v: ti.f32, abre: ti.f32, fum: ti.f32, cal: ti.f32, semente: ti.f32):   # terra lançada em dedos para cima
    for i, j, k in dens:
        p = ti.Vector([i, j, k], ti.f32) * H - ti.Vector([0.5, cy, 0.5]); r = ti.sqrt(p[0] ** 2 + p[2] ** 2); a = ti.atan2(p[2], p[0]); m = ti.max(0.0, ti.min(1.0, (R - r) / (R * 0.3))) * (1.0 if p[1] < 0.03 else 0.0)
        if m > 0:
            d = ti.Vector([ti.cos(a), 0.0, ti.sin(a)]); e = ti.max(0.0, 0.6 + 1.7 * fbm(ti.Vector([d[0] * 5.2 + r * 24, semente, d[2] * 5.2]))); vel[i, j, k] = (ti.Vector([0.0, v, 0.0]) + d * abre * v * r / R) * e
            dens[i, j, k] = ti.max(dens[i, j, k], fum * m * e); temp[i, j, k] = ti.max(temp[i, j, k], cal * m * e)
@ti.kernel
def fonte_chama(R: ti.f32, t: ti.f32):
    for i, j, k in ti.ndrange(NX, 7, NZ):
        p = ti.Vector([i, j, k], ti.f32) * H - ti.Vector([0.5, 0.0, 0.5]); r = ti.sqrt(p[0] ** 2 + p[2] ** 2); m = ti.max(0.0, ti.min(1.0, (R * (1 + 0.4 * fbm(ti.Vector([p[0] * 9, t * 2.2, p[2] * 9]))) - r) / 0.03))
        e = ti.max(0.0, 0.35 + 1.4 * fbm(ti.Vector([p[0] * 15, t * 4.0, p[2] * 15]))); fuel[i, j, k] = ti.max(fuel[i, j, k], m * e * 0.9); temp[i, j, k] = ti.max(temp[i, j, k], m * 0.6)

# ------------------------------------------------------------------------------------------------ água: partículas balísticas com arrasto por tamanho
NP = 2600000
wp = ti.Vector.field(3, ti.f32, shape=NP); wv = ti.Vector.field(3, ti.f32, shape=NP); wt = ti.Vector.field(3, ti.f32, shape=NP)  # wt: massa, arrasto, instante de saída
NJ = 210
jd = ti.Vector.field(4, ti.f32, shape=NJ)   # direção do jato + velocidade
jw = ti.Vector.field(3, ti.f32, shape=NJ)   # largura, atraso, peso
def jatos(sem, vmaxi, baixo, alto, larg):
    r = np.random.default_rng(sem); a = r.random(NJ) * 2 * np.pi; u = r.random(NJ); el = np.radians(baixo + (alto - baixo) * u ** 0.75); v = vmaxi * (0.5 + 0.5 * r.random(NJ) ** 1.2) * (0.62 + 0.38 * np.sin(el) ** 2)
    jd.from_numpy(np.stack([np.cos(a) * np.cos(el), np.sin(el), np.sin(a) * np.cos(el), v], 1).astype(np.float32)); jw.from_numpy(np.stack([larg * (0.45 + 1.1 * r.random(NJ)), r.random(NJ) ** 2 * 0.12, 0.4 + r.random(NJ)], 1).astype(np.float32))
@ti.kernel
def agua_ini(anel: ti.f32, nevoa: ti.f32, arr: ti.f32):
    for n in range(NP):
        g = ti.Vector([ti.randn(), ti.randn(), ti.randn()]); mist = 1.0 if ti.random() < nevoa else 0.0
        if ti.random() < anel:   # rolo de espuma rente ao chão
            a = ti.random() * 6.28318; d = ti.Vector([ti.cos(a), 0.0, ti.sin(a)]); e = 0.75 + 0.8 * fbm(d * 4.0 + 5.0); v = (0.3 + 0.55 * ti.random() ** 0.5) * e
            wp[n] = ti.Vector([0.5, 0.012, 0.5]) + d * (0.03 + 0.05 * ti.random()); wv[n] = d * v + ti.Vector([0.0, 0.34 * ti.random() ** 2 * e, 0.0]); wt[n] = ti.Vector([0.8, 1.6 + 1.6 * ti.random(), ti.random() * 0.1])
        else:                    # jato: a velocidade varia ao longo dele, então estica em ponta
            j = ti.cast(ti.random() * NJ, ti.i32) % NJ; D = jd[j]; W = jw[j]; f = ti.random() ** 0.8; d = ti.Vector([D[0], D[1], D[2]]); v = D[3] * (0.12 + 0.88 * f)
            lar = W[0] * (1.12 - f) ** 0.75 * (1 + 1.4 * mist); nos = 0.75 + 0.9 * fbm(ti.Vector([f * 9, j * 3.7, 0.0])); wp[n] = ti.Vector([0.5 + d[0] * 0.035, 0.012, 0.5 + d[2] * 0.035]) + g * 0.006
            wv[n] = (d + g * lar * nos) * v; wt[n] = ti.Vector([W[2] * (1 - 0.7 * mist) * nos, arr * (0.55 + 0.5 * ti.random()) * (1 + 5.0 * mist * ti.random()), W[1] + (1 - f) ** 2 * 0.16])
@ti.kernel
def agua_passo(dt: ti.f32, t: ti.f32, turb: ti.f32):
    for n in range(NP):
        if t >= wt[n][2]:
            p = wp[n]; v = wv[n]; tb = ti.Vector([fbm(p * 11 + t * 0.6), fbm(p * 11 + 21.0), fbm(p * 11 + 43.0 - t * 0.6)])
            v += dt * (ti.Vector([0.0, -0.95, 0.0]) - v * wt[n][1] * (0.6 + 0.7 * v.norm()) + tb * turb * (0.3 + 0.3 * wt[n][1])); wv[n] = v; wp[n] = p + v * dt
            if wp[n][1] < 0.004: wp[n][1] = 0.004; wv[n] = v * ti.Vector([0.4, 0.0, 0.4])
@ti.kernel
def agua_grade(t: ti.f32, esmaece: ti.f32):
    for I in ti.grouped(dens): dens[I] = 0; temp[I] = 0
    for n in range(NP):
        p = wp[n] / H; b = ti.cast(ti.floor(p), ti.i32)
        if t >= wt[n][2] and b[0] >= 0 and b[1] >= 0 and b[2] >= 0 and b[0] < NX - 1 and b[1] < NY - 1 and b[2] < NZ - 1:
            f = p - b; m = wt[n][0] * esmaece * 0.055
            for a in range(2):
                for c in range(2):
                    for d in range(2): dens[b[0] + a, b[1] + c, b[2] + d] += m * (f[0] if a else 1 - f[0]) * (f[1] if c else 1 - f[1]) * (f[2] if d else 1 - f[2])
@ti.kernel
def borda_suave():
    for i, j, k in dens:
        e = ti.min(ti.min(i, NX - 1 - i), ti.min(ti.min(k, NZ - 1 - k), NY - 1 - j)); dens[i, j, k] *= ti.min(1.0, e / 12.0)

# ------------------------------------------------------------------------------------------------ luz e ray marching
@ti.kernel
def sombra(dst: ti.template(), lx: ti.f32, ly: ti.f32, lz: ti.f32, sig: ti.f32):
    L = ti.Vector([lx, ly, lz]).normalized()
    for i, j, k in dst:
        s = 0.0
        if dens[i, j, k] > 1e-3:
            p = ti.Vector([i, j, k], ti.f32); st = 1.2; q = p + L * 1.5
            for _ in range(46):
                if q[0] < 0 or q[1] < 0 or q[2] < 0 or q[0] >= NX or q[1] >= NY or q[2] >= NZ: break
                s += am(dens, q) * st; q += L * st; st *= 1.045
        d = s * sig * H; dst[i, j, k] = 0.72 * ti.exp(-d) + 0.28 * ti.exp(-d * 0.22)     # 2 oitavas: imita a luz espalhada várias vezes
@ti.kernel
def emite():
    for I in ti.grouped(temp): T = ti.max(0.0, temp[I] - 0.22); brilho[I] = ti.min(3.0, T * T * 1.15)
@ti.kernel
def borra(a: ti.template(), b: ti.template()):
    for i, j, k in b: b[i, j, k] = (a[lim(i - 2, NX), j, k] + a[lim(i + 2, NX), j, k] + a[i, lim(j - 2, NY), k] + a[i, lim(j + 2, NY), k] + a[i, j, lim(k - 2, NZ)] + a[i, j, lim(k + 2, NZ)] + 2 * a[i, j, k]) / 8
@ti.kernel
def render(n: ti.i32, w: ti.f32, cy: ti.f32, sig: ti.f32, alt: ti.f32, det: ti.f32, espalha: ti.f32, k1: ti.f32, fil: ti.f32, fr: ti.f32):
    # câmera ortográfica olhando para −z, um pouco de cima; janela de w×w unidades centrada na altura cy
    ce, se = ti.cos(alt), ti.sin(alt); fw = ti.Vector([0.0, -se, -ce]); up = ti.Vector([0.0, ce, -se])
    for x, y in ti.ndrange(n, n):
        o = ti.Vector([0.5, cy, 0.5]) + ti.Vector([1.0, 0.0, 0.0]) * ((x + 0.5) / n - 0.5) * w + up * ((y + 0.5) / n - 0.5) * w - fw * 0.95; Tr = 1.0; c = ti.Vector([0.0, 0.0, 0.0]); st = H * 0.7; s = ti.random() * st
        while s < 1.9 and Tr > 0.006:
            q = (o + fw * s) / H; s += st
            if q[0] > 1 and q[1] > 0 and q[2] > 1 and q[0] < NX - 2 and q[1] < NY - 2 and q[2] < NZ - 2:
                d = am(dens, q); T = am(brilho, q)
                if d > 0.004 or T > 0.01:
                    cr = 1.0
                    if det > 0 or fil > 0:
                        ra = am(R1, q); rb = am(R2, q); ra += 0.012 * ti.Vector([ruido(ra * 40), ruido(ra * 40 + 9.0), ruido(ra * 40 + 17.0)]); rb += 0.012 * ti.Vector([ruido(rb * 40), ruido(rb * 40 + 9.0), ruido(rb * 40 + 17.0)])
                        ca = ti.min(celulas(ra * fr), 0.35 + 0.8 * celulas(ra * fr * 2.3)); cb = ti.min(celulas(rb * fr), 0.35 + 0.8 * celulas(rb * fr * 2.3)); cel = ca * k1 + cb * (1 - k1)
                        fb = fbm(ra * fr * 1.6) * k1 + fbm(rb * fr * 1.6) * (1 - k1); d = ti.max(0.0, d * (1 + det * (0.9 * (cel - 0.32) + fb)) - det * 0.015)
                        if fil > 0: u = ti.max(0.0, 1 - cel * 3.6); hot = ti.min(1.0, T * 0.55); cr = (1 - fil) + fil * (0.05 + 0.17 * hot * hot + 3.6 * u ** 2.2 * (0.55 + fb)); cr = ti.max(cr, 0.03)
                    a = 1 - ti.exp(-d * sig * st); e = T * cr; ae = 1 - ti.exp(-(d * sig * 0.9 + T * 5) * st)
                    c[0] += Tr * a * am(luzR, q); c[1] += Tr * a * am(luzL, q); c[2] += Tr * (ae * e + a * espalha * am(a2, q)); Tr *= 1 - a
        img[x, y] = ti.Vector([c[0], c[1], c[2], 1 - Tr])

def janela(c, x): w0, w1, e = c.get('zoom', (0.45, 1.15, 0.6)); return w0 + (w1 - w0) * x ** e
def quadro(c, x, k1, Q):
    sg = c['sig'] * c.get('sombra', 1.0); sombra(luzR, 0.72, 0.62, 0.42, sg); sombra(luzL, -0.72, 0.62, 0.42, sg); emite(); borra(brilho, a1)
    for _ in range(4): borra(a1, a2); borra(a2, a1)
    borra(a1, a2); w = janela(c, x); cy = w * 0.47 if c['solo'] else c.get('cy', 0.62); n = Q * SS
    render(n, w, cy, c['sig'], c.get('alt', 0.16), c.get('det', 0.0), c.get('espalha', 0.6), k1, c.get('fil', 0.0), c.get('freq', 15.0))
    r = img.to_numpy()[:n, :n].transpose(1, 0, 2)[::-1]; r = r.reshape(Q, SS, Q, SS, 4).mean((1, 3)); a = np.maximum(r[..., 3:4], 1e-3); r[..., 0:2] = np.where(r[..., 3:4] > 0.004, r[..., 0:2] / a, 0)
    b = np.minimum(1, np.minimum(np.arange(Q), np.arange(Q)[::-1]) / 10.0); e = b[:, None] * b[None]
    if c['solo']: e = np.minimum(1, np.arange(Q) / 10.0)[:, None] * b[None]
    topo = np.arange(Q)[:, None] / Q; topo = np.clip((topo + 0.05 * np.sin(np.arange(Q) * 0.09)[None] + 0.03 * np.sin(np.arange(Q) * 0.23 + 1)[None] - 0.02) / 0.2, 0, 1); e = e * topo * topo * (3 - 2 * topo) if c['solo'] and not c.get('part') else e
    r[..., 3] *= e; r[..., 2] *= e; r[..., 2] = np.sqrt(np.clip(r[..., 2] / 2.6, 0, 1)); return np.clip(r, 0, 1).astype(np.float32)   # emissão gravada em raiz (mais precisão no escuro)

EFEITOS = {
    # bola de fogo em coluna, com filamentos incandescentes entre crostas de fuligem: bombas, mísseis, tanques de combustível
    'bola': dict(T=2.7, exp=1.6, solo=1, Q=384, zoom=(0.42, 1.3, 0.6), sig=62, det=1.3, fil=0.97, freq=27, espalha=0.13, empuxo=0.75, peso=0.12, queima=2.0, calor=2.2, fuligem=2.1, expansao=1.6, frio=1.25, turb=2.8, vort=1.0, arrasto=0.75, some=0.1,
                 ini=lambda s: (fonte_bola(0.5, 0.09, 0.5, 0.085, 1.5, 0.45, 1.6, 1.7, 0.05, 1.7, 0.55), fonte_bola(0.44, 0.15, 0.54, 0.045, 1.2, 0.7, 1.5, 1.6, 0.05, 5.2, 0.6), fonte_bola(0.57, 0.08, 0.47, 0.04, 1.3, 0.6, 1.4, 1.6, 0.05, 9.1, 0.6)),
                 fonte=lambda t: t < 0.32 and fonte_bola(0.5 + 0.03 * math.sin(t * 40), 0.06, 0.5 + 0.03 * math.cos(t * 31), 0.05, 0.25, 0.25, 1.1, 1.3, 0.3, 3 + t * 9, 0.6)),
    # estouro no ar: mísseis na fachada, explosões secundárias
    'ar': dict(T=2.0, exp=1.6, solo=0, Q=320, zoom=(0.36, 1.05, 0.55), cy=0.63, sig=62, det=1.3, fil=0.95, freq=27, espalha=0.13, empuxo=1.1, peso=0.05, queima=2.8, calor=2.2, fuligem=1.7, expansao=1.6, frio=2.2, turb=2.4, vort=1.1, arrasto=0.8, some=0.25,
               ini=lambda s: (fonte_bola(0.5, 0.58, 0.5, 0.085, 1.9, 0.0, 1.6, 1.7, 0.05, 3.3, 0.45), fonte_bola(0.56, 0.63, 0.45, 0.045, 1.6, 0.2, 1.5, 1.6, 0.05, 8.8, 0.5), fonte_bola(0.44, 0.55, 0.55, 0.04, 1.6, 0.0, 1.5, 1.6, 0.05, 6.1, 0.5))),
    # terra e concreto pulverizado em franjas radiais
    'terra': dict(T=2.5, exp=1.45, solo=1, Q=320, zoom=(0.4, 1.25, 0.55), sig=62, sombra=0.75, part=(11, 1.45, 14, 84, 0.085, 0.2, 0.5, 1.5), turb=1.5),
    # rolo de fumaça/poeira: a peça de montar nuvens (desabamento, rastro, onda de poeira)
    'fumaca': dict(T=3.0, exp=1.35, solo=0, Q=256, zoom=(0.5, 1.0, 0.6), cy=0.62, sig=44, det=1.1, freq=13, alt=0.1, empuxo=0.35, peso=0.0, frio=0.7, turb=2.0, vort=1.1, arrasto=0.9, some=0.36, sombra=1.0,
                   ini=lambda s: (fonte_bola(0.5, 0.58, 0.5, 0.15, 1.9, 0.0, 0.0, 0.10, 1.2, 4.4, 0.34), fonte_bola(0.42, 0.53, 0.55, 0.08, 1.1, 0.1, 0.0, 0.10, 1.1, 7.4, 0.35), fonte_bola(0.59, 0.63, 0.46, 0.08, 1.1, 0.1, 0.0, 0.10, 1.1, 2.4, 0.35))),
    # fogo contínuo (laço)
    'chama': dict(T=2.2, exp=1.0, laco=14, pre=1.6, solo=1, Q=256, zoom=(0.85, 0.85, 1.0), sig=30, det=0.7, fil=0.45, freq=14, espalha=0.3, empuxo=2.6, peso=0.0, queima=2.2, calor=2.1, fuligem=0.3, expansao=0.3, frio=3.0, turb=2.2, vort=1.0, arrasto=0.4, some=1.4, fonte=lambda t: fonte_chama(0.16, t)),
    # água: jatos pontiagudos, coroa e rolo de espuma
    'agua': dict(T=2.3, exp=1.3, solo=1, Q=384, zoom=(0.4, 1.3, 0.6), sig=95, sombra=0.62, alt=0.2, part=(5, 1.72, 34, 89, 0.05, 0.16, 0.24, 0.75), turb=0.7),
}

def gera(nome, previa):
    c = EFEITOS[nome]; t0 = time.time(); zera(); repouso(R1); repouso(R2); solo[None] = c['solo']; QUAD = c['Q']; pt = c.get('part'); per = [0.0, 0.0]; N = COL * COL; laco = c.get('laco', 0); quadros = []; t = 0.0
    if pt: jatos(*pt[:5]); agua_ini(*pt[5:])
    elif 'ini' in c: c['ini'](0)
    tq = [c.get('pre', 0) + c['T'] * ((i + (0 if laco else 0.5)) / (N - 1)) ** c['exp'] for i in range(N + laco)]
    for i, alvo in enumerate(tq):
        while t < alvo - 1e-5:
            vm = 3.0 if pt else max(0.6, vmax()); dt = min(alvo - t, 0.02, 3.2 * H / vm)
            if pt: agua_passo(dt, t, c['turb'])
            else:
                if 'fonte' in c: c['fonte'](t)
                passo(dt, t, c)
            t += dt; P0 = 0.22 + 0.45 * t                      # cada coordenada de repouso é renovada em rodízio, quando a outra está com peso 1
            for a, q in enumerate((R1, R2)):
                if t - per[a] > P0 and t - per[1 - a] > P0 * 0.45: repouso(q); per[a] = t
        if pt: agua_grade(t, max(0.0, 1 - max(0, (i / N - 0.72) / 0.28) ** 1.5)); borda_suave()
        ia, ib = [math.sin(min(1.0, (t - q) / (0.22 + 0.45 * t)) * math.pi) ** 2 + 0.02 for q in per]; quadros.append(quadro(c, min(1.0, i / (N - 1)), ia / (ia + ib), QUAD))
    if laco:                        # emenda: os últimos quadros se dissolvem no começo
        for i in range(laco): k = (i + 1) / (laco + 1); quadros[i] = quadros[i] * k + quadros[N + i] * (1 - k)
        quadros = quadros[:N]
    else:                           # some de verdade no fim
        for i in range(N): k = 1 - max(0, (i / (N - 1) - 0.66) / 0.34) ** 1.4; quadros[i][..., 3] *= k; quadros[i][..., 2] *= k
    if not laco:                    # volume rarefeito guarda o grão do ray marching: alisa aos poucos
        from PIL import ImageFilter
        for i in range(N // 3, N):
            R = 1.9 * (i / N - 0.33) / 0.67; m = np.clip(1.25 - quadros[i][..., 3] * 1.1, 0, 1)
            for ch in (0, 1, 3): b = np.asarray(Image.fromarray((quadros[i][..., ch] * 255 + 0.5).astype(np.uint8)).filter(ImageFilter.GaussianBlur(R)), np.float32) / 255; quadros[i][..., ch] = quadros[i][..., ch] * (1 - m) + b * m
    at = np.zeros((QUAD * COL, QUAD * COL, 4), np.float32)
    for i, q in enumerate(quadros): y, x = i // COL * QUAD, i % COL * QUAD; at[y:y + QUAD, x:x + QUAD] = q
    # estica a cor para fora da silhueta (sem borda escura no filtro/mipmap)
    for ch in (0, 1):
        im = at[..., ch]; al = at[..., 3]; bl = np.asarray(Image.fromarray((im * al * 255).astype(np.uint8)).resize((256, 256), Image.BOX).resize((QUAD * COL, QUAD * COL), Image.BILINEAR), np.float32); ba = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).resize((256, 256), Image.BOX).resize((QUAD * COL, QUAD * COL), Image.BILINEAR), np.float32)
        k = np.clip(al * 12, 0, 1); at[..., ch] = im * k + np.where(ba > 0.5, bl / np.maximum(ba, 0.5), 0.6) * (1 - k)
    os.makedirs(SAIDA, exist_ok=True); kb = 0
    for i, s in enumerate('rgba'):
        if s == 'b' and at[..., 2].max() < 0.03: continue
        f = os.path.join(SAIDA, f'{nome}-{s}.webp'); Image.fromarray((np.clip(at[..., i], 0, 1) * 255 + 0.5).astype(np.uint8)).save(f, quality=82 if s == 'a' else 74, method=6); kb += os.path.getsize(f) // 1024
    if previa:
        E = (at[..., 2:3] ** 2) * 2.6; cor = np.array([[0.62, 0.7, 0.8]]) if nome == 'agua' else np.array([[0.5, 0.43, 0.34]]) if nome == 'terra' else np.array([[0.13, 0.12, 0.115]]) if nome != 'fumaca' else np.array([[0.55, 0.53, 0.5]])
        rgb = cor * (at[..., 0:1] * 2.0 * np.array([[1, 0.93, 0.8]]) + 0.35 * np.array([[0.6, 0.75, 1]])) * at[..., 3:4] + E * np.array([[5.0, 1.5, 0.22]]) + np.array([[0.05, 0.07, 0.1]]) * (1 - at[..., 3:4]); rgb = 1 - np.exp(-rgb * 1.1)
        d = os.path.join(AQUI, 'previa'); os.makedirs(d, exist_ok=True); sel = [0, 3, 7, 12, 18, 26, 36, 50]; Image.fromarray((np.hstack([np.vstack([rgb[k // 8 * QUAD:k // 8 * QUAD + QUAD, k % 8 * QUAD:k % 8 * QUAD + QUAD] for k in sel[j:j + 2]]) for j in range(0, 8, 2)]) ** (1 / 1.6) * 255).astype(np.uint8)).save(os.path.join(d, nome + '.jpg'), quality=88)
    print(f'{nome}: {time.time() - t0:.0f} s, {kb} KB', flush=True)
    return dict(q=QUAD, zoom=c['zoom'], solo=c['solo'], T=c['T'], exp=c['exp'], col=COL, laco=bool(laco), canais='rgba' if at[..., 2].max() >= 0.03 else 'rga')

if __name__ == '__main__':
    ar = [a for a in sys.argv[1:] if not a.startswith('--')] or list(EFEITOS); mf = os.path.join(SAIDA, 'pyro.json'); m = json.load(open(mf)) if os.path.exists(mf) else {}
    for n in ar:
        d = gera(n, '--previa' in sys.argv); m = json.load(open(mf)) if os.path.exists(mf) else {}; m[n] = d; json.dump(m, open(mf, 'w'), indent=1)
