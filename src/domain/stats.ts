import { minutesOf } from '../core/text';
import { dayIndexOf, weekKeyOf } from '../core/week';
import { categories, categoryOf, Category, fixCategory } from './catalog';
import { GameState, goalFor, Mission, WeekRecord } from './gameState';
import { Place, placeAt } from './places';
import { Transformation, transformationAt, transformationIndexFor } from './transformations';

export const slotKey = (m: Mission, day: number) => `${m.id}@${day}`;

/** Missões de um dia, em ordem de horário (sem horário primeiro). */
export function daySlots(s: GameState, day: number): Mission[] {
  return s.missions
    .filter((m) => m.days.includes(day))
    .sort((a, b) => (minutesOf(a.start) ?? -1) - (minutesOf(b.start) ?? -1) || a.title.localeCompare(b.title));
}

export const totalSlots = (s: GameState) => s.missions.reduce((a, m) => a + m.days.length, 0);

export function dayDone(s: GameState, w: WeekRecord, day: number): number {
  let n = 0;
  for (const m of s.missions) if (m.days.includes(day) && w.done[slotKey(m, day)]) n++;
  return n;
}

export type WeekStats = { done: number; total: number; ratio: number };

export function weekStatsOf(s: GameState, key: string): WeekStats {
  const w = s.weeks[key];
  const total = totalSlots(s);
  const n = w ? Object.keys(w.done).length : 0;
  const done = Math.min(n, Math.max(total, n));
  return { done, total, ratio: total === 0 ? 0 : Math.min(1, done / total) };
}

/** Duração da missão em minutos (null sem horário). */
export function missionMinutes(m: Mission): number | null {
  const a = minutesOf(m.start), b = minutesOf(m.end);
  if (a == null || b == null) return null;
  const d = b - a;
  return d <= 0 ? d + 1440 : d;
}

/** Pontos de atributo de uma missão concluída: 1 a cada 10 minutos, de 3 a 24. */
export const pointsFor = (minutes: number | null | undefined) =>
  Math.max(3, Math.min(24, Math.round((minutes ?? 30) / 10)));

/** Pontos de Disciplina por tarefa do dia concluída. */
export const todoPoints = 4;

/**
 * Força da chama da disciplina (0 a 1): tarefas concluídas nos últimos 7
 * dias, as mais recentes valendo mais. Cerca de 8 tarefas recentes deixam a
 * chama no máximo; sem tarefas, ela vai apagando.
 */
export function disciplineFlame(s: GameState, now: Date): number {
  const week = 86400000 * 7;
  let heat = 0;
  for (const t of s.todos) {
    if (t.doneAt == null) continue;
    const age = now.getTime() - t.doneAt;
    if (age >= 0 && age < week) heat += 1 - age / week;
  }
  return Math.max(0, Math.min(1, heat / 8));
}

/** Números derivados do estado. Nada disso é salvo. */
export type GameStats = {
  missionsDone: number;
  placeIndex: number;
  doneToday: number;
  totalToday: number;
  skippedToday: boolean;
  attributes: Record<string, number>;
  active: Set<string>;
  weekKey: string;
  weekDone: number;
  weekGoal: number;
  flame: number;
  power: number;
  formIndex: number;
  form: Transformation;
  nextForm: Transformation;
  powerMissing: number;
  formProgress: number;
  /** Atributos que existem nas missões (ou que já têm pontos), na ordem do catálogo. */
  shown: Category[];
  place: Place;
  next: Place;
  /** Meta da semana cumprida: na segunda-feira o dev entra em [next]. */
  explored: boolean;
  missing: number;
  progress: number;
};

export function computeStats(s: GameState, now: Date): GameStats {
  let done = 0;
  const byId = new Map(s.missions.map((m) => [m.id, m]));
  const attrs: Record<string, number> = Object.fromEntries(categories.map((c) => [c.key, 0]));
  for (const w of Object.values(s.weeks)) {
    for (const [k, r] of Object.entries(w.done)) {
      done++;
      const m = byId.get(k.split('@')[0]);
      const cat = fixCategory(r.category ?? m?.category, r.title);
      const pts = pointsFor(r.minutes ?? (m ? missionMinutes(m) : null));
      attrs[cat] = (attrs[cat] ?? 0) + pts;
    }
  }
  const todosDone = s.todos.filter((t) => t.doneAt != null).length;
  attrs.disciplina = (attrs.disciplina ?? 0) + todosDone * todoPoints;
  const today = dayIndexOf(now);
  const key = weekKeyOf(now);
  const w = s.weeks[key] ?? { done: {}, skipped: [] };
  const active = new Set<string>([
    ...s.missions.map((m) => fixCategory(m.category, m.title)),
    ...(s.todos.length ? ['disciplina'] : []),
    ...Object.entries(attrs)
      .filter(([, v]) => v > 0)
      .map(([k]) => k),
  ]);
  const power = Object.values(attrs).reduce((a, b) => a + b, 0);
  const formIndex = transformationIndexFor(power);
  const form = transformationAt(formIndex), nextForm = transformationAt(formIndex + 1);
  const span = nextForm.power - form.power;
  // Um destino novo a cada semana já explorada (as chaves aaaa-mm-dd ficam em ordem de data).
  const placeIndex = s.explored.filter((k) => k < key).length;
  const weekDone = Object.keys(w.done).length;
  const weekGoal = goalFor(s, key);
  return {
    missionsDone: done,
    placeIndex,
    doneToday: dayDone(s, w, today),
    totalToday: daySlots(s, today).length,
    skippedToday: w.skipped.includes(today),
    attributes: attrs,
    active,
    weekKey: key,
    weekDone,
    weekGoal,
    flame: disciplineFlame(s, now),
    power,
    formIndex,
    form,
    nextForm,
    powerMissing: nextForm.power - power,
    formProgress: span <= 0 ? 1 : Math.max(0, Math.min(1, (power - form.power) / span)),
    shown: categories.filter((c) => active.has(c.key)),
    place: placeAt(placeIndex),
    next: placeAt(placeIndex + 1),
    explored: weekDone >= weekGoal,
    missing: Math.max(0, weekGoal - weekDone),
    progress: Math.max(0, Math.min(1, weekDone / weekGoal)),
  };
}

export const bestCategory = (t: GameStats): Category | null => {
  let k: string | null = null;
  for (const [key, v] of Object.entries(t.attributes)) if (v > 0 && (k == null || v > t.attributes[k])) k = key;
  return k == null ? null : categoryOf(k);
};
