import { paraDia } from './app/datas.js';

const agora = new Date();
export const hoje = paraDia(agora);
export const minuto = agora.getHours() * 60 + agora.getMinutes();
/** De quando são as semanas montadas aqui. As provas do site não têm data marcada, então vale o dia de hoje. */
export const base = hoje;
