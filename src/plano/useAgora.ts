import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

const minuto = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

/** O minuto do dia, de 0 a 1439. Anda sozinho. */
export function useAgora(): number {
  const [agora, setAgora] = useState(minuto);
  useEffect(() => {
    const vez = setInterval(() => setAgora(minuto()), 20000);
    const ouvinte = AppState.addEventListener('change', (s) => s === 'active' && setAgora(minuto()));
    return () => {
      clearInterval(vez);
      ouvinte.remove();
    };
  }, []);
  return agora;
}
