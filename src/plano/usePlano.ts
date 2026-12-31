import { useMemo, useRef, useState } from 'react';

import { quadroDe } from '@/conteudo/provas';
import { ateProva } from '@/dominio/ateProva';
import { topicosDe } from '@/conteudo/topicos';
import { chaveDaProva, listaDaProva, quantoVale } from '@/dominio/provas';
import { apagaBlocos, apagaPasso, fazPasso, type Horas, mudaBloco, poeBlocos, poeHoras, poePasso, type Rascunho } from '@/dados/caderno';
import type { Respostas } from '@/dominio/abertura';
import { diasEntre, semanaDe, somaDias, somaMeses, tempo } from '@/dominio/datas';
import { diaOuNovo, falta } from '@/dominio/dia';
import type { Sugestao } from '@/dominio/estudo';
import type { Bloco } from '@/dominio/lista';
import { emHora, emMinutos, encaixa, FIM_DO_DIA, type Lugares, montaSemana, type NoDia, partes, vagaLivre } from '@/dominio/plano';
import type { Diario } from '@/hoje/useDiario';
import type { Provas } from '@/provas/useProvas';
import type { Estado } from '@/tico/desenho';
import type { Sentido } from '@/ui/Passagem';

import { useAgora } from './useAgora';

export const VISOES = ['dia', 'semana', 'mes'] as const;
export type Visao = (typeof VISOES)[number];

/** O bloco como a linha do dia enxerga. O que passaria da meia-noite sobe pra caber. */
export const noDia = (b: Bloco): NoDia => ({ id: b.id, inicio: Math.min(emMinutos(b.hora ?? '00:00'), FIM_DO_DIA - b.minutos), dura: b.minutos });

export const estudos = (n: number) => (n === 1 ? '1 estudo' : `${n} estudos`);

