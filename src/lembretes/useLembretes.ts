import { useEffect, useMemo, useRef, useState } from 'react';

import { ouveToques, tiraDaBarra, type Toque } from '@/dados/avisos';
import { apagaItem, fazLembrete, mudaLembrete, poeLembrete, type RascunhoDeLembrete, resolveVez } from '@/dados/caderno';
import { ASSUNTOS, type Lembrete, proximaVez, proximosDias, type Vez, vezesDe } from '@/dominio/lembretes';
import { doDia } from '@/dominio/lista';
import type { Diario } from '@/hoje/useDiario';
import type { Estado } from '@/tico/desenho';

import { noDia, quando } from './frases';
import type { Avisos } from './useAvisos';

/** Quantos feitos a lista mostra. */
const FEITOS = 30;
export type Feito = { id: string; titulo: string; feito_em: string; desfaz: () => void };

type Props = { d: Diario; a: Avisos; reage: (e: Estado | null, ms?: number) => void; irPra: (aba: 'hoje' | 'lembretes') => void };

/** Tudo que a aba Lembretes sabe e faz. O cartão de hoje usa a mesma lista. */
export function useLembretes({ d, a, reage, irPra }: Props) {
  const { hoje, caderno, aplica, setGaveta } = d;
  /** O que está no bloquinho. Mora aqui pra não sumir quando a pessoa troca de aba. */
  const [escrito, setEscrito] = useState('');
  /** O que o Tico fala logo depois de anotar, até a pessoa escrever de novo. */
  const [anotado, setAnotado] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<string | null>(null);
  /** O último anotado. Entra na lista se mexendo. */
  const [novo, setNovo] = useState<string | null>(null);
  /** Toque duplo não pode guardar duas vezes. */
  const guardando = useRef(false);

  const lembretes = useMemo(() => caderno?.lembretes ?? [], [caderno]);
  const vezes = useMemo(() => vezesDe(lembretes, caderno?.resolvidas ?? [], hoje), [lembretes, caderno, hoje]);
  const abertos = lembretes.filter((l) => !l.feito_em);
  const assuntos = [...new Set(abertos.map((l) => l.assunto).filter(Boolean))];
  // O assunto acabou: volta a mostrar tudo.
  const assunto = filtro && assuntos.includes(filtro) ? filtro : null;
  const passa = (l: Lembrete) => !assunto || l.assunto === assunto;
  const deHoje = doDia(vezes, hoje);
  const proximos = proximosDias(vezes, hoje);

  const volta = (f: () => Promise<unknown>) => () => void aplica(f);
  const faz = (v: Vez, feito_em: string | null) => (v.lembrete.repete ? resolveVez(v.lembrete.id, v.data, feito_em ? { feito_em } : null) : fazLembrete(v.lembrete.id, feito_em));
  const marca = (v: Vez) => {
    const feito = v.feito_em ? null : hoje;
    void aplica(() => faz(v, feito));
    if (!feito) return;
    void tiraDaBarra(`lembrete ${v.id}`);
    reage('feliz', 1100);
  };
  const marcaBilhete = (l: Lembrete) => {
    setGaveta(null);
    void aplica(() => fazLembrete(l.id, hoje), 'Foi pros feitos.', volta(() => fazLembrete(l.id, null)));
    reage('feliz', 1100);
  };
  const pula = (v: Vez) => {
    const { id } = v.lembrete;
    setGaveta(null);
    void tiraDaBarra(`lembrete ${v.id}`);
    void aplica(() => resolveVez(id, v.data, { feito_em: null }), `Pulei o de ${noDia(v.data, hoje).split(',')[0]}.`, volta(() => resolveVez(id, v.data, null)));
  };
  const tira = (l: Lembrete) => {
    setGaveta(null);
    void aplica(() => apagaItem('lembretes', l.id, true), 'Tirei da lista.', volta(() => apagaItem('lembretes', l.id, false)));
  };

  const abre = (l: Lembrete, vez: Vez | null) => setGaveta({ tipo: 'lembrete', lembrete: l, vez, rascunho: { titulo: l.titulo, nota: l.nota, data: vez?.data ?? l.data, hora: l.hora, repete: l.repete, assunto: l.assunto } });
  const comeca = (r: Partial<RascunhoDeLembrete>, doBloco = false) => setGaveta({ tipo: 'lembrete', lembrete: null, vez: null, doBloco, rascunho: { titulo: '', nota: '', data: null, hora: null, repete: null, assunto: assunto ?? '', ...r } });

  const escreve = (t: string) => {
    // Colar um texto com linhas não pode virar um lembrete com quebra no meio.
    setEscrito(t.replace(/\s*\n\s*/g, ' '));
    setAnotado(null);
  };
  /** Anota um novo ou muda um que já existe. Diz se ficou guardado. */
  const guarda = async ({ lembrete: l, vez, doBloco = false, daGaveta = true }: { lembrete: Lembrete | null; vez: Vez | null; doBloco?: boolean; daGaveta?: boolean }, r: RascunhoDeLembrete): Promise<boolean> => {
    if (guardando.current) return false;
    guardando.current = true;
    // Quem repete só às sextas começa numa sexta. E mudar outra coisa não mexe em quando ele começou: o de dia 31 não pode virar dia 28.
    const mesmoDia = l && vez && r.data === vez.data && JSON.stringify(r.repete) === JSON.stringify(l.repete);
    const data = mesmoDia ? l.data : r.data && r.repete ? proximaVez({ data: r.data, repete: r.repete }, r.data) : r.data;
    const certo = { ...r, data };
    let id = l?.id ?? '';
    if (daGaveta) setGaveta(null);
    const deu = await aplica(async () => {
      if (l) await mudaLembrete(l.id, certo);
      else id = await poeLembrete(certo);
    });
    guardando.current = false;
    if (!deu) {
      if (daGaveta) setGaveta({ tipo: 'lembrete', lembrete: l, vez, doBloco, rascunho: r, falhou: true });
      return false;
    }
    if (!l) {
      setNovo(id);
      if (assunto && r.assunto !== assunto) setFiltro(null);
      reage('piscadela', 1200);
    }
    if (doBloco) {
      setEscrito('');
      setAnotado(certo.data ? `Anotado: ${quando({ ...certo, data: certo.data }, hoje).replace(/^./, (c) => c.toLowerCase())}.` : 'Anotado. Tá no mural.');
    }
    if (certo.hora && a.nuncaPerguntou) setGaveta({ tipo: 'avisos', exemplo: { titulo: certo.titulo, hora: certo.hora } });
    return true;
  };

  // O toque no aviso pode chegar antes de o caderno abrir.
  const [toque, setToque] = useState<Toque | null>(null);
  useEffect(() => ouveToques(setToque), []);
  const responde = useRef<(t: Toque) => void>(() => {});
  useEffect(() => {
    responde.current = (t) => {
      setGaveta(null);
      irPra(t.tipo === 'estudo' ? 'hoje' : 'lembretes');
      const l = lembretes.find((x) => x.id === t.alvo);
      if (!t.jaFiz || !l) return;
      void aplica(() => (l.repete ? resolveVez(l.id, t.dia, { feito_em: hoje }) : fazLembrete(l.id, hoje)), `Feito: ${l.titulo}`).then((ok) => {
        if (ok) reage('feliz', 1400);
      });
    };
  });
  const pronto = !!caderno;
  const respondido = useRef<Toque | null>(null);
  useEffect(() => {
    if (!toque || !pronto || respondido.current === toque) return;
    respondido.current = toque;
    responde.current(toque);
  }, [toque, pronto]);

  const feitos: Feito[] = [
    ...vezes.filter((v) => v.feito_em && v.feito_em < hoje && passa(v.lembrete)).map((v): Feito => ({ id: v.id, titulo: v.titulo, feito_em: v.feito_em!, desfaz: () => marca(v) })),
    ...lembretes.filter((l) => l.feito_em && !l.data && passa(l)).map((l): Feito => ({ id: l.id, titulo: l.titulo, feito_em: l.feito_em!, desfaz: volta(() => fazLembrete(l.id, null)) })),
  ];

  return {
    ...{ escrito, escreve, anotado, novo, assuntos, assunto, setFiltro },
    /** Com o que ficou pra trás e o que foi feito hoje. Sem filtro, que o cartão de hoje não tem. */
    deHoje,
    hojeNoFiltro: deHoje.filter((v) => passa(v.lembrete)),
    proximo: proximos[0]?.vezes[0] ?? null,
    proximos: proximos.map((x) => ({ ...x, vezes: x.vezes.filter((v) => passa(v.lembrete)) })).filter((x) => x.vezes.length),
    bilhetes: abertos.filter((l) => !l.data),
    bilhetesNoFiltro: abertos.filter((l) => !l.data && passa(l)),
    feitos: feitos.sort((x, y) => y.feito_em.localeCompare(x.feito_em)).slice(0, FEITOS),
    /** Os que o app oferece e os que a pessoa já escreveu. */
    ideiasDeAssunto: [...new Set([...assuntos, ...ASSUNTOS])],
    temHora: abertos.some((l) => l.hora),
    ...{ marca, marcaBilhete, pula, tira, abre, comeca, guarda },
  };
}
export type Lembretes = ReturnType<typeof useLembretes>;
