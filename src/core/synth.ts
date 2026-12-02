/**
 * Síntese de áudio em JavaScript puro: os efeitos 8-bit e as músicas
 * eletrônicas são gerados no próprio app (sem arquivos de áudio) e viram
 * WAV mono de 16 bits.
 */

export type Wave = 'square' | 'triangle' | 'sawtooth';

/** Uma nota: frequência inicial, duração e frequência final (glissando). */
export type Note = [freq: number, seconds: number, to: number | null];

export const RATE = 22050;

/** WAV mono 16 bits, com cada nota decaindo como no jogo em HTML. */
export function synthesize(notes: Note[], wave: Wave, rate = RATE): Uint8Array {
  let total = 0, t = 0;
  for (const [, d] of notes) {
    total = Math.max(total, t + d);
    t += d * 0.9;
  }
  const n = Math.ceil(total * rate) + 1;
  const samples = new Float32Array(n);
  t = 0;
  for (const [f0, d, f1] of notes) {
    const start = Math.round(t * rate), len = Math.round(d * rate);
    let phase = 0;
    for (let i = 0; i < len && start + i < n; i++) {
      const x = i / len;
      const f = f1 == null ? f0 : f0 * Math.pow(f1 / f0, x);
      phase += f / rate;
      const p = phase - Math.floor(phase);
      const v = wave === 'square' ? (p < 0.5 ? 1 : -1) : wave === 'triangle' ? 4 * Math.abs(p - 0.5) - 1 : 2 * p - 1;
      samples[start + i] += v * 0.25 * Math.pow(0.02, x);
    }
    t += d * 0.9;
  }
  return wavFromSamples(samples, rate);
}

/** Empacota amostras (-1 a 1) num WAV mono de 16 bits. */
export function wavFromSamples(samples: Float32Array, rate: number): Uint8Array {
  const n = samples.length;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  str(0, 'RIFF');
  v.setUint32(4, 36 + n * 2, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, 'data');
  v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, Math.round(s * 32767), true);
  }
  return new Uint8Array(buf);
}

// ---------- Música ----------

/** Jeito da batida. */
export type Groove = 'house' | 'techno' | 'synthwave' | 'breaks';

export type Song = {
  title: string;
  /** Nota MIDI da tônica. */
  root: number;
  bpm: number;
  /** Um acorde por compasso, em semitons a partir da tônica. */
  chords: number[][];
  seed: number;
  style: Groove;
  arp: boolean;
  pad: boolean;
};

export const songs: Song[] = [
  { title: 'Compilando', root: 45, bpm: 124, chords: [[0, 3, 7, 10], [0, 3, 7, 10], [8, 12, 15, 19], [5, 8, 12, 15]], seed: 11, style: 'house', arp: true, pad: true },
  { title: 'Chuva de código', root: 43, bpm: 132, chords: [[0, 3, 7], [0, 3, 7], [10, 14, 17], [8, 12, 15]], seed: 23, style: 'techno', arp: true, pad: false },
  { title: 'Neon', root: 48, bpm: 100, chords: [[0, 3, 7, 10], [8, 12, 15, 19], [3, 7, 10, 14], [10, 14, 17, 21]], seed: 37, style: 'synthwave', arp: true, pad: true },
  { title: 'Root', root: 41, bpm: 140, chords: [[0, 3, 7], [5, 8, 12], [0, 3, 7], [3, 7, 10]], seed: 41, style: 'breaks', arp: false, pad: true },
];

const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/** Gerador pseudoaleatório com semente (o mesmo loop toda vez). */
function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

/**
 * Música de fundo eletrônica e instrumental: bumbo, chimbal, palmas, baixo
 * de serra filtrado, pad e arpejo. Sem voz: só ritmo.
 */
