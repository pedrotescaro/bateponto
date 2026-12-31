import { useCallback, useMemo, useRef, useState } from 'react';

import { apagaItem, type Caderno, corrigeDia, fazBloco, marcaDia, poeBlocos, poeMeta, poeSessao, type Rascunho, type RascunhoDeLembrete, tiraSessao, trocaMetas } from '@/dados/caderno';
import { metasDaSemana, type Respostas } from '@/dominio/abertura';
import { type Cronometro, LONGO, minutosDe } from '@/dominio/cronometro';
import { diaDaSemana, diaNaTela, paraDia, somaDias, tempo } from '@/dominio/datas';
import { type Dia, diaOuNovo, jaPassou, metaDeAmanha, type Resultado, situacao } from '@/dominio/dia';
import type { Lembrete, Vez } from '@/dominio/lembretes';
import type { Bloco } from '@/dominio/lista';
import type { Registro } from '@/dominio/registro';
import type { Estado } from '@/tico/desenho';
import type { DadosDoRecado } from '@/ui/Recado';
import { vibraLeve } from '@/ui/vibra';

import { useCaderno } from './useCaderno';
import { useHoje } from './useHoje';

type GavetasDasProvas = { tipo: 'topico'; id: string } | { tipo: 'assunto'; nome: string; ids: string[] } | { tipo: 'novaMateria' } | { tipo: 'prova'; /** Mudar a que está na frente ou pôr outra. */ onde: 'frente' | 'nova' };
type GavetasDosLembretes =
  /** `falhou` quando voltou porque não deu pra guardar. */
  | { tipo: 'lembrete'; lembrete: Lembrete | null; /** O dia que a pessoa tocou, num que repete. */ vez: Vez | null; rascunho: RascunhoDeLembrete; falhou?: boolean; /** Veio do bloquinho: guardou, ele fica limpo. */ doBloco?: boolean }
  | { tipo: 'avisos'; /** O lembrete que ela acabou de fazer, pra mostrar como o aviso chega. */ exemplo?: { titulo: string; hora: string } };
export type Gavetas = /** A revisão em tela cheia. */ { tipo: 'cartas' } | /** Uma carta que nasce de um tópico. */ { tipo: 'cartaDoTopico'; materia: string; topico: string; titulo: string } | { tipo: 'registro'; data: string } | { tipo: 'dia'; data: string } | { tipo: 'meta' } | { tipo: 'longa'; minutos: number } | { tipo: 'bloco'; id: string } | { tipo: 'editarBloco'; bloco: Bloco | null; rascunho: Rascunho; falhou?: boolean } | GavetasDosLembretes | GavetasDasProvas;

type Props = {
  r: Respostas;
  muda: (f: (r: Respostas) => Respostas) => void;
  reage: (e: Estado | null, ms?: number) => void;
  /** Leva a tela pro cartão e solta a carimbada, depois de `atraso` ms. */
  carimba: (atraso: number) => void;
};

export const NAO_GUARDOU = 'O aparelho não deixou guardar. Tenta de novo?';
/** O tempo do Tico voar do relógio de volta pro cartão. */
const VOO_DE_VOLTA = 560;

