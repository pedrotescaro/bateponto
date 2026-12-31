import { HORA, paraDia } from './datas';
import { emMinutos } from './plano';

export type Registro = { inicio: number | null; minutos: number };
export type Entrada = { modo: 'duracao' | 'horario'; primeiro: string; segundo: string };

export function calculaRegistro({ modo, primeiro, segundo }: Entrada, data: string, acumulado: number, agora: Date): Registro | string {
  if (data > paraDia(agora)) return 'Escolha hoje ou um dia que já passou.';
  let inicio = null;
  let minutos;
  if (modo === 'duracao') {
    if (!/^\d{0,2}$/.test(primeiro) || !/^\d{0,2}$/.test(segundo) || Number(segundo) > 59) return 'Use de 0 a 59 nos minutos.';
    minutos = Number(primeiro) * 60 + Number(segundo);
    if (!minutos) return 'Informe pelo menos 1 minuto.';
  } else {
    if (!HORA.test(primeiro) || !HORA.test(segundo)) return 'Preencha os dois horários no formato 00:00.';
    minutos = emMinutos(segundo) - emMinutos(primeiro);
    if (minutos <= 0) return 'O fim deve ser depois do início, no mesmo dia.';
    inicio = new Date(`${data}T${primeiro}:00`).getTime();
    if (new Date(`${data}T${segundo}:00`) > agora) return 'Esse horário ainda não chegou.';
  }
  if (minutos + acumulado > 1440) return 'O total do dia passa de 24 horas.';
  return { inicio, minutos };
}
