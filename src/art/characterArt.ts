import { hslToArgb } from '../domain/catalog';
import { Transformation } from '../domain/transformations';
import { Px } from '../theme';
import { lerpColor, Pen, withAlpha } from './pen';
import { outlined, PixelGrid } from './pixelArt';

const SKIN = 0xffe8b48a, SKIN_DARK = 0xffc98e66, HAIR = 0xff2e1d14, INK = Px.sumiInk0;
const GRAY = 0xff737aa2, DARK = 0xff2f334d;

/** Grade do personagem: 26 x 34, com a figura entre as colunas 6 e 20 e os pés na linha 30. */
export const gridW = 26, gridH = 34;
const OX = 5, OY = 9;
/** Linha dos pés na grade. */
export const feetRow = OY + 21;

/** Cor da aura, com o ciclo de cores dos níveis cósmicos. */
export const auraOf = (f: Transformation, tick: number) =>
  f.cosmic ? hslToArgb((tick * 3) % 360, 0.75, 0.65) : f.auraColor;

/**
 * O dev de moletom: os fones chegam no nível 2, o notebook no 5 e os óculos
 * escuros de quem enxerga a Matrix no 7. Cores e aura mudam a cada nível.
 */
export function devGrid(f: Transformation, blink = false, tick = 0): PixelGrid {
  const g: PixelGrid = Array.from({ length: gridH }, () => Array(gridW).fill(null));
  const r = (x: number, y: number, w: number, h: number, c: number | null) => {
    for (let j = y + OY; j < y + OY + h; j++)
      for (let i = x + OX; i < x + OX + w; i++) if (j >= 0 && j < gridH && i >= 0 && i < gridW) g[j][i] = c;
  };
  const aura = auraOf(f, tick);
  const top = f.cosmic ? lerpColor(f.suit, aura, 0.35) : f.suit;
  const acc = f.cosmic ? aura : f.trim;
  const shade = lerpColor(top, INK, 0.25);
  const low = f.pants, lowShade = lerpColor(low, INK, 0.25);
  const eye = blink ? SKIN_DARK : INK;
  // cabeça
  r(4, 1, 8, 2, HAIR);
  r(3, 2, 10, 2, HAIR);
  r(4, 3, 8, 6, SKIN);
  r(4, 3, 8, 1, HAIR);
  r(3, 4, 1, 3, HAIR);
  r(12, 4, 1, 3, HAIR);
  r(3, 5, 1, 2, SKIN);
  r(12, 5, 1, 2, SKIN);
  r(6, 5, 1, 1, eye);
  r(9, 5, 1, 1, eye);
  r(7, 7, 2, 1, SKIN_DARK);
  r(7, 9, 2, 1, SKIN_DARK);
  // moletom com capuz, braços e pernas
  r(3, 9, 10, 1, top);
  r(4, 10, 8, 6, top);
  r(4, 10, 8, 1, acc);
  r(2, 10, 2, 5, top);
  r(12, 10, 2, 5, top);
  r(2, 14, 2, 1, shade);
  r(12, 14, 2, 1, shade);
  r(2, 15, 2, 1, SKIN);
  r(12, 15, 2, 1, SKIN);
  r(6, 11, 1, 2, Px.fujiWhite);
  r(9, 11, 1, 2, Px.fujiWhite);
  r(5, 14, 6, 1, shade);
  r(4, 16, 3, 5, low);
  r(9, 16, 3, 5, low);
  r(4, 16, 8, 1, lowShade);
  r(7, 16, 2, 1, null);
  r(3, 21, 4, 1, Px.fujiWhite);
  r(9, 21, 4, 1, Px.fujiWhite);
  if (f.gear !== 'none') {
    // fones de ouvido
    r(4, 0, 8, 1, DARK);
    r(3, 1, 1, 2, DARK);
    r(12, 1, 1, 2, DARK);
    r(2, 3, 2, 3, acc);
    r(12, 3, 2, 3, acc);
  }
  if (f.gear === 'jet') {
    // notebook aberto com código
    r(13, 10, 4, 5, GRAY);
    r(14, 11, 2, 3, Px.sumiInk0);
    r(14, 11, 1, 1, acc);
    r(15, 12, 1, 1, 0xff4fd6be);
    r(14, 13, 2, 1, acc);
    r(12, 15, 5, 1, GRAY);
  }
  if (f.shades) {
    r(5, 5, 2, 1, INK);
    r(9, 5, 2, 1, INK);
    r(7, 5, 2, 1, INK);
    r(5, 5, 1, 1, 0xff4fd6be);
  }
  return outlined(g);
}

const grids = new Map<string, PixelGrid>();

/** Grade do dev no nível [f] (em cache). */
export function characterGrid(f: Transformation, blink = false, tick = 0): PixelGrid {
  const t = f.cosmic ? Math.floor(tick / 4) * 4 : 0;
  const key = `${f.index}|${blink}|${t}`;
  if (grids.size > 40) grids.clear();
  let g = grids.get(key);
  if (!g) {
    g = devGrid(f, blink, t);
    grids.set(key, g);
  }
  return g;
}

export type Box = { left: number; top: number; width: number; height: number };
const center = (b: Box) => ({ x: b.left + b.width / 2, y: b.top + b.height / 2 });

/** Caixa da figura (da cabeça aos pés, com folga para a aura) com a grade em (ox, oy) e escala [sc]. */
export const figureBox = (ox: number, oy: number, sc: number): Box => ({
  left: ox + 7 * sc,
  top: oy + (OY - 5) * sc,
  width: 12 * sc,
  height: 27 * sc,
});

export type AuraParticle = { x: number; y: number; vx: number; vy: number; life: number; size: number };

