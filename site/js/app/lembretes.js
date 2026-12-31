// Gerado de src/dominio/lembretes.ts por scripts/gera-site.mjs. Não edite aqui.
import { DIAS, DIAS_CURTOS, diaDaSemana, somaDias } from './datas.js';

/** Dias da semana, de 0 a 6, ou o mesmo dia de todo mês ou de todo ano. */

/** Sem data é um bilhete: fica no mural até a pessoa tirar. */

/** O que já foi resolvido num que repete. `feito_em` nulo é a vez que a pessoa pulou. */

/** Um lembrete num dia. É o que aparece na lista. */

export const TODO_DIA                    = [0, 1, 2, 3, 4, 5, 6];
export const DIAS_UTEIS                    = [1, 2, 3, 4, 5];
/** Os que o app oferece. A pessoa pode escrever outro. */
export const ASSUNTOS = ['Estudo', 'Trabalho', 'Casa', 'Pessoal']         ;

/** No banco os dias da semana viram "135". */
export const repeteEmTexto = (r               ) => (r === null || typeof r === 'string' ? r : [...new Set(r)].sort().join(''));
export function repeteDoTexto(t               )                {
  if (t === 'mes' || t === 'ano') return t;
  return t && /^[0-6]+$/.test(t) ? [...new Set(t)].map(Number).sort() : null;
}

const partes = (dia        ) => dia.split('-').map(Number)                            ;
const dois = (n        ) => String(n).padStart(2, '0');
/** Dia 31 num mês curto vira o último dia dele. `mes` pode passar de 12 ou ser menor que 1. */
function noMes(ano        , mes        , dia        )         {
  const a = ano + Math.floor((mes - 1) / 12);
  const m = ((((mes - 1) % 12) + 12) % 12) + 1;
  return `${a}-${dois(m)}-${dois(Math.min(dia, new Date(a, m, 0).getDate()))}`;
}

/** A primeira vez deste dia em diante. */
export function proximaVez({ data, repete }       , de        )         {
  const desde = de > data ? de : data;
  if (typeof repete !== 'string') {
    for (let i = 0; i < 7; i++) if (repete.includes(diaDaSemana(somaDias(desde, i)))) return somaDias(desde, i);
    return data;
  }
  const [, mes, dia] = partes(data);
  const [a, m] = partes(desde);
  const vez = (i        ) => (repete === 'mes' ? noMes(a, m + i, dia) : noMes(a + i, mes, dia));
  return vez(0) >= desde ? vez(0) : vez(1);
}

/** A última vez até este dia, ou nulo se ainda não começou. */
export function ultimaVez({ data, repete }       , ate        )                {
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
  const vez = (i        ) => (repete === 'mes' ? noMes(a, m - i, dia) : noMes(a - i, mes, dia));
  const v = vez(0) <= ate ? vez(0) : vez(1);
  return v >= data ? v : null;
}

/** As próximas vezes que ninguém resolveu, até o limite. A primeira vem sempre, mesmo longe. */
export function vezesAFrente(s       , resolvidas                     , de        , ate        )           {
  const lista           = [];
  for (let d = proximaVez(s, de), i = 0; i < 800; d = proximaVez(s, somaDias(d, 1)), i++) {
    if (d > ate && lista.length) break;
    if (!resolvidas.has(d)) lista.push(d);
  }
  return lista;
}

/** O dia que está valendo. Num que repete, o que passou só fica até chegar a próxima vez: não acumula. */
export function valendo(l          , resolvidas                     , hoje        )                {
  if (!l.data) return null;
  if (!l.repete) return l.feito_em ? null : l.data;
  const serie = { data: l.data, repete: l.repete };
  const ultima = ultimaVez(serie, hoje);
  if (ultima && !resolvidas.has(ultima)) return ultima;
  return vezesAFrente(serie, resolvidas, somaDias(hoje, 1), somaDias(hoje, 1))[0] ?? null;
}

const NADA                      = new Set();
/** Os dias resolvidos de cada lembrete. */
export function porLembrete(resolvidas                         )                                           {
  const m = new Map                     ();
  for (const r of resolvidas) (m.get(r.lembrete) ?? m.set(r.lembrete, new Set()).get(r.lembrete) ).add(r.data);
  return m;
}

const naLista = (l          , data        , feito_em               )      => ({ id: `${l.id} ${data}`, titulo: l.titulo, data, hora: l.hora, feito_em, lembrete: l });

/** Tudo que tem dia: o que está valendo e o que já foi feito. */
export function vezesDe(lembretes                     , resolvidas                         , hoje        )        {
  const dias = porLembrete(resolvidas);
  const deId = new Map(lembretes.map((l) => [l.id, l]));
  const abertas = lembretes.flatMap((l) => {
    const data = valendo(l, dias.get(l.id) ?? NADA, hoje);
    return data ? [naLista(l, data, null)] : [];
  });
  const feitas = [
    ...lembretes.filter((l) => l.feito_em && l.data && !l.repete).map((l) => naLista(l, l.data , l.feito_em)),
    ...resolvidas.flatMap((r) => {
      const l = deId.get(r.lembrete);
      return l?.repete && r.feito_em ? [naLista(l, r.data, r.feito_em)] : [];
    }),
  ];
  return [...abertas, ...feitas];
}

/** Os dias que vêm, em ordem. Sem hora vai pro fim do dia. */
export function proximosDias(vezes                , hoje        )                   {
  const dias = new Map               ();
  for (const v of vezes) if (!v.feito_em && v.data > hoje) dias.set(v.data, [...(dias.get(v.data) ?? []), v]);
  return [...dias]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([data, l]) => ({ data, vezes: l.sort((a, b) => (a.hora ?? '99').localeCompare(b.hora ?? '99')) }));
}

const lista = (nomes                   ) => (nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`);

/** "todo dia", "toda sexta", "seg, qua e sex", "todo dia 10", "todo ano". */
export function nomeDaRepeticao(r        , data        )         {
  if (r === 'mes') return `todo dia ${Number(data.slice(8))}`;
  if (r === 'ano') return 'todo ano';
  const t = repeteEmTexto(r);
  if (t === '0123456') return 'todo dia';
  if (t === '12345') return 'de segunda a sexta';
  if (r.length === 1) return `${r[0] === 0 || r[0] === 6 ? 'todo' : 'toda'} ${DIAS[r[0]]}`;
  return lista([...r].sort().map((d) => DIAS_CURTOS[d]));
}
