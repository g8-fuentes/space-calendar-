import { TextStyle } from 'react-native';

/**
 * Paleta Tokyo Night Moon (tema escuro) e Tokyo Night Day (tema claro).
 *
 * Os nomes vêm do app em Flutter e viraram só "posições" de cor: `sumiInk*`
 * são os fundos, `fujiWhite`/`oldWhite`/`fujiGray` os textos e `carpYellow`
 * é a cor de destaque (o azul do Tokyo Night).
 */

/** Cores fixas da pixel art (personagem, cena, chama): não mudam com o tema. */
export const Px = {
  sumiInk0: 0xff1b1d2b,
  sumiInk3: 0xff222436,
  sumiInk4: 0xff2f334d,
  sumiInk5: 0xff3b4261,
  sumiInk6: 0xff444a73,
  fujiWhite: 0xffc8d3f5,
  oldWhite: 0xff828bb8,
  fujiGray: 0xff636da6,
  springViolet1: 0xff737aa2,
  oniViolet: 0xffc099ff,
  crystalBlue: 0xff65bcff,
  springBlue: 0xff86e1fc,
  lightBlue: 0xff89ddff,
  waveBlue1: 0xff2d3f76,
  waveBlue2: 0xff394b70,
  springGreen: 0xffc3e88d,
  autumnGreen: 0xff4fd6be,
  carpYellow: 0xff82aaff,
  boatYellow2: 0xffffc777,
  surimiOrange: 0xffff966c,
  autumnRed: 0xffc53b53,
  waveRed: 0xffff757f,
  sakuraPink: 0xfffca7ea,
} as const;

type Key = keyof typeof Px;

const Day: Record<Key, number> = {
  sumiInk0: 0xffd0d5e3,
  sumiInk3: 0xffe1e2e7,
  sumiInk4: 0xffe9e9ec,
  sumiInk5: 0xffc4c8da,
  sumiInk6: 0xffa8aecb,
  fujiWhite: 0xff3760bf,
  oldWhite: 0xff6172b0,
  fujiGray: 0xff848cb5,
  springViolet1: 0xff68709a,
  oniViolet: 0xff9854f1,
  crystalBlue: 0xff188092,
  springBlue: 0xff007197,
  lightBlue: 0xff006a83,
  waveBlue1: 0xffd5d9ec,
  waveBlue2: 0xffb7c1e3,
  springGreen: 0xff587539,
  autumnGreen: 0xff118c74,
  carpYellow: 0xff2e7de9,
  boatYellow2: 0xff8c6c3e,
  surimiOrange: 0xffb15c00,
  autumnRed: 0xffc64343,
  waveRed: 0xfff52a65,
  sakuraPink: 0xff7847bd,
};

/** ARGB -> cor CSS. */
export function css(c: number, alpha?: number): string {
  const a = alpha ?? ((c >>> 24) & 255) / 255;
  return `rgba(${(c >>> 16) & 255},${(c >>> 8) & 255},${c & 255},${+a.toFixed(3)})`;
}

let light = false;
export const setLight = (v: boolean) => {
  light = v;
};
export const isLight = () => light;

/** Cores da interface (CSS), conforme o tema atual. */
export const K = Object.fromEntries(
  (Object.keys(Px) as Key[]).map((k) => [k, undefined]),
) as unknown as Record<Key, string>;
for (const k of Object.keys(Px) as Key[]) {
  Object.defineProperty(K, k, { get: () => css(light ? Day[k] : Px[k]), enumerable: true });
}

/** Cor de categoria (pastel) legível no tema atual. */
export function ink(c: number): string {
  if (!light) return css(c);
  const r = Math.round(((c >>> 16) & 255) * 0.65), g = Math.round(((c >>> 8) & 255) * 0.65), b = Math.round((c & 255) * 0.65);
  return `rgb(${r},${g},${b})`;
}

/** Tipografia: JetBrains Mono, dentro do app (assets/fonts). */
export const FONT = {
  regular: 'JetBrainsMono-Regular',
  bold: 'JetBrainsMono-Bold',
  extra: 'JetBrainsMono-ExtraBold',
};

export const T = {
  /** Títulos: extra negrito. */
  display: (size: number, color?: string): TextStyle => ({
    fontFamily: FONT.extra,
    fontSize: size * 1.45,
    lineHeight: size * 1.45 * 1.25,
    letterSpacing: 0.4,
    color: color ?? K.fujiWhite,
  }),
  body: (size: number, color?: string): TextStyle => ({
    fontFamily: FONT.regular,
    fontSize: size * 0.9,
    lineHeight: size * 0.9 * 1.35,
    color: color ?? K.fujiWhite,
  }),
};
