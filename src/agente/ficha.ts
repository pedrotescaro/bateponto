import { z } from 'zod';

const parte = z.number().min(0).max(1).optional();
/** Uma linha da ficha. `materia` e `tema` escolhem o desenho. Com `data`, no lugar dele vai a folhinha. */
const formaDoItem = z.object({ titulo: z.string(), sub: z.string().optional(), lado: z.string().optional(), tema: z.string().optional(), materia: z.string().optional(), data: z.string().optional(), parte });
/** O que o Tico mostra em vez de só escrever. A frase continua guardada junto, pro histórico e pra IA. */
export const formaDaFicha = formaDoItem.extend({ nota: z.string().optional(), selo: z.string().optional(), itens: z.array(formaDoItem).optional() });
export type ItemDaFicha = z.infer<typeof formaDoItem>;
export type Ficha = z.infer<typeof formaDaFicha>;
