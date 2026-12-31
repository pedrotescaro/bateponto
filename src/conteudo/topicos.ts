import { z } from 'zod';

import { FonteEsquema } from './fonte';
import { cargoDe } from './provas';
import dados from './topicos.json';

const MateriaCrua = z.object({ nome: z.string(), questoes: z.number().int().optional(), topicos: z.array(z.string()).min(1) });

const Lista = z.object({
  prova: z.string(),
  fonte: FonteEsquema,
  cargos: z.array(z.object({ nome: z.string(), materias: z.array(MateriaCrua).min(1) })).min(1),
});

export const TOPICOS = z.array(Lista).parse(dados);

/** O que estudar pra esta prova e este cargo, com a fonte. Nulo quando a pessoa digitou a própria prova. */
export function topicosDe(modelo: string, cargo: string) {
  for (const { prova, fonte, cargos } of TOPICOS) {
    const materias = prova === modelo && cargoDe(cargos, cargo)?.materias;
    if (materias) return { fonte, materias };
  }
  return null;
}
