// Nexo · núcleo nativo do APK (C++ + assembly ARM64): dá ao jogo que roda no WebView o máximo de processador e memória que o Android permite.
//  1. GOVERNADOR: acha as threads gráficas do WebView dentro do nosso processo (GPU, composição, RenderThread, áudio), sobe a prioridade
//     delas e as prende nos núcleos rápidos. (A thread do JavaScript vive num processo isolado do Chrome: o Android não deixa mexer nela;
//     a MainActivity pede prioridade "importante" para aquele processo.)
//  2. CLOCK: sessão ADPF (APerformanceHint, Android 13+): avisa ao sistema a meta de 16,6 ms e o tempo real, e ele sobe a frequência antes de cair quadro.
//  3. MEMÓRIA: descompacta os arquivos do jogo em paralelo na abertura e mantém na RAM; entrega ao WebView por cópia NEON.
// Compilado pelo Nexo Studio (studio/src/apk.rs) com o NDK; sem NDK o APK sai igual, só que sem esta parte.
#include <jni.h>
#include <android/asset_manager_jni.h>
#include <android/log.h>
#include <dirent.h>
#include <dlfcn.h>
#include <fcntl.h>
#include <pthread.h>
#include <sched.h>
#include <sys/mman.h>
#include <sys/resource.h>
#include <sys/syscall.h>
#include <unistd.h>
#include <atomic>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <mutex>
#include <string>
#include <unordered_map>
#include <vector>
#ifndef CLASSE
#define CLASSE "com/nexo/jogo/MainActivity$Nativo"
#endif
#define LOG(...) __android_log_print(ANDROID_LOG_INFO, "NexoNativo", __VA_ARGS__)
extern "C" { void nexo_copia(void *, const void *, size_t); uint64_t nexo_toca(const void *, size_t, size_t); uint64_t nexo_ciclos(void); }

static std::atomic<bool> ligado{true}, vivo{false}; static cpu_set_t rapidos, todos; static int nRapidos = 0, nCpus = 0; static std::atomic<int> nThreads{0}; static std::atomic<long> bytesCache{0};
static long lerNum(const char *f) { int fd = open(f, O_RDONLY); if (fd < 0) return -1; char b[32] = {0}; long n = read(fd, b, 31); close(fd); return n > 0 ? atol(b) : -1; }
static void achaNucleos() { nCpus = (int)sysconf(_SC_NPROCESSORS_CONF); long mx = 0; std::vector<long> f(nCpus); CPU_ZERO(&rapidos); CPU_ZERO(&todos); for (int i = 0; i < nCpus; i++) { char p[96]; snprintf(p, 96, "/sys/devices/system/cpu/cpu%d/cpufreq/cpuinfo_max_freq", i); f[i] = lerNum(p); if (f[i] > mx) mx = f[i]; CPU_SET(i, &todos); }
  for (int i = 0; i < nCpus; i++) if (f[i] >= mx * 8 / 10) { CPU_SET(i, &rapidos); nRapidos++; } if (nRapidos == 0 || nRapidos == nCpus) { rapidos = todos; nRapidos = nCpus; } }
// peso: quanto menor o nice, mais tempo de CPU. −10 é a prioridade das threads de tela do próprio Android.
struct Regra { const char *nome; int nice; bool rapido; }; static const Regra REGRAS[] = {{"CrGpuMain", -10, true}, {"Chrome_InProcGp", -10, true}, {"RenderThread", -10, true}, {"VizCompositor", -10, true}, {"Viz", -8, true}, {"mali-", -8, true}, {"AudioTrack", -16, false}, {"AAudio", -16, false}, {"Chrome_IOThread", -4, false}, {"Chrome_ProcessL", -2, false}};
static std::unordered_map<int, int> feitas;
static bool ajusta(std::vector<int> &tids, bool on) { DIR *d = opendir("/proc/self/task"); if (!d) return false; bool novo = false; int n = 0; while (dirent *e = readdir(d)) { int t = atoi(e->d_name); if (t <= 0) continue; char p[64], c[32] = {0}; snprintf(p, 64, "/proc/self/task/%d/comm", t); int fd = open(p, O_RDONLY); if (fd < 0) continue; if (read(fd, c, 31) <= 0) c[0] = 0; close(fd);
    for (const Regra &r : REGRAS) if (!strncmp(c, r.nome, strlen(r.nome))) { if (r.rapido) tids.push_back(t); n++; int quer = on ? 1 : 2; if (feitas[t] == quer) break; feitas[t] = quer; int a = setpriority(PRIO_PROCESS, t, on ? r.nice : 0), b = sched_setaffinity(t, sizeof(cpu_set_t), on && r.rapido ? &rapidos : &todos); novo = true; c[strcspn(c, "\n")] = 0; LOG("%s thread %s (%d): nice %d%s, nucleos %s%s", on ? "prioriza" : "solta", c, t, on ? r.nice : 0, a ? " (negado)" : "", on && r.rapido ? "rapidos" : "todos", b ? " (negado)" : ""); break; } } closedir(d); nThreads = n; return novo; }

