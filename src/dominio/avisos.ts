import { somaDias, tempo } from './datas';
import type { Bloco } from './lista';
import { type Lembrete, porLembrete, type VezResolvida, vezesAFrente } from './lembretes';

/** O que a pessoa escolheu. Nulo é que ela ainda não respondeu. */
export type Quer = 'lembretes' | 'tudo' | 'nada';
export type Aviso = { id: string; tipo: 'lembrete' | 'estudo'; quando: number; titulo: string; corpo: string; /** O lembrete e o dia dele. Vazio no aviso de estudo. */ alvo: string; dia: string };

/** O iPhone guarda até 64. Sobra um pouco de folga. */
export const LIMITE = 60;
/** Até quantos dias na frente um que repete já fica marcado. */
const NA_FRENTE = 60;
/** O de estudo vai só pros próximos dias. Quem sumiu por uma semana para de receber: o Tico não insiste. */
const DIAS_DE_ESTUDO = 7;

const noRelogio = (dia: string, hora: string) => {
  const [a, m, d] = dia.split('-').map(Number);
  const [h, min] = hora.split(':').map(Number);
  return new Date(a, m - 1, d, h, min).getTime();
};

function dosLembretes(lembretes: readonly Lembrete[], resolvidas: readonly VezResolvida[], hoje: string, agora: number): Aviso[][] {
  const dias = porLembrete(resolvidas);
  return lembretes.flatMap((l) => {
    const { data, hora } = l;
    if (!data || !hora || (!l.repete && l.feito_em)) return [];
    // A hora de hoje já passou: conta a partir de amanhã, senão o anual ficaria sem o próximo.
    const de = noRelogio(hoje, hora) > agora ? hoje : somaDias(hoje, 1);
    const quais = l.repete ? vezesAFrente({ data, repete: l.repete }, dias.get(l.id) ?? new Set(), de, somaDias(hoje, NA_FRENTE)) : [data];
    const lista = quais
      .map((dia): Aviso => ({ id: `lembrete ${l.id} ${dia}`, tipo: 'lembrete', quando: noRelogio(dia, hora), titulo: l.titulo, corpo: l.nota.split('\n')[0].trim() || `É agora, às ${hora}.`, alvo: l.id, dia }))
      .filter((a) => a.quando > agora);
    return lista.length ? [lista] : [];
  });
}

export type Estudo = { /** A hora que a pessoa escolheu. */ hora: string; metaDe: (dia: string) => number; bateuHoje: boolean; blocos: readonly Bloco[] };

/** Um por dia, na hora do primeiro estudo marcado ou na hora de sempre. Folga e dia batido ficam quietos. */
function deEstudo({ hora, metaDe, bateuHoje, blocos }: Estudo, hoje: string, agora: number): Aviso[] {
  return Array.from({ length: DIAS_DE_ESTUDO }, (_, i) => somaDias(hoje, i)).flatMap((dia) => {
    const meta = metaDe(dia);
    if (!meta || (dia === hoje && bateuHoje)) return [];
    const doDia = blocos.filter((b) => b.data === dia && !b.feito_em).sort((a, b) => (a.hora ?? '99').localeCompare(b.hora ?? '99'));
    const quando = noRelogio(dia, doDia[0]?.hora ?? hora);
    if (quando <= agora) return [];
    return [{ id: `estudo ${dia}`, tipo: 'estudo' as const, quando, titulo: 'Hora de estudar', corpo: doDia[0] ? `${doDia[0].titulo}, ${tempo(doDia[0].minutos)}. Bora?` : `${tempo(meta)} hoje. Bora?`, alvo: '', dia }];
  });
}

type Dados = { quer: Quer | null; lembretes: readonly Lembrete[]; resolvidas: readonly VezResolvida[]; estudo: Estudo; hoje: string; agora: number };

/** Tudo que tem que estar marcado no celular agora, em ordem. Se passar do limite, cada lembrete garante pelo menos o próximo. */
export function filaDeAvisos({ quer, lembretes, resolvidas, estudo, hoje, agora }: Dados): Aviso[] {
  if (!quer || quer === 'nada') return [];
  const porTempo = (a: Aviso, b: Aviso) => a.quando - b.quando;
  const grupos = dosLembretes(lembretes, resolvidas, hoje, agora);
  const primeiros = grupos.map((g) => g[0]).sort(porTempo);
  const resto = [...grupos.flatMap((g) => g.slice(1)), ...(quer === 'tudo' ? deEstudo(estudo, hoje, agora) : [])].sort(porTempo);
  return [...primeiros, ...resto].slice(0, LIMITE).sort(porTempo);
}

/** Mudou qualquer coisa aqui, o aviso marcado não serve mais. */
export const marcaDoAviso = (a: Aviso) => `${a.quando} ${a.titulo} ${a.corpo}`;

/** O que tirar e o que pôr pra ficar igual à fila. O que já está certo não é mexido. */
export function mudancas(marcados: readonly { id: string; marca: string }[], fila: readonly Aviso[]): { tira: string[]; poe: Aviso[] } {
  const quero = new Map(fila.map((a) => [a.id, marcaDoAviso(a)]));
  const tenho = new Map(marcados.map((m) => [m.id, m.marca]));
  return { tira: marcados.filter((m) => quero.get(m.id) !== m.marca).map((m) => m.id), poe: fila.filter((a) => tenho.get(a.id) !== marcaDoAviso(a)) };
}
