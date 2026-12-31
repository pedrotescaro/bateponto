import { useEffect, useRef, useState } from 'react';
import { useSharedValue, withTiming } from 'react-native-reanimated';

import { guardaCarta } from '@/dados/caderno';
import { type Carta, paraRever, quandoVolta, revisa } from '@/dominio/revisao';
import type { Diario } from '@/hoje/useDiario';
import type { Estado } from '@/tico/desenho';
import { CURVA } from '@/ui/ritmo';
import { vibraBom, vibraLeve } from '@/ui/vibra';

/** Toque duplo não pode julgar a carta que ainda nem apareceu. */
const FOLEGO = 320;
const COMECO = 'Tenta lembrar antes de virar.';

/** Uma rodada de revisão. Mora fora da tela das cartas, porque a cena do fim é outra tela com as mesmas respostas. */
export function useRodada(d: Diario, reage: (e: Estado, ms?: number) => void) {
  /** A fila é tirada uma vez. Se mudasse a cada carta guardada, a de cima trocaria no meio do gesto. */
  const [vez, setVez] = useState(() => ({ n: 0, fila: paraRever(d.caderno?.cartas ?? [], d.hoje) }));
  const [respostas, setRespostas] = useState<readonly boolean[]>([]);
  const [virada, setVirada] = useState(false);
  const [fala, diz] = useState(COMECO);
  const [acabou, setAcabou] = useState(false);
  const [batida, setBatida] = useState(false);
  const passo = useSharedValue(0);
  const livre = useRef(0);
  const relogios = useRef<ReturnType<typeof setTimeout>[]>([]);
  const para = () => {
    relogios.current.forEach(clearTimeout);
    relogios.current = [];
  };
  useEffect(() => () => relogios.current.forEach(clearTimeout), []);

  const { fila } = vez;
  const n = respostas.length;

  /** Deixa a rodada com estas respostas, indo ou voltando. */
  const fica = (novas: readonly boolean[]) => {
    para();
    setRespostas(novas);
    setVirada(false);
    setAcabou(false);
    setBatida(false);
    passo.set(withTiming(novas.length, { duration: 300, easing: CURVA.chega }));
  };

  /** Volta falso quando não deu pra contar. */
  const decide = (lembrei: boolean) => {
    const carta = fila[n];
    if (!carta || !virada || Date.now() < livre.current) return false;
    livre.current = Date.now() + FOLEGO;
    const nova = revisa(carta, lembrei, d.hoje);
    fica([...respostas, lembrei]);
    diz(`Volta ${quandoVolta(nova.intervalo)}.`);
    if (n + 1 === fila.length) {
      vibraBom();
      relogios.current = [
        // A última termina de sair antes de a tela mudar. Depois ele voa até o recibo, pousa e só então carimba.
        setTimeout(() => {
          setAcabou(true);
          reage('parado');
        }, 140),
        setTimeout(() => reage('carimbando'), 1040),
      ];
    } else {
      vibraLeve();
      if (lembrei) reage('feliz', 900);
    }
    void d.aplica(() => guardaCarta(nova)).then((ok) => {
      if (ok) return;
      fica(respostas);
      reage('preocupado', 1600);
      diz('Não consegui guardar essa. Tenta de novo?');
    });
    return true;
  };

  /** Desfaz a última resposta, no aparelho também. */
  const volta = () => {
    if (!n) return;
    fica(respostas.slice(0, -1));
    reage('parado');
    diz('Voltei a última.');
    void d.aplica(() => guardaCarta(fila[n - 1])).then((ok) => !ok && diz('Não consegui voltar essa.'));
  };

  const vira = () => {
    if (n === fila.length || Date.now() < livre.current) return;
    vibraLeve();
    setVirada(!virada);
    if (!n && !virada) diz('Arrasta: direita se lembrou, esquerda se não.');
  };

  const recomeca = (cartas: readonly Carta[]) => {
    fica([]);
    passo.set(0);
    diz(COMECO);
    reage('parado');
    setVez({ n: vez.n + 1, fila: paraRever(cartas, d.hoje) });
  };

  return { vez: vez.n, fila, respostas, virada, fala, acabou, batida, passo, decide, volta, vira, recomeca, bateu: () => setBatida(true) };
}

export type Rodada = ReturnType<typeof useRodada>;