/** Tudo que a tela Hoje sabe e faz. */
export function useDiario({ r, muda, reage, carimba }: Props) {
  const hoje = useHoje();
  const metas = useMemo(() => metasDaSemana(r), [r]);
  const { caderno, cronometro, falhou, faz, poeCronometro, tentaDeNovo } = useCaderno(r.concluida_em, hoje, metas);
  /** Dia que já bateu no banco, mas o Tico ainda não carimbou na tela. */
  const [pendente, setPendente] = useState<string | null>(null);
  const [recado, setRecado] = useState<DadosDoRecado | null>(null);
  const [foco, setFoco] = useState(true);
  const [gaveta, setGaveta] = useState<Gavetas | null>(null);
  const numero = useRef(0);
  /** Toque duplo não pode guardar duas vezes. */
  const guardando = useRef(false);

  const dias = caderno?.dias ?? {};
  const dia = diaOuNovo(dias, hoje, metas);
  const deVerdade = situacao(dia);
  const batendo = pendente === hoje && deVerdade === 'batido';
  const como = batendo ? (dia.meta ? 'aberto' : 'folga') : deVerdade;

  const avisa = (texto: string, desfaz?: () => void) => setRecado({ id: ++numero.current, texto, desfaz });
  const somePraSempre = useCallback((id: number) => setRecado((a) => (a?.id === id ? null : a)), []);

  /** Escreve, e se isso bateu a meta de hoje, chama o Tico pra carimbar. */
  const aplica = async (f: () => Promise<unknown>, texto?: string | null, desfaz?: () => void, atraso = 0): Promise<Caderno | null> => {
    const antes = situacao(dia) === 'batido';
    if (!antes) setPendente(hoje);
    const depois = await faz(f);
    if (!depois) {
      setPendente(null);
      avisa(NAO_GUARDOU);
      reage('preocupado', 1800);
      return null;
    }
    const agora = situacao(diaOuNovo(depois.dias, hoje, metas)) === 'batido';
    if (!antes && agora) carimba(atraso);
    else setPendente(null);
    if (antes && !agora) reage(null);
    if (texto) avisa(texto, desfaz);
    return depois;
  };
  const volta = (f: () => Promise<unknown>) => () => void aplica(f);

  const marca = (resultado: Resultado | null) => {
    const antes = dia.resultado;
    vibraLeve();
    void aplica(() => marcaDia(dia, resultado), resultado === 'batido' ? 'Dia batido.' : null, volta(() => marcaDia(dia, antes)));
  };

  const passaPraAmanha = () => {
    const nova = metaDeAmanha(dias, hoje, metas);
    const antes = diaOuNovo(dias, nova.data, metas).meta;
    void aplica(() => poeMeta(nova.data, nova.meta), `Amanhã ficou com ${tempo(nova.meta)}.`, volta(() => poeMeta(nova.data, antes)));
  };

  const comeca = (oque: Cronometro['oque']) => {
    vibraLeve();
    reage(null);
    setPendente(null);
    setGaveta(null);
    setRecado(null);
    setFoco(true);
    void poeCronometro({ inicio: Date.now(), oque });
  };

  const somaSessao = async (data: string, { inicio, minutos }: Registro, bloco: string | null, onde: string, atraso: number, origem?: {prova:string;materia:string}) => {
    const alvo = diaOuNovo(dias, data, metas);
    let id = '';
    return aplica(
      async () => {
        id = await poeSessao(alvo, inicio, minutos, bloco, origem);
      },
      `Mais ${tempo(minutos)} ${onde}.`,
      volta(() => tiraSessao(id, alvo)),
      atraso,
    );
  };

  const registra = async (data: string, registro: Registro, bloco: string | null, origem?: {prova:string;materia:string}) => {
    if (guardando.current) return false;
    guardando.current = true;
    const ok = await somaSessao(data, registro, bloco, data === hoje ? 'no cartão' : 'em ' + diaNaTela(data), 300, origem);
    guardando.current = false;
    if (ok) {
      vibraLeve();
      setGaveta((g) => g?.tipo === 'registro' ? null : g);
    }
    return !!ok;
  };

  const guardaTempo = async (minutos: number) => {
    if (!cronometro || guardando.current) return;
    guardando.current = true;
    const data = paraDia(new Date(cronometro.inicio));
    setGaveta(null);
    const onde = data === hoje ? 'no cartão' : data === somaDias(hoje, -1) ? 'no cartão de ontem' : 'no dia em que você começou';
    const deu = await somaSessao(data, { inicio: cronometro.inicio, minutos }, cronometro.oque?.bloco ?? null, onde, VOO_DE_VOLTA);
    // Só para o relógio depois que o tempo está guardado.
    if (deu) await poeCronometro(null);
    setFoco(false);
    guardando.current = false;
  };
  const jogaFora = () => {
    setGaveta(null);
    setFoco(false);
    void poeCronometro(null);
  };
  const para = () => {
    if (!cronometro || guardando.current) return;
    vibraLeve();
    const minutos = minutosDe(cronometro.inicio);
    if (minutos < 1) {
      jogaFora();
      avisa('Menos de 1 minuto não conta.');
    } else if (minutos > LONGO) setGaveta({ tipo: 'longa', minutos });
    else void guardaTempo(minutos);
  };

  const marcaBloco = (b: Bloco) => {
    const feito = b.feito_em ? null : hoje;
    void aplica(() => fazBloco(b.id, feito));
    if (feito) reage('feliz', 1100);
  };
  const poeEstudo = async (b: Rascunho) => {
    if (guardando.current) return;
    guardando.current = true;
    const deu = await aplica(() => poeBlocos([b]));
    guardando.current = false;
    if (deu) reage('piscadela', 1200);
  };
  const tiraBloco = (b: Bloco) => {
    setGaveta(null);
    void aplica(() => apagaItem('blocos', b.id, true), 'Tirei da lista.', volta(() => apagaItem('blocos', b.id, false)));
  };

  const corrige = (d: Dia, minutos: number, resultado: Resultado | null) => {
    setGaveta(null);
    // A gaveta fecha antes, pra dar pra ver a carimbada.
    void aplica(() => corrigeDia(d, minutos, resultado), null, undefined, 260);
  };
  const mudaMeta = (o: Pick<Respostas, 'minutos' | 'hora' | 'folgas'>) => {
    setGaveta(null);
    muda((a) => ({ ...a, ...o }));
    void aplica(() => trocaMetas(hoje, metas, metasDaSemana(o)), null, undefined, 260);
  };

  return {
    ...{ hoje, metas, caderno, cronometro, falhou, tentaDeNovo, dias, dia, como, batendo, recado, gaveta, setGaveta },
    batidoPelosMinutos: !dia.resultado && deVerdade === 'batido',
    passou: jaPassou(dias, hoje, metas),
    amanha: diaOuNovo(dias, somaDias(hoje, 1), metas).meta,
    metaNormal: metas[diaDaSemana(hoje)],
    noFoco: !!cronometro && foco,
    carimbou: () => setPendente(null),
    ...{ aplica, avisa, setFoco, somePraSempre, marca, passaPraAmanha, comeca, para, registra, guardaTempo, jogaFora, marcaBloco, poeEstudo, tiraBloco, corrige, mudaMeta },
  };
}
export type Diario = ReturnType<typeof useDiario>;
