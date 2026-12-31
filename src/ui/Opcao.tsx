import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, interpolateColor, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { usePouso } from '@/tico/Palco';

import { Icone } from './Icone';
import { Entra } from './Passagem';
import { CURVA } from './ritmo';
import { cores, raio, texto } from './tokens';
import { vibraLeve } from './vibra';

type Props = {
  titulo: string;
  apoio?: string;
  escolhida: boolean;
  onPress: () => void;
  /** `varias` quando dá pra marcar mais de uma. */
  tipo?: 'uma' | 'varias';
  /** O Tico pula pra borda desta quando ela é a escolhida. */
  tico?: boolean;
  /** Etiqueta presa na borda de cima. */
  selo?: string;
  ordem?: number;
  baixa?: boolean;
};

/** Escolher muda a peça inteira: o papel vira tinta. */
export function Opcao({ titulo, apoio, escolhida, onPress, tipo = 'uma', tico = false, selo, ordem = 0, baixa = false }: Props) {
  const aperto = useSharedValue(1);
  const cheia = useDerivedValue(() => withTiming(escolhida ? 1 : 0, { duration: 220, easing: CURVA.anda }), [escolhida]);
  const estilo = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(cheia.get(), [0, 1], [cores.papel, cores.tinta]),
    transform: [{ scale: aperto.get() }],
  }));
  // Em tela estreita o Tico cobriria o título de cima.
  const estreita = useWindowDimensions().width < 350;
  const { ref, onLayout } = usePouso({ ativo: tico && escolhida, tamanho: estreita ? 48 : 74, x: estreita ? 0.9 : 0.82, y: 0.06 });
  return (
    <View ref={ref} onLayout={onLayout} collapsable={false} style={styles.lugar}>
      <Entra ordem={ordem + 2} style={styles.lugar}>
        <Animated.View style={[styles.opcao, estilo]}>
          <Pressable
            accessibilityRole={tipo === 'uma' ? 'radio' : 'checkbox'}
            accessibilityState={{ checked: escolhida }}
            aria-checked={escolhida}
            accessibilityLabel={[titulo, apoio, selo].filter(Boolean).join('. ')}
            onPress={() => {
              vibraLeve();
              onPress();
            }}
            onPressIn={() => aperto.set(withTiming(0.97, { duration: 120 }))}
            onPressOut={() => aperto.set(withTiming(1, { duration: 120 }))}
            style={[styles.dentro, baixa && styles.baixa]}>
            <View style={styles.textos}>
              <Animated.Text style={[styles.titulo, styles.troca, { color: escolhida ? cores.papel : cores.tinta }]}>{titulo}</Animated.Text>
              {!!apoio && <Animated.Text style={[texto.apoio, styles.troca, { color: escolhida ? cores.palha : cores.apagado }]}>{apoio}</Animated.Text>}
            </View>
            {escolhida && !tico && (
              <Animated.View entering={FadeIn.duration(180)}>
                <Icone nome="certo" tamanho={20} cor={cores.amarelo} />
              </Animated.View>
            )}
          </Pressable>
        </Animated.View>
        {!!selo && escolhida && (
          <Animated.View entering={FadeIn.duration(180)} style={styles.selo}>
            <Text style={styles.seloLetra}>{selo}</Text>
          </Animated.View>
        )}
      </Entra>
    </View>
  );
}

const styles = StyleSheet.create({
  lugar: { flexGrow: 1 },
  opcao: { borderRadius: raio.campo, flexGrow: 1 },
  dentro: { flexGrow: 1, minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingVertical: 12 },
  baixa: { minHeight: 60, paddingHorizontal: 14, paddingVertical: 10 },
  textos: { flex: 1, gap: 1 },
  troca: { transitionProperty: 'color', transitionDuration: 200 },
  titulo: { fontFamily: 'Outfit_600SemiBold', fontSize: 16, lineHeight: 21 },
  selo: { position: 'absolute', top: -10, left: 12, backgroundColor: cores.marca, borderRadius: raio.marca, paddingHorizontal: 8, paddingVertical: 1, transform: [{ rotate: '-2deg' }] },
  seloLetra: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, lineHeight: 18, color: cores.tinta },
});
