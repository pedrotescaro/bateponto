// Gerado de src/dominio/datas.ts por scripts/gera-site.mjs. Não edite aqui.
// Dia é sempre texto AAAA-MM-DD, no fuso de quem usa. Nada aqui passa por UTC.
export const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']         ;
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']         ;
export const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']         ;

const dois = (n        ) => String(n).padStart(2, '0');

export const paraDia = (d      ) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

function paraData(dia        )       {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d);
}

export const diaDaSemana = (dia        ) => paraData(dia).getDay();

/** Quantos dias de `de` até `ate`. Arredonda por causa do horário de verão. */
export const diasEntre = (de        , ate        ) => Math.round((paraData(ate).getTime() - paraData(de).getTime()) / 864e5);

export function somaDias(dia        , n        )         {
  const d = paraData(dia);
  d.setDate(d.getDate() + n);
  return paraDia(d);
}

/** Os sete dias da semana deste dia, de domingo a sábado. */
export const semanaDe = (dia        ) => Array.from({ length: 7 }, (_, i) => somaDias(dia, i - diaDaSemana(dia)));

/** O dia 1 do mês, `n` meses pra frente ou pra trás. */
export function somaMeses(dia        , n        )         {
  const d = paraData(dia);
  return paraDia(new Date(d.getFullYear(), d.getMonth() + n, 1));
}

/** As semanas que aparecem no calendário deste mês, inteiras, de domingo a sábado. */
export function semanasDoMes(dia        )             {
  const seguinte = somaMeses(dia, 1);
  const semanas             = [];
  for (let d = semanaDe(somaMeses(dia, 0))[0]; d < seguinte; d = somaDias(d, 7)) semanas.push(semanaDe(d));
  return semanas;
}

/** "Hoje", "Amanhã", "Daqui a 3 dias", "Há 2 dias". */
export function distancia(hoje        , dia        )         {
  const n = diasEntre(hoje, dia);
  if (Math.abs(n) <= 1) return n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : 'Ontem';
  return n > 0 ? `Daqui a ${n} dias` : `Há ${-n} dias`;
}

/** "2027-03-07" vira "07/03/2027". */
export const diaNaTela = (dia        ) => dia.split('-').reverse().join('/');

/** "07/03/2027" vira "2027-03-07". Data que não existe, como 31/02, volta nula. */
export function diaDigitado(t        )                {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);
  if (!m) return null;
  const dia = `${m[3]}-${m[2]}-${m[1]}`;
  return paraDia(paraData(dia)) === dia ? dia : null;
}

/** Põe as barras enquanto a pessoa digita só números. */
export function mascaraDeDia(t        )         {
  const n = t.replace(/\D/g, '').slice(0, 8);
  return [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join('/');
}

/** Número e unidade separados: [45, min], [1h30, ""]. */
export function tempoCurto(min        )                   {
  if (min < 60) return [String(min), 'min'];
  return [`${Math.floor(min / 60)}h${min % 60 ? dois(min % 60) : ''}`, ''];
}

export const tempo = (min        ) => tempoCurto(min).join(' ').trim();

/** "Falta 1h", "Faltam 33 min". */
export const faltam = (min        ) => `${min === 1 || min === 60 ? 'Falta' : 'Faltam'} ${tempo(min)}`;

export const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Põe os dois pontos enquanto a pessoa digita só números. */
export function mascaraDeHora(t        )         {
  const n = t.replace(/\D/g, '').slice(0, 4);
  return n.length > 2 ? `${n.slice(0, 2)}:${n.slice(2)}` : n;
}
