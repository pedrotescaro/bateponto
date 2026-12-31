import { type ReactNode, useLayoutEffect, useRef } from 'react';
import { type StyleProp, type ViewInstance, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { CURVA } from './ritmo';

type Props = { children: ReactNode; /** O que está na lista agora. Só confere o lugar quando isto muda. */ lista: string; style?: StyleProp<ViewStyle> };

/** Uma peça que muda de lugar porque outra entrou ou saiu em cima dela: anda até lá em vez de pular. */
export function Acomoda({ children, lista, style }: Props) {
  const ref = useRef<ViewInstance>(null);
  const antes = useRef<number | null>(null);
  const reduzido = useReducedMotion();
  const falta = useSharedValue(0);
  useLayoutEffect(() => {
    // `offsetTop` não conta a animação, então mudar no meio do caminho parte de onde está.
    const y = ref.current?.offsetTop;
    const de = antes.current;
    if (y === undefined) return;
    antes.current = y;
    if (de === null || de === y || reduzido) return;
    falta.set(falta.get() + de - y);
    falta.set(withTiming(0, { duration: 380, easing: CURVA.chega }));
  }, [lista, reduzido, falta]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ translateY: falta.get() }] }));
  return (
    <Animated.View ref={ref} collapsable={false} style={[style, estilo]}>
      {children}
    </Animated.View>
  );
}
