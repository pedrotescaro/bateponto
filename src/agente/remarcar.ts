import { somaDias } from '@/dominio/datas';
import type { Bloco } from '@/dominio/lista';
import { emHora, emMinutos, vagaLivre } from '@/dominio/plano';

export type Mudanca = { id: string; titulo: string; de: { data: string; hora: string | null }; para: { data: string; hora: string | null } };
type Dados = { blocos: readonly Bloco[]; hoje: string; inicio: string; agora: number; hora: string; umDia: boolean; ontem: boolean; meta: (data: string) => number };

/** Redistribui só o que está vencido. Não move os compromissos que já cabiam. */
export function redistribui({ blocos, hoje, inicio, agora, hora, umDia, ontem, meta }: Dados) {
  const atrasados = blocos.filter((b) => !b.feito_em && (ontem ? b.data === somaDias(hoje, -1) : b.data < hoje)).sort((a, b) => a.data.localeCompare(b.data));
  const fila = [...atrasados];
  const mudancas: Mudanca[] = [];
  for (let i = 0; i < (umDia ? 1 : 7) && fila.length; i++) {
    const data = somaDias(inicio, i);
    const ocupados = blocos.filter((b) => b.data === data && b.hora).map((b) => ({ id: b.id, inicio: emMinutos(b.hora!), dura: b.minutos }));
    let livre = meta(data) - ocupados.reduce((s, b) => s + b.dura, 0);
    if (!umDia && livre <= 0) continue;
    for (const b of [...fila]) {
      if (!umDia && b.minutos > livre && ocupados.length) continue;
      const desde = Math.max(data === hoje ? agora : 0, emMinutos(hora));
      const t = vagaLivre(ocupados, desde, b.minutos);
      if (t === null) continue;
      mudancas.push({ id: b.id, titulo: b.titulo, de: { data: b.data, hora: b.hora }, para: { data, hora: emHora(t) } });
      ocupados.push({ id: b.id, inicio: t, dura: b.minutos });
      fila.splice(fila.indexOf(b), 1);
      livre -= b.minutos;
      if (!umDia && livre <= 0) break;
    }
  }
  return { mudancas, restam: fila.length };
}
