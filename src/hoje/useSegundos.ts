import { useEffect, useState } from 'react';

import { segundosDe } from '@/dominio/cronometro';

/** Segundos desde `inicio`. Só quem usa este hook redesenha a cada segundo. Nulo não conta nada. */
export function useSegundos(inicio: number | null): number {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    if (inicio === null) return;
    const bate = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(bate);
  }, [inicio]);
  return inicio === null ? 0 : segundosDe(inicio, Math.max(agora, inicio));
}
