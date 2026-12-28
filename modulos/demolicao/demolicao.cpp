// Nexo · núcleo de demolição em C++ → WebAssembly SIMD (o navegador traduz para NEON/SSE). Sem biblioteca padrão, sem alocação.
// 1) ESTRUTURA: cada prédio é um grafo de peças (pilar, laje, viga, parede, vidro). As cargas descem laje→pilar→pilar até a fundação;
//    pilar destruído transfere a carga aos vizinhos; quem passa da resistência racha e cede → colapso progressivo.
// 2) BLOCOS: o que perde ligação com o chão vira um corpo rígido composto (o prédio tomba/desce inteiro), e se esmaga no contato.
// 3) ENTULHO: cada peça esmagada vira pedaços com física própria (caixa × caixa por cantos, atrito, sono) que se empilham.
// As matrizes das peças e do entulho são escritas direto nos buffers que a GPU recebe (o JS não copia nada).
// Compilar: node modulos/demolicao/compilar.mjs
#include <wasm_simd128.h>
#define EXP(n) extern "C" __attribute__((export_name(#n)))
typedef unsigned char u8; typedef unsigned short u16; typedef int i32; typedef unsigned u32;
extern "C" void *memset(void *d, int c, unsigned long n) { u8 *p = (u8 *)d; while (n--) *p++ = (u8)c; return d; }
extern "C" void *memcpy(void *d, const void *s, unsigned long n) { u8 *p = (u8 *)d; const u8 *q = (const u8 *)s; while (n--) *p++ = *q++; return d; }
static inline float sq(float x) { return __builtin_sqrtf(x); } static inline float ab(float x) { return __builtin_fabsf(x); }
static inline float mn(float a, float b) { return a < b ? a : b; } static inline float mx(float a, float b) { return a > b ? a : b; }
static u32 sem = 12345; static inline float rnd() { sem ^= sem << 13; sem ^= sem >> 17; sem ^= sem << 5; return (sem & 0xffffff) * (1.f / 16777216.f); } static inline float rn() { return rnd() * 2 - 1; }

struct V { float x, y, z; };
static inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; } static inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; } static inline V operator*(V a, float k) { return {a.x * k, a.y * k, a.z * k}; }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; } static inline V cruz(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; } static inline float len(V a) { return sq(dot(a, a)); }
struct Q { float x, y, z, w; }; struct M3 { V a, b, c; };  // colunas
static inline M3 mat(Q q) { float x = q.x, y = q.y, z = q.z, w = q.w; return {{1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)}, {2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)}, {2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)}}; }
static inline V mul(const M3 &m, V v) { return m.a * v.x + m.b * v.y + m.c * v.z; } static inline V tmul(const M3 &m, V v) { return {dot(m.a, v), dot(m.b, v), dot(m.c, v)}; }
static inline void gira(Q &q, V w, float dt) { V h = w * (dt * 0.5f); Q r = {q.x + h.x * q.w + h.y * q.z - h.z * q.y, q.y + h.y * q.w + h.z * q.x - h.x * q.z, q.z + h.z * q.w + h.x * q.y - h.y * q.x, q.w - h.x * q.x - h.y * q.y - h.z * q.z}; float k = 1.f / sq(r.x * r.x + r.y * r.y + r.z * r.z + r.w * r.w); q = {r.x * k, r.y * k, r.z * k, r.w * k}; }

enum { PILAR, LAJE, VIGA, PAREDE, VIDRO, INTERNA, TIPOS };
enum { ESTATICA, NO_BLOCO, MORTA };
const int MP = 26000, MV = MP * 16, MB = 64, MG = 48, MD = 3072, ME = 512, HN = 1 << 15, CN = 1 << 13;
struct Peca { V c, h; float hp, hp0, m, carga; i32 pred; short andar, ix, iz; u8 tipo, est, mater, dano; i32 g; u32 marca; u8 grade; };
struct Predio { i32 p0, n, andares, nx, nz, ativo; float x, z, bx, bz, fh; i32 pil0; float tempo, dir[2], geme; i32 vivas, mudou, fx; };
struct Bloco { i32 vivo, n, pred; V p, v, w, cm; Q q; float m, I, t, r; V ih; i32 toque; };
struct Corpo { V p, v, w, h; Q q; float im, ii, r, sono, vida; u8 mater, tipo, vivo, quebra; };
struct Evento { float tipo, x, y, z, f, a, b, c; };          // 1 poeira/impacto · 2 vidro · 3 quebra de peça · 4 gemido · 5 começo do colapso · 6 bloco no chão · 7 jato de poeira (andar esmagado)

static Peca P[MP]; static i32 nP; static i32 viz0[MP + 1], viz1[MP + 1]; static i32 viz[MV]; static i32 nV;
static Predio B[MB]; static i32 nB; static Bloco G[MG]; static Corpo D[MD]; static i32 nD, maxD = 1400, cursor; static Evento E[ME]; static i32 nE;
alignas(16) static float MPeca[MP * 16]; alignas(16) static float MCorpo[MD * 16]; alignas(16) static float CCorpo[MD * 4];
static i32 pilarDe[MP]; static i32 nPil; static i32 fila[MP]; static u32 marca = 1; static i32 sujo[MB]; static float chaoY = 0;
static i32 est[8];
static float lagoR[4] = {1e9f, 1e9f, 1e9f, 1e9f}, lagoN = -0.6f, lagoF = -6;   // retângulo de água, nível e fundo
const int AN = 160; alignas(16) static float AD[AN * AN], AM[AN * AN]; static i32 an = 96, temFundo = 0;   // profundidade da água (m, <= 0 = terra) e quanto a onda anda ali (0 a 1)
static inline float fundoEm(float x, float z) { i32 i = (i32)((x - lagoR[0]) / (lagoR[1] - lagoR[0]) * (an - 1) + 0.5f), j = (i32)((z - lagoR[2]) / (lagoR[3] - lagoR[2]) * (an - 1) + 0.5f); return AD[(j < 0 ? 0 : j >= an ? an - 1 : j) * an + (i < 0 ? 0 : i >= an ? an - 1 : i)]; }
static inline bool noLago(float x, float z) { return x > lagoR[0] && x < lagoR[1] && z > lagoR[2] && z < lagoR[3] && (!temFundo || fundoEm(x, z) > 0.05f); } static inline float chao(float x, float z) { return noLago(x, z) ? (temFundo ? lagoN - fundoEm(x, z) : lagoF) : chaoY; }
// grade de peças estáticas (tabela de espalhamento por célula de 3 m)
#ifndef RESIST
#define RESIST 6.0e6f
#endif
const float CEL = 3.f; static i32 cab[HN]; struct No { i32 p, prox; }; static No nos[MP * 5]; static i32 nNo, noLivre = -1, cur;
static inline u32 chave(i32 x, i32 y, i32 z) { return ((u32)(x * 73856093) ^ (u32)(y * 19349663) ^ (u32)(z * 83492791)) & (HN - 1); }
static inline i32 cel(float v) { return (i32)__builtin_floorf(v / CEL); }

