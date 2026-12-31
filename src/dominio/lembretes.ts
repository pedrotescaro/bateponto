import { DIAS, DIAS_CURTOS, diaDaSemana, somaDias } from './datas';
import type { Item } from './lista';

/** Dias da semana, de 0 a 6, ou o mesmo dia de todo mês ou de todo ano. */
export type Repete = readonly number[] | 'mes' | 'ano';
/** Sem data é um bilhete: fica no mural até a pessoa tirar. */
export type Lembrete = { id: string; titulo: string; nota: string; data: string | null; hora: string | null; repete: Repete | null; assunto: string; feito_em: string | null };
/** O que já foi resolvido num que repete. `feito_em` nulo é a vez que a pessoa pulou. */
export type VezResolvida = { lembrete: string; data: string; feito_em: string | null };
/** Um lembrete num dia. É o que aparece na lista. */
export type Vez = Item & { lembrete: Lembrete };

export const TODO_DIA: readonly number[] = [0, 1, 2, 3, 4, 5, 6];
export const DIAS_UTEIS: readonly number[] = [1, 2, 3, 4, 5];
/** Os que o app oferece. A pessoa pode escrever outro. */
export const ASSUNTOS = ['Estudo', 'Trabalho', 'Casa', 'Pessoal'] as const;

/** No banco os dias da semana viram "135". */
export const repeteEmTexto = (r: Repete | null) => (r === null || typeof r === 'string' ? r : [...new Set(r)].sort().join(''));
export function repeteDoTexto(t: string | null): Repete | null {
  if (t === 'mes' || t === 'ano') return t;
  return t && /^[0-6]+$/.test(t) ? [...new Set(t)].map(Number).sort() : null;
}

type Serie = { data: string; repete: Repete };
const partes = (dia: string) => dia.split('-').map(Number) as [number, number, number];
const dois = (n: number) => String(n).padStart(2, '0');
/** Dia 31 num mês curto vira o último dia dele. `mes` pode passar de 12 ou ser menor que 1. */
function noMes(ano: number, mes: number, dia: number): string {
  const a = ano + Math.floor((mes - 1) / 12);
  const m = ((((mes - 1) % 12) + 12) % 12) + 1;
  return `${a}-${dois(m)}-${dois(Math.min(dia, new Date(a, m, 0).getDate()))}`;
}

/** A primeira vez deste dia em diante. */
export function proximaVez({ data, repete }: Serie, de: string): string {
  const desde = de > data ? de : data;
  if (typeof repete !== 'string') {
    for (let i = 0; i < 7; i++) if (repete.includes(diaDaSemana(somaDias(desde, i)))) return somaDias(desde, i);
    return data;
  }
  const [, mes, dia] = partes(data);
  const [a, m] = partes(desde);
  const vez = (i: number) => (repete === 'mes' ? noMes(a, m + i, dia) : noMes(a + i, mes, dia));
  return vez(0) >= desde ? vez(0) : vez(1);
}

/** A última vez até este dia, ou nulo se ainda não começou. */
export function ultimaVez({ data, repete }: Serie, ate: string): string | null {
  if (ate < data) return null;
  if (typeof repete !== 'string') {
    for (let i = 0; i < 7; i++) {
      const d = somaDias(ate, -i);
      if (d >= data && repete.includes(diaDaSemana(d))) return d;
    }
    return null;
  }
  const [, mes, dia] = partes(data);
  const [a, m] = partes(ate);
  const vez = (i: number) => (repete === 'mes' ? noMes(a, m - i, dia) : noMes(a - i, mes, dia));
  const v = vez(0) <= ate ? vez(0) : vez(1);
  return v >= data ? v : null;
}

/** As próximas vezes que ninguém resolveu, até o limite. A primeira vem sempre, mesmo longe. */
export function vezesAFrente(s: Serie, resolvidas: ReadonlySet<string>, de: string, ate: string): string[] {
  const lista: string[] = [];
  for (let d = proximaVez(s, de), i = 0; i < 800; d = proximaVez(s, somaDias(d, 1)), i++) {
    if (d > ate && lista.length) break;
    if (!resolvidas.has(d)) lista.push(d);
  }
  return lista;
}

/** O dia que está valendo. Num que repete, o que passou só fica até chegar a próxima vez: não acumula. */
export function valendo(l: Lembrete, resolvidas: ReadonlySet<string>, hoje: string): string | null {
  if (!l.data) return null;
  if (!l.repete) return l.feito_em ? null : l.data;
  const serie = { data: l.data, repete: l.repete };
  const ultima = ultimaVez(serie, hoje);
  if (ultima && !resolvidas.has(ultima)) return ultima;
  return vezesAFrente(serie, resolvidas, somaDias(hoje, 1), somaDias(hoje, 1))[0] ?? null;
}

const NADA: ReadonlySet<string> = new Set();
/** Os dias resolvidos de cada lembrete. */
export function porLembrete(resolvidas: readonly VezResolvida[]): ReadonlyMap<string, ReadonlySet<string>> {
  const m = new Map<string, Set<string>>();
  for (const r of resolvidas) (m.get(r.lembrete) ?? m.set(r.lembrete, new Set()).get(r.lembrete)!).add(r.data);
  return m;
}

const naLista = (l: Lembrete, data: string, feito_em: string | null): Vez => ({ id: `${l.id} ${data}`, titulo: l.titulo, data, hora: l.hora, feito_em, lembrete: l });

/** Tudo que tem dia: o que está valendo e o que já foi feito. */
export function vezesDe(lembretes: readonly Lembrete[], resolvidas: readonly VezResolvida[], hoje: string): Vez[] {
  const dias = porLembrete(resolvidas);
  const deId = new Map(lembretes.map((l) => [l.id, l]));
  const abertas = lembretes.flatMap((l) => {
    const data = valendo(l, dias.get(l.id) ?? NADA, hoje);
    return data ? [naLista(l, data, null)] : [];
  });
  const feitas = [
    ...lembretes.filter((l) => l.feito_em && l.data && !l.repete).map((l) => naLista(l, l.data!, l.feito_em)),
    ...resolvidas.flatMap((r) => {
      const l = deId.get(r.lembrete);
      return l?.repete && r.feito_em ? [naLista(l, r.data, r.feito_em)] : [];
    }),
  ];
  return [...abertas, ...feitas];
}

export type DiaDeLembretes = { data: string; vezes: Vez[] };
/** Os dias que vêm, em ordem. Sem hora vai pro fim do dia. */
export function proximosDias(vezes: readonly Vez[], hoje: string): DiaDeLembretes[] {
  const dias = new Map<string, Vez[]>();
  for (const v of vezes) if (!v.feito_em && v.data > hoje) dias.set(v.data, [...(dias.get(v.data) ?? []), v]);
  return [...dias]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([data, l]) => ({ data, vezes: l.sort((a, b) => (a.hora ?? '99').localeCompare(b.hora ?? '99')) }));
}

const lista = (nomes: readonly string[]) => (nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`);

/** "todo dia", "toda sexta", "seg, qua e sex", "todo dia 10", "todo ano". */
export function nomeDaRepeticao(r: Repete, data: string): string {
  if (r === 'mes') return `todo dia ${Number(data.slice(8))}`;
  if (r === 'ano') return 'todo ano';
  const t = repeteEmTexto(r);
  if (t === '0123456') return 'todo dia';
  if (t === '12345') return 'de segunda a sexta';
  if (r.length === 1) return `${r[0] === 0 || r[0] === 6 ? 'todo' : 'toda'} ${DIAS[r[0]]}`;
  return lista([...r].sort().map((d) => DIAS_CURTOS[d]));
}
