import { createPicture, PaintStyle, SkCanvas, SkFont, SkPathBuilder, SkPicture, Skia, SkTypeface } from '@shopify/react-native-skia';

/** ARGB com outro alfa (0 a 255). */
export const withAlpha = (c: number, a: number) => ((((Math.max(0, Math.min(255, Math.round(a))) & 255) << 24) | (c & 0xffffff)) >>> 0);

/** Mistura duas cores ARGB. */
export function lerpColor(a: number, b: number, t: number): number {
  const ch = (s: number) => Math.round(((a >>> s) & 255) + (((b >>> s) & 255) - ((a >>> s) & 255)) * t);
  return ((ch(24) << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)) >>> 0;
}

const colorCache = new Map<number, Float32Array>();
function sk(c: number): Float32Array {
  let v = colorCache.get(c);
  if (!v) {
    if (colorCache.size > 4000) colorCache.clear();
    v = Float32Array.of(((c >>> 16) & 255) / 255, ((c >>> 8) & 255) / 255, (c & 255) / 255, ((c >>> 24) & 255) / 255);
    colorCache.set(c, v);
  }
  return v;
}

// ---------- fonte (JetBrains Mono ExtraBold) ----------

let typeface: SkTypeface | null = null;
const fonts = new Map<number, SkFont>();
export function setTypeface(tf: SkTypeface | null) {
  if (tf && tf !== typeface) {
    typeface = tf;
    fonts.clear();
  }
}
function fontFor(size: number): SkFont | null {
  if (!typeface) return null;
  const key = Math.round(size * 10);
  let f = fonts.get(key);
  if (!f) {
    f = Skia.Font(typeface, key / 10);
    fonts.set(key, f);
  }
  return f;
}

/** Pincel sobre um SkCanvas, com a mesma ideia do `Canvas` do Flutter. */
export class Pen {
  private paint = Skia.Paint();
  private stroke = Skia.Paint();
  constructor(public c: SkCanvas) {
    this.paint.setAntiAlias(false);
    this.stroke.setAntiAlias(true);
    this.stroke.setStyle(PaintStyle.Stroke);
  }

  /** Retângulo com cantos arredondados para o pixel (como o `_rect` do Flutter). */
  rect(x: number, y: number, w: number, h: number, color: number) {
    this.raw(Math.round(x), Math.round(y), Math.round(w), Math.round(h), color);
  }

  raw(x: number, y: number, w: number, h: number, color: number) {
    if (w <= 0 || h <= 0) return;
    this.paint.setAntiAlias(false);
    this.paint.setColor(sk(color));
    this.c.drawRect(Skia.XYWHRect(x, y, w, h), this.paint);
  }

  circle(cx: number, cy: number, r: number, color: number) {
    this.paint.setAntiAlias(true);
    this.paint.setColor(sk(color));
    this.c.drawCircle(cx, cy, r, this.paint);
  }

  /** Oval pelo centro. */
  oval(cx: number, cy: number, w: number, h: number, color: number) {
    this.paint.setAntiAlias(true);
    this.paint.setColor(sk(color));
    this.c.drawOval(Skia.XYWHRect(cx - w / 2, cy - h / 2, w, h), this.paint);
  }

  strokeOval(cx: number, cy: number, w: number, h: number, color: number, width: number) {
    this.stroke.setColor(sk(color));
    this.stroke.setStrokeWidth(width);
    this.c.drawOval(Skia.XYWHRect(cx - w / 2, cy - h / 2, w, h), this.stroke);
  }

  line(x1: number, y1: number, x2: number, y2: number, color: number, width = 1) {
    this.stroke.setColor(sk(color));
    this.stroke.setStrokeWidth(width);
    this.c.drawLine(x1, y1, x2, y2, this.stroke);
  }

  path(build: (b: SkPathBuilder) => void, color: number, strokeWidth?: number) {
    const b = Skia.PathBuilder.Make();
    build(b);
    const path = b.detach();
    if (strokeWidth != null) {
      this.stroke.setColor(sk(color));
      this.stroke.setStrokeWidth(strokeWidth);
      this.c.drawPath(path, this.stroke);
    } else {
      this.paint.setAntiAlias(true);
      this.paint.setColor(sk(color));
      this.c.drawPath(path, this.paint);
    }
  }

  textWidth(text: string, size: number): number {
    const f = fontFor(size);
    return f ? f.measureText(text).width : text.length * size * 0.6;
  }

  /** Texto com o canto de cima à esquerda em (x, y), como o TextPainter do Flutter. */
  text(text: string, x: number, y: number, size: number, color: number, center = false) {
    const f = fontFor(size);
    if (!f) return;
    this.paint.setAntiAlias(true);
    this.paint.setColor(sk(color));
    const dx = center ? f.measureText(text).width / 2 : 0;
    this.c.drawText(text, x - dx, y + size * 0.773, this.paint, f);
  }

  save() {
    this.c.save();
  }
  restore() {
    this.c.restore();
  }
  translate(x: number, y: number) {
    this.c.translate(x, y);
  }
  scale(x: number, y: number) {
    this.c.scale(x, y);
  }
  clip(x: number, y: number, w: number, h: number) {
    this.c.clipRect(Skia.XYWHRect(x, y, w, h), 1 /* Intersect */, false);
  }
  /** Camada com alfa (para os níveis bloqueados, apagados). */
  layer(alpha: number) {
    const p = Skia.Paint();
    p.setAlphaf(alpha);
    this.c.saveLayer(p);
  }
  picture(pic: SkPicture) {
    this.c.drawPicture(pic);
  }
}

/** Grava uma figura num SkPicture de [w] x [h]. */
export function record(w: number, h: number, draw: (pen: Pen) => void): SkPicture {
  return createPicture((canvas) => draw(new Pen(canvas)), { width: w, height: h });
}