export function renderSong(s: Song, rate = RATE): Float32Array {
  const stepSec = 60 / s.bpm / 4;
  const bars = 16;
  const n = Math.round(bars * 16 * stepSec * rate);
  const out = new Float32Array(n);
  const duck = new Float32Array(n).fill(1);
  const noise = seeded(s.seed * 7 + 1);

  function synth(
    startSec: number,
    dur: number,
    f: number,
    vol: number,
    o: { cutoff?: number; attack?: number; square?: boolean; detune?: number } = {},
  ) {
    const cutoff = o.cutoff ?? 1200, attack = o.attack ?? 0.005, square = !!o.square, detune = o.detune ?? 0;
    const a = Math.round(startSec * rate), len = Math.round(dur * rate);
    const k = 1 - Math.exp((-2 * Math.PI * cutoff) / rate);
    let ph1 = 0, ph2 = 0.3, lp = 0;
    const inc1 = f / rate, inc2 = (f * (1 + detune)) / rate, att = rate * attack;
    for (let i = 0; i < len && a + i < n; i++) {
      ph1 += inc1;
      ph2 += inc2;
      const p1 = ph1 - Math.floor(ph1), p2 = ph2 - Math.floor(ph2);
      const raw = square ? (p1 < 0.5 ? 1 : -1) : detune === 0 ? 2 * p1 - 1 : (2 * p1 - 1 + 2 * p2 - 1) * 0.5;
      lp += k * (raw - lp);
      const x = i / len;
      const env = Math.min(1, i / att) * (x > 0.8 ? (1 - x) / 0.2 : 1);
      out[a + i] += lp * vol * env * duck[a + i];
    }
  }

  function drum(startSec: number, kind: 'kick' | 'clap' | 'open' | 'hat', vol = 1) {
    const a = Math.round(startSec * rate);
    const dur = kind === 'kick' ? 0.22 : kind === 'clap' ? 0.16 : kind === 'open' ? 0.12 : 0.03;
    const len = Math.round(dur * rate);
    let phase = 0, last = 0;
    for (let i = 0; i < len && a + i < n; i++) {
      const x = i / len;
      let v: number;
      if (kind === 'kick') {
        phase += (45 + 120 * Math.pow(0.02, x)) / rate;
        v = Math.sin(phase * 2 * Math.PI) * 0.9 * Math.pow(1 - x, 1.5);
        // o bumbo abaixa o resto por um instante (efeito "sidechain")
        duck[a + i] = Math.min(duck[a + i], 0.35 + 0.65 * x);
      } else if (kind === 'clap') {
        const w = noise() * 2 - 1;
        const burst = x < 0.12 ? (Math.floor(x * 40) % 2 === 0 ? 1 : 0.3) : 1;
        v = (w - last * 0.6) * 0.35 * burst * Math.pow(1 - x, 2.5);
        last = w;
      } else {
        const w = noise() * 2 - 1;
        v = (w - last) * 0.3 * Math.pow(1 - x, kind === 'open' ? 1.2 : 3);
        last = w;
      }
      out[a + i] += v * vol;
    }
  }

  const r = seeded(s.seed);
  const arpSteps = Array.from({ length: 16 }, () => (Math.floor(r() * 5) === 0 ? -1 : Math.floor(r() * 4)));
  const arpOct = Array.from({ length: 16 }, () => (Math.floor(r() * 3) === 0 ? 12 : 0));

  for (let bar = 0; bar < bars; bar++) {
    const chord = s.chords[bar % s.chords.length];
    const t0 = bar * 16 * stepSec;
    const section = Math.floor(bar / 4); // 0 = entrada, 1 e 2 = cheio, 3 = sem bumbo no fim
    const full = section === 1 || section === 2;
    const kickOn = section < 3 || bar % 4 < 2;
    // bateria (primeiro, para o "sidechain" do bumbo valer no resto)
    for (let k = 0; k < 16; k++) {
      const at = t0 + k * stepSec;
      switch (s.style) {
        case 'house':
        case 'techno':
          if (k % 4 === 0 && kickOn) drum(at, 'kick');
          if (section > 0 && (k === 4 || k === 12)) drum(at, 'clap', s.style === 'techno' ? 0.6 : 1);
          if (k % 4 === 2) drum(at, 'open', 0.7);
          if (full && s.style === 'techno') drum(at, 'hat', 0.6);
          break;
        case 'synthwave':
          if ((k === 0 || k === 8 || k === 10) && kickOn) drum(at, 'kick');
          if (k === 4 || k === 12) drum(at, 'clap');
          if (k % 2 === 0) drum(at, 'hat', 0.7);
          break;
        case 'breaks':
          if ((k === 0 || k === 6 || k === 10) && kickOn) drum(at, 'kick');
          if (k === 4 || k === 12 || (full && k === 15)) drum(at, 'clap');
          drum(at, 'hat', k % 2 === 0 ? 0.8 : 0.45);
          break;
      }
    }
    // baixo
    const bassMidi = s.root - 12 + chord[0];
    switch (s.style) {
      case 'house':
        for (let k = 2; k < 16; k += 4) synth(t0 + k * stepSec, stepSec * 1.6, freq(bassMidi), 0.32, { cutoff: 500 });
        break;
      case 'techno':
        for (let k = 0; k < 16; k++) {
          if (k % 4 === 0) continue;
          synth(t0 + k * stepSec, stepSec * 0.8, freq(bassMidi + (k % 8 === 7 ? 12 : 0)), 0.26, {
            cutoff: 300 + (500 * (bar % 4)) / 3,
          });
        }
        break;
      case 'synthwave':
        for (let k = 0; k < 16; k += 2)
          synth(t0 + k * stepSec, stepSec * 1.7, freq(bassMidi + (k % 4 === 2 ? 12 : 0)), 0.26, { cutoff: 700 });
        break;
      case 'breaks':
        for (const k of [0, 3, 6, 10, 11])
          synth(t0 + k * stepSec, stepSec * 1.4, freq(bassMidi), 0.3, { cutoff: 600, square: true });
        break;
    }
    // pad: acorde longo e suave, abrindo o filtro na parte cheia
    if (s.pad && section > 0) {
      for (const c of chord)
        synth(t0, 16 * stepSec, freq(s.root + 12 + c), 0.045, { cutoff: full ? 1600 : 800, attack: 0.25, detune: 0.006 });
    }
    // arpejo
    if (s.arp && section > 0) {
      for (let k = 0; k < 16; k++) {
        const step = arpSteps[k];
        if (step < 0) continue;
        const c = chord[step % chord.length];
        synth(t0 + k * stepSec, stepSec * 0.7, freq(s.root + 24 + c + arpOct[k]), 0.06, {
          cutoff: full ? 2600 : 1400,
          square: true,
        });
      }
    }
  }
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
  if (peak > 0) {
    const k = 0.9 / peak;
    for (let i = 0; i < n; i++) out[i] *= k;
  }
  return out;
}