static void ev(float t, V p, float f, float a = 0, float b = 0, float c = 0) { if (nE < ME) E[nE++] = {t, p.x, p.y, p.z, f, a, b, c}; }
static inline void escreve(float *m, const M3 &r, V p, V h) {   // matriz 4×4 coluna a coluna, com SIMD
  wasm_v128_store(m, wasm_f32x4_mul(wasm_f32x4_make(r.a.x, r.a.y, r.a.z, 0), wasm_f32x4_splat(h.x * 2))); wasm_v128_store(m + 4, wasm_f32x4_mul(wasm_f32x4_make(r.b.x, r.b.y, r.b.z, 0), wasm_f32x4_splat(h.y * 2)));
  wasm_v128_store(m + 8, wasm_f32x4_mul(wasm_f32x4_make(r.c.x, r.c.y, r.c.z, 0), wasm_f32x4_splat(h.z * 2))); wasm_v128_store(m + 12, wasm_f32x4_make(p.x, p.y, p.z, 1)); }
static const M3 ID = {{1, 0, 0}, {0, 1, 0}, {0, 0, 1}};
static void some(i32 i) { memset(MPeca + i * 16, 0, 64); }

EXP(zera) void zera(i32 md) { nP = cur = nV = nB = nD = nE = nPil = nNo = cursor = 0; maxD = md < MD ? md : MD; for (i32 i = 0; i < MG; i++) G[i].vivo = 0; for (i32 i = 0; i < HN; i++) cab[i] = -1; noLivre = -1; memset(D, 0, sizeof(D)); memset(MCorpo, 0, sizeof(MCorpo)); }
EXP(lago) void lago(float x0, float x1, float z0, float z1, float n, float f) { lagoR[0] = x0; lagoR[1] = x1; lagoR[2] = z0; lagoR[3] = z1; lagoN = n; lagoF = f; }
EXP(p_pecas) float *p_pecas() { return MPeca; } EXP(p_corpos) float *p_corpos() { return MCorpo; } EXP(p_cores) float *p_cores() { return CCorpo; } EXP(p_eventos) Evento *p_eventos() { return E; } EXP(p_sujo) i32 *p_sujo() { return sujo; } EXP(p_est) i32 *p_est() { return est; }
EXP(n_eventos) i32 n_eventos() { i32 n = nE; nE = 0; return n; } EXP(n_corpos) i32 n_corpos() { return nD; } EXP(semente) void semente(u32 s) { sem = s | 1; }
EXP(predio) i32 predio(float x, float z, float bx, float bz, float fh, i32 nx, i32 nz, i32 andares) { Predio &b = B[nB]; b = {cur, 0, andares, nx, nz, 0, x, z, bx, bz, fh, nPil, 0, {0, 0}, 0, 0, 0, 0}; i32 n = (nx + 1) * (nz + 1) * andares; for (i32 i = 0; i < n; i++) pilarDe[nPil + i] = -1; nPil += n; return nB++; }
static inline i32 &pilar(Predio &b, i32 f, i32 i, i32 k) { return pilarDe[b.pil0 + (f * (b.nz + 1) + k) * (b.nx + 1) + i]; }
static inline i32 novoNo() { if (noLivre >= 0) { i32 n = noLivre; noLivre = nos[n].prox; return n; } return nNo < MP * 5 ? nNo++ : -1; }
EXP(peca) i32 peca(i32 pr, i32 tipo, i32 mater, i32 andar, i32 ix, i32 iz, float cx, float cy, float cz, float hx, float hy, float hz, float hp, float dens) {
  if (cur >= MP) return -1; i32 id = cur++; if (cur > nP) nP = cur; Peca &p = P[id]; p = {{cx, cy, cz}, {hx, hy, hz}, hp, hp, 8 * hx * hy * hz * dens, 0, pr, (short)andar, (short)ix, (short)iz, (u8)tipo, ESTATICA, (u8)mater, 0, -1, 0, 1}; escreve(MPeca + id * 16, ID, p.c, p.h);
  if (tipo == PILAR) pilar(B[pr], andar, ix, iz) = id; B[pr].n++; B[pr].vivas++; if (id + 1 - B[pr].p0 > B[pr].fx) B[pr].fx = id + 1 - B[pr].p0;
  for (i32 x = cel(cx - hx); x <= cel(cx + hx); x++) for (i32 y = cel(cy - hy); y <= cel(cy + hy); y++) for (i32 z = cel(cz - hz); z <= cel(cz + hz); z++) { i32 k = (i32)chave(x, y, z), n = novoNo(); if (n >= 0) { nos[n] = {id, cab[k]}; cab[k] = n; } }
  return id; }
// CIDADE INFINITA: cada vaga guarda um prédio; trocar = apagar o antigo da grade e montar outro no mesmo lugar da memória
const int PILV = 640;
EXP(vaga) void vaga(i32 v, i32 cap, float x, float z, float bx, float bz, float fh, i32 nx, i32 nz, i32 andares) { i32 p0 = v * cap; for (i32 i = p0; i < p0 + cap && i < MP; i++) { Peca &p = P[i]; if (p.grade) { for (i32 a = cel(p.c.x - p.h.x); a <= cel(p.c.x + p.h.x); a++) for (i32 b = cel(p.c.y - p.h.y); b <= cel(p.c.y + p.h.y); b++) for (i32 c = cel(p.c.z - p.h.z); c <= cel(p.c.z + p.h.z); c++) { i32 *q = &cab[chave(a, b, c)]; while (*q >= 0) { i32 n = *q; if (nos[n].p == i) { *q = nos[n].prox; nos[n].prox = noLivre; noLivre = n; } else q = &nos[n].prox; } } } p.grade = 0; p.est = MORTA; p.g = -1; some(i); }
  for (i32 g = 0; g < MG; g++) if (G[g].vivo && G[g].pred == v) G[g].vivo = 0; if (v >= nB) nB = v + 1; B[v] = {p0, 0, andares, nx, nz, 0, x, z, bx, bz, fh, v * PILV, 0, {0, 0}, 0, 0, 0, 0}; for (i32 i = 0; i < PILV; i++) pilarDe[v * PILV + i] = -1; cur = p0; sujo[v] = 0; }
