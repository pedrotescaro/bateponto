import { z } from 'zod';
import { somaDias } from './datas';

export const CartaEsquema = z.object({
  id: z.string(),
  prova: z.string(),
  topico: z.string().nullable(),
  materia: z.string().max(120),
  frente: z.string().trim().min(1).max(400),
  verso: z.string().trim().min(1).max(1200),
  proxima_em: z.iso.date(),
  intervalo: z.number().int().min(0).max(3650),
});
export type Carta = z.infer<typeof CartaEsquema>;

export function revisa(c: Carta, lembrei: boolean, hoje: string): Carta {
  const intervalo = lembrei ? Math.min(3650, Math.max(1, c.intervalo * 2)) : 1;
  return { ...c, intervalo, proxima_em: somaDias(hoje, intervalo) };
}
/** Uma carta em branco, já pra hoje. */
export const cartaNova = (id: string, prova: string, hoje: string): Carta => ({ id, prova, materia: '', topico: null, frente: '', verso: '', proxima_em: hoje, intervalo: 0 });
/** "amanhã" ou "em 4 dias", pra completar "volta". */
export const quandoVolta = (dias: number) => (dias <= 1 ? 'amanhã' : `em ${dias} dias`);
/** A linha do fim. Só conta o que houve, sem nota. */
export function resumoDaRevisao(respostas: readonly boolean[]): string {
  const sim = respostas.filter(Boolean).length;
  const nao = respostas.length - sim;
  return `${[sim && (sim === 1 ? '1 lembrada' : `${sim} lembradas`), nao && `${nao} pra rever`].filter(Boolean).join(', ')}.`;
}
export const paraRever = (cartas: readonly Carta[], hoje: string) =>
  cartas.filter((c) => c.proxima_em <= hoje).sort((a, b) => a.proxima_em.localeCompare(b.proxima_em));
