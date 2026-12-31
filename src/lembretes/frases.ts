import { DIAS, diaDaSemana, diaNaTela, diasEntre } from '@/dominio/datas';
import type { Entendido } from '@/dominio/entende';
import { nomeDaRepeticao, type Repete, type Vez } from '@/dominio/lembretes';

const grande = (t: string) => t.replace(/^./, (c) => c.toUpperCase());

/** "hoje", "amanhã", "sexta, 01/01". Mais de um ano na frente leva o ano. */
export function noDia(data: string, hoje: string): string {
  const n = diasEntre(hoje, data);
  if (n === 0 || n === 1) return n ? 'amanhã' : 'hoje';
  return `${DIAS[diaDaSemana(data)]}, ${n > 330 ? diaNaTela(data) : diaNaTela(data).slice(0, 5)}`;
}

export const quando = (o: { data: string; hora: string | null; repete: Repete | null }, hoje: string) => grande([o.repete ? nomeDaRepeticao(o.repete, o.data) : noDia(o.data, hoje), o.hora && `às ${o.hora}`].filter(Boolean).join(', '));

/** O que o Tico fala enquanto a pessoa escreve. */
export function falaDoBloquinho(o: Entendido, escrito: boolean, hoje: string): string {
  if (!escrito) return 'Escreve como você fala.';
  if (!o.data) return 'Sem dia, vira bilhete.';
  if (!o.titulo) return 'Tá, e o que é?';
  return `${quando({ ...o, data: o.data }, hoje)}. Certo?`;
}

type Resumo = { /** Os de hoje, com o que ficou pra trás. */ abertos: readonly Vez[]; feitosHoje: number; proximo: Vez | null; bilhetes: number; hoje: string; /** Em HH:MM. */ agora: string };
/** O título e a linha de apoio contam como está o dia. */
export function cabeca({ abertos, feitosHoje, proximo, bilhetes, hoje, agora }: Resumo): { titulo: string; apoio: string } {
  if (!abertos.length && !feitosHoje && !proximo && !bilhetes) return { titulo: 'Pode *esquecer*', apoio: 'O que você anota aqui eu guardo.' };
  const depois = proximo ? `${grande(noDia(proximo.data, hoje))}${proximo.hora ? ` às ${proximo.hora}` : ''}: ${proximo.titulo}` : bilhetes ? 'Só tem bilhete no mural.' : 'Nada marcado pra frente.';
  if (abertos.length) {
    // Só o que ainda vem. Dizer a hora do que passou soa como cobrança.
    const comHora = abertos.find((v) => v.hora && v.hora >= agora && v.data === hoje);
    return { titulo: `${abertos.length} pra *hoje*`, apoio: comHora ? `Às ${comHora.hora}: ${comHora.titulo}` : depois };
  }
  return { titulo: feitosHoje ? 'Hoje tá *feito*' : 'Hoje tá *livre*', apoio: depois };
}
