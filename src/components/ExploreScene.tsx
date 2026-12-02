import { useEffect, useRef } from 'react';
import { Pressable } from 'react-native';
import { AuraParticle, characterGrid, feetRow, figureBox, paintAuraBack, paintAuraFront, stepAura } from '../art/characterArt';
import { Pen, withAlpha } from '../art/pen';
import { matrixDark, matrixGreen, paintGrid, paintGridFloor, paintPlaceObject, paintRain } from '../art/pixelArt';
import { sfx } from '../core/sound';
import { two } from '../core/text';
import { WeatherNow } from '../core/weather';
import { dayAbbr } from '../domain/catalog';
import { Place } from '../domain/places';
import { Transformation, transformationAt } from '../domain/transformations';
import { useStats, useStore } from '../store';
import { Px } from '../theme';
import { ArtCanvas, useTicker } from './Art';

/** Luz do dia numa hora (0 a 24): 1 = dia claro, 0 = noite. */
export function dayLight(h: number): number {
  const ramp = (x: number, a: number, b: number) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  return h < 12 ? ramp(h, 5, 7) : 1 - ramp(h, 17, 19);
}

type Spark = { x: number; y: number; vx: number; vy: number; life: number; color: number; text?: string };

const W = 200, H = 150, SC = 3.9, FLOOR = 132;
/** Canto da grade do personagem na cena, em pé no chão de grade. */
const OX = 56 - 13 * SC, OY = FLOOR - (feetRow + 1) * SC;

/**
 * Cena da exploração: o dev dentro do terminal da Matrix, com a chuva de
 * código atrás, o destino da semana, a hora e o tempo de Bauru. Toque nele
 * para ele pular.
 */
export function ExploreScene({ placeOverride }: { placeOverride?: Place }) {
  const stats = useStats();
  const now = useStore((s) => s.now);
  const weather = useStore((s) => s.weather);
  const burst = useStore((s) => s.burst);
  const place = placeOverride ?? stats.place;
  const form = placeOverride ? transformationAt(0) : stats.form;

  const sim = useRef({ sparks: [] as Spark[], aura: [] as AuraParticle[], jump: 0, form });
  sim.current.form = form;

  const celebrate = (text: boolean) => {
    const s = sim.current;
    s.jump = 26;
    for (let i = 0; i < 18; i++)
      s.sparks.push({
        x: 58,
        y: 70,
        vx: (Math.random() - 0.5) * 3.4,
        vy: -Math.random() * 2.4 - 1,
        life: 40,
        color: i % 2 === 0 ? Px.fujiWhite : Px.carpYellow,
      });
    if (text) s.sparks.push({ x: 40, y: 50, vx: 0, vy: -0.45, life: 55, color: Px.springGreen, text: '+1 MISSÃO' });
  };

  const firstBurst = useRef(burst);
  useEffect(() => {
    if (burst !== firstBurst.current) celebrate(true);
  }, [burst]);

  const tick = useTicker(30, () => {
    const s = sim.current;
    if (s.jump > 0) s.jump--;
    for (const p of s.sparks) {
      p.life -= 1;
      p.x += p.vx;
      p.y += p.vy;
      if (!p.text) p.vy += 0.05;
    }
    s.sparks = s.sparks.filter((p) => p.life > 0 && p.y <= H);
    stepAura(s.aura, figureBox(OX, OY, SC), s.form.aura);
  });

  const hour = now.getHours() + now.getMinutes() / 60;
  const day = dayLight(hour);
  return (
    <Pressable
      accessibilityLabel={`${form.name} em ${place.name}. São ${two(now.getHours())}:${two(now.getMinutes())}${
        weather ? `, ${weather.label} em Bauru, ${Math.round(weather.tempC)} graus` : ''
      }. Toque para pular.`}
      onPress={() => {
        sfx('tab');
        celebrate(false);
      }}
    >
      <ArtCanvas
        w={W}
        h={H}
        draw={(pen) => drawScene(pen, tick, sim.current.jump, sim.current.sparks, sim.current.aura, place, now, day, weather, form)}
      />
    </Pressable>
  );
}