/** Tudo que a aba Plano sabe e faz. Fica fora da aba, pra não esquecer o dia aberto quando a pessoa sai e volta. */
export function usePlano({ d, r, v, reage }: { d: Diario; r: Respostas; v: Provas; reage: (e: Estado | null, ms?: number) => void }) {
  const { hoje, caderno, dias, metas, aplica, avisa, setGaveta } = d;
  const [visao, setVisao] = useState<Visao>('semana');
  const [onde, setOnde] = useState<{ dia: string; sentido: Sentido }>({ dia: hoje, sentido: 1 });
  /** Cresce a cada semana montada. Os blocos novos entram um por um. */
  const [montagem, setMontagem] = useState(0);
  // Virou o dia com o app aberto: quem estava em hoje continua em hoje.
  const [ultimoHoje, setUltimoHoje] = useState(hoje);
  if (ultimoHoje !== hoje) {
    setUltimoHoje(hoje);
    if (onde.dia === ultimoHoje) setOnde({ dia: hoje, sentido: 1 });
  }
  const agora = useAgora();
  /** Toque duplo não pode pôr duas vezes. */
  const guardando = useRef(false);
  const { dia } = onde;
  const semana = useMemo(() => semanaDe(dia), [dia]);
  const { catalogo, materias, chave } = v;

  const blocos = useMemo(() => caderno?.blocos ?? [], [caderno]);
  const porDia = useMemo(() => {
    const l: Record<string, Bloco[]> = {};
    for (const b of [...blocos].sort((a, b) => (a.hora ?? '99').localeCompare(b.hora ?? '99'))) (l[b.data] ??= []).push(b);
    return l;
  }, [blocos]);
  const doDia = (data: string) => porDia[data] ?? [];
  const comHora = (data: string, menos?: string) =>
    doDia(data)
      .filter((b) => b.hora && b.id !== menos)
      .map(noDia);
  /** Já visto ou já marcado: não volta como ideia. */
  const fora = useMemo(() => new Set([...(caderno?.vistos ?? []), ...blocos.flatMap((b) => (b.topico ? [b.topico] : []))]), [caderno, blocos]);

  const vai = (novo: string) => setOnde((o) => ({ dia: novo, sentido: novo >= o.dia ? 1 : -1 }));
  const mudaVisao = (v: Visao) => {
    setOnde((o) => ({ ...o, sentido: VISOES.indexOf(v) > VISOES.indexOf(visao) ? 1 : -1 }));
    setVisao(v);
  };
  const anda = (n: Sentido) => vai(visao === 'dia' ? somaDias(dia, n) : visao === 'semana' ? somaDias(dia, n * 7) : somaMeses(dia, n));
  const abreDia = (data: string) => {
    vai(data);
    setVisao('dia');
  };
  const longe = visao === 'dia' ? dia !== hoje : visao === 'semana' ? !semana.includes(hoje) : dia.slice(0, 7) !== hoje.slice(0, 7);

  /** A partir de que minuto dá pra marcar neste dia. */
  const desde = (data: string) => (data === hoje ? Math.max(agora, emMinutos(r.hora)) : emMinutos(r.hora));
  /** Tamanho de um estudo novo, pela meta do dia. */
  const tamanho = (data: string) => partes(diaOuNovo(dias, data, metas).meta || r.minutos)[0];
  const vaga = (data: string, dura = tamanho(data)) => (data < hoje ? null : vagaLivre(comHora(data), desde(data), dura));

  /** Onde cada um fica se este entrar nesta hora. Nulo quando não cabe. */
  const encaixe = (data: string, hora: string, dura: number, id = 'novo'): Lugares | null => encaixa(comHora(data, id), { id, inicio: 0, dura }, emMinutos(hora));
  /** Só quem saiu do lugar. */
  const mudou = (data: string, l: Lugares): Horas =>
    Object.fromEntries(doDia(data).flatMap((b) => (b.hora && b.id in l && l[b.id] !== noDia(b).inicio ? [[b.id, emHora(l[b.id])]] : [])));
  const comoEstava = (ids: Horas): Horas => Object.fromEntries(blocos.filter((b) => b.id in ids).map((b) => [b.id, b.hora]));

  /** Solta um bloco arrastado. Diz se ficou guardado. */
  const solta = async (data: string, id: string, l: Lugares): Promise<boolean> => {
    const horas = mudou(data, l);
    const outros = Object.keys(horas).filter((x) => x !== id).length;
    if (!Object.keys(horas).length) return true;
    const antes = comoEstava(horas);
    const titulo = blocos.find((b) => b.id === id)?.titulo ?? '';
    const deu = await aplica(
      () => poeHoras(horas),
      `${curto(titulo)}: ${emHora(l[id])}.${outros ? ` ${estudos(outros)} ${outros === 1 ? 'andou' : 'andaram'} junto.` : ''}`,
      () => void aplica(() => poeHoras(antes)),
    );
    if (deu) reage('piscadela', 900);
    return !!deu;
  };

  const rascunhoDe = (b: Bloco): Rascunho => ({
    titulo: b.titulo,
    data: b.data,
    hora: b.hora,
    materia: b.materia,
    topico: b.topico,
    minutos: b.minutos,
    tipo: b.tipo,
  });

  /** Guarda o que veio do formulário. Quem estava no caminho anda. */
  const guarda = async (bloco: Bloco | null, r2: Rascunho) => {
    const l = r2.hora ? encaixe(r2.data, r2.hora, r2.minutos ?? 45, bloco?.id) : {};
    if (!l || guardando.current) return;
    guardando.current = true;
    const id = bloco?.id ?? 'novo';
    const pronto = { ...r2, hora: r2.hora ? emHora(l[id]) : null };
    const { [id]: _, ...empurra } = mudou(r2.data, l);
    const antes = comoEstava(empurra);
    setGaveta(null);
    let ids: string[] = [];
    const deu = await aplica(
      async () => {
        if (bloco) await mudaBloco(bloco.id, pronto, empurra);
        else ids = await poeBlocos([{ ...pronto, prova: chave }], empurra);
      },
      bloco ? 'Mudei no plano.' : `${curto(pronto.titulo)} no plano.`,
      () =>
        void aplica(async () => {
          if (bloco) await mudaBloco(bloco.id, rascunhoDe(bloco), antes);
          else {
            await apagaBlocos(ids);
            await poeHoras(antes);
          }
        }),
    );
    guardando.current = false;
    if (!deu) setGaveta({ tipo: 'editarBloco', bloco, rascunho: r2, falhou: true });
    else reage('piscadela', 1200);
  };

  /** O que ainda não tem lugar no dia aberto. Em hoje, entra também o que ficou de outros dias. */
  const soltos = blocos.filter((b) => !b.feito_em && ((b.data === dia && !b.hora) || (dia === hoje && b.data < hoje)));
  const poeNoLugar = (b: Bloco) => {
    const t = vaga(dia, b.minutos);
    if (t === null) return setGaveta({ tipo: 'editarBloco', bloco: b, rascunho: { ...rascunhoDe(b), data: dia, hora: null } });
    void aplica(
      () => mudaBloco(b.id, { ...rascunhoDe(b), data: dia, hora: emHora(t) }),
      `${curto(b.titulo)}: ${emHora(t)}.`,
      () => void aplica(() => mudaBloco(b.id, rascunhoDe(b))),
    );
    reage('piscadela', 1100);
  };

  /** Dias desta semana, de hoje em diante, sem nada marcado e com meta por fazer. */
  const vazios = semana.filter((x) => x >= hoje && !doDia(x).length && falta(diaOuNovo(dias, x, metas)) > 0);
  const disponivel = (data: string, incluirFolga: boolean) => {
    const dia = diaOuNovo(dias, data, metas);
    return incluirFolga && !dia.meta ? Math.max(0, r.minutos - dia.minutos) : falta(dia);
  };
  const propor = (de = semana[0], ate = semana[6], exceto = '', incluirFolga = false) => {
    const vistos = new Set(caderno?.vistos ?? []);
    const frentes = [r.prova, ...r.outras].map((prova) => {
      const id = chaveDaProva(prova);
      const lista = topicosDe(prova.modelo, prova.cargo)?.materias ?? [];
      const materias = listaDaProva(id, lista, caderno?.topicos ?? [], vistos).map((m) => ({ nome: m.nome, topicos: m.topicos.map((t) => t.titulo) }));
      const fatias = quantoVale(quadroDe(prova.modelo, prova.cargo)?.objetiva ?? [], lista);
      const pesos = Object.fromEntries(fatias.flatMap((f) => f.materias.map((m) => [m, f.fatia / f.materias.length])));
      return { prova: id, data: prova.data, materias, pesos };
    });
    return montaSemana({
      dias: Array.from({ length: Math.max(0, diasEntre(de, ate) + 1) }, (_, i) => somaDias(de, i))
        .filter((x) => x >= hoje && x !== exceto && !doDia(x).length)
        .map((data) => ({ data, falta: disponivel(data, incluirFolga), desde: data === hoje ? agora : 0 })),
      hora: emMinutos(r.hora),
      ...frentes[0],
      outras: frentes.slice(1),
      vistos,
      fora,
    });
  };
  const completo = () => ateProva({
    hoje, prova: v.prova.data, agora, hora: emMinutos(r.hora), dias, metas, blocos, lista: v.lista, fatias: v.fatias,
  });
  const monta = async (novos = propor(), incluirFolga = false, ateAProva = false) => {
    if (guardando.current || novos.some((n) => n.data < hoje || (!ateAProva && doDia(n.data).length) || !disponivel(n.data, incluirFolga))) return false;
    if (!novos.length) {
      avisa('Não coube mais nada nesta semana.');
      return false;
    }
    let ids: string[] = [];
    guardando.current = true;
    setMontagem((n) => n + 1);
    reage('feliz', 1600);
    const salvo = await aplica(
      async () => {
        ids = await poeBlocos(novos.map(({ inicio, dura, ...n }) => ({ ...n, hora: emHora(inicio), minutos: dura })));
      },
      ateAProva ? `Salvei ${estudos(novos.length)} até a prova.` : `Pus ${estudos(novos.length)} na semana.`,
      () => void aplica(() => apagaBlocos(ids)),
    );
    guardando.current = false;
    if (salvo && !semana.includes(novos[0].data)) vai(novos[0].data);
    return !!salvo;
  };

  /** Começa um tópico agora. Se ele já estava marcado pra hoje ou antes, usa o mesmo estudo, pra não ficar em dobro. */
  const estudaJa = async (i: Sugestao): Promise<boolean> => {
    if (guardando.current) return false;
    let id = blocos.find((b) => b.topico === i.id && !b.feito_em && b.data <= hoje)?.id;
    if (!id) {
      guardando.current = true;
      const deu = await aplica(async () => {
        [id] = await poeBlocos([{ titulo: i.titulo, materia: i.materia, topico: i.id, data: hoje, hora: null, minutos: tamanho(hoje), tipo: 'teoria' }]);
      });
      guardando.current = false;
      if (!deu || !id) return false;
    }
    d.comeca({ titulo: i.titulo, bloco: id });
    return true;
  };

  /** "2 estudos, 1h30", ou vazio. */
  const resumo = (l: readonly Bloco[]) => (l.length ? `${estudos(l.length)}, ${tempo(l.reduce((a, b) => a + b.minutos, 0))}` : '');

  return {
    ...{ visao, mudaVisao, dia, sentido: onde.sentido, semana, longe, agora, catalogo, materias, fora, blocos, soltos, montagem },
    ...{ doDia, vai, anda, abreDia, vaga, tamanho, encaixe, solta, guarda, poeNoLugar, monta, propor, completo, resumo, rascunhoDe },
    voltaPraHoje: () => vai(hoje),
    chave,
    horaHabitual: r.hora,
    estudaJa,
    podeMontar: (!!catalogo || !!r.outras.length) && vazios.length > 0,
    semanaVazia: semana.every((x) => !doDia(x).length),
    /** A prova da pessoa, se tiver data. */
    prova: r.prova.data ? { nome: r.prova.nome, data: r.prova.data, dias: diasEntre(hoje, r.prova.data) } : null,
    poePasso: (b: Bloco, titulo: string) => void aplica(() => poePasso(b.id, titulo)),
    fazPasso: (id: string, feito: boolean) => void aplica(() => fazPasso(id, feito)),
    tiraPasso: (id: string) => void aplica(() => apagaPasso(id)),
    novo: (data: string, inicio?: number | null, ideia?: Sugestao) => {
      const minutos = tamanho(data);
      const t = inicio ?? vaga(data);
      setGaveta({
        tipo: 'editarBloco',
        bloco: null,
        rascunho: {
          titulo: ideia?.titulo ?? '',
          data,
          hora: t === null ? null : emHora(Math.min(t, FIM_DO_DIA - minutos)),
          minutos,
          materia: ideia?.materia ?? '',
          topico: ideia?.id ?? null,
          tipo: ideia ? 'teoria' : null,
        },
      });
    },
  };
}
export type Plano = ReturnType<typeof usePlano>;

/** Nome comprido não cabe no bilhete. */
const curto = (t: string) => (t.length > 26 ? `${t.slice(0, 24).trimEnd()}…` : t);
