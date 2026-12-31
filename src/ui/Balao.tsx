import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import { Troca } from './Passagem';
import { MACIA } from './ritmo';
import { cores, texto } from './tokens';

type Props = { children: string; /** Pra que lado está quem fala. */ bico?: 'baixo' | 'esquerda'; /** Quanto a fala demora, em ms. Use pra ele falar só depois de pousar. */ espera?: number; /** Onde ele está na linha, de 0 a 1. O balão chega perto e o bico aponta. */ ponta?: number };

/** Fala do Tico. Troca sozinha quando o texto muda, e o leitor de tela lê. Sem texto, só guarda o lugar. */
export function Balao({ children, bico = 'baixo', espera = 90, ponta = 0.5 }: Props) {
  return (
    <View accessibilityLiveRegion="polite" style={bico === 'esquerda' ? styles.deLado : styles.emCima}>
      <Troca chave={children}>{children ? <Fala bico={bico} espera={espera} ponta={ponta}>{children}</Fala> : <View style={styles.vazio} />}</Troca>
    </View>
  );
}

/** Cresce a partir do bico, como se saísse da boca dele. */
function Fala({ children, bico, espera, ponta }: Required<Props>) {
  const lado = bico === 'esquerda';
  const reduzido = useReducedMotion();
  const abre = useSharedValue(reduzido ? 1 : 0.86);
  const surge = useSharedValue(0);
  // Só a espera de quando nasceu importa.
  const [atraso] = useState(espera);
  useEffect(() => {
    surge.set(withDelay(atraso, withTiming(1, { duration: 160 })));
    if (!reduzido) abre.set(withDelay(atraso, withSpring(1, MACIA)));
  }, [abre, surge, reduzido, atraso]);
  const [linha, setLinha] = useState(0);
  const [largura, setLargura] = useState(0);
  // O balão fica em cima de quem fala, mas não sai da tela.
  const esquerda = Math.max(0, Math.min(linha - largura, ponta * linha - largura / 2));
  const noBico = Math.max(20, Math.min(largura - 20, ponta * linha - esquerda));
  const estilo = useAnimatedStyle(() => ({ opacity: surge.get(), transform: [{ scale: abre.get() }] }));
  return (
    <View onLayout={(e) => setLinha(e.nativeEvent.layout.width)}>
      <Animated.View
        onLayout={(e) => setLargura(e.nativeEvent.layout.width)}
        style={[styles.balao, lado ? styles.origemDeLado : [styles.origemEmCima, { left: esquerda, transformOrigin: [noBico, '115%', 0] }], estilo]}>
        <View style={[styles.bico, lado ? styles.bicoEsquerda : [styles.bicoBaixo, { left: noBico - 8 }]]} />
        <Text style={[texto.corpo, styles.letra, lado && styles.letraDeLado]}>{children}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Ocupa a linha toda, pra fala antiga não mudar de lugar nem quebrar enquanto some.
  emCima: { alignSelf: 'stretch' },
  deLado: { flex: 1 },
  vazio: { height: 41 },
  balao: { backgroundColor: cores.papel, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10 },
  origemEmCima: { alignSelf: 'flex-start', maxWidth: 300 },
  origemDeLado: { alignSelf: 'flex-start', transformOrigin: '-6% 55%' },
  letra: { color: cores.tinta, textAlign: 'center', fontFamily: 'Outfit_500Medium', lineHeight: 21 },
  letraDeLado: { textAlign: 'left' },
  bico: { position: 'absolute', width: 16, height: 16, borderRadius: 3, backgroundColor: cores.papel, transform: [{ rotate: '45deg' }] },
  bicoBaixo: { bottom: -6 },
  bicoEsquerda: { left: -6, top: '50%', marginTop: -3 },
});
