import { diaDaSemana, somaDias } from './datas';

/** A marca que a pessoa fez à mão. Ela manda mais que os minutos. */
export type Resultado = 'batido' | 'nao_batido';
/** `meta` é a que valia naquele dia. Mudar a meta depois não mexe aqui. */
export type Dia = { data: string; meta: number; minutos: number; resultado: Resultado | null };
export type Situacao = 'batido' | 'nao' | 'folga' | 'aberto';
export type Dias = Readonly<Record<string, Dia>>;

/** O app nunca marca falha sozinho: dia que passou sem registro continua em aberto. */
export function situacao(d: Dia): Situacao {
  if (d.resultado) return d.resultado === 'batido' ? 'batido' : 'nao';
  if (d.minutos >= Math.max(d.meta, 1)) return 'batido';
  return d.meta === 0 ? 'folga' : 'aberto';
}

/** O dia guardado, ou um em branco com a meta da semana. */
export const diaOuNovo = (dias: Dias, data: string, metas: readonly number[]): Dia => dias[data] ?? { data, meta: metas[diaDaSemana(data)], minutos: 0, resultado: null };

export const falta = (d: Dia) => Math.max(0, d.meta - d.minutos);

/** Dias batidos em seguida. Folga não quebra, e hoje em aberto também não. */
export function sequencia(dias: Dias, hoje: string): number {
  let n = 0;
  for (let data = hoje; dias[data]; data = somaDias(data, -1)) {
    const s = situacao(dias[data]);
    if (s === 'batido') n++;
    else if (s !== 'folga' && !(s === 'aberto' && data === hoje)) break;
  }
  return n;
}

const MAXIMO = 600;

/** Joga o que faltou hoje pra meta de amanhã. */
export function metaDeAmanha(dias: Dias, hoje: string, metas: readonly number[]): { data: string; meta: number } {
  const amanha = diaOuNovo(dias, somaDias(hoje, 1), metas);
  return { data: amanha.data, meta: Math.min(MAXIMO, amanha.meta + falta(diaOuNovo(dias, hoje, metas))) };
}

/** Amanhã já recebeu o que faltou hoje? */
export function jaPassou(dias: Dias, hoje: string, metas: readonly number[]): boolean {
  const amanha = dias[somaDias(hoje, 1)];
  return !!amanha && amanha.meta > metas[diaDaSemana(amanha.data)];
}

/** A meta de um dia guardado depois de trocar a da semana. O que foi jogado pra ele continua somado. */
export const metaTrocada = (guardada: number, antiga: number, nova: number) => Math.min(MAXIMO, nova + Math.max(0, guardada - antiga));

/** Corrigir o tempo à mão: de 5 em 5 até uma hora, depois de 15 em 15. */
export function mudaEstudado(min: number, sentido: -1 | 1): number {
  const passo = min + (sentido < 0 ? -1 : 0) < 60 ? 5 : 15;
  return Math.max(0, Math.min(Math.max(MAXIMO, min), sentido > 0 ? (Math.floor(min / passo) + 1) * passo : (Math.ceil(min / passo) - 1) * passo));
}
