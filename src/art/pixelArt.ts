import { SkPicture } from '@shopify/react-native-skia';
import { hash32 } from '../core/text';
import { Place } from '../domain/places';
import { Px } from '../theme';
import { Pen, record, withAlpha } from './pen';

/** Grade de pixels: null = transparente. */
export type PixelGrid = (number | null)[][];

/** Teal do Tokyo Night Moon (a "chuva" do terminal) e o preto do fundo. */
export const matrixGreen = 0xff4fd6be,
  matrixDark = 0xff1b1d2b;

const INK = Px.sumiInk0;

/** Contorno escuro em volta de tudo o que não é transparente. */
export function outlined(g: PixelGrid): PixelGrid {
  const h = g.length, w = g[0].length;
  const out = g.map((r) => r.slice());
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (g[y][x] != null) continue;
      const near =
        (y > 0 && g[y - 1][x] != null) ||
        (y < h - 1 && g[y + 1][x] != null) ||
        (x > 0 && g[y][x - 1] != null) ||
        (x < w - 1 && g[y][x + 1] != null);
      if (near) out[y][x] = INK;
    }
  return out;
}

const gridPics = new WeakMap<PixelGrid, SkPicture>();

/** Desenha a grade com o canto em (ox, oy), cada pixel com [scale]. A grade vira um SkPicture em cache. */
export function paintGrid(pen: Pen, g: PixelGrid, ox: number, oy: number, scale: number) {
  let pic = gridPics.get(g);
  if (!pic) {
    pic = record(g[0].length, g.length, (p) => {
      for (let j = 0; j < g.length; j++)
        for (let i = 0; i < g[j].length; i++) {
          const c = g[j][i];
          if (c != null) p.raw(i, j, 1.06, 1.06, c);
        }
    });
    gridPics.set(g, pic);
  }
  pen.save();
  pen.translate(ox, oy);
  pen.scale(scale, scale);
  pen.picture(pic);
  pen.restore();
}

/** Caracteres da chuva (a fonte do app não tem katakana). */
const GLYPHS = '01<>{}[]=+*$#&/ABCDEF'.split('');

/**
 * Chuva de código da Matrix na área: colunas de caracteres caindo, com a
 * cabeça mais clara. [density] vai de 0 a 1.
 */
export function paintRain(
  pen: Pen,
  area: { x: number; y: number; w: number; h: number },
  tick: number,
  o: { density?: number; cell?: number; alpha?: number } = {},
) {
  const density = o.density ?? 0.6, cell = o.cell ?? 5, alpha = o.alpha ?? 255;
  const cols = Math.floor(area.w / cell);
  const rows = Math.ceil(area.h / (cell + 1)) + 1;
  const glyphs = GLYPHS;
  for (let c = 0; c < cols; c++) {
    const h = hash32(c + 17);
    if ((h % 100) / 100 > density) continue;
    const speed = 0.12 + ((h >>> 8) % 7) * 0.04;
    const len = 6 + ((h >>> 4) % 10);
    const head = Math.floor((tick * speed + ((h >>> 12) % 60)) % (rows + len));
    for (let k = 0; k < len; k++) {
      const row = head - k;
      if (row < 0 || row >= rows) continue;
      const fade = 1 - k / len;
      const color = k === 0 ? 0xffc8d3f5 : matrixGreen;
      const a = Math.max(0, Math.min(255, Math.round(alpha * (k === 0 ? 1 : fade * 0.75))));
      const gh = hash32(c * 131 + row * 7 + Math.floor(tick / (12 + k)) * (k === 0 ? 1 : 0));
      pen.text(glyphs[gh % glyphs.length], area.x + c * cell, area.y + row * (cell + 1), cell * 1.15, withAlpha(color, a));
    }
  }
}

/** Chão em grade verde, em perspectiva, de [top] até o fim da área. */
export function paintGridFloor(pen: Pen, area: { x: number; y: number; w: number; h: number }, top: number, tick: number) {
  const bottom = area.y + area.h;
  pen.rect(area.x, top, area.w, bottom - top, 0xff1e2030);
  const line = withAlpha(matrixGreen, 90);
  const cx = area.x + area.w / 2;
  for (let i = -8; i <= 8; i++) pen.line(cx + i * 6, top, cx + i * 30, bottom, line, 1);
  for (let k = 0; k < 4; k++) {
    const y = top + (bottom - top) * Math.pow((k + (tick % 30) / 30) / 4, 1.6);
    pen.line(area.x, y, area.x + area.w, y, line, 1);
  }
  pen.rect(area.x, top, area.w, 1, withAlpha(matrixGreen, 180));
}

