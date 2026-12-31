import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { DESENHOS, type Desenho, type NomeDeDesenho } from '@/desenhos/desenhos';

import { MOLE } from './ritmo';
import { cores } from './tokens';

type Props = { nome: NomeDeDesenho; tamanho?: number; /** Com número, cola na hora, uma depois da outra. Sem, já está colada. */ ordem?: number };

/** O desenho do assunto, num adesivo. É enfeite do que está escrito do lado, então o leitor de tela pula. */
export function Figurinha({ nome, tamanho = 44, ordem }: Props) {
  const reduzido = useReducedMotion();
  const cola = ordem !== undefined && !reduzido;
  const t = useSharedValue(cola ? 0 : 1);
  useEffect(() => {
    if (cola) t.set(withDelay(90 + Math.min(ordem, 6) * 45, withSpring(1, MOLE)));
  }, [t, cola, ordem]);
  const estilo = useAnimatedStyle(() => ({
    opacity: Math.min(1, t.get() * 3),
    transform: [{ rotate: `${-18 + 15 * t.get()}deg` }, { scale: 0.72 + 0.28 * t.get() }],
  }));
  const { fundo, formas }: Desenho = DESENHOS[nome];
  return (
    <Animated.View aria-hidden importantForAccessibility="no-hide-descendants" style={[styles.borda, { width: tamanho, height: tamanho, borderRadius: tamanho * 0.3, padding: tamanho * 0.06 }, estilo]}>
      <View style={[styles.miolo, { backgroundColor: fundo, borderRadius: tamanho * 0.24 }]}>
        <Svg width={tamanho * 0.7} height={tamanho * 0.7} viewBox="0 0 64 64">
          {formas.map((f, i) => (
            <Path
              key={i}
              d={f.d}
              fill={f.traco ? 'none' : f.cor}
              stroke={f.traco ? f.cor : undefined}
              strokeWidth={f.traco}
              strokeLinecap="round"
              strokeLinejoin="round"
              transform={f.gira ? `rotate(${f.gira} ${(f.eixo ?? [32, 32]).join(' ')})` : undefined}
            />
          ))}
        </Svg>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  borda: { backgroundColor: cores.papel },
  miolo: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
