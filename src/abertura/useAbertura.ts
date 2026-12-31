import { useCallback, useEffect, useRef, useState } from 'react';

import { guardaAbertura, leAbertura } from '@/dados/abertura';
import { INICIAL, type Respostas } from '@/dominio/abertura';

/** Respostas da primeira abertura. Guarda sozinho, então dá pra fechar no meio e voltar no mesmo passo. */
export function useAbertura() {
  const [r, setR] = useState<Respostas>(INICIAL);
  const [pronto, setPronto] = useState(false);
  const [guardou, setGuardou] = useState(true);
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const mexeu = useRef(false);

  useEffect(() => {
    let vivo = true;
    leAbertura().then(
      (lido) => {
        if (!vivo) return;
        setR(lido);
        setFalhou(false);
        setPronto(true);
      },
      () => vivo && setFalhou(true),
    );
    return () => {
      vivo = false;
    };
  }, [tentativa]);

  useEffect(() => {
    if (mexeu.current) guardaAbertura(r, setGuardou);
  }, [r]);

  const muda = useCallback((f: (antes: Respostas) => Respostas) => {
    mexeu.current = true;
    setR(f);
  }, []);

  return { r, muda, pronto, guardou, falhou, tentaDeNovo: () => setTentativa((t) => t + 1) };
}
