import { minutesOf, uid } from '../core/text';
import { dayIndexOf, minutesOfDay, weekKeyOf } from '../core/week';
import { fixCategory } from './catalog';
import { DoneRecord, GameState, Mission, missionKey, weekOf } from './gameState';
import { placeAt } from './places';
import { daySlots, GameStats, missionMinutes, slotKey } from './stats';

/** Aviso grande (janela) que a interface mostra depois de uma ação. */
export type Notice = {
  title: string;
  text: string;
  sound?: 'lvl' | 'chest' | 'none';
  /** Mostra este lugar na janela. */
  place?: number;
  /** Mostra o personagem neste nível. */
  form?: number;
};

function record(m: Mission, day: number, now: Date): DoneRecord {
  const minutes = missionMinutes(m);
  return {
    day,
    title: m.title,
    at: now.getTime(),
    category: fixCategory(m.category, m.title),
    ...(minutes != null ? { minutes } : {}),
  };
}

/**
 * Regras do jogo. Cada função muda o [GameState] recebido (uma cópia feita
 * pela store). O app só lê a agenda e marca o que foi feito.
 */
export const GameRules = {
  /** Marca ou desmarca a missão [m] no dia [day] da semana atual. Devolve true quando marcou. */
  toggle(s: GameState, m: Mission, day: number, now: Date): boolean {
    const w = weekOf(s, weekKeyOf(now));
    const k = slotKey(m, day);
    if (w.done[k]) {
      delete w.done[k];
      return false;
    }
    w.done[k] = record(m, day, now);
    return true;
  },

  /** Marca todas as missões de hoje que já começaram. Devolve quantas. */
  markPastToday(s: GameState, now: Date): number {
    const day = dayIndexOf(now), mm = minutesOfDay(now);
    const w = weekOf(s, weekKeyOf(now));
    let n = 0;
    for (const m of daySlots(s, day)) {
      const a = minutesOf(m.start);
      const k = slotKey(m, day);
      if (a != null && a <= mm && !w.done[k]) {
        w.done[k] = record(m, day, now);
        n++;
      }
    }
    return n;
  },

  /**
   * Pula (ou volta a contar) o dia [day] da semana atual: as missões dele
   * saem da meta da semana. Devolve true quando pulou.
   */
  toggleSkip(s: GameState, day: number, now: Date): boolean {
    const w = weekOf(s, weekKeyOf(now));
    if (w.skipped.includes(day)) {
      w.skipped = w.skipped.filter((d) => d !== day);
      return false;
    }
    w.skipped.push(day);
    return true;
  },

  /** Anota uma tarefa do dia. Devolve false se o texto estiver vazio. */
  addTodo(s: GameState, text: string): boolean {
    const t = text.trim();
    if (!t) return false;
    s.todos.push({ id: uid(), text: t.slice(0, 120), doneAt: null });
    return true;
  },

  editTodo(s: GameState, id: string, text: string) {
    const t = text.trim();
    if (!t) return;
    for (const x of s.todos) if (x.id === id) x.text = t.slice(0, 120);
  },

  /** Marca ou desmarca a tarefa. Devolve true quando marcou. */
  toggleTodo(s: GameState, id: string, now: Date): boolean {
    const x = s.todos.find((t) => t.id === id);
    if (!x) return false;
    x.doneAt = x.doneAt != null ? null : now.getTime();
    return x.doneAt != null;
  },

  /** Exclui a tarefa (e os pontos dela, se estava concluída). */
  deleteTodo(s: GameState, id: string) {
    s.todos = s.todos.filter((x) => x.id !== id);
  },

  /**
   * Troca as missões pelas da agenda importada. Missões que continuam na
   * agenda mantêm o id, então o que já foi marcado continua marcado.
   */
  importMissions(s: GameState, list: Mission[]) {
    const old = new Map(s.missions.map((m) => [missionKey(m), m]));
    s.missions = list.map((m) => {
      const prev = old.get(missionKey(m));
      return prev ? { ...m, id: prev.id } : m;
    });
  },

  /** Guarda se a meta desta semana foi cumprida e devolve os avisos de nível, destino explorado e destino novo. */
  progressNotices(s: GameState, t: GameStats): Notice[] {
    if (t.weekKey) {
      const has = s.explored.includes(t.weekKey);
      if (t.explored && !has) s.explored.push(t.weekKey);
      if (!t.explored && has) s.explored = s.explored.filter((k) => k !== t.weekKey);
    }
    return [...formNotices(s, t), ...exploredNotices(s, t), ...placeNotices(s, t)];
  },
};

function formNotices(s: GameState, t: GameStats): Notice[] {
  if (s.lastForm < 0 || t.formIndex < s.lastForm) {
    s.lastForm = t.formIndex;
    return [];
  }
  if (t.formIndex === s.lastForm) return [];
  s.lastForm = t.formIndex;
  const f = t.form;
  return [{ title: 'NOVO NÍVEL!', text: `${f.title}: ${f.description}`, form: f.index }];
}

function exploredNotices(s: GameState, t: GameStats): Notice[] {
  if (!t.explored || !t.weekKey || s.lastExplored === t.weekKey) return [];
  s.lastExplored = t.weekKey;
  return [
    {
      title: 'DESTINO EXPLORADO!',
      text: `${t.place.name}: meta da semana cumprida. Na segunda-feira você entra em ${t.next.name}.`,
      place: t.place.index,
    },
  ];
}

function placeNotices(s: GameState, t: GameStats): Notice[] {
  if (s.lastPlace < 0) {
    s.lastPlace = t.placeIndex;
    return [];
  }
  if (t.placeIndex <= s.lastPlace) {
    if (t.placeIndex < s.lastPlace) s.lastPlace = t.placeIndex;
    return [];
  }
  const from = placeAt(s.lastPlace);
  s.lastPlace = t.placeIndex;
  const p = t.place;
  const title = p.stage === from.stage ? 'NOVO DESTINO' : `NOVA FASE: ${p.region.toUpperCase()}!`;
  return [{ title, text: `Semana ${p.week}: ${p.name}. ${p.fact}`, place: p.index }];
}
