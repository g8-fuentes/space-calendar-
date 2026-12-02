/** Checagem rápida das regras do jogo, sem celular: npx tsx scripts/check-domain.ts */
import assert from 'node:assert/strict';
import { parseCalendar, toMissions } from '../src/domain/calendarImport';
import { guessCategory } from '../src/domain/catalog';
import { initialState, parseState, copyState } from '../src/domain/gameState';
import { placeAt, namedPlaces } from '../src/domain/places';
import { GameRules } from '../src/domain/rules';
import { computeStats, pointsFor } from '../src/domain/stats';
import { transformationAt, transformationIndexFor } from '../src/domain/transformations';
import { renderSong, songs, synthesize, wavFromSamples } from '../src/core/synth';
import { weekKeyOf, dayIndexOf } from '../src/core/week';

const now = new Date(2026, 11, 1, 10, 30); // terça 01/12/2026 10:30
const ics = `BEGIN:VCALENDAR
BEGIN:VEVENT
SUMMARY:Academia
DTSTART:20261102T120000
DTEND:20261102T130000
RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR
END:VEVENT
BEGIN:VEVENT
SUMMARY:Treino de piano
DTSTART:20261103T190000
DTEND:20261103T200000
RRULE:FREQ=WEEKLY;BYDAY=TU
END:VEVENT
BEGIN:VEVENT
SUMMARY:Daily
DTSTART:20261201T090000
DTEND:20261201T091500
RRULE:FREQ=DAILY
END:VEVENT
BEGIN:VEVENT
SUMMARY:Feriado
DTSTART;VALUE=DATE:20261225
END:VEVENT
BEGIN:VEVENT
SUMMARY:Consulta
DTSTART:20261203T140000Z
DTEND:20261203T150000Z
END:VEVENT
END:VCALENDAR`;

const res = parseCalendar('agenda.ics', ics, now);
assert.equal(res.error, undefined);
assert.equal(res.info.skippedAllDay, 1);
const missions = toMissions(res.events);
assert.equal(missions.length, 4);
const byTitle = Object.fromEntries(missions.map((m) => [m.title, m]));
assert.deepEqual(byTitle.Academia.days, [0, 2, 4]);
assert.equal(byTitle.Academia.category, 'treino');
assert.equal(byTitle['Treino de piano'].category, 'arte');
assert.equal(byTitle.Daily.days.length, 7);
assert.equal(byTitle.Daily.category, 'trabalho');
assert.equal(guessCategory('Corrida no parque'), 'treino');
assert.ok(parseCalendar('x.txt', 'oi', now).error);

let s = initialState('2026-12-01');
s.onboarded = true;
GameRules.importMissions(s, missions);
const t0 = computeStats(s, now);
assert.equal(t0.weekGoal, Math.ceil((3 + 1 + 7 + 1) / 2));
assert.equal(t0.totalToday, 2); // terça: Daily e piano

// marca a Daily de hoje
const daily = s.missions.find((m) => m.title === 'Daily')!;
s = copyState(s);
assert.equal(GameRules.toggle(s, daily, dayIndexOf(now), now), true);
let t1 = computeStats(s, now);
assert.equal(t1.missionsDone, 1);
assert.equal(t1.attributes.trabalho, pointsFor(15));
assert.equal(GameRules.toggle(s, daily, dayIndexOf(now), now), false);
assert.equal(computeStats(s, now).missionsDone, 0);

// tarefas do dia dão Disciplina e acendem a chama
GameRules.addTodo(s, 'pagar a luz');
GameRules.toggleTodo(s, s.todos[0].id, now);
t1 = computeStats(s, now);
assert.equal(t1.attributes.disciplina, 4);
assert.ok(t1.flame > 0);

// reimportar mantém os ids (o que foi marcado continua marcado)
const oldId = s.missions[0].id;
GameRules.importMissions(s, toMissions(res.events));
assert.equal(s.missions[0].id, oldId);

// meta da semana cumprida -> destino explorado e, na semana seguinte, destino novo
const wk = weekKeyOf(now);
for (const m of s.missions) for (const d of m.days) GameRules.toggle(s, m, d, now);
let notices = GameRules.progressNotices(s, computeStats(s, now));
assert.ok(notices.some((n) => n.title === 'DESTINO EXPLORADO!'), JSON.stringify(notices));
assert.ok(s.explored.includes(wk));
const nextWeek = new Date(2026, 11, 8, 9, 0);
notices = GameRules.progressNotices(s, computeStats(s, nextWeek));
assert.ok(notices.some((n) => n.title.startsWith('NOVO DESTINO')), JSON.stringify(notices));
assert.equal(computeStats(s, nextWeek).place.name, '/usr/bin');

// pular o dia diminui a meta
const before = computeStats(s, now).weekGoal;
GameRules.toggleSkip(s, 1, now);
assert.ok(computeStats(s, now).weekGoal < before);

// salvar e ler de volta
const back = parseState(JSON.stringify(s), '2026-12-01');
assert.deepEqual(back, s);
assert.equal(parseState('{lixo', '2026-12-01').onboarded, false);

// níveis e destinos sem fim
assert.equal(transformationAt(0).name, 'Visitante (guest)');
assert.equal(transformationIndexFor(120), 2);
assert.equal(transformationAt(16).name, 'O Escolhido 2');
assert.equal(placeAt(0).path, '~');
assert.equal(placeAt(8).path, '/servidor-de-producao');
assert.match(placeAt(namedPlaces + 5).name, /^nó [0-9a-f]{4}\.matrix$/);

// áudio
const wav = synthesize([[660, 0.07, null], [990, 0.11, null]], 'square');
assert.equal(String.fromCharCode(...wav.slice(0, 4)), 'RIFF');
let t = Date.now();
const song = renderSong(songs[0]);
const ms = Date.now() - t;
assert.ok(song.length > 22050 * 20);
console.log(`ok · música 1 composta em ${ms} ms (${(song.length / 22050).toFixed(1)} s de áudio, ${(wavFromSamples(song, 22050).length / 1e6).toFixed(1)} MB)`);
