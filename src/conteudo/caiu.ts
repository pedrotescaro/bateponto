import { z } from 'zod';

import dados from './caiu.json';
import { FonteEsquema } from './fonte';

const LevantamentoCru = z.object({
  prova: z.string(),
  /** A matéria da lista de tópicos, ou o nome do assunto quando ele está espalhado por várias. */
  materia: z.string(),
  /** Como aparece na tela, se for diferente. */
  nome: z.string().optional(),
  /** Quem olhou, quais provas, de quando e quantas questões. Se a página não diz, isto diz que ela não diz. */
  base: z.string(),
  fonte: FonteEsquema,
  /** `parte` é a porcentagem das questões dentro da matéria. `topicos` são os da lista da prova que tratam disso. */
  assuntos: z.array(z.object({ nome: z.string(), parte: z.number().positive().max(100), topicos: z.array(z.string()) })).min(1),
  /** Outro levantamento que não concorda. Aparece junto, sem escolher o mais bonito. */
  outro: z.object({ texto: z.string(), fonte: FonteEsquema }).optional(),
});
export type Levantamento = z.infer<typeof LevantamentoCru>;

export const CAIU = z.array(LevantamentoCru).parse(dados);
