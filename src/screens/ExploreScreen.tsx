import { Pressable, ScrollView, Text, View } from 'react-native';
import { ExploreScene } from '../components/ExploreScene';
import { Body, CheckBox, EmptyBox, Gap, GhostButton, PixelBar, PixelButton, PixelPanel, Row, Title } from '../components/ui';
import { sfx } from '../core/sound';
import { minutesOf, two } from '../core/text';
import { dateOf, dayIndexOf, minutesOfDay, parseYmd, weekKeyOf } from '../core/week';
import { categoryOf, dayAbbr, dayNames, fixCategory } from '../domain/catalog';
import { Mission, WeekRecord } from '../domain/gameState';
import { GameRules } from '../domain/rules';
import { dayDone, daySlots, slotKey, weekStatsOf } from '../domain/stats';
import { apply, celebrate, setMapOpen, setSelectedDay, showToast, useStats, useStore } from '../store';
import { ink, K, T } from '../theme';

/** Tela principal: a cena e as missões da agenda, que só podem ser marcadas (ou desmarcadas). */
export function ExploreScreen() {
  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 32, gap: 12 }}>
      <Header />
      <NowCard />
      <PixelPanel padding={0}>
        <ExploreScene />
      </PixelPanel>
      <NextStop />
      <Board />
      <WeekSummary />
    </ScrollView>
  );
}

const EMPTY_WEEK: WeekRecord = { done: {}, skipped: [] };

/** Marca ou desmarca a missão e mostra o aviso com DESFAZER. */
export function toggleMission(m: Mission, day: number) {
  const marked = apply((g) => GameRules.toggle(g, m, day, new Date()));
  if (marked) {
    celebrate();
    sfx('done');
  } else sfx('undo');
  showToast(marked ? `Concluída: ${m.title}` : `Desmarcada: ${m.title}`, () => {
    apply((g) => GameRules.toggle(g, m, day, new Date()));
    sfx('undo');
  });
}

const isLive = (m: Mission, mm: number) => {
  const a = minutesOf(m.start), b = minutesOf(m.end);
  return a != null && b != null && mm >= a && mm < b;
};

/** O que fazer agora: a missão em andamento, a que ficou para trás ou a próxima de hoje. */
function NowCard() {
  const s = useStore((x) => x.game);
  const now = useStore((x) => x.now);
  if (!s.missions.length) return null;
  const today = dayIndexOf(now), mm = minutesOfDay(now);
  const w = s.weeks[weekKeyOf(now)] ?? EMPTY_WEEK;
  const qs = daySlots(s, today);
  const open = qs.filter((m) => !w.done[slotKey(m, today)]);
  const skipped = w.skipped.includes(today);

  let pick: Mission | null = null;
  let tag = '';
  pick = open.find((m) => isLive(m, mm)) ?? null;
  if (pick) tag = 'AGORA';
  if (!pick) {
    pick = open.find((m) => {
      const a = minutesOf(m.start);
      return a == null || a <= mm;
    }) ?? null;
    if (pick) tag = minutesOf(pick.start) == null ? 'HOJE' : 'FICOU PARA TRÁS';
  }
  if (!pick && open.length) {
    pick = open[0];
    tag = `PRÓXIMA ÀS ${pick.start}`;
  }

  let title: string, sub: string;
  if (skipped) {
    title = 'Hoje está pulado.';
    sub = 'As missões de hoje não contam na meta da semana. Descanse.';
  } else if (!qs.length) {
    title = 'Dia livre.';
    sub = 'Nenhuma missão na agenda hoje.';
  } else if (!pick) {
    title = 'Dia completo!';
    sub = `Todas as ${qs.length} missões de hoje estão feitas.`;
  } else {
    title = pick.title;
    sub =
      `${pick.start || 'sem horário'}${pick.end ? ` às ${pick.end}` : ''}` + ` · faltam ${open.length} de ${qs.length} hoje`;
  }
  const mission = pick;
  return (
    <PixelPanel>
      <Title size={8} color={K.carpYellow}>
        {!mission || skipped ? 'HOJE' : tag}
      </Title>
      <Gap h={6} />
      <Text style={T.display(11)} numberOfLines={2}>
        {title}
      </Text>
      <Gap h={4} />
      <Body>{sub}</Body>
      {mission && !skipped && (
        <>
          <Gap h={10} />
          <PixelButton label="Concluir" sound={false} onPress={() => toggleMission(mission, today)} style={{ alignSelf: 'stretch', alignItems: 'center' }} />
        </>
      )}
    </PixelPanel>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={{ paddingHorizontal: 8, paddingVertical: 6, backgroundColor: on ? K.sumiInk5 : K.sumiInk0 }}
    >
      <Text style={T.display(6, on ? K.fujiWhite : K.springViolet1)}>{`${label} ${on ? 'ON' : 'OFF'}`}</Text>
    </Pressable>
  );
}

