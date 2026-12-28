/*!
 * sound-engine.js: engine de som para a Web Audio API, sem dependências.
 *
 *   const engine = await SoundEngine.create();        // dentro de um clique
 *   engine.explosion({ size: 1.2 });
 *
 *   const flanger = engine.createFlanger({ rate: 0.3 });
 *   fonte.connect(flanger.input);
 *   flanger.output.connect(engine.input);
 *
 * Sons     explosion  kick  drum  note  sweep  puck  play
 *          Recebem { time, destination, ... } e devolvem uma voz com stop() e onended.
 * Efeitos  createReverb  createDelay  createChorus  createFlanger  createPhaser  createDistortion
 *          createEqualizer  createFilter  createCompressor  createLimiter  createOrbit
 *          Todos têm input, output, set({ ... }) e dispose().
 * Ritmo    createSequencer({ bpm, steps, onStep(passo, time) }) com start() e stop()
 * Saída    engine.master: setVolume(0 a 1), setDrive(dB), enable('eq' | 'compressor' | 'limiter', liga)
 *
 * Os valores padrão de cada efeito estão em "static defaults"; os dos sons, na assinatura do método.
 */
(function (root) {
  'use strict';

  const TAU = Math.PI * 2;
  const SILENCE = 0.0001; // -80 dB. exponentialRampToValueAtTime não aceita 0.
  const LEAD = 0.02; // margem para o ataque não cair no passado

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const dbToGain = (db) => Math.pow(10, db / 20);
  const gainToDb = (gain) => 20 * Math.log10(Math.max(gain, 1e-9));
  const isOffline = (ctx) =>
    typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext;

  /** Aleatório com semente: o mesmo número gera sempre o mesmo som. */
  function createRandom(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ------------------------------------------------------------------ Worklet
  // Roda na thread de áudio. Só o que os nós nativos não conseguem fazer.

  const WORKLET_SOURCE = `
'use strict';

// Limiter com lookahead: quando o pico chega à saída, o ganho já desceu.
// Nenhuma amostra passa do teto.
class LimiterProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'ceiling', defaultValue: -1, minValue: -60, maxValue: 60, automationRate: 'k-rate' },
      { name: 'release', defaultValue: 0.12, minValue: 0.005, maxValue: 3, automationRate: 'k-rate' },
    ];
  }

  constructor(options) {
    super();
    const { lookahead = 0.005 } = options.processorOptions || {};
    const size = Math.max(8, Math.round(lookahead * sampleRate));
    this.size = size;
    this.delay = [new Float32Array(size), new Float32Array(size)];
    this.window = new Float64Array(size).fill(1);
    this.sum = size;
    this.queueGain = new Float64Array(size + 1);
    this.queueTime = new Float64Array(size + 1);
    this.head = 0;
    this.count = 0;
    this.time = 0;
    this.pos = 0;
    this.gain = 1;
    this.lowest = 1;
    this.blocks = 0;
    this.alive = true;
    this.port.onmessage = () => (this.alive = false);
  }

  process(inputs, outputs, parameters) {
    const left = inputs[0][0];
    const right = inputs[0][1] || left;
    const [outLeft, outRight] = outputs[0];
    const { size, delay, window, queueGain, queueTime } = this;
    const capacity = size + 1;
    const ceiling = Math.pow(10, parameters.ceiling[0] / 20);
    const release = 1 - Math.exp(-1 / (parameters.release[0] * sampleRate));

    for (let i = 0; i < outLeft.length; i++) {
      let l = left ? left[i] : 0;
      let r = right ? right[i] : 0;
      let peak = Math.max(Math.abs(l), Math.abs(r));
      if (!(peak < 1e6)) { l = 0; r = 0; peak = 0; } // NaN ou infinito travaria o limiter
      const wanted = peak > ceiling ? ceiling / peak : 1;

      // Menor ganho pedido dentro da janela (fila monotônica).
      while (this.count && queueGain[(this.head + this.count - 1) % capacity] >= wanted) this.count--;
      const tail = (this.head + this.count) % capacity;
      queueGain[tail] = wanted;
      queueTime[tail] = this.time;
      this.count++;
      if (queueTime[this.head] <= this.time - size) {
        this.head = (this.head + 1) % capacity;
        this.count--;
      }
      const target = queueGain[this.head];

      // Prende na hora, solta devagar.
      this.gain = target < this.gain ? target : this.gain + (target - this.gain) * release;

      // Média móvel: o degrau vira rampa e termina junto com o pico.
      this.sum += this.gain - window[this.pos];
      window[this.pos] = this.gain;
      delay[0][this.pos] = l;
      delay[1][this.pos] = r;
      this.pos = (this.pos + 1) % size;
      if (this.pos === 0) this.sum = window.reduce((total, value) => total + value, 0);

      const gain = this.sum / size;
      if (gain < this.lowest) this.lowest = gain;
      outLeft[i] = delay[0][this.pos] * gain;
      if (outRight) outRight[i] = delay[1][this.pos] * gain;
      this.time++;
    }

    if (++this.blocks === 8) {
      this.port.postMessage(this.lowest);
      this.lowest = 1;
      this.blocks = 0;
    }
    return this.alive;
  }
}
registerProcessor('engine-limiter', LimiterProcessor);

// Flanger. Num loop de nós nativos o feedback ganha pelo menos 128 amostras
// (cerca de 2,7 ms) de atraso extra, e 1 ms vira 3,7 ms. Aqui o loop é amostra a amostra.
class FlangerProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'rate', defaultValue: 0.3, minValue: 0, maxValue: 20, automationRate: 'k-rate' },
      { name: 'depth', defaultValue: 0.7, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'feedback', defaultValue: 0.5, minValue: -0.95, maxValue: 0.95, automationRate: 'k-rate' },
      { name: 'mix', defaultValue: 0.5, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
    ];
  }

  constructor(options) {
    super();
    const { minDelay, maxDelay } = options.processorOptions;
    this.minDelay = minDelay;
    this.span = maxDelay / minDelay;
    const size = 2 ** Math.ceil(Math.log2(maxDelay * sampleRate + 8));
    this.mask = size - 1;
    this.lines = [new Float32Array(size), new Float32Array(size)];
    this.write = 0;
    this.phase = 0;
    this.blocks = 0;
    this.now = [minDelay, minDelay];
    this.alive = true;
    this.port.onmessage = () => (this.alive = false);
  }

  process(inputs, outputs, parameters) {
    const input = inputs[0];
    const output = outputs[0];
    const { mask } = this;
    const step = parameters.rate[0] / sampleRate;
    const target = { depth: parameters.depth[0], feedback: parameters.feedback[0], mix: parameters.mix[0] };
    const now = this.current || (this.current = { ...target });
    const ease = 1 - Math.exp(-1 / (0.01 * sampleRate));

    for (let i = 0; i < output[0].length; i++) {
      // Desliza a cada amostra. Em degraus de 128, mexer num controle faria o som chiar.
      now.depth += (target.depth - now.depth) * ease;
      now.feedback += (target.feedback - now.feedback) * ease;
      now.mix += (target.mix - now.mix) * ease;
      const { depth, feedback, mix } = now;
      const level = Math.sqrt(1 - feedback * feedback); // compensa a ressonância
      this.phase += step;
      if (this.phase >= 1) this.phase -= 1;
      for (let ch = 0; ch < output.length; ch++) {
        const line = this.lines[ch];
        const source = input[ch] || input[0];
        const x = source ? source[i] : 0;
        const lfo = 0.5 - 0.5 * Math.cos(2 * Math.PI * (this.phase + ch * 0.25));
        const seconds = this.minDelay * Math.pow(this.span, lfo * depth);
        this.now[ch] = seconds;

        // Leitura fracionária com interpolação cúbica.
        const at = this.write - seconds * sampleRate;
        const base = Math.floor(at);
        const f = at - base;
        const a = line[(base - 1) & mask];
        const b = line[base & mask];
        const c = line[(base + 1) & mask];
        const d = line[(base + 2) & mask];
        const wet = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));

        line[this.write & mask] = x + wet * feedback;
        output[ch][i] = x * (1 - mix) + wet * mix * level;
      }
      this.write++;
    }

    if (++this.blocks === 6) {
      this.port.postMessage(this.now);
      this.blocks = 0;
    }
    return this.alive;
  }
}
registerProcessor('engine-flanger', FlangerProcessor);
`;

  /** Carrega os processadores. Devolve false onde não há AudioWorklet (http sem TLS, por exemplo). */
  async function loadWorklet(ctx) {
    if (!ctx.audioWorklet || typeof AudioWorkletNode === 'undefined') return false;
    const blob = URL.createObjectURL(new Blob([WORKLET_SOURCE], { type: 'text/javascript' }));
    // blob: é o mais aceito em sites com CSP, mas o Chrome o recusa numa página aberta por file://.
    for (const url of [blob, `data:text/javascript;charset=utf-8,${encodeURIComponent(WORKLET_SOURCE)}`]) {
      try {
        await ctx.audioWorklet.addModule(url);
        URL.revokeObjectURL(blob);
        return true;
      } catch {
        // tenta o próximo
      }
    }
    URL.revokeObjectURL(blob);
    return false;
  }

  /** Desconectar não basta: o processador só para de rodar quando process() devolve false. */
  function retire(node) {
    node.disconnect();
    node.port.onmessage = null;
    node.port.postMessage('stop');
  }

  /**
   * Base HRTF de cada taxa de amostragem, carregada uma vez e mantida viva.
   * O Chromium (medido na versão 153) entra em impasse se um render offline começa enquanto a base ainda
   * está carregando: o render nunca termina e a página pode congelar. Nenhum evento avisa o fim da carga,
   * então quem vai renderizar carrega antes e espera. Sem espera travou em 1 de cada 50 cargas; com 250 ms,
   * em nenhuma de 1235.
   */
  const hrtfBases = new Map();
  function loadHRTF(rate) {
    if (!hrtfBases.has(rate)) {
      const panner = new OfflineAudioContext(1, 1, rate).createPanner();
      panner.panningModel = 'HRTF';
      hrtfBases.set(rate, { panner, ready: new Promise((resolve) => setTimeout(resolve, 250)) });
    }
    return hrtfBases.get(rate).ready;
  }

  /**
   * Um convolutor segura dezenas de MB que o coletor de lixo do navegador não enxerga.
   * Esvaziar o buffer devolve essa memória na hora.
   */
  function unload(convolver) {
    convolver.disconnect();
    convolver.buffer = null;
  }

  // ------------------------------------------------------------------ Buffers

  function createNoiseBuffer(ctx, { color = 'white', duration = 2, seed = 1 } = {}) {
    const length = Math.ceil(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    const random = createRandom(seed);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = random() * 2 - 1;
      if (color === 'pink') {
        // Filtro de Paul Kellet: -3 dB por oitava.
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.2;
      } else {
        data[i] = white;
      }
    }
    return buffer;
  }

  /** Resposta ao impulso sintética: ruído que decai e perde agudos com o tempo. */
  function createImpulse(ctx, { duration = 2.5, decay = 2.5, damping = 0.5, seed = 7 } = {}) {
    const rate = ctx.sampleRate;
    const length = Math.max(2, Math.ceil(rate * duration));
    const buffer = ctx.createBuffer(2, length, rate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      const random = createRandom(seed + channel * 101); // canais diferentes = cauda larga
      let smooth = 1;
      let low = 0;
      for (let i = 0; i < length; i++) {
        const progress = i / length;
        if (i % 32 === 0) {
          const cutoff = 16000 * Math.pow(0.06, progress * damping * 2);
          smooth = 1 - Math.exp((-TAU * cutoff) / rate);
        }
        low += smooth * (random() * 2 - 1 - low);
        data[i] = low * Math.pow(1 - progress, decay);
      }
    }
    return buffer;
  }

  /** Estilhaços: grãos curtos e ressonantes que rareiam com o tempo. */
  function createDebris(ctx, { duration = 2, grains = 130, seed = 3 } = {}) {
    const rate = ctx.sampleRate;
    const length = Math.ceil(rate * duration);
    const buffer = ctx.createBuffer(2, length, rate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);
    const random = createRandom(seed);
    for (let g = 0; g < grains; g++) {
      const start = -Math.log(1 - random() * 0.985) * duration * 0.2;
      const frequency = 450 * Math.pow(14, random());
      const decay = 0.0015 + 0.02 * random() ** 2;
      const level = (0.2 + 0.8 * random() ** 3) * Math.exp(-start / (duration * 0.45));
      const angle = random() * (Math.PI / 2);
      const gainLeft = Math.cos(angle) * level;
      const gainRight = Math.sin(angle) * level;
      const first = Math.floor(start * rate);
      const count = Math.min(length - first, Math.ceil(decay * 7 * rate));
      // Seno e decaimento por recorrência: o mesmo resultado de sin() e exp(), várias vezes mais rápido.
      const angleStep = (TAU * frequency) / rate;
      const turn = 2 * Math.cos(angleStep);
      const fade = Math.exp(-1 / (decay * rate));
      let sine = 0;
      let before = -Math.sin(angleStep);
      let envelope = 1;
      for (let i = 0; i < count; i++) {
        const sample = (0.55 * sine + 0.45 * (random() * 2 - 1)) * envelope;
        left[first + i] += sample * gainLeft;
        right[first + i] += sample * gainRight;
        const next = turn * sine - before;
        before = sine;
        sine = next;
        envelope *= fade;
      }
    }
    return buffer;
  }

  // --------------------------------------------------------------- Percussão
  // tone: senoide que cai de afinação · noise: ruído filtrado · metal: parciais inarmônicos.
  // decay é o tempo até -80 dB.

  const DRUMS = {
    kick: {
      tone: { from: 120, to: 40, drop: 0.15, decay: 0.4, level: 0.5 },
      noise: { type: 'bandpass', frequency: 3200, Q: 0.8, decay: 0.009, level: 0.17 },
    },
    snare: {
      tone: { from: 260, to: 180, drop: 0.04, decay: 0.2, level: 0.25 },
      noise: { type: 'highpass', frequency: 1400, decay: 0.26, level: 0.23 },
    },
    hat: { noise: { type: 'highpass', frequency: 8000, decay: 0.09, level: 0.17 } },
    zabumba: {
      tone: { from: 118, to: 62, drop: 0.08, decay: 0.7, level: 0.5 },
      noise: { type: 'lowpass', frequency: 500, decay: 0.06, level: 0.27 },
    },
    bacalhau: {
      tone: { from: 460, to: 360, drop: 0.02, decay: 0.06, level: 0.14 },
      noise: { type: 'bandpass', frequency: 2400, Q: 1.2, decay: 0.07, level: 0.5 },
    },
    triangulo: { metal: { base: 1310, decay: 1.4, level: 0.042 } },
    trianguloAbafado: { metal: { base: 1310, decay: 0.09, level: 0.05 } },
  };

  // Proporções e pesos dos parciais do triângulo. Por não serem múltiplos inteiros, soam metálicos.
  const METAL = [[1, 0.5], [2.41, 1], [3.19, 0.7], [4.27, 0.8], [5.43, 0.5], [6.79, 0.35], [8.21, 0.2]];

  // ------------------------------------------------------------------- Curvas

  const CURVES = {
    soft: (x) => Math.tanh(x),
    hard: (x) => clamp(x, -1, 1),
    fold: (x) => {
      const y = (((x + 1) % 4) + 4) % 4;
      return y < 2 ? y - 1 : 3 - y;
    },
    sine: (x) => Math.sin((x * Math.PI) / 2),
    tube: (x) => (x >= 0 ? 1 - Math.exp(-x) : -0.55 * (1 - Math.exp(x / 0.55))), // assimétrica: harmônicos pares
  };

  /**
   * Curva para WaveShaperNode cobrindo entradas de -range a +range.
   * O número ímpar de pontos põe o zero bem no centro: silêncio entra, silêncio sai.
   */
  function createCurve(shape, range = 1, points = 4097) {
    const curve = new Float32Array(points);
    for (let i = 0; i < points; i++) curve[i] = shape(((i * 2) / (points - 1) - 1) * range);
    return curve;
  }

  /** LFO com fase inicial: sen(wt + f) = sen f · cos wt + cos f · sen wt. */
  function createLFO(ctx, rate, phase = 0) {
    const osc = ctx.createOscillator();
    osc.setPeriodicWave(
      ctx.createPeriodicWave(new Float32Array([0, Math.sin(phase)]), new Float32Array([0, Math.cos(phase)]), {
        disableNormalization: true,
      }),
    );
    osc.frequency.value = rate;
    return osc;
  }

  // ------------------------------------------------------------------ Efeitos

  class Effect {
    constructor(engine, params) {
      this.engine = engine;
      this.ctx = engine.ctx;
      this.input = this.ctx.createGain();
      this.output = this.ctx.createGain();
      this.params = { ...this.constructor.defaults, ...params };
      this.sources = [];
      this.ready = false;
    }

    gain(value = 1) {
      const node = this.ctx.createGain();
      node.gain.value = value;
      return node;
    }

    filter(type, frequency, Q = 0.707) {
      const node = this.ctx.createBiquadFilter();
      node.type = type;
      node.frequency.value = frequency;
      node.Q.value = Q;
      return node;
    }

    lfo(rate, phase, time = 0) {
      const osc = createLFO(this.ctx, rate, phase);
      osc.start(time);
      this.sources.push(osc);
      return osc;
    }

    /** Na criação aplica direto; depois desliza, para o ajuste não estalar. */
    glide(param, value, seconds = 0.015) {
      if (this.ready) param.setTargetAtTime(value, this.ctx.currentTime, seconds);
      else param.value = value;
    }

    start() {
      this.update(this.params);
      this.ready = true;
    }

    set(changes) {
      Object.assign(this.params, changes);
      this.update(changes);
      return this;
    }

    dispose() {
      this.sources.forEach((source) => {
        source.stop();
        source.disconnect();
      });
      this.input.disconnect();
      this.output.disconnect();
    }
  }

  class Reverb extends Effect {
    static defaults = { duration: 2.5, decay: 2.5, damping: 0.5, predelay: 0.01, dry: 1, wet: 0.35 };

    constructor(engine, params) {
      super(engine, params);
      this.dry = this.gain();
      this.wet = this.gain();
      this.tails = []; // a última é a atual; durante uma troca, a anterior ainda soa
      this.predelay = this.ctx.createDelay(0.5);
      this.input.connect(this.dry).connect(this.output);
      this.input.connect(this.predelay);
      this.wet.connect(this.output);
      this.start();
    }

    update(changes) {
      const { params } = this;
      this.glide(this.dry.gain, params.dry);
      this.glide(this.wet.gain, params.wet);
      this.glide(this.predelay.delayTime, params.predelay);
      if (!('duration' in changes || 'decay' in changes || 'damping' in changes)) return;
      // Arrastar um slider pede dezenas de trocas por segundo. Faz uma de cada vez e termina na última.
      if (this.timer) this.stale = true;
      else this.swap();
    }

    /** Troca a resposta ao impulso com crossfade, sem cortar a cauda que está soando. */
    swap() {
      const { duration, decay, damping } = this.params;
      const live = this.ready && !isOffline(this.ctx);
      const convolver = this.engine.convolver(this.engine.impulse({ duration, decay, damping }));
      const fade = this.gain(live ? 0 : 1);
      this.predelay.connect(convolver).connect(fade).connect(this.wet);
      this.tails.push({ convolver, fade });
      if (!live) {
        this.prune(1);
        return;
      }
      this.glide(fade.gain, 1, 0.03);
      this.glide(this.tails[0].fade.gain, 0, 0.03);
      this.timer = setTimeout(() => {
        this.timer = 0;
        this.prune(1);
        if (!this.stale) return;
        this.stale = false;
        this.swap();
      }, 250);
    }

    prune(keep) {
      while (this.tails.length > keep) {
        const { convolver, fade } = this.tails.shift();
        this.predelay.disconnect(convolver);
        fade.disconnect();
        unload(convolver);
      }
    }

    dispose() {
      clearTimeout(this.timer);
      super.dispose();
      this.prune(0);
    }
  }

  /**
   * mode: 'mono'; 'stereo', com a direita 1,5 vez mais lenta; ou 'pingpong', alternando os lados.
   * Slapback é mono com feedback 0 e 60 a 140 ms.
   */
  class Delay extends Effect {
    static defaults = { mode: 'mono', time: 0.3, feedback: 0.4, tone: 5000, dry: 1, wet: 0.5 };
    static SPREAD = 1.5;

    constructor(engine, params) {
      super(engine, params);
      const { ctx } = this;
      this.dry = this.gain();
      this.wet = this.gain();
      this.input.connect(this.dry).connect(this.output);
      this.wet.connect(this.output);

      const line = () => {
        const delay = ctx.createDelay(3);
        const tone = this.filter('lowpass', this.params.tone); // cada repetição perde brilho
        const pan = ctx.createStereoPanner();
        delay.connect(tone).connect(pan).connect(this.wet);
        return { delay, tone, pan };
      };
      this.a = line();
      this.b = line();
      this.feed = this.gain(0); // entrada -> b
      this.loopA = this.gain(0); // a -> a
      this.loopB = this.gain(0); // b -> b
      this.across = this.gain(0); // a -> b
      this.back = this.gain(0); // b -> a
      this.input.connect(this.a.delay);
      this.input.connect(this.feed).connect(this.b.delay);
      this.a.tone.connect(this.loopA).connect(this.a.delay);
      this.b.tone.connect(this.loopB).connect(this.b.delay);
      this.a.tone.connect(this.across).connect(this.b.delay);
      this.b.tone.connect(this.back).connect(this.a.delay);
      this.start();
    }

    update() {
      const { mode, time, tone, dry, wet } = this.params;
      const feedback = clamp(this.params.feedback, 0, 0.95); // 1 ou mais nunca para de crescer
      const pingpong = mode === 'pingpong';
      const stereo = mode === 'stereo';
      this.glide(this.dry.gain, dry);
      this.glide(this.wet.gain, wet);
      this.glide(this.feed.gain, stereo ? 1 : 0);
      this.glide(this.loopA.gain, pingpong ? 0 : feedback);
      this.glide(this.loopB.gain, stereo ? feedback : 0);
      this.glide(this.across.gain, pingpong ? feedback : 0);
      this.glide(this.back.gain, pingpong ? feedback : 0);
      this.glide(this.a.pan.pan, mode === 'mono' ? 0 : -0.9);
      this.glide(this.b.pan.pan, 0.9);
      this.glide(this.a.delay.delayTime, time, 0.06);
      this.glide(this.b.delay.delayTime, stereo ? time * Delay.SPREAD : time, 0.06);
      this.glide(this.a.tone.frequency, tone);
      this.glide(this.b.tone.frequency, tone);
    }
  }

  /**
   * Três vozes com LFOs a 120 graus.
   * depth controla o desvio de afinação (0 a 30 cents), não o tempo do delay:
   * assim o chorus continua afinado em qualquer velocidade.
   */
  class Chorus extends Effect {
    static defaults = { rate: 0.8, depth: 0.5, mix: 0.5 };
    static MAX_CENTS = 30;
    static TAPS = [0.02, 0.024, 0.028];

    static swing({ rate, depth }) {
      const ratio = Math.pow(2, (depth * Chorus.MAX_CENTS) / 1200) - 1;
      return Math.min(ratio / (TAU * rate), 0.015);
    }

    constructor(engine, params) {
      super(engine, params);
      this.dry = this.gain();
      this.wet = this.gain();
      this.input.connect(this.dry).connect(this.output);
      this.wet.connect(this.output);
      this.voices = Chorus.TAPS.map((time, i) => {
        const delay = this.ctx.createDelay(0.1);
        delay.delayTime.value = time;
        const lfo = this.lfo(this.params.rate, (i * TAU) / 3);
        const swing = this.gain(0);
        const pan = this.ctx.createStereoPanner();
        pan.pan.value = (i - 1) * 0.8;
        lfo.connect(swing).connect(delay.delayTime);
        this.input.connect(delay).connect(pan).connect(this.wet);
        return { lfo, swing };
      });
      this.probe = createProbe(this.ctx, this.voices[0].lfo);
      this.start();
    }

    update() {
      const { rate, mix } = this.params;
      const swing = Chorus.swing(this.params);
      this.glide(this.dry.gain, Math.cos((mix * Math.PI) / 2));
      this.glide(this.wet.gain, Math.sin((mix * Math.PI) / 2) / Math.sqrt(3));
      for (const voice of this.voices) {
        this.glide(voice.lfo.frequency, rate);
        this.glide(voice.swing.gain, swing);
      }
    }
  }

  class Flanger extends Effect {
    static defaults = { rate: 0.25, depth: 0.8, feedback: 0.6, mix: 0.5 };
    static MIN_DELAY = 0.0004;
    static MAX_DELAY = 0.005;

    constructor(engine, params) {
      super(engine, params);
      this.delays = [Flanger.MIN_DELAY, Flanger.MIN_DELAY];
      if (engine.worklet) this.buildWorklet();
      else this.buildNative();
      this.start();
    }

    buildWorklet() {
      this.node = new AudioWorkletNode(this.ctx, 'engine-flanger', {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
        processorOptions: { minDelay: Flanger.MIN_DELAY, maxDelay: Flanger.MAX_DELAY },
      });
      this.node.port.onmessage = (event) => (this.delays = event.data);
      this.input.connect(this.node).connect(this.output);
    }

    /** Reserva para navegador sem AudioWorklet: o loop fica mais longo, mas funciona. */
    buildNative() {
      const { ctx } = this;
      this.dry = this.gain();
      this.wet = this.gain();
      this.input.connect(this.dry).connect(this.output);
      this.wet.connect(this.output);
      this.delay = ctx.createDelay(0.05);
      this.delay.delayTime.value = 0.0035;
      this.loop = this.gain(0);
      this.swing = this.gain(0);
      this.osc = this.lfo(this.params.rate, 0);
      this.osc.connect(this.swing).connect(this.delay.delayTime);
      this.input.connect(this.delay).connect(this.wet);
      this.delay.connect(this.loop).connect(this.delay);
    }

    update() {
      const { rate, depth, mix } = this.params;
      const feedback = clamp(this.params.feedback, -0.95, 0.95);
      if (this.node) {
        const { parameters } = this.node;
        this.glide(parameters.get('rate'), rate);
        this.glide(parameters.get('depth'), depth);
        this.glide(parameters.get('feedback'), feedback);
        this.glide(parameters.get('mix'), mix);
        return;
      }
      this.glide(this.dry.gain, 1 - mix);
      this.glide(this.wet.gain, mix * Math.sqrt(1 - feedback * feedback));
      this.glide(this.loop.gain, feedback);
      this.glide(this.swing.gain, 0.0025 * depth);
      this.glide(this.osc.frequency, rate);
    }

    dispose() {
      super.dispose();
      if (this.node) retire(this.node);
    }
  }

  /** Cascata de allpass. O LFO entra em detune (cents), então a varredura é musical. */
  class Phaser extends Effect {
    static defaults = { rate: 0.4, depth: 0.7, stages: 6, center: 900, mix: 0.5 };
    static MAX_STAGES = 8;
    static SWEEP_CENTS = 2400;
    static Q = 0.6;

    static spread(center, index) {
      return center * Math.pow(1.35, index - 3.5);
    }

    constructor(engine, params) {
      super(engine, params);
      this.dry = this.gain();
      this.wet = this.gain();
      this.input.connect(this.dry).connect(this.output);
      this.wet.connect(this.output);
      const split = this.ctx.createChannelSplitter(2);
      const merge = this.ctx.createChannelMerger(2);
      const stereo = this.gain();
      stereo.channelCount = 2;
      stereo.channelCountMode = 'explicit';
      this.input.connect(stereo).connect(split);
      merge.connect(this.wet);
      this.sides = [0, 1].map((side) => {
        const lfo = this.lfo(this.params.rate, (side * TAU) / 4);
        const sweep = this.gain(0);
        lfo.connect(sweep);
        const taps = [];
        const chain = [];
        let previous = null;
        for (let i = 0; i < Phaser.MAX_STAGES; i++) {
          const stage = this.filter('allpass', Phaser.spread(this.params.center, i), Phaser.Q);
          sweep.connect(stage.detune);
          if (previous) previous.connect(stage);
          else split.connect(stage, side);
          const tap = this.gain(0);
          stage.connect(tap).connect(merge, 0, side);
          taps.push(tap);
          chain.push(stage);
          previous = stage;
        }
        return { lfo, sweep, taps, chain };
      });
      this.probe = createProbe(this.ctx, this.sides[0].lfo);
      this.start();
    }

    update() {
      const { rate, depth, mix, stages, center } = this.params;
      this.glide(this.dry.gain, 1 - mix);
      this.glide(this.wet.gain, mix);
      for (const { lfo, sweep, taps, chain } of this.sides) {
        chain.forEach((stage, i) => this.glide(stage.frequency, Phaser.spread(center, i)));
        this.glide(lfo.frequency, rate);
        this.glide(sweep.gain, depth * Phaser.SWEEP_CENTS);
        taps.forEach((tap, i) => this.glide(tap.gain, i === stages - 1 ? 1 : 0));
      }
    }
  }

  /** type: 'soft', 'hard', 'fold', 'sine' ou 'tube'. drive em dB. */
  class Distortion extends Effect {
    static defaults = { type: 'soft', drive: 24, tone: 6000, mix: 1 };
    static RANGE = 128;

    /**
     * Ganho de saída que devolve a energia de um sinal médio de -24 dBFS, o nível dos sons da engine.
     * O drive passa a mudar bem mais o timbre do que o volume.
     */
    static compensation(type, drive) {
      const sigma = 0.063;
      const push = dbToGain(drive);
      let power = 0;
      let weight = 0;
      for (let z = -4; z <= 4; z += 0.05) {
        const w = Math.exp((-z * z) / 2);
        power += w * CURVES[type](z * sigma * push) ** 2;
        weight += w;
      }
      return sigma / Math.sqrt(power / weight);
    }

    constructor(engine, params) {
      super(engine, params);
      const { ctx } = this;
      this.push = this.gain();
      this.block = this.filter('highpass', 20); // tira o DC das curvas assimétricas
      this.tone = this.filter('lowpass', this.params.tone);
      this.wet = this.gain();
      this.input.connect(this.push);
      this.block.connect(this.tone).connect(this.wet).connect(this.output);

      // O oversampling atrasa o sinal. O caminho seco passa por um shaper linear
      // igual, para os dois chegarem juntos e a mistura não cancelar frequências.
      const down = this.gain(1 / 8);
      const linear = ctx.createWaveShaper();
      linear.curve = createCurve((x) => x, 1, 3);
      linear.oversample = '4x';
      const up = this.gain(8);
      this.dry = this.gain(0);
      this.input.connect(down).connect(linear).connect(up).connect(this.dry).connect(this.output);
      this.start();
    }

    update(changes) {
      const { type, drive, tone, mix } = this.params;
      if ('type' in changes) this.swap(type);
      this.glide(this.push.gain, dbToGain(drive) / Distortion.RANGE);
      this.glide(this.stage.level.gain, Distortion.compensation(type, drive));
      this.glide(this.tone.frequency, tone);
      this.glide(this.wet.gain, mix);
      this.glide(this.dry.gain, 1 - mix);
    }

    /** A especificação só permite definir a curva uma vez por nó. Trocar de tipo é trocar de nó, com crossfade. */
    swap(type) {
      const shaper = this.ctx.createWaveShaper();
      shaper.curve = this.engine.curve(type, Distortion.RANGE, 65537);
      shaper.oversample = '4x';
      const level = this.gain(0);
      this.push.connect(shaper).connect(level).connect(this.block);
      const previous = this.stage;
      this.stage = { shaper, level };
      if (!previous) return;
      this.glide(previous.level.gain, 0);
      setTimeout(() => {
        this.push.disconnect(previous.shaper);
        previous.level.disconnect();
      }, 150);
    }
  }

  class Equalizer extends Effect {
    static defaults = { low: 0, mid: 0, high: 0 };

    constructor(engine, params) {
      super(engine, params);
      this.low = this.filter('lowshelf', 200);
      this.mid = this.filter('peaking', 1000, 0.8);
      this.high = this.filter('highshelf', 8000);
      this.input.connect(this.low).connect(this.mid).connect(this.high).connect(this.output);
      this.start();
    }

    update() {
      this.glide(this.low.gain, this.params.low);
      this.glide(this.mid.gain, this.params.mid);
      this.glide(this.high.gain, this.params.high);
    }

    /** Resposta somada das três bandas, em dB. */
    response(frequencies) {
      return responseOf([this.low, this.mid, this.high], frequencies);
    }
  }

  /**
   * Um BiquadFilterNode com ajuste suave. type: 'lowpass', 'highpass', 'bandpass', 'notch',
   * 'peaking', 'lowshelf', 'highshelf' ou 'allpass'. gain só vale para peaking e shelves.
   */
  class Filter extends Effect {
    static defaults = { type: 'lowpass', frequency: 1200, Q: 1, gain: 6 };

    constructor(engine, params) {
      super(engine, params);
      this.start();
    }

    update(changes) {
      if ('type' in changes) {
        this.swap();
        return;
      }
      const { frequency, Q, gain } = this.params;
      this.glide(this.node.frequency, frequency);
      this.glide(this.node.Q, Q);
      this.glide(this.node.gain, gain);
    }

    /** Mudar o tipo no mesmo nó estala. Entra um filtro novo enquanto o antigo sai. */
    swap() {
      const { type, frequency, Q, gain } = this.params;
      const node = this.filter(type, frequency, Q);
      node.gain.value = gain;
      const fade = this.gain(this.ready ? 0 : 1);
      this.input.connect(node).connect(fade).connect(this.output);
      const previous = { node: this.node, fade: this.fade };
      Object.assign(this, { node, fade });
      if (!previous.node) return;
      this.glide(fade.gain, 1);
      this.glide(previous.fade.gain, 0);
      setTimeout(() => {
        this.input.disconnect(previous.node);
        previous.fade.disconnect();
      }, 150);
    }

    response(frequencies) {
      return responseOf([this.node], frequencies);
    }
  }

  /** Curva em dB de um ou mais filtros em série, lida dos próprios nós. */
  function responseOf(filters, frequencies) {
    const total = new Float32Array(frequencies.length).fill(1);
    const magnitude = new Float32Array(frequencies.length);
    const phase = new Float32Array(frequencies.length);
    for (const filter of filters) {
      filter.getFrequencyResponse(frequencies, magnitude, phase);
      for (let i = 0; i < total.length; i++) total[i] *= magnitude[i];
    }
    return total.map(gainToDb);
  }

  class Compressor extends Effect {
    static defaults = { threshold: -12, ratio: 3, attack: 0.01, release: 0.15, makeup: 0 };

    /**
     * O DynamicsCompressorNode soma sozinho um ganho de (1 / ganho em 0 dBFS)^0,6.
     * Com knee 0 a conta é exata, e dá para descontar.
     */
    static builtInGain(threshold, ratio) {
      return -0.6 * threshold * (1 - 1 / ratio);
    }

    constructor(engine, params) {
      super(engine, params);
      this.node = this.ctx.createDynamicsCompressor();
      this.node.knee.value = 0; // o padrão é 30 dB e quase anula o ratio
      this.trim = this.gain();
      this.input.connect(this.node).connect(this.trim).connect(this.output);
      this.move = { from: { ...this.params }, to: { ...this.params }, start: 0 };
      this.start();
    }

    get reduction() {
      return this.node.reduction;
    }

    update() {
      const { threshold, ratio, attack, release, makeup } = this.params;
      this.glide(this.node.attack, attack);
      this.glide(this.node.release, release);
      this.glide(this.output.gain, dbToGain(makeup));
      const { to } = this.move;
      if (!this.ready) this.place(threshold, ratio);
      else if (threshold !== to.threshold || ratio !== to.ratio) this.slide({ threshold, ratio });
    }

    /** Limiar, proporção e o desconto do ganho embutido, sempre juntos. */
    place(threshold, ratio, time) {
      const discount = dbToGain(-Compressor.builtInGain(threshold, ratio));
      const write = (param, value) => (time === undefined ? (param.value = value) : param.setValueAtTime(value, time));
      write(this.node.threshold, threshold);
      write(this.node.ratio, ratio);
      write(this.trim.gain, discount);
    }

    /**
     * O ganho embutido salta a cada bloco de 128 amostras enquanto limiar ou proporção mudam.
     * O desconto dá os mesmos degraus nos mesmos blocos, e o produto dos dois fica liso.
     */
    slide(to) {
      const { from, to: goal, start } = this.move;
      const now = this.ctx.currentTime;
      const block = 128 / this.ctx.sampleRate;
      const steps = 12;
      const between = (a, b, k) => ({
        threshold: a.threshold + (b.threshold - a.threshold) * k,
        ratio: 1 / (1 / a.ratio + (1 / b.ratio - 1 / a.ratio) * k),
      });
      const here = between(from, goal, clamp((now - start) / (steps * block), 0, 1)); // pode haver um ajuste a caminho
      for (const param of [this.node.threshold, this.node.ratio, this.trim.gain]) param.cancelScheduledValues(now);
      for (let i = 1; i <= steps; i++) {
        const { threshold, ratio } = between(here, to, i / steps);
        this.place(threshold, ratio, now + (i + 1) * block - 0.5 / this.ctx.sampleRate);
      }
      this.move = { from: here, to, start: now + block };
    }
  }

  /** drive empurra o sinal contra o teto; ceiling é o pico máximo na saída, em dBFS. */
  class Limiter extends Effect {
    static defaults = { ceiling: -1, release: 0.12, drive: 0 };

    constructor(engine, params) {
      super(engine, params);
      this.lowest = 1;
      if (engine.worklet) {
        this.node = new AudioWorkletNode(this.ctx, 'engine-limiter', {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          outputChannelCount: [2],
          channelCount: 2,
          channelCountMode: 'explicit',
        });
        this.node.port.onmessage = (event) => (this.lowest = event.data);
        this.input.connect(this.node).connect(this.output);
      } else {
        // Reserva: compressor nativo rápido e, depois dele, corte seco no teto.
        this.fast = this.ctx.createDynamicsCompressor();
        this.fast.knee.value = 0;
        this.fast.ratio.value = 20;
        this.fast.attack.value = 0.001;
        this.trim = this.gain();
        this.clip = this.ctx.createWaveShaper();
        this.clip.curve = createCurve((x) => x, 1, 3);
        this.after = this.gain();
        this.input.connect(this.fast).connect(this.trim).connect(this.clip).connect(this.after).connect(this.output);
      }
      this.start();
    }

    get reduction() {
      return this.node ? gainToDb(this.lowest) : this.fast.reduction;
    }

    update() {
      const { ceiling, release, drive } = this.params;
      this.glide(this.input.gain, dbToGain(drive));
      if (this.node) {
        this.glide(this.node.parameters.get('ceiling'), ceiling);
        this.glide(this.node.parameters.get('release'), release);
        return;
      }
      this.glide(this.fast.threshold, Math.min(ceiling - 1, 0));
      this.glide(this.fast.release, Math.min(release, 1));
      this.glide(this.trim.gain, dbToGain(-Compressor.builtInGain(Math.min(ceiling - 1, 0), 20) - ceiling));
      this.glide(this.after.gain, dbToGain(ceiling));
    }

    dispose() {
      super.dispose();
      if (this.node) retire(this.node);
    }
  }

  /**
   * Fonte que gira em volta do ouvinte (visto de cima, sentido horário, começando na frente).
   * Precisa de seno num eixo e cosseno no outro: com os dois LFOs em fase,
   * a fonte só vai e volta numa diagonal que atravessa a cabeça.
   */
  class Orbit extends Effect {
    static defaults = { radius: 2, speed: 0.25, model: 'HRTF', rolloff: 1, time: 0 };

    constructor(engine, params) {
      super(engine, params);
      const { ctx } = this;
      this.panner = ctx.createPanner();
      this.panner.distanceModel = 'inverse';
      this.panner.refDistance = 1;
      this.input.connect(this.panner).connect(this.output);
      this.lfoX = this.lfo(this.params.speed, 0, this.params.time); // seno
      this.lfoZ = this.lfo(this.params.speed, -TAU / 4, this.params.time); // -cosseno: z negativo é a frente
      this.radiusX = this.gain(0);
      this.radiusZ = this.gain(0);
      this.lfoX.connect(this.radiusX).connect(this.panner.positionX);
      this.lfoZ.connect(this.radiusZ).connect(this.panner.positionZ);
      this.probeX = createProbe(ctx, this.lfoX);
      this.probeZ = createProbe(ctx, this.lfoZ);
      this.fixed = null;
      this.start();
    }

    update(changes) {
      const { radius, speed, model, rolloff } = this.params;
      if ('model' in changes) this.change(model);
      this.panner.rolloffFactor = rolloff;
      this.glide(this.lfoX.frequency, speed);
      this.glide(this.lfoZ.frequency, speed);
      if (!this.fixed) {
        this.glide(this.radiusX.gain, radius, 0.05);
        this.glide(this.radiusZ.gain, radius, 0.05);
      }
    }

    /** Trocar o modelo com som passando estala: abaixa, troca e volta. */
    change(model) {
      if (model === 'HRTF' && isOffline(this.ctx)) this.engine.hrtf = loadHRTF(this.ctx.sampleRate);
      if (!this.ready || isOffline(this.ctx)) {
        this.panner.panningModel = model;
        return;
      }
      this.glide(this.output.gain, 0, 0.008);
      setTimeout(() => {
        this.panner.panningModel = this.params.model;
        this.glide(this.output.gain, 1, 0.012);
      }, 60);
    }

    /** Para o giro e fixa a fonte. x: direita positivo; z: frente negativo. */
    moveTo(x, z) {
      this.fixed = { x, z };
      this.glide(this.radiusX.gain, 0, 0.03);
      this.glide(this.radiusZ.gain, 0, 0.03);
      this.glide(this.panner.positionX, x, 0.03);
      this.glide(this.panner.positionZ, z, 0.03);
    }

    /** Volta a girar. */
    resume() {
      this.fixed = null;
      this.glide(this.panner.positionX, 0, 0.05);
      this.glide(this.panner.positionZ, 0, 0.05);
      this.glide(this.radiusX.gain, this.params.radius, 0.05);
      this.glide(this.radiusZ.gain, this.params.radius, 0.05);
    }

    /** Posição que está soando agora. */
    position() {
      if (this.fixed) return this.fixed;
      const { radius } = this.params;
      return { x: this.probeX() * radius, z: this.probeZ() * radius };
    }
  }

  /** Lê o valor atual de um sinal, para desenhar exatamente o que está soando. */
  function createProbe(ctx, node) {
    if (isOffline(ctx)) return () => 0;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 32;
    node.connect(analyser);
    const data = new Float32Array(32);
    return () => {
      analyser.getFloatTimeDomainData(data);
      return data[31];
    };
  }

  // -------------------------------------------------------------------- Vozes

  /** Um som disparado. Guarda os próprios nós e se desmonta quando termina. */
  class Voice {
    constructor(engine, { destination = engine.input, pan = 0 }) {
      this.engine = engine;
      this.ctx = engine.ctx;
      this.output = this.ctx.createGain();
      this.nodes = [this.output];
      if (pan) {
        const panner = this.keep(this.ctx.createStereoPanner());
        panner.pan.value = pan;
        this.output.connect(panner).connect(destination);
      } else {
        this.output.connect(destination);
      }
      this.sources = [];
      this.effects = [];
      engine.voices.add(this);
    }

    keep(node) {
      this.nodes.push(node);
      return node;
    }

    gain(value = 1) {
      const node = this.keep(this.ctx.createGain());
      node.gain.value = value;
      return node;
    }

    filter(type, frequency, Q = 0.707) {
      const node = this.keep(this.ctx.createBiquadFilter());
      node.type = type;
      node.frequency.value = frequency;
      node.Q.value = Q;
      return node;
    }

    shaper(name, range) {
      const node = this.keep(this.ctx.createWaveShaper());
      node.curve = this.engine.curve(name, range);
      node.oversample = '4x';
      return node;
    }

    osc(type, frequency) {
      const node = this.keep(this.ctx.createOscillator());
      if (typeof type === 'string') node.type = type;
      else node.setPeriodicWave(type);
      node.frequency.value = frequency;
      this.sources.push(node);
      return node;
    }

    sample(buffer) {
      const node = this.keep(this.ctx.createBufferSource());
      node.buffer = buffer;
      this.sources.push(node);
      return node;
    }

    /** Envelope por pontos [segundos, valor]: sobe reto até o primeiro, cai em curva exponencial nos demais. */
    shape(param, time, [[attack, peak], ...rest]) {
      param.setValueAtTime(0, time);
      param.linearRampToValueAtTime(peak, time + attack);
      let end = time + attack;
      for (const [seconds, value] of rest) {
        end = time + seconds;
        param.exponentialRampToValueAtTime(value, end);
      }
      param.linearRampToValueAtTime(0, end + 0.005);
    }

    /** Agenda a limpeza. Sem isso, nós parados se acumulam em sessões longas. */
    endAt(time) {
      if (this.clock) {
        this.clock.stop(time);
        return;
      }
      this.clock = this.keep(this.ctx.createConstantSource());
      this.clock.offset.value = 0;
      this.clock.connect(this.output);
      this.clock.onended = () => this.dispose();
      this.clock.start();
      this.clock.stop(time);
    }

    stop(fade = 0.03) {
      if (this.stopped) return;
      this.stopped = true;
      const now = this.ctx.currentTime;
      this.output.gain.setTargetAtTime(0, now, fade / 4);
      this.endAt(now + fade * 2);
    }

    dispose() {
      if (!this.engine.voices.delete(this)) return;
      for (const source of this.sources) {
        try {
          source.stop();
        } catch {
          // a fonte nunca chegou a começar
        }
      }
      this.effects.forEach((effect) => effect.dispose());
      this.nodes.forEach((node) => node.disconnect());
      if (this.onended) this.onended();
    }
  }

  // --------------------------------------------------------------- Sequenciador

  /** Timer que não é desacelerado quando a aba vai para segundo plano. */
  function createTicker(interval, callback) {
    try {
      const source = `const id = setInterval(() => postMessage(0), ${interval});`;
      const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
      const worker = new Worker(url);
      let backup;
      worker.onmessage = callback;
      worker.onerror = () => (backup = setInterval(callback, interval)); // worker bloqueado pela página
      return () => {
        worker.terminate();
        clearInterval(backup);
        URL.revokeObjectURL(url);
      };
    } catch {
      const id = setInterval(callback, interval);
      return () => clearInterval(id);
    }
  }

  /** Agenda os passos com antecedência no relógio do áudio. onStep(passo, tempo). */
  class Sequencer {
    constructor(engine, { bpm = 120, steps = 16, division = 4, lookahead = 0.1, interval = 25, onStep } = {}) {
      Object.assign(this, { engine, bpm, steps, division, lookahead, interval, onStep });
      this.running = false;
    }

    get stepDuration() {
      return 60 / this.bpm / this.division;
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.step = 0;
      this.next = this.engine.ctx.currentTime + 0.06; // nunca a partir de 0: isso dispararia o atraso todo de uma vez
      this.margin = Infinity; // menor antecedência com que uma nota foi agendada, em segundos
      this.late = 0; // maior atraso do timer, em milissegundos
      this.last = 0;
      this.tick();
      this.cancel = createTicker(this.interval, () => this.tick());
    }

    tick() {
      if (!this.running) return;
      const clock = performance.now();
      if (this.last) this.late = Math.max(this.late, clock - this.last - this.interval);
      this.last = clock;
      const now = this.engine.ctx.currentTime;
      if (this.next < now) {
        // A página travou por mais tempo que o lookahead: pula os passos perdidos e segue no tempo certo.
        const lost = Math.ceil((now - this.next) / this.stepDuration);
        this.next += lost * this.stepDuration;
        this.step += lost;
      }
      while (this.next < now + this.lookahead) {
        this.margin = Math.min(this.margin, this.next - now);
        this.onStep(this.step % this.steps, this.next);
        this.next += this.stepDuration;
        this.step++;
      }
    }

    stop() {
      if (!this.running) return;
      this.running = false;
      this.cancel();
    }
  }

  // -------------------------------------------------------------------- Master

  /** entrada -> EQ -> compressor -> limiter -> volume -> saída. */
  class Master {
    static MAKEUP = 8; // devolve o que 3:1 acima de -12 dB tira de um sinal em 0 dBFS

    constructor(engine) {
      const { ctx } = engine;
      this.ctx = ctx;
      this.input = ctx.createGain();
      this.eq = ctx.createBiquadFilter();
      this.eq.type = 'highshelf';
      this.eq.frequency.value = 8000;
      this.eq.gain.value = -2;
      this.compressor = new Compressor(engine, { makeup: Master.MAKEUP });
      this.limiter = new Limiter(engine);
      this.volume = ctx.createGain();
      this.enabled = { eq: true, compressor: true, limiter: true };
      this.input.connect(this.eq).connect(this.compressor.input);
      this.compressor.output.connect(this.limiter.input);
      this.limiter.output.connect(this.volume).connect(ctx.destination);
      this.before = createMeter(ctx, this.input);
      this.after = createMeter(ctx, this.limiter.output);
    }

    setVolume(value) {
      this.volume.gain.setTargetAtTime(value * value, this.ctx.currentTime, 0.015);
    }

    setDrive(db) {
      this.input.gain.setTargetAtTime(dbToGain(db), this.ctx.currentTime, 0.015);
    }

    /** Desliga um estágio deixando-o neutro, sem mexer nas conexões. */
    enable(stage, on) {
      this.enabled[stage] = on;
      if (stage === 'eq') this.eq.gain.setTargetAtTime(on ? -2 : 0, this.ctx.currentTime, 0.015);
      if (stage === 'compressor') this.compressor.set(on ? { ratio: 3, makeup: Master.MAKEUP } : { ratio: 1, makeup: 0 });
      if (stage === 'limiter') this.limiter.set({ ceiling: on ? -1 : 60 });
    }
  }

  /** Pico por canal, amostra a amostra. */
  function createMeter(ctx, node) {
    if (isOffline(ctx)) return () => [0, 0];
    const stereo = ctx.createGain();
    stereo.channelCount = 2;
    stereo.channelCountMode = 'explicit';
    const split = ctx.createChannelSplitter(2);
    node.connect(stereo).connect(split);
    const taps = [0, 1].map((channel) => {
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      split.connect(analyser, channel);
      return { analyser, data: new Float32Array(analyser.fftSize) };
    });
    return () =>
      taps.map(({ analyser, data }) => {
        analyser.getFloatTimeDomainData(data);
        let peak = 0;
        for (let i = 0; i < data.length; i++) {
          const level = Math.abs(data[i]);
          if (level > peak) peak = level;
        }
        return peak;
      });
  }

  // -------------------------------------------------------------------- Engine

  class SoundEngine {
    /** Cria e liga a engine. Chame dentro de um clique ou toque: o navegador exige. */
    static async create({ context } = {}) {
      const ctx = context || new AudioContext({ latencyHint: 'interactive' });
      if (!isOffline(ctx) && ctx.state !== 'running') ctx.resume();
      const worklet = await loadWorklet(ctx);
      return new SoundEngine(ctx, { worklet });
    }

    /**
     * Engine sem alto-falante: toque os sons e chame render() para receber um AudioBuffer.
     * Serve para pré-renderizar efeitos pesados e depois tocar como sample.
     */
    static offline(duration, { channels = 2, sampleRate = 48000 } = {}) {
      const ctx = new OfflineAudioContext(channels, Math.ceil(duration * sampleRate), sampleRate);
      return new SoundEngine(ctx, { bare: true });
    }

    constructor(ctx, { worklet = false, bare = false } = {}) {
      this.ctx = ctx;
      this.worklet = worklet;
      this.voices = new Set();
      this.buffers = new Map();
      this.blasts = []; // explosões no ar, da mais antiga para a mais nova
      this.spare = []; // convolutores livres
      this.loaded = []; // convolutores a esvaziar no fim de um render offline
      this.input = ctx.createGain();
      if (bare) {
        this.input.connect(ctx.destination);
      } else {
        this.master = new Master(this);
        this.input.connect(this.master.input);
      }
      // O Chrome deixa o panner mudo até a base HRTF carregar: ao vivo, pede logo na abertura.
      if (!isOffline(ctx)) loadHRTF(ctx.sampleRate);
    }

    async render() {
      await this.hrtf; // só existe se algum som usou HRTF
      const buffer = await this.ctx.startRendering();
      this.loaded.forEach(unload);
      return buffer;
    }

    resume() {
      return this.ctx.state === 'running' ? Promise.resolve() : this.ctx.resume();
    }

    /** Corta tudo que está soando, inclusive a cauda do reverb compartilhado. */
    stopAll() {
      this.voices.forEach((voice) => voice.stop());
      const room = this.sharedRoom;
      if (!room) return;
      this.sharedRoom = null; // o próximo som cria outro, limpo
      room.output.gain.setTargetAtTime(0, this.ctx.currentTime, 0.01);
      setTimeout(() => room.dispose(), 200);
    }

    when(time = 0) {
      return Math.max(time, this.ctx.currentTime + LEAD);
    }

    /** Guarda buffers prontos. Com a memória cheia, sai o que está há mais tempo sem uso. */
    cached(key, build, limit = 24) {
      const value = this.buffers.has(key) ? this.buffers.get(key) : build();
      this.buffers.delete(key);
      this.buffers.set(key, value); // volta para o fim da fila
      if (this.buffers.size > limit) this.buffers.delete(this.buffers.keys().next().value);
      return value;
    }

    /**
     * Convolutor pronto para uma resposta ao impulso. Preparar um leva dezenas de milissegundos,
     * então os que já se calaram ficam guardados em "spare" para a próxima vez.
     */
    convolver(impulse) {
      const ready = this.spare.findIndex((node) => node.buffer === impulse);
      if (ready >= 0) return this.spare.splice(ready, 1)[0];
      const node = this.ctx.createConvolver();
      node.buffer = impulse;
      if (isOffline(this.ctx)) this.loaded.push(node);
      return node;
    }

    /** Guarda um convolutor que já se calou. */
    store(convolver) {
      this.spare.push(convolver);
      if (this.spare.length > 3) unload(this.spare.shift());
    }

    noise(color = 'white') {
      return this.cached(`noise ${color}`, () => createNoiseBuffer(this.ctx, { color }));
    }

    impulse(options) {
      return this.cached(`impulse ${JSON.stringify(options)}`, () => createImpulse(this.ctx, options));
    }

    curve(name, range, points = 8193) {
      return this.cached(`curve ${name} ${range} ${points}`, () => createCurve(CURVES[name], range, points));
    }

    /** Reverb compartilhado: os sons mandam uma parte do sinal para cá. */
    get room() {
      if (!this.sharedRoom) {
        this.sharedRoom = this.createReverb({ duration: 2.2, decay: 2.8, predelay: 0.012, dry: 0, wet: 1 });
        this.sharedRoom.output.connect(this.input);
      }
      return this.sharedRoom.input;
    }

    // --- Efeitos
    createReverb(params) { return new Reverb(this, params); }
    createDelay(params) { return new Delay(this, params); }
    createChorus(params) { return new Chorus(this, params); }
    createFlanger(params) { return new Flanger(this, params); }
    createPhaser(params) { return new Phaser(this, params); }
    createDistortion(params) { return new Distortion(this, params); }
    createEqualizer(params) { return new Equalizer(this, params); }
    createFilter(params) { return new Filter(this, params); }
    createCompressor(params) { return new Compressor(this, params); }
    createLimiter(params) { return new Limiter(this, params); }
    createOrbit(params) { return new Orbit(this, params); }
    createSequencer(params) { return new Sequencer(this, params); }

    // --- Sons

    /**
     * Nota sintetizada. Sem duration, soa até chamar voice.release().
     * wave: 'sine' | 'square' | 'sawtooth' | 'triangle' ou lista de harmônicos [1, 0.5, ...].
     */
    note({
      frequency = 220,
      wave = 'sawtooth',
      attack = 0.01,
      decay = 0.2,
      sustain = 0.7,
      release = 0.5,
      level = 0.3,
      cutoff = 20000,
      vibrato = {},
      fm = {},
      am = {},
      reverb = 0,
      time,
      duration,
      pan,
      destination,
    } = {}) {
      const voice = new Voice(this, { destination, pan });
      const t0 = this.when(time);
      const shape = Array.isArray(wave) ? this.periodicWave(wave) : wave;
      const osc = voice.osc(shape, frequency);
      const tone = voice.filter('lowpass', Math.min(cutoff, this.ctx.sampleRate / 2.2));
      const tremolo = voice.gain(1);
      const shapeGain = voice.gain(0); // ataque, decaimento e sustentação
      const closing = voice.gain(1); // soltura
      osc.connect(tone).connect(tremolo).connect(shapeGain).connect(closing).connect(voice.output);
      if (reverb > 0) closing.connect(voice.gain(reverb)).connect(this.room);

      const modulators = [osc];
      const modulate = (rate, amount, param) => {
        const lfo = voice.osc('sine', rate);
        lfo.connect(voice.gain(amount)).connect(param);
        modulators.push(lfo);
      };
      // Vibrato em cents, no detune: o mesmo desvio em qualquer nota.
      if (vibrato.cents) modulate(vibrato.rate ?? 5, vibrato.cents, osc.detune);
      if (fm.index) {
        const rate = frequency * (fm.ratio ?? 2);
        modulate(rate, fm.index * rate, osc.frequency);
      }
      if (am.depth) {
        tremolo.gain.value = 1 - am.depth / 2;
        modulate(am.rate ?? 6, am.depth / 2, tremolo.gain);
      }

      const { gain } = shapeGain;
      const rise = Math.max(attack, 0.002);
      gain.setValueAtTime(0, t0);
      gain.linearRampToValueAtTime(level, t0 + rise);
      gain.exponentialRampToValueAtTime(Math.max(level * sustain, SILENCE), t0 + rise + Math.max(decay, 0.002));
      modulators.forEach((source) => source.start(t0));

      // A soltura tem um ganho só dela. Funciona em qualquer ponto do envelope, sem recalcular nada.
      voice.release = (at) => {
        if (voice.released) return;
        voice.released = true;
        const t1 = Math.max(at ?? 0, this.ctx.currentTime, t0);
        const fall = Math.max(release, 0.005);
        closing.gain.setTargetAtTime(0, t1, fall / 6.9); // -60 dB em "release" segundos
        voice.endAt(t1 + fall * 1.35 + 0.02);
      };
      if (duration !== undefined) voice.release(t0 + duration);
      return voice;
    }

    /** Onda própria a partir das amplitudes dos harmônicos. */
    periodicWave(harmonics) {
      return this.cached(`wave ${harmonics.join()}`, () =>
        this.ctx.createPeriodicWave(new Float32Array(harmonics.length + 1), new Float32Array([0, ...harmonics])),
      );
    }

    /**
     * Explosão em seis camadas.
     * size: 0.5 a 2 · debris: 0 a 1 · tail: segundos · spin: voltas por segundo
     * layers: { sub, noise, impact, tail, harmonics, movement }, true ou false
     */
    explosion({
      size = 1,
      debris = 0.6,
      tail = 2.5,
      spin = 0.35,
      level = 1,
      layers = {},
      seed = Math.floor(Math.random() * 1e6),
      time,
      pan,
      destination,
    } = {}) {
      const { ctx } = this;
      const on = { sub: true, noise: true, impact: true, tail: true, harmonics: true, movement: true, ...layers };
      const random = createRandom(seed);
      const pitch = (0.97 + random() * 0.06) / Math.sqrt(size); // maior = mais grave
      const voice = new Voice(this, { destination, pan });
      const gates = {};
      for (const name of Object.keys(on)) gates[name] = voice.gain(on[name] ? 1 : 0);

      const dry = voice.gain(1);
      const push = voice.gain(1.7 / 8);
      dry.connect(push).connect(voice.shaper('soft', 8)).connect(voice.output); // satura a soma: cola as camadas
      gates.sub.connect(dry);
      gates.noise.connect(dry);
      gates.impact.connect(dry);

      // Camada 4: cauda, com reforço de 6 dB abaixo de 120 Hz.
      // É uma convolução, o som mais caro da engine. Com três explosões no ar, a nova herda a
      // da mais antiga, junto com o resto da cauda, que continua soando por baixo.
      const impulse = this.impulse({ duration: tail, decay: 2.2, damping: 0.45 });
      this.blasts = this.blasts.filter((other) => !other.stopped && this.voices.has(other));
      const oldest = this.blasts.length > 2 ? this.blasts.shift() : null;
      const convolver = (oldest && oldest.handOver(impulse)) || this.convolver(impulse);
      if (oldest) oldest.stop(0.08);
      this.blasts.push(voice);
      const send = voice.gain(1.1);
      const weight = voice.filter('lowshelf', 120);
      weight.gain.value = 6;
      dry.connect(send).connect(convolver).connect(weight).connect(gates.tail);
      let mine = true;
      voice.handOver = (wanted) => {
        if (convolver.buffer !== wanted) return null;
        mine = false;
        send.disconnect();
        convolver.disconnect();
        return convolver;
      };
      voice.effects.push({
        dispose: () => {
          if (!mine) return;
          convolver.disconnect();
          if (voice.stopped) unload(convolver); // cortado no meio: ainda guarda um resto de cauda
          else this.store(convolver);
        },
      });

      // Camada 5: distorce só o grave e guarda os harmônicos que nascem disso.
      // É o que faz o sub aparecer em caixa pequena. Um filtro peaking não cria harmônicos.
      const lows = voice.filter('lowpass', 130);
      const heat = voice.gain(3 / 8);
      const exciter = voice.shaper('tube', 8);
      const strip = voice.filter('highpass', 120);
      const soften = voice.filter('lowpass', 1200);
      dry.connect(lows);
      gates.tail.connect(lows);
      lows.connect(heat).connect(exciter).connect(strip).connect(soften).connect(voice.gain(0.4)).connect(gates.harmonics);

      // Camada 6: cauda e harmônicos giram e se afastam do ouvinte.
      const wet = voice.gain(1);
      const still = voice.gain(on.movement ? 0 : 1);
      gates.tail.connect(wet);
      gates.harmonics.connect(wet);
      wet.connect(still).connect(voice.output);

      const fragments = createDebris(ctx, { seed: seed + 11 });

      // Tudo que é pesado já foi criado: só agora vale escolher o instante zero.
      const t0 = this.when(time);
      const orbit = new Orbit(this, { radius: 0.8, speed: spin, rolloff: 0.35, time: t0 });
      voice.effects.push(orbit);
      wet.connect(gates.movement).connect(orbit.input);
      orbit.output.connect(voice.output);
      for (const { gain } of [orbit.radiusX, orbit.radiusZ]) {
        gain.setValueAtTime(0.8, t0);
        gain.linearRampToValueAtTime(3, t0 + tail * 0.8);
      }

      // Camada 1: sub, 150 -> 30 Hz.
      const sub = voice.osc('sine', 150);
      const subGain = voice.gain(0);
      sub.frequency.setValueAtTime(150 * pitch, t0);
      sub.frequency.exponentialRampToValueAtTime(Math.max(30 * pitch, 26), t0 + 0.8 * size);
      voice.shape(subGain.gain, t0, [[0.01, 0.8], [0.3 * size, 0.34], [1.7 * size, SILENCE]]);
      sub.connect(subGain).connect(gates.sub);

      // Camada 2: ruído que escurece, 1000 -> 100 Hz, com um clarão agudo no começo.
      const blast = voice.sample(this.noise());
      blast.loop = true;
      const dark = voice.filter('lowpass', 9000, 0.6);
      const blastGain = voice.gain(0);
      dark.frequency.setValueAtTime(9000, t0);
      dark.frequency.exponentialRampToValueAtTime(1000 * pitch, t0 + 0.22 * size);
      dark.frequency.exponentialRampToValueAtTime(100, t0 + 2.4 * size);
      voice.shape(blastGain.gain, t0, [[0.004, 1.3], [0.22 * size, 3], [0.8 * size, 1.5], [2.4 * size, SILENCE]]);
      // Turbulência: ruído tocado bem devagar vira um LFO aleatório de uns 20 Hz.
      const flicker = voice.sample(this.noise());
      flicker.loop = true;
      flicker.playbackRate.value = 20 / ctx.sampleRate;
      const roar = voice.gain(1);
      flicker.connect(voice.gain(0.45)).connect(roar.gain);
      blast.connect(dark).connect(roar).connect(blastGain).connect(gates.noise);

      const shards = voice.sample(fragments);
      shards.playbackRate.value = pitch;
      shards.connect(voice.gain(debris * 0.9)).connect(gates.noise);

      // Camada 3: impacto, dente de serra 120 -> 40 Hz saturado, mais um estalo de 12 ms.
      const punch = voice.osc('sawtooth', 120);
      const drive = voice.gain(3 / 8);
      const punchGain = voice.gain(0);
      punch.frequency.setValueAtTime(120 * pitch, t0);
      punch.frequency.exponentialRampToValueAtTime(40 * pitch, t0 + 0.15 * size);
      voice.shape(punchGain.gain, t0, [[0.002, 0.7], [0.45 * size, SILENCE]]);
      punch.connect(drive).connect(voice.shaper('soft', 8)).connect(punchGain).connect(gates.impact);
      const snap = voice.sample(this.noise());
      const snapGain = voice.gain(0);
      voice.shape(snapGain.gain, t0, [[0.0005, 1.2], [0.016, SILENCE]]);
      snap.connect(voice.filter('highpass', 1800)).connect(snapGain).connect(gates.impact);

      const drySeconds = Math.max(2.1 / pitch, 2.45 * size);
      sub.start(t0);
      sub.stop(t0 + 1.8 * size);
      blast.start(t0, random() * 1.5);
      blast.stop(t0 + 2.45 * size);
      flicker.start(t0, random() * 1.5);
      flicker.stop(t0 + 2.45 * size);
      shards.start(t0 + 0.03);
      punch.start(t0);
      punch.stop(t0 + 0.5 * size);
      snap.start(t0, random());
      snap.stop(t0 + 0.05);

      voice.output.gain.value = level * 0.2; // pico em torno de -7 dBFS: sobra espaço para o resto da mixagem
      voice.startTime = t0;
      voice.duration = drySeconds + tail;
      voice.taps = { ...gates, movement: orbit.output };
      voice.endAt(t0 + voice.duration);

      /** Liga ou desliga uma camada enquanto o som toca. */
      voice.setLayer = (name, enabled) => {
        const now = ctx.currentTime;
        gates[name].gain.setTargetAtTime(enabled ? 1 : 0, now, 0.01);
        if (name === 'movement') still.gain.setTargetAtTime(enabled ? 0 : 1, now, 0.01);
      };
      return voice;
    }

    /** Bumbo: senoide 120 -> 40 Hz em 150 ms, com clique no ataque. */
    kick(options) {
      return this.drum('kick', options);
    }

    /** kick, snare, hat, zabumba, bacalhau, triangulo ou trianguloAbafado. Também aceita uma receita própria. */
    drum(recipe, { level = 1, reverb = 0, time, pan, destination } = {}) {
      const { tone, noise, metal } = typeof recipe === 'string' ? DRUMS[recipe] : recipe;
      const voice = new Voice(this, { destination, pan });
      const t0 = this.when(time);
      const body = voice.gain(level);
      body.connect(voice.output);
      if (reverb > 0) body.connect(voice.gain(reverb)).connect(this.room);
      let longest = 0;

      const strike = (source, { attack, decay, level: peak }) => {
        const envelope = voice.gain(0);
        voice.shape(envelope.gain, t0, [[attack, peak], [attack + decay, SILENCE]]);
        source.connect(envelope).connect(body);
        longest = Math.max(longest, attack + decay + 0.02);
      };

      if (tone) {
        const osc = voice.osc('sine', tone.from);
        osc.frequency.setValueAtTime(tone.from, t0);
        osc.frequency.exponentialRampToValueAtTime(tone.to, t0 + tone.drop);
        strike(osc, { attack: 0.003, ...tone });
        osc.start(t0);
        osc.stop(t0 + tone.decay + 0.02);
      }
      if (noise) {
        const hiss = voice.sample(this.noise());
        const band = voice.filter(noise.type, noise.frequency, noise.Q);
        hiss.connect(band);
        strike(band, { attack: 0.0005, ...noise });
        hiss.start(t0, Math.random());
        hiss.stop(t0 + noise.decay + 0.02);
      }
      if (metal) {
        METAL.forEach(([ratio, weight], i) => {
          const osc = voice.osc('sine', metal.base * ratio);
          strike(osc, { attack: 0.0005, decay: metal.decay * (1 - i * 0.09), level: metal.level * weight });
          osc.start(t0);
          osc.stop(t0 + metal.decay + 0.02);
        });
      }
      voice.endAt(t0 + longest);
      return voice;
    }

    /** Varredura: ruído em bandpass de 200 a 8000 Hz, passando da esquerda para a direita. */
    sweep({ level = 0.9, duration = 2, from = 200, to = 8000, resonance = 5, reverb = 0.25, time, destination } = {}) {
      const voice = new Voice(this, { destination });
      const t0 = this.when(time);
      const source = voice.sample(this.noise());
      source.loop = true;
      const band = voice.filter('bandpass', from, resonance);
      const body = voice.gain(0);
      const pan = voice.keep(this.ctx.createStereoPanner());
      band.frequency.setValueAtTime(from, t0);
      band.frequency.exponentialRampToValueAtTime(to, t0 + duration * 0.9);
      body.gain.setValueAtTime(0, t0);
      body.gain.linearRampToValueAtTime(level, t0 + duration * 0.55);
      body.gain.exponentialRampToValueAtTime(SILENCE, t0 + duration);
      pan.pan.setValueAtTime(-0.8, t0);
      pan.pan.linearRampToValueAtTime(0.8, t0 + duration);
      source.connect(band).connect(body).connect(pan).connect(voice.output);
      if (reverb > 0) pan.connect(voice.gain(reverb)).connect(this.room);
      source.start(t0);
      source.stop(t0 + duration + 0.02);
      voice.endAt(t0 + duration + 0.05);
      return voice;
    }

    /** Tom que dá voltas em torno do ouvinte (HRTF). */
    puck({ frequency = 220, wave = 'sawtooth', radius = 2, speed = 0.5, duration = 3, level = 0.22, reverb = 0, time, destination } = {}) {
      const voice = new Voice(this, { destination });
      const t0 = this.when(time);
      const osc = voice.osc(wave, frequency);
      const body = voice.gain(0);
      const orbit = new Orbit(this, { radius, speed, time: t0 });
      voice.effects.push(orbit);
      const fade = Math.min(0.25, duration / 3);
      body.gain.setValueAtTime(0, t0);
      body.gain.linearRampToValueAtTime(level, t0 + fade / 4);
      body.gain.setValueAtTime(level, t0 + duration - fade);
      body.gain.linearRampToValueAtTime(0, t0 + duration);
      osc.connect(voice.filter('lowpass', 4000)).connect(body).connect(orbit.input);
      orbit.output.connect(voice.output);
      if (reverb > 0) body.connect(voice.gain(reverb)).connect(this.room);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
      voice.endAt(t0 + duration + 0.1);
      return voice;
    }

    /** Toca um AudioBuffer: sample, stem ou som pré-renderizado. */
    play(buffer, { loop = false, level = 1, rate = 1, reverb = 0, time, pan, destination } = {}) {
      const voice = new Voice(this, { destination, pan });
      const t0 = this.when(time);
      const source = voice.sample(buffer);
      source.loop = loop;
      source.playbackRate.value = rate;
      const body = voice.gain(level);
      source.connect(body).connect(voice.output);
      if (reverb > 0) body.connect(voice.gain(reverb)).connect(this.room);
      source.start(t0);
      if (!loop) voice.endAt(t0 + buffer.duration / rate + 0.02);
      return voice;
    }
  }

  Object.assign(SoundEngine, {
    dbToGain, gainToDb, createRandom, createNoiseBuffer, createImpulse, createCurve, createMeter, CURVES, DRUMS,
    Effect, Reverb, Delay, Chorus, Flanger, Phaser, Distortion, Equalizer, Filter, Compressor, Limiter, Orbit,
    Voice, Sequencer,
  });

  root.SoundEngine = SoundEngine;
  if (typeof module !== 'undefined' && module.exports) module.exports = SoundEngine;
})(typeof globalThis !== 'undefined' ? globalThis : this);