// ADPF por dlsym: o mesmo APK abre em Android antigo
typedef void *(*FMgr)(); typedef void *(*FCria)(void *, const int32_t *, size_t, int64_t); typedef int (*FRel)(void *, int64_t); typedef void (*FFecha)(void *); typedef int (*FAlvo)(void *, int64_t); static FMgr fMgr; static FCria fCria; static FRel fRel; static FFecha fFecha; static FAlvo fAlvo; static void *sessao = nullptr; static std::mutex mS; static std::atomic<int64_t> alvoNs{16666666};
static void abreADPF(std::vector<int> &t) { if (!fMgr) { void *h = dlopen("libandroid.so", RTLD_NOW); if (!h) return; fMgr = (FMgr)dlsym(h, "APerformanceHint_getManager"); fCria = (FCria)dlsym(h, "APerformanceHint_createSession"); fRel = (FRel)dlsym(h, "APerformanceHint_reportActualWorkDuration"); fFecha = (FFecha)dlsym(h, "APerformanceHint_closeSession"); fAlvo = (FAlvo)dlsym(h, "APerformanceHint_updateTargetWorkDuration"); } if (!fMgr || !fCria || t.empty()) return; void *m = fMgr(); if (!m) return; std::lock_guard<std::mutex> g(mS); if (sessao && fFecha) fFecha(sessao); sessao = fCria(m, t.data(), t.size(), alvoNs); LOG("ADPF: sessao %s com %zu threads", sessao ? "aberta" : "indisponivel", t.size()); }
static void *governador(void *) { pthread_setname_np(pthread_self(), "NexoGoverno"); bool ant = true; size_t nAnt = 0; for (int i = 0; vivo; i++) { std::vector<int> t; bool on = ligado, novo = ajusta(t, on); if (on && (novo || t.size() != nAnt)) { abreADPF(t); nAnt = t.size(); } if (!on && ant) { std::lock_guard<std::mutex> g(mS); if (sessao && fFecha) fFecha(sessao); sessao = nullptr; nAnt = 0; } ant = on; usleep(i < 40 ? 250000 : 1500000); } return nullptr; }

// cache de arquivos
struct Arq { uint8_t *p; size_t n; }; static std::unordered_map<std::string, Arq> cache; static std::mutex mC; static AAssetManager *am = nullptr; static std::vector<std::string> fila; static std::atomic<size_t> prox{0}; static jobject refAm = nullptr;
static void *leitor(void *) { pthread_setname_np(pthread_self(), "NexoLeitor"); sched_setaffinity(0, sizeof(cpu_set_t), &todos); for (;;) { size_t i = prox++; if (i >= fila.size()) break; AAsset *a = AAssetManager_open(am, fila[i].c_str(), AASSET_MODE_BUFFER); if (!a) continue; const void *b = AAsset_getBuffer(a); size_t n = (size_t)AAsset_getLength64(a); if (b && n) { uint8_t *p = (uint8_t *)mmap(nullptr, n, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0); if (p != MAP_FAILED) { nexo_copia(p, b, n); std::lock_guard<std::mutex> g(mC); cache[fila[i]] = {p, n}; bytesCache += (long)n; } } AAsset_close(a); } return nullptr; }
// traz para a RAM as bibliotecas do WebView já mapeadas: a 1ª explosão não espera o armazenamento
static void *aquece(void *) { FILE *f = fopen("/proc/self/maps", "r"); if (!f) return nullptr; char l[512]; size_t tot = 0; long pg = sysconf(_SC_PAGESIZE); uint64_t t0 = nexo_ciclos(); while (fgets(l, 512, f)) { if (!strstr(l, "libwebviewchromium.so") && !strstr(l, "libGLESv2_adreno") && !strstr(l, "libllvm-glnext")) continue; uintptr_t a, b; char pm[8]; if (sscanf(l, "%zx-%zx %7s", &a, &b, pm) != 3 || pm[0] != 'r') continue; madvise((void *)a, b - a, MADV_WILLNEED); nexo_toca((void *)a, b - a, pg); tot += b - a; } fclose(f); LOG("aquecidos %zu MB de codigo do WebView/driver (%llu ticks)", tot >> 20, (unsigned long long)(nexo_ciclos() - t0)); return nullptr; }

