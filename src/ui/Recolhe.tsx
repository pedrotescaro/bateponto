import { type ReactNode, useLayoutEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { Troca } from './Passagem';
import { CURVA } from './ritmo';

type Props = { /** O aviso, ou nada quando a pessoa já resolveu. */ peca: ReactNode; vao: number; children: ReactNode };

/** Aviso que vai embora de vez: ele esmaece e o que está embaixo sobe macio, sem dar um tranco. */
export function Recolhe({ peca, vao, children }: Props) {
  const tem = !!peca;
  const tinha = useRef(tem);
  const altura = useRef(0);
  const reduzido = useReducedMotion();
  const falta = useSharedValue(0);
  useLayoutEffect(() => {
    const sumiu = tinha.current && !tem;
    tinha.current = tem;
    if (!sumiu || reduzido) return;
    // O lugar já mudou. Começa de onde estava e sobe até ele.
    falta.set(altura.current);
    falta.set(withTiming(0, { duration: 360, easing: CURVA.chega }));
  }, [tem, reduzido, falta]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ translateY: falta.get() }] }));
  return (
    <View style={styles.tudo}>
      <View
        onLayout={({ nativeEvent: { layout } }) => {
          if (tem) altura.current = layout.height;
        }}
        style={tem && { paddingBottom: vao }}>
        <Troca chave={tem ? 'tem' : 'nada'}>{peca}</Troca>
      </View>
      <Animated.View style={[styles.tudo, { gap: vao }, estilo]}>{children}</Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({ tudo: { flexGrow: 1 } });
