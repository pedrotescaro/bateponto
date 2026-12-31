import { useMemo, useRef, useState } from 'react';

import { CAIU } from '@/conteudo/caiu';
import { provaDoCatalogo, quadroDe } from '@/conteudo/provas';
import { topicosDe } from '@/conteudo/topicos';
import { type DadosDoTopico, marcaTopico, mostraTopicos } from '@/dados/caderno';
import type { Respostas } from '@/dominio/abertura';
import { idDoTopico } from '@/dominio/estudo';
import { avisoDeData, chaveDaProva, doEdital, listaDaProva, mesmaProva, poeNaFrente, porOndeIr, type Prova, quantosVistos, quantoVale, temProva, type TopicoDaProva } from '@/dominio/provas';
import type { Diario } from '@/hoje/useDiario';
import type { Estado } from '@/tico/desenho';
import type { Sentido } from '@/ui/Passagem';

export const VISOES = ['materias', 'caiu', 'prova'] as const;
export type Visao = (typeof VISOES)[number];

type Props = { d: Diario; r: Respostas; muda: (f: (r: Respostas) => Respostas) => void; reage: (e: Estado | null, ms?: number) => void };

/** Tudo que a aba Provas sabe e faz. A lista de tópicos daqui é a mesma que Hoje e Plano usam. */
export function useProvas({ d, r, muda, reage }: Props) {
  const { hoje, caderno, aplica, avisa, setGaveta } = d;
  const { prova, outras } = r;
  const [visao, setVisao] = useState<Visao>('materias');
  const [pasta, setPasta] = useState<string | null>(null);
  const [sentido, setSentido] = useState<Sentido>(1);
  /** Toque duplo não pode pôr duas vezes. */
  const guardando = useRef(false);

  const chave = chaveDaProva(prova);
  const doCatalogo = provaDoCatalogo(prova.modelo);
  const cru = useMemo(() => topicosDe(prova.modelo, prova.cargo), [prova.modelo, prova.cargo]);
  const lista = useMemo(() => listaDaProva(chave, cru?.materias ?? [], caderno?.topicos ?? [], new Set(caderno?.vistos ?? [])), [chave, cru, caderno]);
  const materias = useMemo(() => lista.map((m) => m.nome), [lista]);
  /** O que dá pra sugerir. Nulo quando não tem nenhum tópico. */
  const catalogo = useMemo(() => {
    const cheias = lista.filter((m) => m.topicos.length).map((m) => ({ nome: m.nome, topicos: m.topicos.map((t) => t.titulo) }));
    return cheias.length ? { fonte: cru?.fonte ?? null, materias: cheias } : null;
  }, [lista, cru]);
  const quadro = quadroDe(prova.modelo, prova.cargo);
  const fatias = useMemo(() => quantoVale(quadro?.objetiva ?? [], cru?.materias ?? []), [quadro, cru]);
  const levantamentos = useMemo(() => doEdital(CAIU.filter((c) => c.prova === prova.modelo), cru?.materias ?? []), [prova.modelo, cru]);
  const todos = lista.flatMap((m) => m.topicos);
  const aberta = lista.find((m) => m.nome === pasta) ?? null;

  const dados = (materia: string, t: Pick<TopicoDaProva, 'id' | 'titulo' | 'meu'>): DadosDoTopico => ({ id: t.id, prova: chave, materia, titulo: t.titulo, meu: t.meu });
  const acha = (id: string) => {
    for (const m of lista) for (const t of m.topicos) if (t.id === id) return { materia: m.nome, topico: t };
    return null;
  };

  const mudaVisao = (v: Visao) => {
    setSentido(VISOES.indexOf(v) > VISOES.indexOf(visao) ? 1 : -1);
    setVisao(v);
    setPasta(null);
  };
  const abrePasta = (materia: string) => {
    setSentido(visao === 'materias' ? 1 : -1);
    setVisao('materias');
    setPasta(materia);
  };
  const fechaPasta = () => {
    setSentido(-1);
    setPasta(null);
  };

  const marca = (materia: string, t: TopicoDaProva) => {
    void aplica(() => marcaTopico(dados(materia, t), !t.visto));
    if (!t.visto) reage('feliz', 1000);
  };
  /** Põe um tópico da pessoa. Se era um que ela tinha tirado, só traz de volta. */
  const poe = async (materia: string, escrito: string): Promise<boolean> => {
    const titulo = escrito.trim();
    const nome = materias.find((m) => m.toLowerCase() === materia.trim().toLowerCase()) ?? materia.trim();
    if (!titulo || !nome || guardando.current) return false;
    const igual = (t: string) => t.toLowerCase() === titulo.toLowerCase();
    if (lista.find((m) => m.nome === nome)?.topicos.some((t) => igual(t.titulo))) {
      avisa('Esse já está na lista.');
      return false;
    }
    guardando.current = true;
    const doApp = cru?.materias.find((m) => m.nome === nome)?.topicos.find(igual);
    const certo = doApp ?? titulo;
    const novo = dados(nome, { id: idDoTopico(chave, nome, certo), titulo: certo, meu: !doApp });
    const deu = await aplica(() => mostraTopicos([novo], true));
    guardando.current = false;
    if (deu) reage('piscadela', 1000);
    return !!deu;
  };
  const tira = (materia: string, t: TopicoDaProva) => {
    setGaveta(null);
    const x = dados(materia, t);
    void aplica(() => mostraTopicos([x], false), 'Tirei da lista.', () => void aplica(() => mostraTopicos([x], true)));
  };
  const trazDeVolta = (materia: string) => {
    const ids = lista.find((m) => m.nome === materia)?.escondidos ?? [];
    void aplica(() => mostraTopicos(ids.map((id) => dados(materia, { id, titulo: id.split('|').slice(2).join('|'), meu: false })), true));
    reage('piscadela', 1000);
  };

  /** Troca as provas de lugar, com o desfazer. */
  const trocaProvas = (novas: Pick<Respostas, 'prova' | 'outras'>, texto: string) => {
    const antes = { prova, outras };
    setGaveta(null);
    setPasta(null);
    muda((a) => ({ ...a, ...novas }));
    avisa(texto, () => muda((a) => ({ ...a, ...antes })));
    reage('piscadela', 1100);
  };
  const naFrente = (i: number) => trocaProvas(poeNaFrente(r, i), `${outras[i].nome} ficou na frente.`);
  const guardaProva = (nova: Prova, onde: 'frente' | 'nova') => {
    if (onde === 'frente') return trocaProvas({ prova: nova, outras }, 'Mudei a prova.');
    const i = outras.findIndex((o) => mesmaProva(o, nova));
    if (i >= 0) return naFrente(i);
    if (temProva(prova) && mesmaProva(prova, nova)) return trocaProvas({ prova: { ...prova, data: nova.data }, outras }, 'Essa já era a sua prova.');
    trocaProvas({ prova: nova, outras: temProva(prova) ? [prova, ...outras] : outras }, `${nova.nome} ficou na frente.`);
  };
  const tiraProva = (i: number) => trocaProvas({ prova, outras: outras.filter((_, n) => n !== i) }, `Tirei ${outras[i].nome}.`);
  const viuAData = (data = prova.data) => muda((a) => ({ ...a, prova: { ...a.prova, data, viu: doCatalogo?.data ?? '' } }));

  return {
    ...{ visao, mudaVisao, sentido, pasta: aberta, abrePasta, fechaPasta },
    ...{ prova, outras, chave, doCatalogo, quadro, lista, materias, catalogo, fatias, levantamentos, acha },
    ...{ marca, poe, tira, trazDeVolta, naFrente, guardaProva, tiraProva, viuAData },
    tem: temProva(prova),
    /** A prova é do catálogo, mas o cargo guardado não existe mais nele. */
    semCargo: !!doCatalogo && !quadro,
    fonte: cru?.fonte ?? null,
    total: todos.length,
    vistos: lista.reduce((s, m) => s + quantosVistos(m), 0),
    ideia: porOndeIr(lista, fatias),
    aviso: avisoDeData(prova, doCatalogo, hoje),
    tempoDe: (materia: string) => caderno?.tempos[JSON.stringify([chave, materia])] ?? 0,
  };
}
export type Provas = ReturnType<typeof useProvas>;
