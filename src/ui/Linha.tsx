import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, useReducedMotion, withTiming } from 'react-native-reanimated';

import { Marquinha } from './Batido';
import { CURVA } from './ritmo';
import { cores, espaco, raio, texto } from './tokens';
import { vibraLeve } from './vibra';

type Props = {
  titulo: string;
  detalhe?: string;
  feito: boolean;
  aoMarcar: () => void;
  aoAbrir: () => void;
  /** O que abrir faz, pro leitor de tela. */
  verbo?: string;
  /** Botão ou etiqueta do lado direito. */
  children?: ReactNode;
};

/** Um item da lista. A caixa leva um carimbinho quando fica pronta. */
export function Linha({ titulo, detalhe, feito, aoMarcar, aoAbrir, verbo = 'Mudar', children }: Props) {
  return (
    <View style={styles.linha}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: feito }}
        aria-checked={feito}
        accessibilityLabel={titulo}
        onPress={() => {
          vibraLeve();
          aoMarcar();
        }}
        style={styles.toque}>
        <Caixa feito={feito} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`${verbo} ${titulo}`} onPress={aoAbrir} style={styles.textos}>
        <Text style={[texto.corpo, styles.titulo, feito && { color: cores.apagado }]}>{titulo}</Text>
        {!!detalhe && <Text style={[texto.apoio, { color: cores.apagado }]}>{detalhe}</Text>}
      </Pressable>
      {children && <View>{children}</View>}
    </View>
  );
}

/** A caixa de marcar. Quem responde ao toque é a peça em volta. */
export function Caixa({ feito }: { feito: boolean }) {
  const reduzido = useReducedMotion();
  const v = useDerivedValue(() => withTiming(feito ? 1 : 0, { duration: feito ? 180 : 120, easing: CURVA.chega }), [feito]);
  // Vem de cima, como quem bate, e encosta.
  const marca = useAnimatedStyle(() => ({ opacity: v.get(), transform: [{ scale: reduzido ? 1 : 1.5 - 0.5 * v.get() }] }));
  const caixa = useAnimatedStyle(() => ({ opacity: 1 - v.get() }));
  return (
    <View style={styles.toque}>
      <Animated.View style={[styles.caixa, caixa]} />
      <Animated.View style={[styles.marca, marca]}>
        <Marquinha largura={38} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', minHeight: 60, gap: 4 },
  toque: { width: espaco.toque, height: espaco.toque, alignItems: 'center', justifyContent: 'center' },
  caixa: { position: 'absolute', width: 28, height: 28, borderRadius: 9, borderWidth: 2.5, borderColor: cores.tinta },
  marca: { position: 'absolute' },
  textos: { flex: 1, minHeight: espaco.toque, justifyContent: 'center', paddingVertical: 8, borderRadius: raio.marca },
  titulo: { color: cores.tinta, fontFamily: 'Outfit_600SemiBold', lineHeight: 21 },
});
