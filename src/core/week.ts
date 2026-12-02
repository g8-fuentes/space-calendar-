import { two } from './text';

/** Data no formato aaaa-mm-dd. */
export const ymd = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

/** Índice do dia na semana: 0 = segunda ... 6 = domingo. */
export const dayIndexOf = (d: Date) => (d.getDay() + 6) % 7;

/** Segunda-feira (00:00) da semana de [d]. */
export function mondayOf(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - dayIndexOf(d));
}

/** Chave da semana: a data da segunda-feira. */
export const weekKeyOf = (d: Date) => ymd(mondayOf(d));

/** "2026-12-01" -> Date local à meia-noite. */
export function parseYmd(k: string): Date {
  const [y, m, d] = k.split('-').map((x) => parseInt(x, 10));
  return new Date(y, m - 1, d);
}

/** Data do dia [dayIndex] da semana [weekKey]. */
export function dateOf(weekKey: string, dayIndex: number): Date {
  const m = parseYmd(weekKey);
  return new Date(m.getFullYear(), m.getMonth(), m.getDate() + dayIndex);
}

export const minutesOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes();

export const hhmm = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;
