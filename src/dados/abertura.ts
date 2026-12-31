import Storage from 'expo-sqlite/kv-store';

import { noBanco } from './banco';
import { INICIAL, type Respostas, RespostasEsquema } from '@/dominio/abertura';

const CHAVE = 'abertura';
/** A última resposta, mesmo que ainda não tenha chegado no disco. */
let atual: Respostas | null = null;
let espera: ReturnType<typeof setTimeout> | undefined;

/**
 * Lê o que ficou guardado neste aparelho. Dado estragado ou de versão antiga volta pro começo.
 * Se o aparelho não deixar ler, dá erro: quem já usa o app não pode ser tratado como gente nova.
 */
export async function leAbertura(): Promise<Respostas> {
  if (atual) return atual;
  const cru = await Storage.getItem(CHAVE);
  try {
    return RespostasEsquema.parse(JSON.parse(cru ?? 'null'));
  } catch {
    return INICIAL;
  }
}

/** Vale na hora e grava logo depois, mesmo que a tela já tenha fechado. `avisa` diz se conseguiu. */
export function guardaAbertura(r: Respostas, avisa: (guardou: boolean) => void, agora = false) {
  atual = r;
  clearTimeout(espera);
  const salva = async () => {
    try {
      await Storage.setItem(CHAVE, JSON.stringify(r));
      if (r.concluida_em) {
        await noBanco((db) => db.runAsync("INSERT INTO perfil VALUES ('eu', ?, ?) ON CONFLICT(id) DO UPDATE SET respostas=excluded.respostas, atualizado_em=excluded.atualizado_em WHERE perfil.respostas <> excluded.respostas", JSON.stringify(r), new Date().toISOString()));
      }
      avisa(true);
    } catch {
      avisa(false);
    }
  };
  if (agora) void salva();
  else espera = setTimeout(salva, 200);
}
