/**
 * Tudo o que é salvo no celular (AsyncStorage), num único JSON. Nada sai do
 * aparelho: não há conta, nuvem nem sincronização.
 */

/** Uma missão semanal lida da agenda: repete nos [days] (0 = segunda ... 6 = domingo). */
export type Mission = {
  id: string;
  title: string;
  days: number[];
  start: string;
  end: string;
  category: string;
};

/** Missão concluída num dia. */
export type DoneRecord = {
  day: number;
  title: string;
  at: number;
  category?: string;
  minutes?: number;
};

/** Uma semana: missões concluídas, por "idMissão@dia", e os dias pulados ("hoje não dá"). */
export type WeekRecord = {
  done: Record<string, DoneRecord>;
  skipped: number[];
};

/** Tarefa avulsa do dia. Concluída, dá pontos de Disciplina. */
export type Todo = {
  id: string;
  text: string;
  /** Quando foi concluída (ms desde 1970); null = pendente. */
  doneAt: number | null;
};

export type GameState = {
  v: 4;
  name: string;
  onboarded: boolean;
  missions: Mission[];
  weeks: Record<string, WeekRecord>;
  sound: boolean;
  /** Música de fundo ligada. */
  music: boolean;
  /** Notificação no celular quando uma missão começa. */
  alerts: boolean;
  startDate: string;
  /** Último lugar já anunciado (-1 = ainda não calculado). */
  lastPlace: number;
  /** Último nível já anunciado (-1 = ainda não calculado). */
  lastForm: number;
  /** Semanas (chave da segunda-feira) em que a meta foi cumprida. */
  explored: string[];
  /** Última semana em que o aviso de destino explorado já apareceu. */
  lastExplored: string;
  todos: Todo[];
  /** Tema claro em vez do escuro (terminal). */
  light: boolean;
};

export const missionKey = (m: Mission) => `${m.title.toLowerCase().trim()}|${m.start}|${m.end}`;

export function initialState(today: string): GameState {
  return {
    v: 4,
    name: '',
    onboarded: false,
    missions: [],
    weeks: {},
    sound: true,
    music: true,
    alerts: true,
    startDate: today,
    lastPlace: -1,
    lastForm: -1,
    explored: [],
    lastExplored: '',
    todos: [],
    light: false,
  };
}

/** Meta da semana [weekKey]: metade das missões dos dias que não foram pulados (pelo menos 1). */
export function goalFor(s: GameState, weekKey: string | null): number {
  const skipped = (weekKey && s.weeks[weekKey]?.skipped) || [];
  const slots = s.missions.reduce((a, m) => a + m.days.filter((d) => !skipped.includes(d)).length, 0);
  return slots <= 1 ? 1 : Math.ceil(slots / 2);
}

/** Semana [key], criada vazia se ainda não existir. */
export function weekOf(s: GameState, key: string): WeekRecord {
  return (s.weeks[key] ??= { done: {}, skipped: [] });
}

/** Lê o JSON salvo, tolerando campos que faltam. Dados ilegíveis viram um jogo novo. */
export function parseState(raw: string | null, today: string): GameState {
  const base = initialState(today);
  if (!raw) return base;
  try {
    const j = JSON.parse(raw) ?? {};
    const s: GameState = {
      ...base,
      name: typeof j.name === 'string' ? j.name : '',
      onboarded: !!j.onboarded,
      missions: Array.isArray(j.missions)
        ? j.missions
            .filter((m: any) => m && typeof m.id === 'string' && typeof m.title === 'string' && Array.isArray(m.days))
            .map((m: any) => ({
              id: m.id,
              title: m.title,
              days: m.days.map(Number),
              start: m.start ?? '',
              end: m.end ?? '',
              category: m.category ?? 'cuidado',
            }))
        : [],
      weeks: {},
      sound: j.sound ?? true,
      music: j.music ?? true,
      alerts: j.alerts ?? true,
      startDate: typeof j.startDate === 'string' ? j.startDate : today,
      lastPlace: typeof j.lastPlace === 'number' ? j.lastPlace : -1,
      lastForm: typeof j.lastForm === 'number' ? j.lastForm : -1,
      explored: Array.isArray(j.explored) ? j.explored.filter((x: unknown) => typeof x === 'string') : [],
      lastExplored: typeof j.lastExplored === 'string' ? j.lastExplored : '',
      todos: Array.isArray(j.todos)
        ? j.todos
            .filter((t: any) => t && typeof t.id === 'string')
            .map((t: any) => ({ id: t.id, text: String(t.text ?? ''), doneAt: typeof t.doneAt === 'number' ? t.doneAt : null }))
        : [],
      light: !!j.light,
    };
    for (const [k, w] of Object.entries<any>(j.weeks ?? {})) {
      s.weeks[k] = { done: { ...(w?.done ?? {}) }, skipped: Array.isArray(w?.skipped) ? w.skipped.map(Number) : [] };
    }
    return s;
  } catch {
    return base;
  }
}

/** Cópia profunda: as regras mexem na cópia e a store troca o estado. */
export const copyState = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
