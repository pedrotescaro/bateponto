import { useEffect, useRef } from 'react';
import { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { CURVA, MOLE } from './ritmo';

/** O papel levando a carimbada: afunda, volta com mola e a tinta aparece. Já nascer batido não repete a cena. */
export function useBaque(batido: boolean) {
  const reduzido = useReducedMotion();
  const baque = useSharedValue(0);
  const cor = useSharedValue(batido ? 1 : 0);
  const antes = useRef(batido);
  useEffect(() => {
    if (batido && !antes.current) {
      if (!reduzido) baque.set(withSequence(withTiming(1, { duration: 70, easing: CURVA.chega }), withSpring(0, MOLE)));
      cor.set(withTiming(1, { duration: 140 }));
    } else if (!batido) cor.set(0);
    antes.current = batido;
  }, [batido, reduzido, baque, cor]);
  const cartao = useAnimatedStyle(() => ({ transform: [{ translateY: 7 * baque.get() }, { scaleX: 1 + 0.012 * baque.get() }, { scaleY: 1 - 0.03 * baque.get() }] }));
  const tinta = useAnimatedStyle(() => ({ opacity: cor.get() }));
  return { cartao, tinta };
}