EXP(vai) void vai(i32 i) { cur = i; }
template <class T> static inline void perto(V c, V h, T f) { marca++; for (i32 x = cel(c.x - h.x); x <= cel(c.x + h.x); x++) for (i32 y = cel(c.y - h.y); y <= cel(c.y + h.y); y++) for (i32 z = cel(c.z - h.z); z <= cel(c.z + h.z); z++) for (i32 n = cab[chave(x, y, z)]; n >= 0; n = nos[n].prox) { i32 i = nos[n].p; if (P[i].marca == marca) continue; P[i].marca = marca; if (!f(i)) return; } }
static void ligaFaixa(i32 a, i32 b, i32 ini, i32 lim) { i32 n = ini; for (i32 i = a; i < b; i++) { viz0[i] = viz1[i] = n; Peca &q = P[i]; if (!q.grade) continue; V h = q.h + V{0.06f, 0.06f, 0.06f}; perto(q.c, h, [&](i32 j) { Peca &c = P[j]; if (j != i && c.pred == q.pred && ab(q.c.x - c.c.x) <= h.x + c.h.x && ab(q.c.y - c.c.y) <= h.y + c.h.y && ab(q.c.z - c.c.z) <= h.z + c.h.z && n < lim) viz[n++] = j; return true; }); viz1[i] = n; } nV = n; }
EXP(liga) i32 liga() { ligaFaixa(0, nP, 0, MV); return nV; }
EXP(liga_vaga) void liga_vaga(i32 v, i32 cap) { ligaFaixa(v * cap, v * cap + cap, v * cap * 16, (v * cap + cap) * 16); }

// ------------------------------------------------------------------------------------------------ entulho
static i32 novoCorpo(V p, Q q, V h, V v, V w, u8 mater, u8 tipo) {
  i32 i; if (nD < maxD) i = nD++; else { i = -1; float pior = -1; for (i32 t = 0; t < 24; t++) { cursor = (cursor + 1) % maxD; Corpo &c = D[cursor]; if (!c.vivo) { i = cursor; break; } float n = (c.sono > 0.4f ? 3.f : 0.f) + 1.f / (c.r + 0.2f) + c.vida * 0.02f; if (n > pior) { pior = n; i = cursor; } } }
  Corpo &c = D[i]; float d = tipo == VIDRO ? 2500 : 2200, m = 8 * h.x * h.y * h.z * d; c.p = p; c.q = q; c.h = h; c.v = v; c.w = w; c.im = 1 / mx(m, 5.f); c.ii = 3.f * c.im / mx(dot(h, h) * 0.7f, 0.02f); c.r = len(h); c.sono = 0; c.vida = 0; c.mater = mater; c.tipo = tipo; c.vivo = 1; c.quebra = 0;
  float *k = CCorpo + i * 4; k[0] = mater; k[1] = rnd(); k[2] = tipo; k[3] = 1; return i; }
// parte a caixa em pedaços menores, mantendo o volume
static void estilhaca(V p, Q q, V h, V v, V w, u8 mater, u8 tipo, float alvo, V de, float forca, i32 maxN) {
  M3 r = mat(q); i32 nx = (i32)mx(1, __builtin_ceilf(h.x * 2 / alvo)), ny = (i32)mx(1, __builtin_ceilf(h.y * 2 / alvo)), nz = (i32)mx(1, __builtin_ceilf(h.z * 2 / alvo)); while (nx * ny * nz > maxN) { if (nx >= ny && nx >= nz) nx--; else if (ny >= nz) ny--; else nz--; }
  float ex[9], ey[9], ez[9]; auto cortes = [](float *e, i32 n) { if (n > 8) n = 8; for (i32 i = 0; i <= n; i++) e[i] = (i == 0 || i == n) ? (float)i / n : (i + rn() * 0.28f) / n; }; if (nx > 8) nx = 8; if (ny > 8) ny = 8; if (nz > 8) nz = 8; cortes(ex, nx); cortes(ey, ny); cortes(ez, nz);
  for (i32 i = 0; i < nx; i++) for (i32 j = 0; j < ny; j++) for (i32 k = 0; k < nz; k++) { V hh = {h.x * (ex[i + 1] - ex[i]), h.y * (ey[j + 1] - ey[j]), h.z * (ez[k + 1] - ez[k])}, l = {h.x * (ex[i + 1] + ex[i] - 1), h.y * (ey[j + 1] + ey[j] - 1), h.z * (ez[k + 1] + ez[k] - 1)}, o = mul(r, l), pp = p + o, d = pp - de; float L = len(d) + 0.3f, f = forca / (1 + L * 0.5f); V imp = d * (f * (0.6f + rnd() * 0.8f) / L);
      novoCorpo(pp, q, hh * 0.97f, v + cruz(w, o) + imp + V{rn(), rnd(), rn()} * (0.25f + f * 0.12f), w + V{rn(), rn(), rn()} * (0.6f + f * 0.35f), mater, tipo); } }

static i32 MUD[MP]; static i32 nMud = 0; EXP(p_mudadas) i32 *p_mudadas() { return MUD; } EXP(n_mudadas) i32 n_mudadas() { i32 n = nMud; nMud = 0; return n; }   // peças que deixaram de estar em pé neste quadro
EXP(tira) void tira(i32 i) { if (i >= 0 && i < nP) P[i].est = MORTA; }   // espelho da thread principal (só para o raio da mira)
static inline void anota(i32 i) { if (nMud < MP) MUD[nMud++] = i; }
static void mata(i32 i, V v, V w, Q q, V pos, V de, float forca) {      // peça deixa de existir como estrutura e vira entulho
  Peca &p = P[i]; if (p.est == MORTA) return; Predio &b = B[p.pred]; if (p.est == ESTATICA) anota(i); p.est = MORTA; b.vivas--; b.mudou = 1; b.ativo = 1; sujo[p.pred] = 1; some(i);
  if (p.tipo == VIDRO) { ev(2, pos, p.h.x + p.h.z, forca, p.h.y, p.pred); return; }
  float alvo = p.tipo == PILAR ? 1.1f : p.tipo == LAJE ? 1.9f : p.tipo == VIGA ? 1.7f : 1.3f; i32 mxn = p.tipo == LAJE ? 6 : 4; if (nD > maxD * 11 / 20) { alvo *= 1.6f; mxn = p.tipo == LAJE ? 3 : 2; } if (nD > maxD * 4 / 5) mxn = 1; if (p.tipo == INTERNA) mxn = 2;
  estilhaca(pos, q, p.h, v, w, p.mater, p.tipo, alvo, de, forca, mxn); ev(3, pos, p.h.x + p.h.y + p.h.z, p.tipo, p.mater, forca); }

