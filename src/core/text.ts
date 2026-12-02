/** Minúsculas, sem acentos e sem espaços nas pontas: para comparar textos. */
export function norm(s?: string | null): string {
  return (s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
}

export const two = (n: number) => String(n).padStart(2, '0');

/** Identificador curto e único o bastante para missões e tarefas. */
export const uid = () => Date.now().toString(36) + Math.floor(Math.random() * (1 << 30)).toString(36);

/** "07:30" -> 450. Vazio ou inválido -> null. */
export function minutesOf(hhmm?: string | null): number | null {
  if (!hhmm) return null;
  const parts = hhmm.split(':');
  const h = parseInt(parts[0], 10);
  if (Number.isNaN(h)) return null;
  const m = parts.length > 1 ? parseInt(parts[1], 10) || 0 : 0;
  return h * 60 + m;
}

export function hhmmOf(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${two(Math.floor(m / 60))}:${two(m % 60)}`;
}

export function roman(n: number): string {
  const v: [number, string][] = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let s = '';
  for (const [a, r] of v) {
    while (n >= a) {
      s += r;
      n -= a;
    }
  }
  return s;
}

/** Hash de 32 bits sem sinal, igual ao do app em Flutter. */
export function hash32(n: number): number {
  let h = Math.imul(n, 2654435761) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  h = Math.imul(h, 2246822519) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
}