static void jIniciar(JNIEnv *e, jclass, jobject jam, jobjectArray arqs) { if (vivo.exchange(true)) return; achaNucleos(); refAm = e->NewGlobalRef(jam); am = AAssetManager_fromJava(e, refAm); int n = e->GetArrayLength(arqs); for (int i = 0; i < n; i++) { jstring s = (jstring)e->GetObjectArrayElement(arqs, i); const char *c = e->GetStringUTFChars(s, nullptr); fila.push_back(c); e->ReleaseStringUTFChars(s, c); e->DeleteLocalRef(s); }
  LOG("%d nucleos, %d rapidos; %d arquivos para a RAM", nCpus, nRapidos, n); pthread_t t; for (int i = 0; i < 4; i++) if (!pthread_create(&t, nullptr, leitor, nullptr)) pthread_detach(t); if (!pthread_create(&t, nullptr, governador, nullptr)) pthread_detach(t); }
static jbyteArray jLer(JNIEnv *e, jclass, jstring s) { const char *c = e->GetStringUTFChars(s, nullptr); Arq a{nullptr, 0}; { std::lock_guard<std::mutex> g(mC); auto i = cache.find(c); if (i != cache.end()) { a = i->second; cache.erase(i); } } e->ReleaseStringUTFChars(s, c); if (!a.p) return nullptr; jbyteArray r = e->NewByteArray((jsize)a.n); if (r) { void *d = e->GetPrimitiveArrayCritical(r, nullptr); if (d) { nexo_copia(d, a.p, a.n); e->ReleasePrimitiveArrayCritical(r, d, 0); } } munmap(a.p, a.n); bytesCache -= (long)a.n; return r; }
static void jQuadro(JNIEnv *, jclass, jfloat ms) { std::lock_guard<std::mutex> g(mS); if (sessao && fRel && ms > 0.1f) fRel(sessao, (int64_t)(ms * 1e6f)); }
static void jLiga(JNIEnv *, jclass, jboolean on) { ligado = on; if (on) { pthread_t t; if (!pthread_create(&t, nullptr, aquece, nullptr)) pthread_detach(t); } }
static void jAlvo(JNIEnv *, jclass, jint fps) { alvoNs = 1000000000LL / (fps > 0 ? fps : 60); std::lock_guard<std::mutex> g(mS); if (sessao && fAlvo) fAlvo(sessao, alvoNs); }
static jstring jEstado(JNIEnv *e, jclass) { char b[200]; snprintf(b, 200, "{\"nucleos\":%d,\"rapidos\":%d,\"threads\":%d,\"adpf\":%s,\"ligado\":%s,\"cacheKB\":%ld}", nCpus, nRapidos, nThreads.load(), sessao ? "true" : "false", ligado ? "true" : "false", bytesCache.load() / 1024); return e->NewStringUTF(b); }
extern "C" JNIEXPORT jint JNI_OnLoad(JavaVM *vm, void *) { JNIEnv *e; if (vm->GetEnv((void **)&e, JNI_VERSION_1_6) != JNI_OK) return -1; jclass c = e->FindClass(CLASSE); if (!c) return -1; static const JNINativeMethod m[] = {{"iniciar", "(Landroid/content/res/AssetManager;[Ljava/lang/String;)V", (void *)jIniciar}, {"ler", "(Ljava/lang/String;)[B", (void *)jLer}, {"quadro", "(F)V", (void *)jQuadro}, {"liga", "(Z)V", (void *)jLiga}, {"alvo", "(I)V", (void *)jAlvo}, {"estado", "()Ljava/lang/String;", (void *)jEstado}}; return e->RegisterNatives(c, m, 6) == 0 ? JNI_VERSION_1_6 : -1; }