/** Chamas da aura subindo em volta da figura, com força [level]. */
export function stepAura(list: AuraParticle[], box: Box, level: number) {
  const n = [0, 1, 3, 5, 6, 8][Math.max(0, Math.min(5, level))];
  const spread = level >= 5 ? 0.2 : 0.08;
  for (let i = 0; i < n; i++) {
    const side = Math.random() < 0.5;
    const x = side
      ? box.left + Math.random() * box.width * 0.3 - box.width * spread
      : box.left + box.width - Math.random() * box.width * 0.3 + box.width * spread;
    const y = box.top + box.height * (0.15 + Math.random() * 0.85);
    list.push({
      x,
      y,
      vx: (side ? -0.08 : 0.08) * Math.random(),
      vy: -(0.5 + Math.random() * 0.7) * (1 + Math.min(level, 3) * 0.3),
      life: 14 + Math.random() * 20,
      size: Math.random() < 0.35 ? 3 : 2,
    });
  }
  for (const p of list) {
    p.life -= 1;
    p.x += p.vx;
    p.y += p.vy;
  }
  let w = 0;
  for (const p of list) if (p.life > 0) list[w++] = p;
  list.length = w;
  if (list.length > 320) list.splice(0, list.length - 320);
}

function flameShape(pen: Pen, box: Box, wScale: number, hScale: number, tick: number, color: number) {
  const h = box.height * hScale * (1 + 0.035 * Math.sin(tick * 0.3));
  const w = box.width * wScale;
  const cx = box.left + box.width / 2, bottom = box.top + box.height;
  pen.path(
    (b) =>
      b
        .moveTo(cx - w / 2, bottom)
        .quadTo(cx - w * 0.62, bottom - h * 0.55, cx - w * 0.2, bottom - h * 0.92)
        .lineTo(cx - w * 0.1, bottom - h * 0.82)
        .lineTo(cx, bottom - h)
        .lineTo(cx + w * 0.1, bottom - h * 0.82)
        .lineTo(cx + w * 0.2, bottom - h * 0.92)
        .quadTo(cx + w * 0.62, bottom - h * 0.55, cx + w / 2, bottom)
        .close(),
    color,
  );
}

/** Brilho, chamas e faíscas atrás do personagem. */
export function paintAuraBack(pen: Pen, box: Box, f: Transformation, level: number, list: AuraParticle[], tick: number) {
  if (level <= 0) return;
  const c = auraOf(f, tick);
  const pulse = 0.85 + 0.15 * Math.sin(tick * 0.15);
  const glow = Math.min(level, 3);
  const ctr = center(box);
  pen.oval(ctr.x, ctr.y, box.width * 2.1, box.height * 1.35, withAlpha(c, 28 * glow * pulse));
  pen.oval(ctr.x, ctr.y + box.height * 0.05, box.width * 1.5, box.height * 1.15, withAlpha(c, 34 * glow * pulse));
  if (level >= 5) flameShape(pen, box, 2.6, 1.45, tick + 7, withAlpha(c, 45 * pulse));
  if (level >= 2) flameShape(pen, box, 1.7, 1.18, tick, withAlpha(c, 60 * pulse));
  if (level >= 3) flameShape(pen, box, 1.25, 1.05, tick + 3, withAlpha(lerpColor(c, Px.fujiWhite, 0.5), 40 * pulse));
  for (const a of list) pen.rect(a.x, a.y, a.size, a.size * 1.6, withAlpha(c, Math.min(1, a.life / 14) * 230));
  if (level >= 4) {
    const n = level >= 5 ? 14 : 10;
    for (let i = 0; i < n; i++) {
      const ang = tick * 0.06 + (i * 2 * Math.PI) / n;
      if (Math.sin(ang) > 0) continue;
      spark(pen, box, ang, c);
    }
  }
}

function spark(pen: Pen, box: Box, ang: number, c: number) {
  const s = Math.max(2, box.width / 10);
  const ctr = center(box);
  const x = ctr.x + Math.cos(ang) * box.width * 1.05;
  const y = ctr.y + box.height * 0.12 + Math.sin(ang) * box.height * 0.12;
  pen.raw(Math.round(x), Math.round(y), s, s, lerpColor(c, Px.fujiWhite, 0.4));
}

/** Gerador com semente, para os raios mudarem só a cada 4 quadros. */
function seeded(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

/** Raios e a frente do anel de faíscas. */
export function paintAuraFront(pen: Pen, box: Box, f: Transformation, level: number, tick: number) {
  if (level >= 4) {
    const c = auraOf(f, tick);
    const n = level >= 5 ? 14 : 10;
    for (let i = 0; i < n; i++) {
      const ang = tick * 0.06 + (i * 2 * Math.PI) / n;
      if (Math.sin(ang) > 0) spark(pen, box, ang, c);
    }
  }
  if (!f.lightning || tick % 9 > 3) return;
  const rnd = seeded(Math.floor(tick / 4) + 1);
  const color = Math.floor(tick / 4) % 2 === 0 ? Px.lightBlue : Px.fujiWhite;
  const sw = Math.max(1, box.width / 22);
  for (let k = 0; k < (level >= 4 ? 3 : 2); k++) {
    let x = box.left + rnd() * box.width, y = box.top + rnd() * box.height * 0.4;
    const pts: [number, number][] = [[x, y]];
    for (let i = 0; i < 4; i++) {
      x += (rnd() - 0.5) * box.width * 0.5;
      y += box.height * (0.08 + rnd() * 0.12);
      pts.push([x, y]);
    }
    pen.path((b) => {
      b.moveTo(pts[0][0], pts[0][1]);
      for (const [px, py] of pts.slice(1)) b.lineTo(px, py);
    }, color, sw);
  }
}