EXP(explode) i32 explode(float x, float y, float z, float R, float dano, float forca) {
  V c = {x, y, z}; i32 n = 0; V h = {R, R, R};
  marca++; static i32 alvo[4096]; i32 na = 0; for (i32 a = cel(x - R); a <= cel(x + R); a++) for (i32 b = cel(y - R); b <= cel(y + R); b++) for (i32 d = cel(z - R); d <= cel(z + R); d++) for (i32 k = cab[chave(a, b, d)]; k >= 0; k = nos[k].prox) { i32 i = nos[k].p; if (P[i].marca != marca && P[i].est == ESTATICA && na < 4096) { P[i].marca = marca; alvo[na++] = i; } }
  for (i32 k = 0; k < na; k++) { Peca &p = P[alvo[k]]; V d = {mx(0, ab(p.c.x - x) - p.h.x), mx(0, ab(p.c.y - y) - p.h.y), mx(0, ab(p.c.z - z) - p.h.z)}; float L = len(d), lim = p.tipo == VIDRO ? R : R * 0.62f; if (L > lim) continue; float q = 1 - L / lim; float dm = dano * q * (0.75f + rnd() * 0.5f); p.hp -= dm; B[p.pred].ativo = 1; B[p.pred].mudou = 1;
    if (p.hp <= 0) { mata(alvo[k], {0, 0, 0}, {0, 0, 0}, {0, 0, 0, 1}, p.c, c, forca * (0.35f + q)); n++; } }
  for (i32 i = 0; i < nD; i++) { Corpo &b = D[i]; if (!b.vivo) continue; V d = b.p - c; float L = len(d); if (L > R * 1.3f) continue; float k = forca * (1 - L / (R * 1.3f)) / (1 + b.r * 0.7f); d.y = ab(d.y) + 0.6f; b.v = b.v + d * (k / (len(d) + 0.1f)); b.w = b.w + V{rn(), rn(), rn()} * k * 0.5f; b.sono = 0; }
  for (i32 g = 0; g < MG; g++) { Bloco &b = G[g]; if (!b.vivo) continue; V d = b.p - c; float L = len(d); if (L < R + b.r) { float k = forca * 60.f * R * R * R / b.m; if (k > 2.5f) k = 2.5f; b.v = b.v + d * (k / (L + 1)); b.w = b.w + cruz(V{x, y, z} - b.p, d) * (k * 0.02f / (b.r * b.r + 1)); } }
  return n; }
// raio contra peças em pé (míssil): devolve distância ou −1
EXP(raio) float raio(float ox, float oy, float oz, float dx, float dy, float dz, float mxd) {
  float best = mxd; bool achou = false; V o = {ox, oy, oz}, d = {dx, dy, dz}; auto testa = [&](V c, V h) { float t0 = 0, t1 = best; const float *O = &o.x, *Dd = &d.x, *Cc = &c.x, *Hh = &h.x; for (int a = 0; a < 3; a++) { float iv = 1.f / (ab(Dd[a]) < 1e-6f ? 1e-6f : Dd[a]), a0 = (Cc[a] - Hh[a] - O[a]) * iv, a1 = (Cc[a] + Hh[a] - O[a]) * iv; if (a0 > a1) { float t = a0; a0 = a1; a1 = t; } t0 = mx(t0, a0); t1 = mn(t1, a1); if (t0 > t1) return; } if (t0 < best) { best = t0; achou = true; } };
  for (float t = 0; t < mxd; t += CEL * 0.9f) { V p = o + d * t; if (p.y > 200 && d.y >= 0) break; if (t > best + CEL * 2) break; perto(p, {CEL * 0.5f, CEL * 0.5f, CEL * 0.5f}, [&](i32 i) { if (P[i].est == ESTATICA) testa(P[i].c, P[i].h); return true; }); }
  for (i32 g = 0; g < MG; g++) if (G[g].vivo) { Bloco &b = G[g]; M3 m = mat(b.q); V oo = tmul(m, o - b.p), dd = tmul(m, d); V so = o, sd = d; o = oo; d = dd; testa({0, 0, 0}, b.ih); o = so; d = sd; }
  return achou ? best : -1; }

