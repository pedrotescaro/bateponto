import { useCallback, useEffect, useRef, useState } from 'react';

import { type Caderno, garanteDias, leCaderno } from '@/dados/caderno';
import { guardaCronometro, leCronometro } from '@/dados/cronometro';
import type { Cronometro } from '@/dominio/cronometro';

type Estado = { caderno: Caderno | null; cronometro: Cronometro | null; falhou: boolean };

/** Os dados da tela Hoje. `desde` é o dia da abertura, ou nulo enquanto ela não acabou. */
export function useCaderno(desde: string | null, hoje: string, metas: readonly number[]) {
  const [e, setE] = useState<Estado>({ caderno: null, cronometro: null, falhou: false });
  const [tentativa, setTentativa] = useState(0);
  const metasAgora = useRef(metas);
  useEffect(() => {
    metasAgora.current = metas;
  });

  useEffect(() => {
    if (!desde) return;
    let vivo = true;
    (async () => {
      try {
        await garanteDias(desde, hoje, metasAgora.current);
        const [caderno, cronometro] = await Promise.all([leCaderno(hoje), leCronometro()]);
        if (vivo) setE({ caderno, cronometro, falhou: false });
      } catch {
        if (vivo) setE((a) => ({ ...a, falhou: true }));
      }
    })();
    return () => {
      vivo = false;
    };
  }, [desde, hoje, tentativa]);

  /** Escreve e lê de novo. Volta nulo se o aparelho não deixou guardar. */
  const faz = useCallback(
    async (f: () => Promise<unknown>): Promise<Caderno | null> => {
      try {
        await f();
        const caderno = await leCaderno(hoje);
        setE((a) => ({ ...a, caderno }));
        return caderno;
      } catch {
        return null;
      }
    },
    [hoje],
  );

  const poeCronometro = useCallback(async (cronometro: Cronometro | null) => {
    setE((a) => ({ ...a, cronometro }));
    await guardaCronometro(cronometro).catch(() => {});
  }, []);

  return { ...e, faz, poeCronometro, tentaDeNovo: () => setTentativa((t) => t + 1) };
}
