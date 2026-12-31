import { z } from 'zod';

import { diasEntre, HORA } from './datas';

export const PASSOS = ['oi', 'nome', 'objetivo', 'prova', 'tempo', 'atrapalha', 'plano', 'ponto'] as const;
export type Passo = (typeof PASSOS)[number];

export const TROPECOS = ['comecar', 'parar', 'tempo', 'celular', 'esquecer', 'ultima_hora', 'nada'] as const;
export type Tropeco = (typeof TROPECOS)[number];

export const MINUTOS = [15, 25, 30, 45, 60, 90, 120, 150, 180, 240] as const;

const DIA = /^\d{4}-\d{2}-\d{2}$/;

/** `modelo` é o id no catálogo, ou "outro" quando a pessoa digitou. */
const ProvaEsquema = z.object({
  modelo: z.string(),
  nome: z.string().max(80),
  cargo: z.string().max(120),
  data: z.union([z.literal(''), z.string().regex(DIA)]),
  /** Só da prova digitada, pra separar uma da outra. */
  id: z.string().default(''),
  /** A data do edital que a pessoa já viu no aviso. */
  viu: z.string().default(''),
});

export const RespostasEsquema = z.object({
  passo: z.enum(PASSOS),
  nome: z.string().max(40),
  objetivo: z.enum(['enem', 'concurso', 'outra', 'organizar']).nullable(),
  /** A que está na frente: é dela que saem as sugestões. */
  prova: ProvaEsquema,
  /** As outras que a pessoa acompanha. */
  outras: z.array(ProvaEsquema).default([]),
  /** Em ordem de toque: o primeiro é o que pesa mais. */
  atrapalha: z.array(z.enum(TROPECOS)),
  minutos: z.number().int().min(5).max(600),
  hora: z.string().regex(HORA),
  /** Dias da semana sem estudo, 0 é domingo. */
  folgas: z.array(z.number().int().min(0).max(6)),
  concluida_em: z.string().regex(DIA).nullable(),
});
export type Respostas = z.infer<typeof RespostasEsquema>;
export type Objetivo = NonNullable<Respostas['objetivo']>;

export const SEM_PROVA: Respostas['prova'] = { modelo: '', nome: '', cargo: '', data: '', id: '', viu: '' };

export const INICIAL: Respostas = {
  passo: 'oi',
  nome: '',
  objetivo: null,
  prova: SEM_PROVA,
  outras: [],
  atrapalha: [],
  minutos: 45,
  hora: '19:00',
  folgas: [0],
  concluida_em: null,
};

/** Quem só quer se organizar não tem prova pra escolher. */
export const passosDe = (objetivo: Respostas['objetivo']): Passo[] => PASSOS.filter((p) => p !== 'prova' || objetivo !== 'organizar');

export function vizinho(r: Respostas, sentido: 1 | -1): Passo | null {
  const lista = passosDe(r.objetivo);
  return lista[lista.indexOf(r.passo) + sentido] ?? null;
}

/** Trocar o objetivo apaga a prova escolhida antes, que já não faz sentido. */
export function escolheObjetivo(r: Respostas, objetivo: Objetivo): Respostas {
  if (r.objetivo === objetivo) return r;
  return { ...r, objetivo, prova: objetivo === 'enem' ? { ...SEM_PROVA, modelo: 'enem', nome: 'Enem' } : SEM_PROVA };
}

/** "Nada" não convive com os outros. */
export function marcaTropeco(lista: readonly Tropeco[], t: Tropeco): Tropeco[] {
  if (lista.includes(t)) return lista.filter((x) => x !== t);
  return t === 'nada' ? ['nada'] : [...lista.filter((x) => x !== 'nada'), t];
}

export function mudaMinutos(atual: number, sentido: -1 | 1): number {
  const lista: readonly number[] = sentido > 0 ? MINUTOS : [...MINUTOS].reverse();
  return lista.find((m) => (sentido > 0 ? m > atual : m < atual)) ?? atual;
}

/** De meia em meia hora, dando a volta na meia-noite. */
export function mudaHora(hora: string, sentido: -1 | 1): string {
  const [h, m] = hora.split(':').map(Number);
  const t = (h * 60 + m + sentido * 30 + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

/** Sete metas em minutos, de domingo a sábado. */
export const metasDaSemana = (r: Pick<Respostas, 'minutos' | 'folgas'>) => Array.from({ length: 7 }, (_, d) => (r.folgas.includes(d) ? 0 : r.minutos));

export const alternaFolga = (folgas: readonly number[], d: number) => (folgas.includes(d) ? folgas.filter((x) => x !== d) : [...folgas, d].sort());

/** A resposta deste passo já vale? É o que acende o botão. `dataErrada` vem do campo digitado. `pedeCargo` é falso na prova que não lista os cargos. */
export function valePasso(r: Respostas, hoje: string, dataErrada = false, pedeCargo = true): boolean {
  switch (r.passo) {
    case 'nome':
      return r.nome.trim().length > 0;
    case 'objetivo':
      return r.objetivo !== null;
    case 'prova':
      if (dataErrada || (r.prova.data && diasEntre(hoje, r.prova.data) < 0)) return false;
      if (r.objetivo === 'enem') return true;
      if (r.objetivo === 'concurso' && r.prova.modelo !== 'outro') return r.prova.modelo !== '' && (!pedeCargo || r.prova.cargo !== '');
      return r.prova.nome.trim().length > 0;
    case 'atrapalha':
      return r.atrapalha.length > 0;
    case 'tempo':
      return r.folgas.length < 7;
    case 'plano':
      return r.atrapalha.length > 0 && r.folgas.length < 7;
    case 'ponto':
      return r.concluida_em !== null;
    default:
      return true;
  }
}
