import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { leAbertura } from '@/dados/abertura';
import { cores } from '@/ui/tokens';

/** Quem já bateu o primeiro ponto vai direto pro cartão. */
export default function Inicio() {
  const [destino, setDestino] = useState<'/hoje' | '/abertura' | null>(null);
  useEffect(() => {
    // Se não der pra ler, quem explica é a tela de hoje.
    leAbertura().then(
      (r) => setDestino(r.concluida_em ? '/hoje' : '/abertura'),
      () => setDestino('/hoje'),
    );
  }, []);
  return destino ? <Redirect href={destino} /> : <View style={{ flex: 1, backgroundColor: cores.blush }} />;
}
