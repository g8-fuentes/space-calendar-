import { norm } from '../core/text';

/** Converte HSL (h em graus, s e l de 0 a 1) para ARGB. */
export function hslToArgb(h: number, s: number, l: number): number {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round((v + m) * 255)));
  return ((0xff << 24) | (ch(r) << 16) | (ch(g) << 8) | ch(b)) >>> 0;
}

// ---------- Categorias ----------

/** Categoria da missão: dá a cor da etiqueta e o atributo que ganha pontos. */
export type Category = { key: string; name: string; color: number };

export const categories: Category[] = [
  { key: 'cuidado', name: 'Vitalidade', color: 0xffd27e99 },
  { key: 'estudo', name: 'Mente', color: 0xff7fb4ca },
  { key: 'trabalho', name: 'Foco', color: 0xff7e9cd8 },
  { key: 'treino', name: 'Força', color: 0xffc34043 },
  { key: 'arte', name: 'Criatividade', color: 0xff957fb8 },
  { key: 'espirito', name: 'Espírito', color: 0xffe6c384 },
  { key: 'lazer', name: 'Diversão', color: 0xff98bb6c },
  { key: 'disciplina', name: 'Disciplina', color: 0xffffa066 },
];

export const categoryOf = (key: string) => categories.find((c) => c.key === key) ?? categories[0];

/**
 * Força é só para atividade física. Por isso a regra de Força vem primeiro
 * só com esportes e exercícios de verdade; "treino" sozinho só conta como
 * Força no fim, quando o nome não fala de outra coisa (um "treino de piano"
 * é Criatividade). O texto passa por `norm` (sem acentos) antes.
 */
const categoryRules: [string, RegExp][] = [
  [
    'treino',
    new RegExp(
      'academia|\\bgym|muscula|pilates|\\byoga|\\bioga|corrida|\\bcorrer|\\brun\\b|running|futebol|futsal|futevolei|' +
        'volei|basquete|handebol|natacao|\\bnadar|\\bbike|bicicleta|ciclismo|\\bpedal|crossfit|\\bluta\\b|\\bjiu|boxe|' +
        'muay|\\bdanca|caminhada|caminhar|alongamento|workout|esporte|\\btenis\\b|beach|\\bsurf|\\bskate|escalada|' +
        '\\bremo\\b|spinning|funcional|\\bhiit|zumba|calistenia|maratona|abdominais|cardio|treino de (perna|braco|' +
        'costas|peito|ombro|gluteo|forca|corrida)|treino fisico|exercicio fisico|atividade fisica|personal',
    ),
  ],
  [
    'arte',
    /piano|teclado|violao|violino|guitarra|\bbaixo\b|ukulele|flauta|saxofone|musica|\bcanto\b|bateria|\bfoto|desenho|pintura|\barte|escrita|escrever|music|\bdraw|paint|teatro|croche|bordado|coral|instrumento/,
  ],
  [
    'estudo',
    /aula|estud|curso|leitura|ler |livro|duolingo|idioma|ingles|espanhol|frances|alemao|italiano|japones|english|spanish|study|class|lesson|reading|coddy|program|codigo|faculdade|escola|prova|revis|podcast/,
  ],
  ['trabalho', /trabalho|reuniao|work|meeting|call|expediente|escritorio|cliente|projeto|daily|standup|1:1|freela/],
  ['espirito', /missa|igreja|culto|oracao|orar|meditac|meditar|terco|biblia|retiro|devocional|gratidao/],
  ['lazer', /jogo|game|filme|serie|lazer|passeio|festa|amigos|cinema|descanso|hobby/],
  ['treino', /\btreino|\btreinar|exercicio/],
];

/** Adivinha a categoria pelo nome do evento. */
export function guessCategory(title: string): string {
  const n = `${norm(title)} `;
  for (const [k, rx] of categoryRules) if (rx.test(n)) return k;
  return 'cuidado';
}

/**
 * Categoria de uma missão já salva. Missões que caíram em Força sem ser
 * atividade física (como "treino de piano") vão para a categoria certa.
 */
export function fixCategory(saved: string | null | undefined, title: string): string {
  const guess = guessCategory(title);
  if (saved == null) return guess;
  return saved === 'treino' && guess !== 'treino' ? guess : saved;
}

export const dayNames = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
export const dayAbbr = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];
