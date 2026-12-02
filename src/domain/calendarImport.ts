import { norm, two, uid } from '../core/text';
import { guessCategory } from './catalog';
import { Mission } from './gameState';

/** Evento lido de um arquivo, antes de virar missão. */
export type ImportedEvent = { title: string; days: number[]; start: string; end: string; category?: string };

export type ImportInfo = { total: number; skippedAllDay: number; skippedOld: number; skippedOther: number };

export type ImportResult = { events: ImportedEvent[]; info: ImportInfo; error?: string };

const ICS_DAYS: Record<string, number> = { MO: 0, TU: 1, WE: 2, TH: 3, FR: 4, SA: 5, SU: 6 };
const weekday = (d: Date) => (d.getDay() + 6) % 7;
const hm = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;
const emptyInfo = (): ImportInfo => ({ total: 0, skippedAllDay: 0, skippedOld: 0, skippedOther: 0 });

/** Lê uma agenda .ics/.ical (iCalendar) e devolve os eventos semanais. */
export function parseCalendar(_fileName: string, text: string, now: Date): ImportResult {
  if (!/BEGIN:VCALENDAR|BEGIN:VEVENT/i.test(text)) {
    return {
      events: [],
      info: emptyInfo(),
      error:
        'Esse arquivo não é uma agenda .ics ou .ical. Exporte a agenda (no Google Agenda, por exemplo) e escolha o arquivo .ics.',
    };
  }
  return parseIcs(text, now);
}

function icsDate(v: string): { allDay: boolean; date: Date } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/.exec(v.trim());
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (m[4] == null) return { allDay: true, date: new Date(y, mo - 1, d) };
  const h = +m[4], mi = +m[5];
  const date = m[7] ? new Date(Date.UTC(y, mo - 1, d, h, mi)) : new Date(y, mo - 1, d, h, mi);
  return { allDay: false, date };
}

const unescape = (s: string) =>
  s
    .replace(/\\n/gi, ' ')
    .replace(/\\([,;\\])/g, '$1')
    .trim();

const lastTwo = (s: string) => (s.length <= 2 ? s : s.slice(-2));

export function parseIcs(text: string, now: Date): ImportResult {
  const lines = text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const events: Record<string, [string, string]>[] = [];
  let cur: Record<string, [string, string]> | null = null;
  for (const ln of lines) {
    const u = ln.trim().toUpperCase();
    if (u === 'BEGIN:VEVENT') {
      cur = {};
      continue;
    }
    if (u === 'END:VEVENT') {
      if (cur) events.push(cur);
      cur = null;
      continue;
    }
    if (!cur) continue;
    const i = ln.indexOf(':');
    if (i < 0) continue;
    const head = ln.slice(0, i).split(';');
    cur[head[0].toUpperCase()] = [ln.slice(i + 1), head.slice(1).join(';')];
  }

  const info = emptyInfo();
  info.total = events.length;
  const out: ImportedEvent[] = [];
  const today = now;
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 35);
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 63);
  const once: [ImportedEvent, Date][] = [];

  for (const e of events) {
    const summary = e.SUMMARY, dtstart = e.DTSTART;
    if (!summary || !dtstart) {
      info.skippedOther++;
      continue;
    }
    if (e['RECURRENCE-ID']) continue;
    if (e.STATUS && /CANCEL/i.test(e.STATUS[0])) {
      info.skippedOther++;
      continue;
    }
    const st = icsDate(dtstart[0]);
    if (!st) {
      info.skippedOther++;
      continue;
    }
    if (st.allDay) {
      info.skippedAllDay++;
      continue;
    }
    let en: Date | null = e.DTEND ? icsDate(e.DTEND[0])?.date ?? null : null;
    if (!en && e.DURATION) {
      const dm = /PT(?:(\d+)H)?(?:(\d+)M)?/.exec(e.DURATION[0]);
      if (dm) en = new Date(st.date.getTime() + ((parseInt(dm[1] ?? '0', 10) || 0) * 60 + (parseInt(dm[2] ?? '0', 10) || 0)) * 60000);
    }
    if (en && (en.getTime() - st.date.getTime()) / 3600000 >= 25) {
      info.skippedOther++;
      continue;
    }
    const title = unescape(summary[0]) || 'Missão';
    const s = hm(st.date), endStr = hm(en ?? new Date(st.date.getTime() + 3600000));
    const wd = weekday(st.date);
    const rrule = e.RRULE;
    if (rrule) {
      const r: Record<string, string> = {};
      for (const kv of rrule[0].split(';')) {
        const p = kv.split('=');
        r[p[0].toUpperCase()] = p.length > 1 ? p[1] : '';
      }
      if (r.UNTIL) {
        const u = icsDate(r.UNTIL);
        if (u && u.date < today) {
          info.skippedOld++;
          continue;
        }
      }
      if (r.COUNT) {
        const by = r.BYDAY ? r.BYDAY.split(',').length : 1;
        const iv = parseInt(r.INTERVAL ?? '', 10) || 1;
        const per = r.FREQ === 'DAILY' ? 1 : 7 / by;
        const count = parseInt(r.COUNT, 10) || 0;
        const end = new Date(st.date.getTime() + Math.round(count * iv * per * 1440) * 60000);
        if (end < today) {
          info.skippedOld++;
          continue;
        }
      }
      let days: number[];
      if (r.FREQ === 'WEEKLY' || r.FREQ === 'DAILY') {
        if (r.BYDAY) {
          days = r.BYDAY.split(',')
            .map((x) => ICS_DAYS[lastTwo(x.replace(/[^A-Za-z]/g, '').toUpperCase())])
            .filter((d): d is number => d != null);
        } else days = r.FREQ === 'DAILY' ? [0, 1, 2, 3, 4, 5, 6] : [wd];
      } else {
        info.skippedOther++;
        continue;
      }
      out.push({ title, days, start: s, end: endStr });
    } else {
      once.push([{ title, days: [wd], start: s, end: endStr }, st.date]);
    }
  }
  let selected = once.filter(([, d]) => d >= from && d <= to);
  if (out.length === 0 && selected.length === 0) selected = once;
  info.skippedOld += once.length - selected.length;
  out.push(...selected.map(([ev]) => ev));
  return { events: out, info };
}

/** Junta eventos iguais (mesmo nome e horário) numa missão de vários dias. */
export function toMissions(list: ImportedEvent[]): Mission[] {
  const map = new Map<string, Mission>();
  for (const x of list) {
    const k = `${norm(x.title)}|${x.start}|${x.end}`;
    const m = map.get(k);
    if (m) {
      for (const d of x.days) if (!m.days.includes(d)) m.days.push(d);
    } else {
      map.set(k, {
        id: uid() + map.size.toString(36),
        title: x.title.slice(0, 80),
        days: [...x.days],
        start: x.start,
        end: x.end,
        category: x.category ?? guessCategory(x.title),
      });
    }
  }
  const arr = [...map.values()].slice(0, 300);
  for (const m of arr) m.days.sort((a, b) => a - b);
  return arr;
}
