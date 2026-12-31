import { z } from 'zod';

export const Dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** De onde veio o dado e quando alguém abriu a fonte pra conferir. Dado sem isto não entra no app. */
export const FonteEsquema = z.object({ titulo: z.string(), url: z.url(), tipo: z.enum(['edital', 'banca', 'noticia', 'levantamento']), conferido_em: Dia });
export type FonteDoDado = z.infer<typeof FonteEsquema>;
