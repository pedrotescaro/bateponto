import { diaDaSemana, HORA, paraDia, somaDias, somaMeses } from './datas';
import { DIAS_UTEIS, type Repete, TODO_DIA } from './lembretes';

export type Entendido = { /** O que sobra quando se tira o dia e a hora. */ titulo: string; data: string | null; hora: string | null; repete: Repete | null };

const DIA = '(?:domingo|segunda|terca|quarta|quinta|sexta|sabado)';
const NOMES = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const NUMEROS: Record<string, number> = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5 };
/** "na", "até a", "pra": sai junto com o dia. */
const ANTES = '(?:\\b(?:ate(?: [ao])?|n[ao]|em|nest[ae]|ness[ae]|pr[ao]|para(?: [ao])?)\\s+)?';
const dois = (n: number) => String(n).padStart(2, '0');
/** Sem acento e do mesmo tamanho, pra posição valer nos dois textos. */
const cru = (t: string) => t.replace(/[À-ÿ]/g, (c) => c.normalize('NFD')[0]).toLowerCase();

/**
 * Lê o dia, a hora e a repetição escritos do jeito que se fala: "Dentista sexta às 14h".
 * Na dúvida, não entende: "segunda via" não é dia e "estudar 2h" não é hora.
 */
export function entende(texto: string, hoje: string, minutoAgora: number): Entendido {
  let t = texto.normalize('NFC');
  /** Tira o pedaço do texto se `usa` aceitar. */
  const pega = (re: string, usa: (m: RegExpExecArray, original: string) => boolean): boolean => {
    for (const m of cru(t).matchAll(new RegExp(re, 'g'))) {
      const fim = m.index + m[0].length;
      if (!usa(m as RegExpExecArray, t.slice(m.index, fim))) continue;
      t = `${t.slice(0, m.index)} ${t.slice(fim)}`;
      return true;
    }
    return false;
  };
  let data: string | null = null;
  let hora: string | null = null;
  let repete: Repete | null = null;
  const poeDia = (d: string | null) => (d ? ((data = d), true) : false);
  const poeRepete = (r: Repete) => ((repete = r), true);

  // Primeiro o que repete, porque "toda sexta" tem um dia dentro.
  pega(`\\b(?:de )?(?:segunda a sexta|seg a sex)(?:-feira)?\\b|\\b(?:todo dia util|(?:todos os |nos )?dias uteis|(?:nos |durante os )?dias de semana)\\b`, () => poeRepete(DIAS_UTEIS)) ||
    pega('\\btodo dia (\\d{1,2})\\b(?!\\s*(?:h|:|/))', (m) => {
      const d = proximoDiaDoMes(Number(m[1]), hoje);
      return poeDia(d) && poeRepete('mes');
    }) ||
    pega('\\b(?:todo dia|todos os dias|diariamente)\\b', () => poeRepete(TODO_DIA)) ||
    pega(`\\btod[oa]s?(?: [oa]s)? (${DIA}(?:-feira)?s?(?:(?:,\\s*|\\s+e\\s+)${DIA}(?:-feira)?s?)*)\\b`, (m) => poeRepete([...new Set(m[1].match(new RegExp(DIA, 'g')))].map((n) => NOMES.indexOf(n)).sort())) ||
    pega('\\b(?:todo mes|mensalmente)\\b', () => poeRepete('mes')) ||
    pega('\\b(?:todo ano|anualmente)\\b', () => poeRepete('ano'));

  if (!data)
    void (
      pega(`${ANTES}\\bdepois de amanha\\b`, () => poeDia(somaDias(hoje, 2))) ||
      pega(`${ANTES}\\bamanha\\b`, () => poeDia(somaDias(hoje, 1))) ||
      pega(`${ANTES}\\bhoje\\b`, () => poeDia(hoje)) ||
      pega('\\bdaqui a (\\d{1,3}|um|uma|dois|duas|tres|quatro|cinco) (dias?|semanas?)\\b', (m) => poeDia(somaDias(hoje, (NUMEROS[m[1]] ?? Number(m[1])) * (m[2][0] === 's' ? 7 : 1)))) ||
      // "1/2 kilo" não é data: com um número só no mês, precisa do "dia" na frente.
      pega(`${ANTES}\\b(dia )?(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?\\b(?!/)`, (m) => (m[1] || m[3].length === 2 ? poeDia(noCalendario(Number(m[2]), Number(m[3]), m[4], hoje)) : false)) ||
      pega(`${ANTES}\\b(?:dia )?(\\d{1,2}) de (${MESES.join('|')})(?: de (\\d{4}))?\\b`, (m) => poeDia(noCalendario(Number(m[1]), MESES.indexOf(m[2]) + 1, m[3], hoje))) ||
      pega(`${ANTES}\\bdia (\\d{1,2})\\b(?!\\s*(?:h\\b|:))`, (m) => poeDia(proximoDiaDoMes(Number(m[1]), hoje))) ||
      // "segunda via" e "quinta série" não são dias.
      pega(`\\b((?:n[ao]|nest[ae]|ness[ae]|proxim[ao]|n[ao] proxim[ao]|ate(?: [ao])?|pr[ao]|para(?: [ao])?)\\s+)?(${DIA})(-feira)?( que vem)?(?=(\\s+(?:de manha|a tarde|a noite|as|ao)\\b|\\s+\\d{1,2}(?:h|:)|\\s*[,.]|\\s*$)?)`, (m) =>
        m[1] || m[3] || m[4] || m[5] !== undefined ? poeDia(proximoDaSemana(NOMES.indexOf(m[2]), hoje)) : false,
      )
    );

  const comData = !!(data || repete);
  const poeHora = (h: number, min: number, parte?: string) => {
    const certa = parte && parte !== 'manha' && h < 12 ? h + 12 : h;
    const v = `${dois(certa)}:${dois(min)}`;
    return HORA.test(v) ? ((hora = v), true) : false;
  };
  const PARTE = '(?:\\s+d[ae]\\s+(manha|tarde|noite))?';
  void (
    pega(`\\b(?:(?:a partir d|la pel|pel)?as)\\s+(\\d{1,2})(?:(?:h|:)(\\d{2})|(h)|\\s*(horas))?${PARTE}(?![\\w/])`, (m, original) =>
      // "as 3 provas" não é hora. Sem acento, só com o "h".
      /às/i.test(original) || /^(?:a partir|la|pel)/.test(m[0]) || m[2] || m[3] || m[4] || m[5] ? poeHora(Number(m[1]), Number(m[2] ?? 0), m[5]) : false,
    ) ||
    pega(`\\b(?:ao )?meio[- ]dia( e meia)?\\b`, (m) => poeHora(12, m[1] ? 30 : 0)) ||
    // "Estudar 1h30" é duração. De madrugada, só dizendo "às".
    pega(`\\b(\\d{1,2})(h|:)(\\d{2})${PARTE}(?![\\w/])`, (m) => (m[2] === ':' || Number(m[1]) >= 6 || m[4] ? poeHora(Number(m[1]), Number(m[3]), m[4]) : false)) ||
    pega(`\\b(\\d{1,2})h${PARTE}(?![\\w/])`, (m) => (m[2] || (comData && Number(m[1]) >= 6) ? poeHora(Number(m[1]), 0, m[2]) : false))
  );

  // Só a hora: vale pra hoje, ou pra amanhã se ela já passou.
  if (hora && !data) {
    const [h, m] = (hora as string).split(':').map(Number);
    data = h * 60 + m > minutoAgora ? hoje : somaDias(hoje, 1);
  }
  if (repete && !data) data = hoje;

  const titulo = t
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;])/g, '$1')
    .replace(/^[\s,.;-]+|[\s,;-]+$/g, '')
    .replace(/(?:\s+(?:n[ao]|em|de|d[ao]|pra|para|às|até|e))+$/i, '')
    .trim();
  return { titulo: titulo.replace(/^./, (c) => c.toUpperCase()), data, hora, repete };
}

const proximoDaSemana = (d: number, hoje: string) => somaDias(hoje, (d - diaDaSemana(hoje) + 7) % 7 || 7);

function proximoDiaDoMes(dia: number, hoje: string): string | null {
  if (dia < 1 || dia > 31) return null;
  for (let i = 0; i < 3; i++) {
    const d = `${somaMeses(hoje, i).slice(0, 8)}${dois(dia)}`;
    if (d >= hoje && existe(d)) return d;
  }
  return null;
}

function existe(d: string): boolean {
  const [a, m, x] = d.split('-').map(Number);
  return paraDia(new Date(a, m - 1, x)) === d;
}

function noCalendario(dia: number, mes: number, ano: string | undefined, hoje: string): string | null {
  const em = (a: number) => `${a}-${dois(mes)}-${dois(dia)}`;
  if (ano) {
    const d = em(Number(ano.length === 2 ? `20${ano}` : ano));
    return existe(d) ? d : null;
  }
  const este = Number(hoje.slice(0, 4));
  // Sem o ano, é o próximo que existir. 29/02 pode demorar.
  for (let a = este; a < este + 9; a++) if (em(a) >= hoje && existe(em(a))) return em(a);
  return null;
}
