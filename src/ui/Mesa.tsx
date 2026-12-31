import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { CURVA, PASSAGEM } from './ritmo';
import { useMargens } from './teclado';
import { cores, escurece, espaco } from './tokens';

/**
 * O tampo curvo no pé da tela, com a quina mais escura. A ação principal mora aqui.
 * Ela mesma cuida da área segura de baixo, senão sobra uma tira da cor do fundo.
 */
export function Mesa({ cor = cores.creme, children }: { cor?: string; children: ReactNode }) {
  const { bottom } = useMargens();
  // A cor antiga fica por cima da nova e esmaece.
  const [troca, setTroca] = useState<[string, string]>([cor, cor]);
  if (troca[1] !== cor) setTroca([troca[1], cor]);
  const antiga = useSharedValue(0);
  useEffect(() => {
    if (troca[0] === troca[1]) return;
    antiga.set(1);
    antiga.set(withTiming(0, { duration: PASSAGEM.cor, easing: CURVA.anda }));
  }, [troca, antiga]);
  const some = useAnimatedStyle(() => ({ opacity: antiga.get() }));
  return (
    <View style={[styles.mesa, { paddingBottom: 16 + bottom }]}>
      <Tampo cor={troca[1]} />
      <Animated.View key={troca[0]} style={[styles.camada, some]}>
        <Tampo cor={troca[0]} />
      </Animated.View>
      <View style={styles.dentro}>{children}</View>
    </View>
  );
}

function Tampo({ cor }: { cor: string }) {
  return (
    <View style={[styles.camada, { backgroundColor: cor }]}>
      <Svg width="100%" height={ALTO} viewBox={`0 0 100 ${ALTO}`} preserveAspectRatio="none" style={styles.curva}>
        <Path d="M0 32Q50 -16 100 32V44H0Z" fill={cor} />
        <Path d="M0 32Q50 -16 100 32V38Q50 -10 0 38Z" fill={escurece(cor, 0.1)} />
      </Svg>
    </View>
  );
}

const ALTO = 44;

const styles = StyleSheet.create({
  mesa: { paddingTop: 6 },
  camada: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  curva: { position: 'absolute', top: 1 - ALTO, left: 0 },
  dentro: { width: '100%', maxWidth: 430, alignSelf: 'center', paddingHorizontal: espaco.margem, gap: 6 },
});
