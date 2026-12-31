import { diasEntre, diaNaTela } from './datas';

/** O que lembrete e estudo do dia têm em comum. */
export type Item = { id: string; titulo: string; data: string; hora: string | null; feito_em: string | null };
export const TIPOS = ['teoria', 'questoes', 'revisao'] as const;
export type Tipo = (typeof TIPOS)[number];
/** Uma parte pequena do estudo, pra riscar. */
export type Passo = { id: string; titulo: string; feito: boolean };
/** `topico` é o id do tópico da prova, quando veio de lá. `hora` nula quer dizer que ainda não tem lugar no dia. */
export type Bloco = Item & { materia: string; topico: string | null; minutos: number; tipo: Tipo | null; passos: Passo[] };

const chave = (i: Item) => `${i.feito_em ? 1 : 0}${i.data}${i.hora ?? '99:99'}`;

/** O que aparece hoje: o de hoje, o que ficou pra trás e o que foi feito hoje. Feito vai pro fim. */
export const doDia = <T extends Item>(lista: readonly T[], hoje: string): T[] =>
  lista.filter((i) => (i.feito_em ? i.feito_em === hoje : i.data <= hoje)).sort((a, b) => chave(a).localeCompare(chave(b)));

/** De que dia é, sem cobrar. Vazio quando é de hoje. */
export function deQuando(i: Item, hoje: string): string {
  const n = diasEntre(i.data, hoje);
  return n <= 0 || i.feito_em ? '' : n === 1 ? 'De ontem' : `De ${diaNaTela(i.data).slice(0, 5)}`;
}
