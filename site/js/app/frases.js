// Gerado de src/lembretes/frases.ts por scripts/gera-site.mjs. Não edite aqui.
import { DIAS, diaDaSemana, diaNaTela, diasEntre } from './datas.js';

import { nomeDaRepeticao,                       } from './lembretes.js';

const grande = (t        ) => t.replace(/^./, (c) => c.toUpperCase());

/** "hoje", "amanhã", "sexta, 01/01". Mais de um ano na frente leva o ano. */
export function noDia(data        , hoje        )         {
  const n = diasEntre(hoje, data);
  if (n === 0 || n === 1) return n ? 'amanhã' : 'hoje';
  return `${DIAS[diaDaSemana(data)]}, ${n > 330 ? diaNaTela(data) : diaNaTela(data).slice(0, 5)}`;
}

export const quando = (o                                                              , hoje        ) => grande([o.repete ? nomeDaRepeticao(o.repete, o.data) : noDia(o.data, hoje), o.hora && `às ${o.hora}`].filter(Boolean).join(', '));

/** O que o Tico fala enquanto a pessoa escreve. */
export function falaDoBloquinho(o           , escrito         , hoje        )         {
  if (!escrito) return 'Escreve como você fala.';
  if (!o.data) return 'Sem dia, vira bilhete.';
  if (!o.titulo) return 'Tá, e o que é?';
  return `${quando({ ...o, data: o.data }, hoje)}. Certo?`;
}

/** O título e a linha de apoio contam como está o dia. */
export function cabeca({ abertos, feitosHoje, proximo, bilhetes, hoje, agora }        )                                    {
  if (!abertos.length && !feitosHoje && !proximo && !bilhetes) return { titulo: 'Pode *esquecer*', apoio: 'O que você anota aqui eu guardo.' };
  const depois = proximo ? `${grande(noDia(proximo.data, hoje))}${proximo.hora ? ` às ${proximo.hora}` : ''}: ${proximo.titulo}` : bilhetes ? 'Só tem bilhete no mural.' : 'Nada marcado pra frente.';
  if (abertos.length) {
    // Só o que ainda vem. Dizer a hora do que passou soa como cobrança.
    const comHora = abertos.find((v) => v.hora && v.hora >= agora && v.data === hoje);
    return { titulo: `${abertos.length} pra *hoje*`, apoio: comHora ? `Às ${comHora.hora}: ${comHora.titulo}` : depois };
  }
  return { titulo: feitosHoje ? 'Hoje tá *feito*' : 'Hoje tá *livre*', apoio: depois };
}