// ------------------------------------------------------------------------------------------------ estrutura
static void soltar(Predio &b, i32 bi) {   // o que não alcança o chão vira bloco
  marca++; i32 n0 = 0, a = 0; for (i32 i = b.p0; i < b.p0 + b.fx; i++) if (P[i].est == ESTATICA && P[i].c.y - P[i].h.y < 0.3f && (P[i].tipo == PILAR)) { P[i].marca = marca; fila[n0++] = i; }
  while (a < n0) { i32 i = fila[a++]; for (i32 k = viz0[i]; k < viz1[i]; k++) { i32 j = viz[k]; if (P[j].est == ESTATICA && P[j].marca != marca) { if ((P[i].tipo == VIDRO) || (P[i].tipo == INTERNA && P[j].tipo != VIDRO) || (P[i].tipo == PAREDE && (P[j].tipo == LAJE || P[j].tipo == PILAR || P[j].tipo == VIGA))) continue; P[j].marca = marca; fila[n0++] = j; } } }
  u32 base = marca; marca++;
  for (i32 s = b.p0; s < b.p0 + b.fx; s++) { if (P[s].est != ESTATICA || P[s].marca == base || P[s].marca == marca) continue; i32 c0 = 0, n = 0; P[s].marca = marca; fila[n++] = s; float M = 0; V cm = {0, 0, 0}, lo = {1e9f, 1e9f, 1e9f}, hi = {-1e9f, -1e9f, -1e9f};
    while (c0 < n) { i32 i = fila[c0++]; Peca &p = P[i]; M += p.m; cm = cm + p.c * p.m; lo = {mn(lo.x, p.c.x - p.h.x), mn(lo.y, p.c.y - p.h.y), mn(lo.z, p.c.z - p.h.z)}; hi = {mx(hi.x, p.c.x + p.h.x), mx(hi.y, p.c.y + p.h.y), mx(hi.z, p.c.z + p.h.z)}; for (i32 k = viz0[i]; k < viz1[i]; k++) { i32 j = viz[k]; if (P[j].est == ESTATICA && P[j].marca != base && P[j].marca != marca) { P[j].marca = marca; fila[n++] = j; } } }
    cm = cm * (1 / mx(M, 1.f)); i32 g = -1; if (n >= 10) for (i32 k = 0; k < MG; k++) if (!G[k].vivo) { g = k; break; }
    if (g < 0) { for (i32 k = 0; k < n; k++) { V v = {rn() * 0.4f, 0, rn() * 0.4f}; mata(fila[k], v, {rn() * 0.5f, rn() * 0.3f, rn() * 0.5f}, {0, 0, 0, 1}, P[fila[k]].c, P[fila[k]].c + V{0, 3, 0}, 0.2f); } continue; }
    V d = (hi - lo) * 0.5f; Bloco &o = G[g]; o = {1, n, bi, cm, {0, 0, 0}, {0, 0, 0}, cm, {0, 0, 0, 1}, M, 0, 0, len(d), d, 0}; o.I = M * (d.x * d.x + d.y * d.y + d.z * d.z) * 0.45f; for (i32 k = 0; k < n; k++) { anota(fila[k]); P[fila[k]].est = NO_BLOCO; P[fila[k]].g = g; } sujo[bi] = 1;
    if (n > 60) ev(5, cm, M * 1e-3f, d.x, d.y, d.z); }
}
static void cargas(Predio &b, i32 bi, float dt) {
  i32 W = b.nx + 1; static float ld[2048]; i32 np = W * (b.nz + 1); if (np > 2048) return; for (i32 i = 0; i < np; i++) ld[i] = 0; i32 cedeu = 0; float pior = 0; V onde = {0, 0, 0};
  static i32 lista[MP]; static i32 ini[128]; // peças por andar (de cima para baixo)
  { i32 cont[128]; for (i32 f = 0; f < 128; f++) cont[f] = 0; for (i32 i = b.p0; i < b.p0 + b.fx; i++) if (P[i].est == ESTATICA && P[i].tipo != PILAR) cont[P[i].andar < 126 ? P[i].andar : 126]++; ini[0] = 0; for (i32 f = 0; f < 127; f++) ini[f + 1] = ini[f] + cont[f]; i32 w[128]; for (i32 f = 0; f < 128; f++) w[f] = ini[f]; for (i32 i = b.p0; i < b.p0 + b.fx; i++) if (P[i].est == ESTATICA && P[i].tipo != PILAR) lista[w[P[i].andar < 126 ? P[i].andar : 126]++] = i; }
  for (i32 f = b.andares - 1; f >= 0; f--) {
    for (i32 q = ini[f]; q < ini[f + 1]; q++) { i32 i = lista[q]; Peca &p = P[i]; float u = (p.c.x - b.x) / b.bx, v = (p.c.z - b.z) / b.bz; i32 x0 = (i32)mx(0, mn(b.nx - 1, __builtin_floorf(u))), z0 = (i32)mx(0, mn(b.nz - 1, __builtin_floorf(v))); i32 viv = 0; i32 id[4] = {x0 + z0 * W, x0 + 1 + z0 * W, x0 + (z0 + 1) * W, x0 + 1 + (z0 + 1) * W}; bool ok[4];
      for (i32 k = 0; k < 4; k++) { i32 pi = pilarDe[b.pil0 + f * np + id[k]]; ok[k] = pi >= 0 && P[pi].est == ESTATICA; viv += ok[k]; }
      if (viv) for (i32 k = 0; k < 4; k++) { if (ok[k]) ld[id[k]] += p.m / viv; } else for (i32 k = 0; k < 4; k++) ld[id[k]] += p.m * 0.25f;
      if (p.tipo == LAJE && viv <= 1 && dt > 0) { p.hp -= dt * p.hp0 * (viv ? 0.9f : 2.2f); if (p.hp <= 0) { mata(i, {0, -0.5f, 0}, {rn() * 0.6f, 0, rn() * 0.6f}, {0, 0, 0, 1}, p.c, p.c + V{0, 4, 0}, 0.2f); cedeu++; } } }
    // pilar faltando: a carga dele passa aos vizinhos vivos do mesmo andar (as vigas trabalham em balanço, com penalidade)
    for (i32 k = 0; k < np; k++) { i32 pi = pilarDe[b.pil0 + f * np + k]; if (pi >= 0 && P[pi].est == ESTATICA) continue; float L = ld[k]; if (L <= 0) continue; i32 x = k % W, z = k / W; float tot = 0; for (i32 r = 1; r <= 3 && tot == 0; r++) { for (i32 pass = 0; pass < 2; pass++) for (i32 dz = -r; dz <= r; dz++) for (i32 dx = -r; dx <= r; dx++) { i32 xx = x + dx, zz = z + dz; if (xx < 0 || zz < 0 || xx >= W || zz > b.nz || (!dx && !dz)) continue; i32 j = pilarDe[b.pil0 + f * np + xx + zz * W]; if (j < 0 || P[j].est != ESTATICA) continue; float pe = 1.f / (dx * dx + dz * dz); if (!pass) tot += pe; else ld[xx + zz * W] += L * (1.25f + 0.25f * r) * pe / tot; } } ld[k] = 0; if (tot > 0) continue; }
    for (i32 k = 0; k < np; k++) { i32 pi = pilarDe[b.pil0 + f * np + k]; if (pi < 0 || P[pi].est != ESTATICA) continue; Peca &p = P[pi]; ld[k] += p.m; if (dt <= 0) { p.carga = ld[k]; continue; }   // dt=0: calibra a carga normal do projeto
      float s = ld[k] / (mx(p.carga, 4000.f) * 2.05f * mx(0.05f, p.hp / p.hp0)); if (s > pior) { pior = s; onde = p.c; } if (s > 1) { p.hp -= p.hp0 * dt * mn(6.f, (s - 1) * 1.7f + 0.12f); p.dano = 1; if (p.hp <= 0) { mata(pi, {0, 0, 0}, {rn(), 0, rn()}, {0, 0, 0, 1}, p.c, p.c + V{rn(), 0.3f, rn()}, 1.4f); cedeu++; } } } }
  if (cedeu) b.mudou = 1; if (dt > 0) { b.geme -= dt; if (pior > 0.8f && b.geme <= 0) { ev(4, onde, pior, bi); b.geme = 0.7f + rnd() * 1.1f; } if (pior < 0.98f && !b.mudou) b.ativo = 0; } }
static void cargas(Predio &b, i32 bi, float dt);
EXP(calibra_vaga) void calibra_vaga(i32 v) { cargas(B[v], v, 0); }
EXP(calibra) void calibra() { for (i32 i = 0; i < nB; i++) cargas(B[i], i, 0); }

