import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { Alert, replaceAllAlerts } from './core/alerts';
import { MusicBox, SoundBoard } from './core/sound';
import { minutesOf } from './core/text';
import { WeatherNow } from './core/weather';
import { dayIndexOf, ymd } from './core/week';
import { copyState, GameState, initialState, parseState } from './domain/gameState';
import { GameRules, Notice } from './domain/rules';
import { computeStats, GameStats } from './domain/stats';

/** O jogo fica salvo só neste aparelho, nesta chave do AsyncStorage. */
const STORAGE_KEY = 'rotina_quest.state.v4';

export type Toast = { id: number; text: string; undo?: () => void };
export type Loading = { title: string; ms: number; done: () => void };

type Store = {
  ready: boolean;
  game: GameState;
  now: Date;
  weather: WeatherNow | null;
  notices: Notice[];
  toast: Toast | null;
  burst: number;
  loading: Loading | null;
  selectedDay: number;
  tab: number;
  mapOpen: boolean;
};

export const useStore = create<Store>(() => ({
  ready: false,
  game: initialState(ymd(new Date())),
  now: new Date(),
  weather: null,
  notices: [],
  toast: null,
  burst: 0,
  loading: null,
  selectedDay: dayIndexOf(new Date()),
  tab: 0,
  mapOpen: false,
}));

const get = useStore.getState;
const set = useStore.setState;

export const nowDate = () => new Date();

// ---------- notificações ----------

/** Um aviso por missão com horário, em cada dia em que ela acontece. */
export function alertsFor(s: GameState): Alert[] {
  if (!s.alerts) return [];
  const out: Alert[] = [];
  for (const m of s.missions) {
    const mm = minutesOf(m.start);
    if (mm == null) continue;
    for (const d of m.days) {
      out.push({
        key: `${m.id}@${d}`,
        day: d,
        minutes: mm,
        title: `💻 ${m.title}`,
        body:
          `Sua missão começou${m.end ? ` (${m.start} às ${m.end})` : ''}. ` +
          'Marque no app quando concluir para seguir explorando.',
      });
    }
  }
  return out;
}

let alertSig: string | null = null;
let alertTimer: ReturnType<typeof setTimeout> | null = null;

/** Reagenda as notificações só quando missões ou a opção mudam. */
function syncAlerts(s: GameState) {
  const list = alertsFor(s);
  const sig = list.map((a) => `${a.key}|${a.minutes}|${a.title}|${a.body}`).join(';');
  if (sig === alertSig) return;
  alertSig = sig;
  if (alertTimer) clearTimeout(alertTimer);
  alertTimer = setTimeout(() => replaceAllAlerts(list), 800);
}

/** Força reagendar (por exemplo, logo depois de o usuário dar permissão). */
export function resyncAlerts() {
  alertSig = null;
  syncAlerts(get().game);
}

// ---------- persistência ----------

let saving = Promise.resolve();
function persist(s: GameState) {
  const json = JSON.stringify(s);
  saving = saving.then(() => AsyncStorage.setItem(STORAGE_KEY, json)).catch(() => {});
}

export async function loadGame() {
  const today = ymd(new Date());
  let s: GameState;
  try {
    s = parseState(await AsyncStorage.getItem(STORAGE_KEY), today);
  } catch {
    // Progresso ilegível: começa do zero em vez de travar.
    s = initialState(today);
  }
  if (s.lastPlace < 0 || s.lastForm < 0) {
    const t = computeStats(s, new Date());
    if (s.lastPlace < 0) s.lastPlace = t.placeIndex;
    if (s.lastForm < 0) s.lastForm = t.formIndex;
  }
  SoundBoard.enabled = s.sound;
  MusicBox.enabled = s.music;
  set({ game: s, ready: true, now: new Date() });
  syncAlerts(s);
}

// ---------- ações ----------

/** Aplica [change] numa cópia do estado, salva e publica os avisos de progresso. */
export function apply<R>(change: (s: GameState) => R): R {
  const next = copyState(get().game);
  const result = change(next);
  const notices = GameRules.progressNotices(next, computeStats(next, new Date()));
  set({ game: next });
  SoundBoard.enabled = next.sound;
  MusicBox.enabled = next.music;
  syncAlerts(next);
  persist(next);
  if (notices.length) notify(notices);
  return result;
}

export function notify(list: Notice[]) {
  set({ notices: [...get().notices, ...list] });
}

export function shiftNotice() {
  set({ notices: get().notices.slice(1) });
}

export function celebrate() {
  set({ burst: get().burst + 1 });
}

let toastSerial = 0;
export function showToast(text: string, undo?: () => void) {
  set({ toast: { id: ++toastSerial, text, undo } });
}
export function hideToast(id: number) {
  if (get().toast?.id === id) set({ toast: null });
}

/** Tela de carregamento com um terminal compilando. Resolve quando fecha. */
export function runLoading(title: string, ms: number): Promise<void> {
  return new Promise((done) => set({ loading: { title, ms, done } }));
}
export function finishLoading() {
  const l = get().loading;
  set({ loading: null });
  l?.done();
}

export async function resetGame() {
  const keep = get().game;
  const fresh: GameState = {
    ...initialState(ymd(new Date())),
    sound: keep.sound,
    music: keep.music,
    alerts: keep.alerts,
    light: keep.light,
    lastPlace: 0,
    lastForm: 0,
  };
  await AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
  set({ game: fresh, tab: 0, selectedDay: dayIndexOf(new Date()) });
  syncAlerts(fresh);
  persist(fresh);
}

export const setNow = (d: Date) => set({ now: d });
export const setWeather = (w: WeatherNow) => set({ weather: w });
export const setSelectedDay = (d: number) => set({ selectedDay: d });
export const setTab = (t: number) => set({ tab: t });
export const setMapOpen = (v: boolean) => set({ mapOpen: v });

// ---------- seletores ----------

let statsCache: { game: GameState; minute: number; stats: GameStats } | null = null;

/** Números derivados, recalculados quando o jogo muda ou o minuto vira. */
export function useStats(): GameStats {
  const game = useStore((s) => s.game);
  const now = useStore((s) => s.now);
  const minute = Math.floor(now.getTime() / 60000);
  if (!statsCache || statsCache.game !== game || statsCache.minute !== minute) {
    statsCache = { game, minute, stats: computeStats(game, now) };
  }
  return statsCache.stats;
}
