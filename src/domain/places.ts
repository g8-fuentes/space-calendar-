import { hash32, norm } from '../core/text';
import { hslToArgb } from './catalog';

/** O que aparece atrás do dev em cada destino. */
export type PlaceKind = 'laptop' | 'server' | 'cloud' | 'network' | 'mainframe' | 'core' | 'matrix';
const kinds: PlaceKind[] = ['laptop', 'server', 'cloud', 'network', 'mainframe', 'core', 'matrix'];

export const regions = ['Máquina local', 'A rede', 'Dentro da Matrix'];

/** Um destino da jornada pelo terminal. Cada semana o dev entra num destino novo. */
export type Place = {
  index: number;
  name: string;
  /** Fase da jornada (0, 1 ou 2), ver [regions]. */
  stage: number;
  kind: PlaceKind;
  color: number;
  fact: string;
  region: string;
  /** Semana da jornada em que o dev entra neste lugar (1 = a primeira). */
  week: number;
  /** Caminho mostrado no prompt do terminal. */
  path: string;
};

type P = [string, PlaceKind, string];

const stages: P[][] = [
  [
    ['~', 'laptop', 'O til (~) é o atalho para a sua pasta pessoal no terminal. Tudo começa aqui.'],
    ['/usr/bin', 'laptop', 'Onde moram programas do sistema como ls, cat e grep.'],
    ['/etc', 'laptop', 'A pasta dos arquivos de configuração do sistema.'],
    ['localhost', 'server', '127.0.0.1: o endereço que sempre aponta para a sua própria máquina.'],
    ['.git', 'server', 'O Git foi criado por Linus Torvalds em 2005.'],
    ['/dev/null', 'core', 'O buraco negro do Unix: tudo o que vai para lá desaparece.'],
  ],
  [
    ['Porta 22', 'network', 'A porta do SSH, o jeito seguro de entrar em outros servidores.'],
    ['github.com', 'cloud', 'Onde mais de 100 milhões de desenvolvedores guardam código.'],
    ['Servidor de produção', 'server', 'Onde o código encontra os usuários. Nunca faça deploy na sexta.'],
    ['Data center', 'server', 'Milhares de servidores ligados dia e noite, com muito ar-condicionado.'],
    ['Cabo submarino', 'network', 'Quase todo o tráfego entre continentes passa por cabos no fundo do mar.'],
    ['A nuvem', 'cloud', 'A nuvem é só o computador de outra pessoa.'],
    ['Rede neural', 'network', 'Camadas de neurônios artificiais aprendendo com dados.'],
  ],
  [
    ['Mainframe', 'mainframe', 'Mainframes ainda processam boa parte das transações bancárias do mundo.'],
    ['Kernel', 'core', 'O coração do sistema operacional: fala direto com o hardware.'],
    ['Chuva de código', 'matrix', 'Na tela verde, cada coluna que cai é um fluxo de dados.'],
    ['Código-fonte da Matrix', 'matrix', 'Aqui o código e a realidade são a mesma coisa.'],
    ['Além da simulação', 'core', 'Você enxerga o código por trás de tudo.'],
  ],
];

const kindColors: Record<PlaceKind, number> = {
  laptop: 0xff3cff6b,
  server: 0xff7fb4ca,
  cloud: 0xffa3d4d5,
  network: 0xff957fb8,
  mainframe: 0xffe6c384,
  core: 0xffff5d62,
  matrix: 0xff3cff6b,
};

function pathOf(name: string) {
  if (name.startsWith('~') || name.startsWith('/') || name.startsWith('.')) return name;
  return '/' + norm(name).replace(/[^a-z0-9.]+/g, '-');
}

function make(index: number, name: string, stage: number, kind: PlaceKind, color: number, fact: string): Place {
  return { index, name, stage, kind, color, fact, region: regions[stage], week: index + 1, path: pathOf(name) };
}

const cache = new Map<number, Place>();

/** Destino da semana [index] da jornada (0 = a primeira semana, em ~). */
export function placeAt(index: number): Place {
  const hit = cache.get(index);
  if (hit) return hit;
  let place: Place | null = null;
  let j = index;
  for (let st = 0; st < stages.length && !place; st++) {
    if (j < stages[st].length) {
      const [name, kind, fact] = stages[st][j];
      place = make(index, name, st, kind, kindColors[kind], fact);
    } else j -= stages[st].length;
  }
  if (!place) {
    // Depois dos lugares conhecidos, a Matrix é gerada sem fim.
    const h = hash32(index);
    place = make(
      index,
      `nó ${(h & 0xffff).toString(16).padStart(4, '0')}.matrix`,
      2,
      kinds[h % kinds.length],
      hslToArgb((h >>> 8) % 360, 0.7, 0.62),
      'Um nó novo da Matrix, ainda sem mapa. A jornada não tem fim.',
    );
  }
  cache.set(index, place);
  return place;
}

/** Quantos lugares nomeados existem (o resto é gerado). */
export const namedPlaces = stages.reduce((a, s) => a + s.length, 0);