function Header() {
  const s = useStore((x) => x.game);
  const t = useStats();
  return (
    <Row gap={6}>
      <View style={{ flex: 1 }}>
        <Text style={T.display(10)} numberOfLines={1}>
          {(s.name || t.form.name).toUpperCase()}
        </Text>
        <Body>
          {`${t.missionsDone} ${t.missionsDone === 1 ? 'missão concluída' : 'missões concluídas'} · hoje ${t.doneToday}/${t.totalToday}`}
        </Body>
      </View>
      <Chip
        label="MÚSICA"
        on={s.music}
        onPress={() => {
          sfx('click');
          apply((g) => {
            g.music = !g.music;
          });
        }}
      />
      <Chip
        label="SOM"
        on={s.sound}
        onPress={() => {
          apply((g) => {
            g.sound = !g.sound;
          });
          sfx('click');
        }}
      />
    </Row>
  );
}

function NextStop() {
  const t = useStats();
  return (
    <PixelPanel>
      <Row>
        <View style={{ flex: 1 }}>
          <Title size={8} color={K.springViolet1}>{`SEMANA ${t.place.week} · EXPLORANDO`}</Title>
        </View>
        <Body color={K.carpYellow}>{`${t.weekDone}/${t.weekGoal} missões`}</Body>
      </Row>
      <Gap h={4} />
      <Title size={11}>{t.place.name}</Title>
      <Gap h={8} />
      <PixelBar value={t.progress} color={t.explored ? K.carpYellow : K.springGreen} height={14} />
      <Gap h={6} />
      <Body>
        {t.explored
          ? `Explorado! Na segunda-feira você entra em ${t.next.name}.`
          : `Faltam ${t.missing} ${t.missing === 1 ? 'missão' : 'missões'} nesta semana para explorar ${t.place.name}. Depois: ${t.next.name}.`}
      </Body>
      <Gap h={10} />
      <GhostButton label="Ver mapa da jornada" onPress={() => setMapOpen(true)} />
    </PixelPanel>
  );
}

function Board() {
  const s = useStore((x) => x.game);
  const now = useStore((x) => x.now);
  const sel = useStore((x) => x.selectedDay);
  const today = dayIndexOf(now), mm = minutesOfDay(now);
  const key = weekKeyOf(now);
  const w = s.weeks[key] ?? EMPTY_WEEK;
  const qs = daySlots(s, sel);
  const date = dateOf(key, sel);
  const daySkipped = w.skipped.includes(sel);
  return (
    <PixelPanel>
      <Title>MISSÕES DA SEMANA</Title>
      <Gap h={10} />
      <Row gap={4}>
        {dayAbbr.map((_, i) => (
          <DayChip
            key={i}
            day={i}
            selected={i === sel}
            today={i === today}
            done={dayDone(s, w, i)}
            total={daySlots(s, i).length}
            skipped={w.skipped.includes(i)}
          />
        ))}
      </Row>
      <Gap h={10} />
      <Body size={15}>{`${dayNames[sel]}, ${two(date.getDate())}/${two(date.getMonth() + 1)}${sel === today ? ' · hoje' : ''}`}</Body>
      {daySkipped && <Body color={K.carpYellow}>Dia pulado: as missões dele não contam na meta da semana.</Body>}
      <Gap h={8} />
      {!s.missions.length ? (
        <EmptyBox title="Nenhuma agenda importada." subtitle="Vá em Ajustes e importe o arquivo .ics ou .cal da sua agenda." />
      ) : !qs.length ? (
        <EmptyBox title="Dia livre." subtitle="Nenhuma missão na agenda neste dia." />
      ) : (
        <View style={{ gap: 6 }}>
          {qs.map((m) => (
            <MissionTile key={m.id} mission={m} day={sel} done={!!w.done[slotKey(m, sel)]} live={sel === today && isLive(m, mm)} />
          ))}
        </View>
      )}
      {qs.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {sel === today && (
            <GhostButton
              label="Marcar tudo até agora"
              sound={false}
              onPress={() => {
                const before = new Set(Object.keys(useStore.getState().game.weeks[key]?.done ?? {}));
                const n = apply((g) => GameRules.markPastToday(g, new Date()));
                if (n > 0) {
                  celebrate();
                  sfx('done');
                  showToast(`${n} ${n === 1 ? 'missão marcada' : 'missões marcadas'}`, () => {
                    apply((g) => {
                      const wk = g.weeks[key];
                      if (wk) for (const k of Object.keys(wk.done)) if (!before.has(k)) delete wk.done[k];
                    });
                    sfx('undo');
                  });
                } else {
                  sfx('click');
                  showToast('Nada para marcar até agora');
                }
              }}
            />
          )}
          <GhostButton
            label={daySkipped ? `Voltar a contar ${sel === today ? 'hoje' : 'este dia'}` : sel === today ? 'Hoje não dá' : 'Pular este dia'}
            sound={false}
            onPress={() => {
              const skipped = apply((g) => GameRules.toggleSkip(g, sel, new Date()));
              sfx('click');
              showToast(skipped ? `${dayNames[sel]} pulado. A meta da semana diminuiu.` : `${dayNames[sel]} volta a contar.`, () =>
                apply((g) => GameRules.toggleSkip(g, sel, new Date())),
              );
            }}
          />
        </View>
      )}
    </PixelPanel>
  );
}