function drawScene(
  pen: Pen,
  tick: number,
  jump: number,
  sparks: Spark[],
  aura: AuraParticle[],
  place: Place,
  now: Date,
  day: number,
  weather: WeatherNow | null,
  form: Transformation,
) {
  const full = { x: 0, y: 0, w: W, h: H };
  pen.rect(0, 0, W, H, matrixDark);
  const matrix = place.kind === 'matrix';
  // de noite a chuva de código fica mais forte
  paintRain(pen, full, tick, { density: matrix ? 0.95 : 0.45 + (1 - day) * 0.25, alpha: matrix ? 220 : 150 });
  paintGridFloor(pen, full, FLOOR, tick);
  paintPlaceObject(pen, place, 150, FLOOR, 0.95, tick);
  clock(pen, tick, now, weather);
  hero(pen, tick, jump, aura, form);
  plate(pen, place);
  prompt(pen, tick, place);
  for (const s of sparks) {
    if (s.text) pen.text(s.text, s.x, s.y, 8, withAlpha(s.color, Math.min(1, s.life / 20) * 255));
    else pen.rect(s.x, s.y, 2, 2, s.color);
  }
  // relâmpago de tempestade em Bauru vira uma falha na tela
  if (weather?.sky === 'storm' && tick % 160 < 3) pen.raw(0, 0, W, H, withAlpha(matrixGreen, 70));
}

function hero(pen: Pen, tick: number, jump: number, aura: AuraParticle[], form: Transformation) {
  const jumpY = jump > 0 ? -Math.round(Math.sin((jump / 26) * Math.PI) * 14) : 0;
  const ox = OX, oy = OY + jumpY + (Math.floor(tick / 20) % 2 === 0 ? 0 : -1);
  pen.oval(56, FLOOR + 1, 40 - Math.abs(jumpY), 4, withAlpha(matrixGreen, 50));
  const box = figureBox(ox, oy, SC);
  paintAuraBack(pen, box, form, form.aura, aura, tick);
  paintGrid(pen, characterGrid(form, tick % 200 < 6, tick), ox, oy, SC);
  paintAuraFront(pen, box, form, form.aura, tick);
}

/** Prompt piscando no pé da cena. */
function prompt(pen: Pen, tick: number, place: Place) {
  const text = `dev@matrix:${place.path}$`;
  pen.rect(0, H - 10, W, 10, withAlpha(matrixDark, 220));
  pen.text(text, 4, H - 8.5, 5, matrixGreen);
  if (Math.floor(tick / 15) % 2 === 0) pen.rect(6 + pen.textWidth(text, 5), H - 8.5, 3, 6, matrixGreen);
}

function clock(pen: Pen, tick: number, now: Date, weather: WeatherNow | null) {
  const time = `${two(now.getHours())}:${two(now.getMinutes())}`;
  const shown = Math.floor(tick / 15) % 2 === 0 ? time : time.replace(':', ' ');
  const inkC = 0xffc8d3f5;
  pen.text(shown, 151, 34, 20, 0xff2d3f76, true);
  pen.text(shown, 150, 33, 20, inkC, true);
  const date = `${dayAbbr[(now.getDay() + 6) % 7]} ${two(now.getDate())}/${two(now.getMonth() + 1)}`;
  pen.text(date, 150, 56, 7, withAlpha(inkC, 220), true);
  if (weather) {
    pen.text(`${Math.round(weather.tempC)}° ${weather.label}`, 150, 66, 6.5, inkC, true);
    pen.text('Bauru-SP', 150, 74, 5.5, withAlpha(inkC, 200), true);
  }
}

function plate(pen: Pen, place: Place) {
  const name = place.name.toUpperCase();
  const region = place.region.toUpperCase();
  const w = Math.max(pen.textWidth(name, 6.5), pen.textWidth(region, 4.5)) + 10;
  pen.rect(3, 3, w + 2, 22, withAlpha(matrixGreen, 170));
  pen.rect(4, 4, w, 20, withAlpha(matrixDark, 235));
  pen.text(region, 9, 6, 4.5, 0xff828bb8);
  pen.text(name, 9, 13, 6.5, matrixGreen);
}
