import Storage from 'expo-sqlite/kv-store';
import { z } from 'zod';

import type { Cronometro } from '@/dominio/cronometro';

const CHAVE = 'cronometro';
const Esquema = z.object({ inicio: z.number(), oque: z.object({ titulo: z.string(), bloco: z.string().nullable() }).nullable() });

export async function leCronometro(): Promise<Cronometro | null> {
  try {
    const cru = await Storage.getItem(CHAVE);
    return cru ? Esquema.parse(JSON.parse(cru)) : null;
  } catch {
    return null;
  }
}

/** Nulo para o relógio. */
export async function guardaCronometro(c: Cronometro | null): Promise<void> {
  if (c) await Storage.setItem(CHAVE, JSON.stringify(c));
  else await Storage.removeItem(CHAVE);
}
