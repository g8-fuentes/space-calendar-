import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { Note, RATE, renderSong, songs, synthesize, Wave, wavFromSamples } from './synth';

/** Efeitos sonoros 8-bit gerados no próprio app. */
const SFX = {
  click: [[[1200, 0.03, null]]],
  tab: [[[520, 0.04, null], [780, 0.05, null]]],
  done: [[[660, 0.07, null], [990, 0.11, null]]],
  undo: [[[440, 0.08, null], [300, 0.12, null]]],
  level: [[[523, 0.1, null], [659, 0.1, null], [784, 0.1, null], [1047, 0.28, null]]],
  chest: [[[392, 0.08, null], [523, 0.08, null], [659, 0.08, null], [784, 0.08, null], [1047, 0.3, null]]],
  delete: [[[300, 0.08, null], [180, 0.16, null]], 'triangle'],
  save: [[[700, 0.05, null], [900, 0.05, null], [1100, 0.08, null]]],
  error: [[[160, 0.18, null]], 'sawtooth'],
  launch: [[[80, 0.6, 600]], 'sawtooth'],
} satisfies Record<string, [Note[], Wave?]>;

export type SfxName = keyof typeof SFX;

let audioModeSet = false;
async function ensureAudioMode() {
  if (audioModeSet) return;
  audioModeSet = true;
  try {
    // Misturar: um efeito não pausa a música.
    await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false });
  } catch {
    // sem modo de áudio: segue mudo se precisar
  }
}

function writeWav(name: string, bytes: Uint8Array): string {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  f.writeSync(bytes);
  return f.uri;
}

/** Toca os efeitos. Falhas deixam o jogo mudo, nunca travado. */
class SoundBoardImpl {
  enabled = true;
  private players = new Map<SfxName, AudioPlayer>();
  private ready = false;

  async init() {
    try {
      await ensureAudioMode();
      for (const [name, [notes, wave]] of Object.entries(SFX) as [SfxName, [Note[], Wave?]][]) {
        const uri = writeWav(`rq_${name}.wav`, synthesize(notes, wave ?? 'square'));
        const p = createAudioPlayer({ uri });
        p.volume = 0.9;
        this.players.set(name, p);
      }
      this.ready = true;
    } catch (e) {
      console.warn('Sons desligados:', e);
    }
  }

  play(name: SfxName) {
    if (!this.enabled || !this.ready) return;
    const p = this.players.get(name);
    if (!p) return;
    try {
      p.seekTo(0).catch(() => {});
      p.play();
    } catch {
      // ignora
    }
  }
}

export const SoundBoard = new SoundBoardImpl();
export const sfx = (name: SfxName) => SoundBoard.play(name);

/** Toca as músicas em sequência, só com o app aberto e a música ligada. */
class MusicBoxImpl {
  private uris: (string | null)[] = songs.map(() => null);
  private player: AudioPlayer | null = null;
  private track = Math.floor(Math.random() * songs.length);
  private _enabled = true;
  private foreground = true;
  private started = false;
  private initStarted = false;

  get enabled() {
    return this._enabled;
  }
  set enabled(v: boolean) {
    if (v === this._enabled) return;
    this._enabled = v;
    this.apply();
  }

  /** Chamado pelo ciclo de vida do app: pausa ao ir para segundo plano. */
  setForeground(v: boolean) {
    if (v === this.foreground) return;
    this.foreground = v;
    this.apply();
  }

  /**
   * Compõe as músicas aos poucos (uma por vez, com pausas) para não travar a
   * tela, começando pela que vai tocar primeiro.
   */
  async init() {
    if (this.initStarted) return;
    this.initStarted = true;
    try {
      await ensureAudioMode();
      const order = songs.map((_, i) => (this.track + i) % songs.length);
      for (const i of order) {
        await new Promise((r) => setTimeout(r, i === this.track ? 1200 : 4000));
        this.uris[i] = writeWav(`rq_music_${i}.wav`, wavFromSamples(renderSong(songs[i]), RATE));
        if (i === this.track) this.apply();
      }
    } catch (e) {
      console.warn('Música desligada:', e);
    }
  }

  private nextReady(): number {
    for (let k = 1; k <= songs.length; k++) {
      const i = (this.track + k) % songs.length;
      if (this.uris[i]) return i;
    }
    return this.track;
  }

  private apply() {
    const uri = this.uris[this.track];
    if (!uri) return;
    try {
      if (!this.player) {
        const p = createAudioPlayer({ uri });
        p.volume = 0.4;
        p.addListener('playbackStatusUpdate', (st) => {
          if (st.didJustFinish) {
            this.track = this.nextReady();
            const next = this.uris[this.track];
            if (next) p.replace({ uri: next });
            this.started = false;
            this.apply();
          }
        });
        this.player = p;
      }
      const p = this.player;
      if (this._enabled && this.foreground) {
        if (!this.started) {
          this.started = true;
          p.seekTo(0).catch(() => {});
        }
        if (!p.playing) p.play();
      } else if (p.playing) {
        p.pause();
      }
    } catch (e) {
      console.warn('Música:', e);
    }
  }
}

export const MusicBox = new MusicBoxImpl();
