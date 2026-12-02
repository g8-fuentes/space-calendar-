import { hslToArgb } from './catalog';

/** Acessórios do dev: no nível 1 só o moletom; no 2 os fones; do 5 em diante o notebook aberto. */
export type Gear = 'none' | 'pack' | 'jet';

export type Quote = { text: string; author: string };

export const quotes: Quote[] = [
  { text: 'Falar é fácil. Mostre-me o código.', author: 'Linus Torvalds' },
  { text: 'Primeiro resolva o problema. Depois escreva o código.', author: 'John Johnson' },
  {
    text: 'Qualquer um escreve código que um computador entende. Bons programadores escrevem código que pessoas entendem.',
    author: 'Martin Fowler',
  },
  { text: 'Simplicidade é pré-requisito para confiabilidade.', author: 'Edsger Dijkstra' },
  { text: 'A melhor forma de prever o futuro é inventá-lo.', author: 'Alan Kay' },
  { text: 'Otimização prematura é a raiz de todo mal.', author: 'Donald Knuth' },
  { text: 'Funciona na minha máquina.', author: 'todo dev, um dia' },
  { text: 'É mais fácil pedir desculpas do que pedir permissão.', author: 'Grace Hopper' },
  { text: 'Debugar é duas vezes mais difícil do que escrever o código.', author: 'Brian Kernighan' },
  { text: 'Bom código é a sua própria melhor documentação.', author: 'Steve McConnell' },
  {
    text: 'Programas devem ser escritos para pessoas lerem, e só por acaso para máquinas executarem.',
    author: 'Harold Abelson',
  },
  { text: 'Há 10 tipos de pessoas: as que entendem binário e as que não entendem.', author: 'piada de programador' },
  {
    text: 'Só podemos ver um pouco do futuro, mas o suficiente para perceber que há muito a fazer.',
    author: 'Alan Turing',
  },
  {
    text: 'Programe como se quem vai manter seu código fosse alguém muito bravo que sabe onde você mora.',
    author: 'John Woods',
  },
  { text: 'Hello, world!', author: 'Brian Kernighan' },
  { text: 'Talk is cheap. Show me the code.', author: 'Linus Torvalds' },
];

/**
 * Um nível do dev: só visual, liberado pelo poder total (soma dos pontos dos
 * atributos). Cada nível traz roupa, acessórios e aura novos e uma frase, e
 * os níveis não têm fim.
 */
export type Transformation = {
  index: number;
  name: string;
  power: number;
  description: string;
  suit: number;
  trim: number;
  pants: number;
  gear: Gear;
  /** 0 = nenhuma, 1 = brilho, 2 = chamas, 3 = chamas fortes, 4 = anel de faíscas, 5 = chama dupla gigante. */
  aura: number;
  auraColor: number;
  lightning: boolean;
  cosmic: boolean;
  shades: boolean;
  level: number;
  title: string;
  quote: Quote;
};

const GOLD = 0xffffd84a,
  MATRIX = 0xff4fd6be;

/** (nome, pontos, descrição, moletom, detalhe, aura, cor da aura, raios) */
type L = [string, number, string, number | null, number | null, number, number, boolean];

const levels: L[] = [
  ['Visitante (guest)', 0, 'Moletom com capuz e um terminal piscando.', null, null, 0, 0xffffffff, false],
  ['Estagiário no terminal', 40, 'Fones de ouvido para o foco total.', null, null, 0, 0xffffffff, false],
  ['Dev júnior', 120, 'O primeiro brilho verde em volta do corpo.', null, null, 1, MATRIX, false],
  ['Dev pleno', 250, 'Detalhes azuis e brilho azul-claro.', null, 0xff82aaff, 1, 0xff89ddff, false],
  ['Dev sênior', 380, 'Notebook aberto com código brilhando e as primeiras chamas.', null, 0xff82aaff, 2, MATRIX, false],
  ['Tech lead', 550, 'Detalhes vermelhos e aura dourada.', null, 0xffc53b53, 2, GOLD, false],
  ['Hacker do terminal', 800, 'Óculos escuros e raios de energia em volta.', 0xff1b1d2b, MATRIX, 2, MATRIX, true],
  ['Root', 1100, 'Moletom dourado e chamas fortes: acesso total.', 0xffffc777, 0xffc53b53, 3, GOLD, true],
  ['Arquiteto de sistemas', 1500, 'Moletom azul-noite e aura azul.', 0xff394b70, 0xff86e1fc, 3, 0xff86e1fc, false],
  ['Mestre do kernel', 2000, 'Moletom vermelho e raios.', 0xffc53b53, 0xffffc777, 3, 0xffff757f, true],
  ['Operador da Matrix', 2600, 'Roupa prateada e uma calma total.', 0xffe4e6ee, 0xff737aa2, 3, 0xffc8d3f5, false],
  ['Desperto', 3300, 'Roupa verde-código e um anel de faíscas.', 0xff1e5a2e, MATRIX, 4, MATRIX, false],
  ['Quebrador de código', 4100, 'Roupa violeta no meio de uma tempestade de raios.', 0xffc099ff, 0xfffca7ea, 4, 0xffc099ff, true],
  ['Senhor dos bits', 5000, 'Roupa negra e aura escura com brasas.', 0xff0a0e0a, 0xffff757f, 4, 0xffc53b53, false],
  ['Arquiteto da Matrix', 6000, 'Roupa branca e uma aura dupla gigante de código.', 0xfff2f2f2, MATRIX, 5, MATRIX, true],
  ['O Escolhido', 7200, 'Você enxerga o código por trás de tudo: aura e cores mudam sem parar.', null, null, 5, 0xffffffff, true],
];

function build(t: Omit<Transformation, 'level' | 'title' | 'quote' | 'pants'> & { pants?: number }): Transformation {
  return {
    pants: 0xff2d3f76,
    ...t,
    level: t.index + 1,
    title: `Nível ${t.index + 1} · ${t.name}`,
    quote: quotes[t.index % quotes.length],
  };
}

const cache = new Map<number, Transformation>();

/** Nível [i]. Depois do último nível com nome, um novo a cada 1.500 pontos, sem fim. */
export function transformationAt(i: number): Transformation {
  const hit = cache.get(i);
  if (hit) return hit;
  let t: Transformation;
  if (i < levels.length) {
    const [name, power, description, suit, trim, aura, auraColor, lightning] = levels[i];
    t = build({
      index: i,
      name,
      power,
      description,
      suit: suit ?? 0xff3b4261,
      trim: trim ?? MATRIX,
      gear: i === 0 ? 'none' : i < 4 ? 'pack' : 'jet',
      aura,
      auraColor,
      lightning,
      cosmic: i === levels.length - 1,
      shades: i >= 6,
    });
  } else {
    const n = i - levels.length + 2;
    const hue = (i * 47) % 360;
    t = build({
      index: i,
      name: `O Escolhido ${n}`,
      power: levels[levels.length - 1][1] + (n - 1) * 1500,
      suit: hslToArgb(hue, 0.35, 0.3),
      trim: hslToArgb((hue + 120) % 360, 0.6, 0.6),
      gear: 'jet',
      aura: 5,
      auraColor: hslToArgb(hue, 0.7, 0.65),
      lightning: true,
      cosmic: true,
      shades: true,
      description: 'Mais um nível dentro da Matrix. A jornada não tem fim.',
    });
  }
  cache.set(i, t);
  return t;
}

export function transformationIndexFor(power: number): number {
  let i = 0;
  while (transformationAt(i + 1).power <= power) i++;
  return i;
}

export const namedTransformations = levels.length;