// ------------------------------------------------------------------------------------------------ blocos (parte do prédio caindo inteira)
static void blocos(float dt) {
  for (i32 g = 0; g < MG; g++) { Bloco &o = G[g]; if (!o.vivo) continue; Predio &b = B[o.pred]; sujo[o.pred] = 1; o.t += dt; o.v.y -= 9.81f * dt; o.v = o.v * (1 - 0.02f * dt); o.w = o.w * (1 - 0.12f * dt); float wl = len(o.w); if (wl > 0.9f) o.w = o.w * (0.9f / wl);
    o.p = o.p + o.v * dt; gira(o.q, o.w, dt); M3 r = mat(o.q); i32 vivos = 0, contatos = 0, esmaga = 0; float Mviva = 0; V soma = {0, 0, 0}; float vy0 = o.v.y; V pj = {0, 0, 0}; float fj = 0;
    static i32 bate[2048]; static V onde[2048]; i32 nb = 0;
    for (i32 i = b.p0; i < b.p0 + b.fx; i++) { Peca &p = P[i]; if (p.est != NO_BLOCO || p.g != g) continue; vivos++; Mviva += p.m; V l = p.c - o.cm, c = o.p + mul(r, l); escreve(MPeca + i * 16, r, c, p.h);
      float ey = ab(r.a.y) * p.h.x + ab(r.b.y) * p.h.y + ab(r.c.y) * p.h.z; bool t = c.y - ey < chaoY; i32 outra = -1;
      if (!t && p.tipo != VIDRO && p.tipo != INTERNA) { V hh = {p.h.x * 0.8f, mn(ey, p.h.y) + 0.02f, p.h.z * 0.8f}; perto(c, hh, [&](i32 j) { Peca &q = P[j]; if (q.est != ESTATICA || q.tipo == VIDRO) return true; if (ab(c.x - q.c.x) < hh.x + q.h.x && ab(c.y - q.c.y) < hh.y + q.h.y && ab(c.z - q.c.z) < hh.z + q.h.z) { outra = j; return false; } return true; }); t = outra >= 0; }
      if (t && nb < 2048) { onde[nb] = c; bate[nb++] = i;
        // esmagamento: quem está embaixo sofre a energia do bloco
        if (outra >= 0) { Peca &q = P[outra]; V rc = c - o.p, vp = o.v + cruz(o.w, rc); float e = len(vp); q.hp -= q.hp0 * dt * (1.3f + e * e * 0.3f) * (q.tipo == PILAR ? 0.75f : 1.6f); B[q.pred].ativo = 1; B[q.pred].mudou = 1; if (q.hp <= 0) { mata(outra, vp * 0.35f, {rn(), rn(), rn()}, {0, 0, 0, 1}, q.c, c, 1.5f + e * 0.3f); esmaga++; } } } }
    o.toque = nb; if (nb) { // reação: cada contato freia o ponto e gasta a peça de baixo do bloco
      float inv = 1.f / nb; for (i32 k = 0; k < nb; k++) { Peca &p = P[bate[k]]; V rc = onde[k] - o.p, vp = o.v + cruz(o.w, rc); float vn = -vp.y; if (vn > 0) { // resistência limitada do concreto ao esmagamento: não para o prédio de uma vez
            float forte = p.tipo == PILAR ? 1.f : p.tipo == PAREDE ? 0.4f : p.tipo == VIDRO ? 0.02f : 0.25f; V n = {0, 1, 0}; V rn_ = cruz(rc, n); float k_ = 1 / o.m + dot(rn_, rn_) / o.I; float j = mn(vn / k_ * 0.6f * mx(inv, 0.05f), forte * p.carga * 0 + forte * mx(p.h.x * p.h.z, 0.09f) * RESIST * dt); V J = {-vp.x * 0.25f * j / mx(vn, 0.5f), j, -vp.z * 0.25f * j / mx(vn, 0.5f)}; o.v = o.v + J * (1 / o.m); o.w = o.w + cruz(rc, J) * (1 / o.I); }
          float e = len(vp); p.hp -= p.hp0 * dt * (0.7f + e * e * 0.2f) * (p.tipo == PILAR ? 0.8f : 1.5f); if (onde[k].y < chaoY - p.h.y * 0.5f - 0.35f) p.hp = 0; pj = pj + onde[k]; fj += 1;
          if (p.hp <= 0) { mata(bate[k], vp * 0.4f, o.w, o.q, {onde[k].x, mx(onde[k].y, p.h.y * 0.5f), onde[k].z}, onde[k] + V{0, 0.6f, 0}, 1.2f + e * 0.28f); esmaga++; vivos--; } }
      if (esmaga > 3) { V c = pj * (1 / fj); ev(7, {c.x, mx(0.3f, c.y), c.z}, esmaga, o.ih.x, o.ih.z, ab(vy0)); } }
    if (nb && o.t > 0.3f && ab(vy0) > 2 && o.v.y > vy0 * 0.5f) ev(6, {o.p.x, 0, o.p.z}, o.m * 1e-3f, ab(vy0));
    if (vivos <= 8 || o.t > 25 || (nb && len(o.v) < 0.25f && len(o.w) < 0.03f && o.t > (vivos < 60 ? 2.5f : 14.f))) { for (i32 i = b.p0; i < b.p0 + b.fx; i++) if (P[i].est == NO_BLOCO && P[i].g == g) mata(i, o.v, o.w, o.q, o.p + mul(r, P[i].c - o.cm), o.p, 0.4f); o.vivo = 0; continue; }
    if (Mviva < o.m * 0.9f) { o.I *= Mviva / o.m; o.m = Mviva; } } }