/** O que fica atrás do dev em cada destino, centralizado em [cx] e apoiado em [baseY], com tamanho [u]. */
export function paintPlaceObject(pen: Pen, place: Place, cx: number, baseY: number, u: number, tick: number) {
  const accent = place.color;
  const rect = (x: number, y: number, w: number, h: number, c: number) =>
    pen.rect(cx + x * u, baseY + y * u, Math.max(1, w * u), Math.max(1, h * u), c);
  const blink = Math.floor(tick / 8) % 2 === 0;
  switch (place.kind) {
    case 'laptop': {
      rect(-26, -4, 52, 4, 0xff3b4261);
      rect(-16, -28, 32, 22, 0xff737aa2);
      rect(-14, -26, 28, 18, matrixDark);
      for (let i = 0; i < 5; i++) {
        const w = 6 + (hash32(i + Math.floor(tick / 20)) % 16);
        rect(-12, -24 + i * 3.4, w, 1.5, i === 4 && blink ? matrixDark : accent);
      }
      rect(-20, -6, 40, 2, 0xffa9b1d6);
      break;
    }
    case 'server': {
      for (const x of [-24, 4]) {
        rect(x, -54, 20, 54, 0xff2f334d);
        for (let y = -50; y < -2; y += 6) {
          rect(x + 2, y, 16, 4, 0xff3b4261);
          const on = hash32((x * 31 + y + Math.floor(tick / 6)) >>> 0) % 3;
          rect(x + 3, y + 1, 2, 2, on === 0 ? Px.surimiOrange : accent);
          rect(x + 7, y + 1, 2, 2, on === 1 ? matrixDark : accent);
        }
      }
      break;
    }
    case 'cloud': {
      for (const [x, y, r] of [[-14, -40, 12], [0, -46, 15], [14, -40, 11], [0, -34, 16]])
        pen.circle(cx + x * u, baseY + y * u, r * u, withAlpha(accent, 60));
      for (let i = 0; i < 5; i++) {
        const x = -16 + i * 8;
        const y = -24 + ((tick * 0.6 + i * 7) % 20);
        rect(x, y, 1.5, 3, i % 2 === 0 ? accent : Px.fujiWhite);
      }
      break;
    }
    case 'network': {
      const ox = cx, oy = baseY - 32 * u, r = 22 * u, sw = Math.max(1, u);
      pen.strokeOval(ox, oy, r * 2, r * 2, accent, sw);
      for (let k = 1; k < 4; k++) {
        const w = r * 2 * Math.abs(Math.cos((k * Math.PI) / 8 + tick * 0.02));
        pen.strokeOval(ox, oy, w, r * 2, accent, sw);
      }
      pen.line(ox - r, oy, ox + r, oy, accent, sw);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + tick * 0.03;
        const c = i === Math.floor(tick / 10) % 6 ? Px.fujiWhite : accent;
        pen.raw(ox + Math.cos(a) * r - 1.5 * u, oy + Math.sin(a) * r * 0.5 - 1.5 * u, 3 * u, 3 * u, c);
      }
      break;
    }
    case 'mainframe': {
      rect(-30, -44, 60, 44, 0xffc8d3f5);
      rect(-28, -42, 56, 4, 0xff3b4261);
      for (const x of [-16, 6]) {
        pen.circle(cx + x * u + 5 * u, baseY - 26 * u, 8 * u, 0xff2f334d);
        pen.circle(cx + x * u + 5 * u, baseY - 26 * u, 3 * u, 0xff737aa2);
        const a = tick * 0.15;
        rect(x + 5 + Math.cos(a) * 6, -26 + Math.sin(a) * 6, 1.5, 1.5, Px.fujiWhite);
      }
      for (let i = 0; i < 10; i++)
        rect(-26 + i * 5, -10, 3, 3, hash32(i + Math.floor(tick / 5)) % 2 === 0 ? accent : Px.autumnRed);
      break;
    }
    case 'core': {
      const pulse = 1 + 0.12 * Math.sin(tick * 0.12);
      const ox = cx, oy = baseY - 32 * u;
      for (let k = 3; k > 0; k--) pen.circle(ox, oy, (8 + k * 6) * u * pulse, withAlpha(accent, 40 * k));
      const d = 10 * u * pulse;
      pen.path((b) => b.moveTo(ox, oy - d).lineTo(ox + d, oy).lineTo(ox, oy + d).lineTo(ox - d, oy).close(), accent);
      pen.raw(ox - 1.5 * u, oy - 1.5 * u, 3 * u, 3 * u, Px.fujiWhite);
      break;
    }
    case 'matrix': {
      // falhas na simulação: faixas que piscam
      for (let i = 0; i < 4; i++) {
        const h = hash32(i + Math.floor(tick / 6));
        if (h % 3 !== 0) continue;
        rect(-40 + (h % 50), -60 + ((h >>> 6) % 56), 20 + ((h >>> 3) % 30), 2, withAlpha(accent, 140));
      }
      break;
    }
  }
}

/** Miniatura de um lugar num quadro w x h (mapa e avisos). */
export function paintPlaceThumb(pen: Pen, d: Place, w: number, h: number, tick: number) {
  pen.rect(0, 0, w, h, matrixDark);
  pen.save();
  pen.clip(0, 0, w, h);
  paintRain(pen, { x: 0, y: 0, w, h }, 40 + d.index * 13, { density: d.kind === 'matrix' ? 0.9 : 0.45, cell: 4, alpha: 150 });
  const ground = h * 0.86;
  pen.rect(0, ground, w, 1, withAlpha(matrixGreen, 160));
  paintPlaceObject(pen, d, w / 2, ground, h / 70, tick);
  pen.restore();
}

/** Terminal compilando (tela de carregamento), num quadro 160x90. */
export function paintLoading(pen: Pen, progress: number, tick: number) {
  pen.rect(0, 0, 160, 90, matrixDark);
  paintRain(pen, { x: 0, y: 0, w: 160, h: 90 }, tick, { density: 0.5, cell: 4, alpha: 140 });
  pen.rect(30, 22, 100, 46, 0xff737aa2);
  pen.rect(31, 23, 98, 6, 0xff3b4261);
  [Px.autumnRed, Px.boatYellow2, Px.springGreen].forEach((c, i) => pen.rect(33 + i * 4, 25, 2, 2, c));
  pen.rect(31, 29, 98, 38, matrixDark);
  const lines = Math.floor(progress * 8) + 1;
  for (let i = 0; i < Math.min(lines, 6); i++) {
    const w = 20 + (hash32(i + 3) % 60);
    pen.rect(34, 32 + i * 5, i === lines - 1 ? w * ((progress * 8) % 1) : w, 2, matrixGreen);
  }
  if (Math.floor(tick / 8) % 2 === 0) pen.rect(34, 32 + Math.min(lines, 6) * 5, 3, 3, matrixGreen);
}