function DayChip(p: { day: number; selected: boolean; today: boolean; done: number; total: number; skipped: boolean }) {
  const full = p.total > 0 && p.done >= p.total;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: p.selected }}
      accessibilityLabel={`${dayNames[p.day]}: ${p.done} de ${p.total}`}
      onPress={() => {
        sfx('click');
        setSelectedDay(p.day);
      }}
      style={{
        flex: 1,
        paddingVertical: 6,
        alignItems: 'center',
        backgroundColor: p.selected ? K.springBlue : K.sumiInk0,
        borderWidth: 2,
        borderColor: p.today ? K.carpYellow : 'transparent',
      }}
    >
      <Text style={T.display(6, p.selected ? K.sumiInk0 : K.fujiWhite)}>{dayAbbr[p.day]}</Text>
      <Text style={T.body(12, p.selected ? K.sumiInk0 : full ? K.springGreen : K.springViolet1)}>
        {p.total === 0 ? '–' : p.skipped ? 'pulo' : `${p.done}/${p.total}`}
      </Text>
    </Pressable>
  );
}

function MissionTile({ mission, day, done, live }: { mission: Mission; day: number; done: boolean; live: boolean }) {
  const cat = categoryOf(fixCategory(mission.category, mission.title));
  const color = ink(cat.color);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={mission.title}
      onPress={() => toggleMission(mission, day)}
      style={({ pressed }) => ({
        opacity: done && !live ? 0.6 : 1,
        backgroundColor: pressed ? K.waveBlue2 : K.sumiInk5,
        borderLeftWidth: 4,
        borderLeftColor: color,
        borderWidth: live ? 3 : 0,
        borderColor: K.carpYellow,
        padding: 10,
        flexDirection: 'row',
        alignItems: 'center',
      })}
    >
      <Text style={[T.body(15, K.springViolet1), { width: 52 }]}>{mission.start || 'livre'}</Text>
      <CheckBox done={done} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={[T.body(17), done && { textDecorationLine: 'line-through' }]}>{mission.title}</Text>
        <Text style={T.body(13, color)}>
          {cat.name}
          {mission.end ? <Text style={T.body(13, K.springViolet1)}>{` · até ${mission.end}`}</Text> : null}
          {live ? <Text style={T.display(6, K.carpYellow)}> · AGORA</Text> : null}
        </Text>
      </View>
    </Pressable>
  );
}

const fmtWeek = (k: string) => {
  const a = parseYmd(k), b = dateOf(k, 6);
  return `${two(a.getDate())}/${two(a.getMonth() + 1)} a ${two(b.getDate())}/${two(b.getMonth() + 1)}`;
};

/** Resumo da semana atual, dia a dia, e o histórico das semanas. */
function WeekSummary() {
  const s = useStore((x) => x.game);
  const now = useStore((x) => x.now);
  const k = weekKeyOf(now);
  const st = weekStatsOf(s, k);
  const w = s.weeks[k] ?? EMPTY_WEEK;
  const history = Object.keys(s.weeks).sort((a, b) => b.localeCompare(a));
  return (
    <View style={{ gap: 14 }}>
      <PixelPanel>
        <Title size={9}>{`ESTA SEMANA · ${fmtWeek(k)}`}</Title>
        <Gap h={4} />
        <Body size={15}>{`${st.done}/${st.total} missões · ${Math.round(st.ratio * 100)}%`}</Body>
        <Gap h={8} />
        <PixelBar value={st.ratio} color={K.springGreen} height={14} />
        <Gap h={14} />
        {dayAbbr.map((a, d) => {
          const total = daySlots(s, d).length, done = dayDone(s, w, d);
          return (
            <Row key={d} style={{ marginBottom: 6 }}>
              <Text style={[T.display(7, d === dayIndexOf(now) ? K.carpYellow : K.fujiWhite), { width: 44 }]}>{a}</Text>
              <View style={{ flex: 1 }}>
                <PixelBar value={total === 0 ? 0 : done / total} height={12} />
              </View>
              <Text style={[T.body(14, K.springViolet1), { width: 54, textAlign: 'right' }]}>
                {total === 0 ? 'livre' : `${done}/${total}`}
              </Text>
            </Row>
          );
        })}
      </PixelPanel>
      <PixelPanel>
        <Title>HISTÓRICO</Title>
        <Gap h={10} />
        {!history.length ? (
          <Body size={15}>As semanas aparecem aqui conforme você marca as missões.</Body>
        ) : (
          history.map((h) => {
            const ws = weekStatsOf(s, h);
            return (
              <Row key={h} style={{ paddingVertical: 5 }}>
                <Text style={[T.body(15), { flex: 1 }]}>{fmtWeek(h)}</Text>
                <Text style={T.body(15, K.springViolet1)}>{`${ws.done} missões`}</Text>
                <Text style={[T.body(15, K.carpYellow), { width: 56, textAlign: 'right' }]}>{`${Math.round(ws.ratio * 100)}%`}</Text>
              </Row>
            );
          })
        )}
      </PixelPanel>
    </View>
  );
}