// ------------------------------------------------------------------------------------------------ física do entulho
static i32 cg[CN]; static i32 pg[MD]; static inline u32 ck(i32 x, i32 y, i32 z) { return ((u32)(x * 92837111) ^ (u32)(y * 689287499) ^ (u32)(z * 283923481)) & (CN - 1); }
static inline void impulso(Corpo &a, V r, V J) { a.v = a.v + J * a.im; a.w = a.w + cruz(r, J) * a.ii; }
static void contatoFixo(Corpo &a, V r, V n, float pen, float at, float &fmax) { V vp = a.v + cruz(a.w, r); float vn = dot(vp, n); float corr = mn(pen * 6.f, 2.5f); if (vn > corr) return; V rn_ = cruz(r, n); float j = (corr - vn * (vn < -2.5f ? 1.16f : 1.f)) / (a.im + dot(rn_, rn_) * a.ii); V vt = vp - n * vn; float lt = len(vt); V J = n * j; if (lt > 1e-3f) { V t = vt * (1 / lt); V rt = cruz(r, t); float jt = mn(lt / (a.im + dot(rt, rt) * a.ii), at * j); J = J - t * jt; } impulso(a, r, J); if (-vn > fmax) fmax = -vn; }
static i32 gasto;
static void entulho(float dt) {
  i32 desp = 0; for (i32 i = 0; i < CN; i++) cg[i] = -1; const float C = 1.6f;
  for (i32 i = 0; i < nD; i++) { Corpo &a = D[i]; if (!a.vivo) continue; a.vida += dt; pg[i] = -1; u32 k = ck((i32)__builtin_floorf(a.p.x / C), (i32)__builtin_floorf(a.p.y / C), (i32)__builtin_floorf(a.p.z / C)); pg[i] = cg[k]; cg[k] = i; }
  for (i32 i = 0; i < nD; i++) { Corpo &a = D[i]; if (!a.vivo || a.sono > 0.6f) continue; desp++; a.v.y -= 9.81f * dt; a.v = a.v * (1 - 0.05f * dt); a.w = a.w * (1 - 0.4f * dt); M3 r = mat(a.q); float bat = 0; float cy = chao(a.p.x, a.p.z); bool molha = cy < chaoY && a.p.y < lagoN; if (molha) { a.v = a.v * (1 - 3.f * dt); a.w = a.w * (1 - 2.f * dt); a.v.y += 5.f * dt; } if (a.vivo == 1 && molha) { a.vivo = 2; ev(8, {a.p.x, lagoN, a.p.z}, (1 / a.im) * 1e-3f, len(a.v), a.r); } V px = r.a * a.h.x, py = r.b * a.h.y, pz = r.c * a.h.z; bool apoio = false;
    if (a.p.y - a.r < cy) for (i32 s = 0; s < 8; s++) { V q = (px * (s & 1 ? 1.f : -1.f)) + (py * (s & 2 ? 1.f : -1.f)) + (pz * (s & 4 ? 1.f : -1.f)); float y = a.p.y + q.y; if (y < cy) { contatoFixo(a, q, {0, 1, 0}, cy - y, 0.7f, bat); apoio = true; } }
    // contra o que ainda está de pé
    if (a.r > 0.35f && a.p.y > 0.2f) { V hh = {a.r * 0.6f, a.r * 0.6f, a.r * 0.6f}; i32 lim = 0; float vv = len(a.v); perto(a.p, hh, [&](i32 j) { Peca &q = P[j]; if (q.est != ESTATICA) return true; V d = a.p - q.c; float ox = hh.x + q.h.x - ab(d.x), oy = hh.y + q.h.y - ab(d.y), oz = hh.z + q.h.z - ab(d.z); if (ox <= 0 || oy <= 0 || oz <= 0) return true; if (q.tipo == VIDRO) { if (vv > 3) mata(j, a.v * 0.2f, {0, 0, 0}, {0, 0, 0, 1}, q.c, a.p, 1); return true; }
          bool sobre = ab(d.x) < q.h.x && ab(d.z) < q.h.z; if (!sobre && q.tipo != LAJE && q.h.y > 0.6f && ab(d.y) > q.h.y) return true; V n = sobre && oy < ox && oy < oz ? V{0, d.y > 0 ? 1.f : -1.f, 0} : ox < oz ? V{d.x > 0 ? 1.f : -1.f, 0, 0} : V{0, 0, d.z > 0 ? 1.f : -1.f}; float o = n.y != 0 ? oy : mn(ox, oz); float f = 0; contatoFixo(a, n * (-a.r * 0.35f), n, o * 0.4f, 0.6f, f); if (n.y > 0) apoio = true; if (f > 3.5f) { q.hp -= f * f * mn(1.f / a.im, 5000.f) * 0.0007f; bat = mx(bat, f); if (q.hp <= 0) mata(j, a.v * 0.3f, {rn(), rn(), rn()}, {0, 0, 0, 1}, q.c, a.p, 1); } return ++lim < 5; }); }
    // entre pedaços: cantos de um dentro da caixa do outro
    { i32 x = (i32)__builtin_floorf(a.p.x / C), y = (i32)__builtin_floorf(a.p.y / C), z = (i32)__builtin_floorf(a.p.z / C); i32 t = 0; for (i32 dx = -1; dx <= 1; dx++) for (i32 dy = -1; dy <= 1; dy++) for (i32 dz = -1; dz <= 1; dz++) for (i32 j = cg[ck(x + dx, y + dy, z + dz)]; j >= 0 && t < 26; j = pg[j]) { if (j == i) continue; Corpo &c = D[j]; V d = a.p - c.p; float R = a.r + c.r; if (dot(d, d) > R * R) continue; if (c.sono <= 0.6f && j > i) continue; t++; M3 rc = mat(c.q); float imc = c.im, iic = c.ii; if (c.sono > 0.6f) { imc = 0; iic = 0; }
          V cx = rc.a * c.h.x, cyv = rc.b * c.h.y, cz = rc.c * c.h.z; i32 nc = 0;
          for (i32 s = 0; s < 16; s++) { bool meu = s < 8; V w = meu ? a.p + (px * (s & 1 ? 1.f : -1.f)) + (py * (s & 2 ? 1.f : -1.f)) + (pz * (s & 4 ? 1.f : -1.f)) : c.p + (cx * (s & 1 ? 1.f : -1.f)) + (cyv * (s & 2 ? 1.f : -1.f)) + (cz * (s & 4 ? 1.f : -1.f));
            const M3 &cm = meu ? rc : r; const V &ch = meu ? c.h : a.h; V l = tmul(cm, w - (meu ? c.p : a.p)); float ox = ch.x - ab(l.x), oy = ch.y - ab(l.y), oz = ch.z - ab(l.z); if (ox <= 0 || oy <= 0 || oz <= 0) continue; V n; float o; if (oy <= ox && oy <= oz) { n = cm.b * (l.y > 0 ? 1.f : -1.f); o = oy; } else if (ox < oz) { n = cm.a * (l.x > 0 ? 1.f : -1.f); o = ox; } else { n = cm.c * (l.z > 0 ? 1.f : -1.f); o = oz; } if (!meu) n = n * -1.f; if (n.y < -0.2f && a.p.y > c.p.y) n = n * -1.f;
            V q = w - a.p, rb = w - c.p, vp = a.v + cruz(a.w, q) - c.v - cruz(c.w, rb); float vn = dot(vp, n), corr = mn(o * 7.f, 2.6f); if (vn > corr) continue; V ra = cruz(q, n), rr = cruz(rb, n); float jn = (corr - vn) / (a.im + imc + dot(ra, ra) * a.ii + dot(rr, rr) * iic) * 0.6f; V vt = vp - n * vn; float lt = len(vt); V J = n * jn; if (lt > 1e-3f) J = J - vt * (mn(lt / (a.im + imc + a.ii * a.r * a.r), 0.65f * jn) / lt); impulso(a, q, J); if (imc > 0) impulso(c, rb, J * -1.f); else if (-vn > 2.2f && 1 / a.im > 60) c.sono = 0; if (n.y > 0.3f) apoio = true; if (-vn > bat) bat = -vn; if (++nc >= 5) break; } } }
    float wl = len(a.w); if (wl > 14) a.w = a.w * (14 / wl); a.p = a.p + a.v * dt; gira(a.q, a.w, dt); if (a.p.y < cy - 1) { a.p.y = cy + a.h.y; a.v = {0, 0, 0}; }
    if (bat > 3.2f && a.vida > 0.05f) { float m = 1 / a.im; if (m * bat > 900) ev(1, {a.p.x, a.p.y - a.h.y * 0.5f, a.p.z}, m * bat * 1e-3f, bat, a.mater, a.r); if (bat > 6.5f && nD < maxD * 4 / 5 && a.quebra < 1 && a.r > 0.75f && a.tipo != VIDRO) { Corpo o = a; a.vivo = 0; memset(MCorpo + i * 16, 0, 64); i32 antes = cursor; cursor = (i + maxD - 1) % maxD; float alvo = o.r * 0.95f; estilhaca(o.p, o.q, o.h, o.v * 0.7f, o.w, o.mater, o.tipo, alvo, o.p - V{0, 0.5f, 0}, bat * 0.16f, 3); cursor = antes; if (a.vivo) a.quebra = 1; continue; } }
    float en = dot(a.v, a.v) + dot(a.w, a.w) * a.r * a.r * 0.5f; if (en < 0.14f && apoio) { a.sono += dt; a.v = a.v * 0.93f; a.w = a.w * 0.9f; } else a.sono = a.sono > 0 && en < 0.5f ? a.sono : 0; if (apoio && a.vida > 9 && en < 1.5f) a.sono = 1;
    escreve(MCorpo + i * 16, mat(a.q), a.p, a.h); }
  est[0] = desp; }

