import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { paraDia } from '@/dominio/datas';

/** O dia de hoje. Vira sozinho à meia-noite e quando o app volta pra frente. */
export function useHoje(): string {
  const [hoje, setHoje] = useState(() => paraDia(new Date()));
  useEffect(() => {
    const confere = () => setHoje(paraDia(new Date()));
    const agora = new Date();
    const virada = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1).getTime() - agora.getTime();
    const espera = setTimeout(confere, virada + 500);
    const ouvinte = AppState.addEventListener('change', (s) => s === 'active' && confere());
    return () => {
      clearTimeout(espera);
      ouvinte.remove();
    };
  }, [hoje]);
  return hoje;
}
