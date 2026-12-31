import { z } from 'zod';

import { Dia, FonteEsquema } from './fonte';
import dados from './provas.json';

/** O que o edital diz de um grupo de cargos. */
const QuadroCru = z.object({
  fonte: FonteEsquema,
  regras: z.array(z.object({ titulo: z.string(), texto: z.string() })).min(1),
  /** As partes da objetiva. `peso` é quanto cada parte vale perto das outras. */
  objetiva: z.array(z.object({ nome: z.string(), questoes: z.number().int(), peso: z.number(), materias: z.array(z.string()).min(1) })),
  calendario: z.array(z.object({ nome: z.string(), data: Dia })),
});
export type Quadro = z.infer<typeof QuadroCru>;

const Prova = z.object({
  id: z.string(),
  nome: z.string(),
  banca: z.string(),
  /** Outras palavras que levam a pessoa até esta prova na busca. */
  busca: z.string().optional(),
  /** O catálogo não lista os cargos. A pessoa escreve o dela, se quiser. */
  cargo_livre: z.boolean().optional(),
  /** Nula quando a banca ainda não marcou. Não estime. */
  data: Dia.nullable(),
  /** Se a data mudou, a antiga fica aqui pra tela avisar. */
  data_antiga: Dia.optional(),
  /** A edição passada, pra dar uma ideia enquanto a data nova não sai. Nunca vira a data da próxima. */
  ultima: z.object({ data: Dia, nome: z.string(), fonte: FonteEsquema }).optional(),
  fontes: z.array(FonteEsquema).min(1),
  quadros: z.record(z.string(), QuadroCru),
  cargos: z.array(z.object({ nome: z.string(), turno: z.string(), quadro: z.string() })).min(1),
});
export type ProvaDoCatalogo = z.infer<typeof Prova>;

/** O que foi lido no edital ou no site da banca. Dado sem fonte não entra. */
export const PROVAS = z.array(Prova).parse(dados);

export const provaDoCatalogo = (modelo: string) => PROVAS.find((p) => p.id === modelo);

/** Enem, FUVEST e o que mais ainda não tem data marcada. */
export const SEM_DATA = PROVAS.filter((p) => !p.data);

/** O cargo escolhido. Cargo sem nome no catálogo quer dizer que vale pra todos. */
export const cargoDe = <C extends { nome: string }>(cargos: readonly C[], nome: string) => cargos.find((c) => c.nome === nome) ?? cargos.find((c) => !c.nome);

/** As que ainda vão acontecer, da mais perto pra mais longe. */
export const provasAbertas = (hoje: string) =>
  PROVAS.flatMap((p) => (p.data && p.data >= hoje ? [{ ...p, data: p.data }] : [])).sort((a, b) => a.data.localeCompare(b.data));

export function quadroDe(modelo: string, cargo: string): Quadro | undefined {
  const p = provaDoCatalogo(modelo);
  return p?.quadros[cargoDe(p.cargos, cargo)?.quadro ?? ''];
}