EXP(passo) void passo(float dt) {   // chame uma vez por quadro
  est[1] = 0; for (i32 i = 0; i < nB; i++) { Predio &b = B[i]; if (!b.ativo) continue; est[1]++; b.tempo += dt; if (b.mudou || b.tempo > 0.1f) { float t = mn(b.tempo, 0.12f); b.tempo = 0; cargas(b, i, t); if (b.mudou) { b.mudou = 0; soltar(b, i); } } }
  i32 n = 0; for (i32 g = 0; g < MG; g++) n += G[g].vivo; est[2] = n; if (n) { blocos(dt * 0.5f); blocos(dt * 0.5f); } i32 s = est[0] < 420 ? 2 : 1; for (i32 i = 0; i < s; i++) entulho(dt / s); est[3] = nD; }
EXP(vivas) float vivas(i32 b) { return B[b].n ? (float)B[b].vivas / B[b].n : 0; }

// ------------------------------------------------------------------------------------------------ água viva: ondas (equação da onda com atrito) em SIMD
alignas(16) static float A0[AN * AN], A1[AN * AN], AE[AN * AN], ASaida[AN * AN * 4];
EXP(agua_zera) void agua_zera(i32 n) { an = n < AN ? (n & ~3) : AN; memset(A0, 0, sizeof A0); memset(A1, 0, sizeof A1); memset(AE, 0, sizeof AE); temFundo = 0; for (i32 i = 0; i < AN * AN; i++) AM[i] = 1; }
EXP(p_fundo) float *p_fundo() { return AD; }
// a onda sente o fundo: freia no raso, perde força na praia e não existe na terra (sem isto ela batia na borda e virava parede de água)
EXP(agua_fundo) void agua_fundo() { temFundo = 1; for (i32 j = 0; j < an; j++) for (i32 i = 0; i < an; i++) { float m = AD[j * an + i] / 3.2f; m = m < 0 ? 0 : m > 1 ? 1 : m; i32 b = i < j ? i : j, c = an - 1 - (i > j ? i : j); if (c < b) b = c; float e = b / 5.f; AM[j * an + i] = m * (e > 1 ? 1 : e); } }
EXP(p_agua) float *p_agua() { return ASaida; }
EXP(agua_bate) void agua_bate(float x, float z, float r, float f) { for (i32 j = 2; j < an - 2; j++) for (i32 i = 2; i < an - 2; i++) { float dx = i - x, dz = j - z, d2 = (dx * dx + dz * dz) / (r * r); if (d2 > 4) continue; float g = 1 - d2; A0[j * an + i] -= f * g * (d2 < 1 ? 1.f : 0.33f * (2 - sq(d2))); AE[j * an + i] = mn(1.f, AE[j * an + i] + mx(0, 1.2f - d2 * 0.5f)); } }
EXP(agua_passo) void agua_passo(float c2, float at) {
  v128_t C = wasm_f32x4_splat(c2), T = wasm_f32x4_splat(at), Q4 = wasm_f32x4_splat(4), LIM = wasm_f32x4_splat(3.5f), NL = wasm_f32x4_splat(-3.5f);
  for (i32 j = 1; j < an - 1; j++) { float *h = A0 + j * an, *v = A1 + j * an, *mk = AM + j * an; for (i32 i = 0; i < an; i += 4) { v128_t M_ = wasm_v128_load(mk + i); v128_t H = wasm_v128_load(h + i), L = i ? wasm_v128_load(h + i - 1) : H, R = i < an - 4 ? wasm_v128_load(h + i + 1) : H; v128_t s = wasm_f32x4_add(wasm_f32x4_add(L, R), wasm_f32x4_add(wasm_v128_load(h + i - an), wasm_v128_load(h + i + an))); v128_t V_ = wasm_f32x4_mul(wasm_f32x4_add(wasm_v128_load(v + i), wasm_f32x4_mul(wasm_f32x4_mul(C, M_), wasm_f32x4_sub(s, wasm_f32x4_mul(Q4, H)))), wasm_f32x4_mul(T, wasm_f32x4_add(wasm_f32x4_splat(0.93f), wasm_f32x4_mul(M_, wasm_f32x4_splat(0.07f))))); wasm_v128_store(v + i, V_); } }
  for (i32 i = 0; i < an * an; i += 4) { v128_t H = wasm_f32x4_add(wasm_v128_load(A0 + i), wasm_v128_load(A1 + i)); v128_t M_ = wasm_v128_load(AM + i); wasm_v128_store(A0 + i, wasm_f32x4_min(wasm_f32x4_mul(LIM, M_), wasm_f32x4_max(wasm_f32x4_mul(NL, M_), wasm_f32x4_mul(H, wasm_f32x4_splat(0.9995f))))); }
  for (i32 j = 1; j < an - 1; j++) for (i32 i = 1; i < an - 1; i++) { i32 k = j * an + i; float e = AE[k] * 0.55f + 0.1125f * (AE[k - 1] + AE[k + 1] + AE[k - an] + AE[k + an]), cr = mx(0, ab(A1[k]) - 0.09f); AE[k] = mn(1.f, e * 0.9965f + cr * 0.35f); float *o = ASaida + k * 4; o[0] = A0[k]; o[1] = A0[k - 1] - A0[k + 1]; o[2] = A0[k - an] - A0[k + an]; o[3] = AE[k]; } }
