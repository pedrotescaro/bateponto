import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { CURVA } from './ritmo';
import { cores, raio, texto } from './tokens';

type Props = {
  /** A palavra marcada vai entre asteriscos: "Oi, eu sou o *Tico*". Uma por tela. */
  children: string;
  cor?: string;
};

/** Título de tela com marca-texto. Quem faz ele entrar é a `Cabeca`. */
export function Titulo({ children, cor = cores.tinta }: Props) {
  const pedacos = children.split('*');
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={pedacos.join('')}
      style={styles.linha}>
      {pedacos.flatMap((p, i) =>
        i % 2 === 1
          ? [<Marcada key={i} palavra={p} />]
          : p
              .trim()
              .split(' ')
              .filter(Boolean)
              .map((palavra, j) => (
                <Text key={`${i}-${j}`} style={[texto.tela, { color: cor, maxWidth: '100%' }]}>
                  {palavra}
                </Text>
              )),
      )}
    </View>
  );
}

function Marcada({ palavra }: { palavra: string }) {
  const reduzido = useReducedMotion();
  const largura = useSharedValue(reduzido ? 1 : 0);
  useEffect(() => {
    largura.set(withDelay(reduzido ? 0 : 240, withTiming(1, { duration: reduzido ? 0 : 380, easing: CURVA.anda })));
  }, [largura, reduzido]);
  const fundo = useAnimatedStyle(() => ({ transform: [{ rotate: '-1deg' }, { scaleX: largura.get() }] }));
  return (
    <View style={styles.marcada}>
      <Animated.View style={[styles.fundo, fundo]} />
      <Text style={[texto.tela, { color: cores.tinta }]}>{palavra}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 9, rowGap: 2 },
  marcada: { maxWidth: '100%', paddingHorizontal: 8, marginLeft: -4 },
  fundo: { ...StyleSheet.absoluteFill, backgroundColor: cores.marca, borderRadius: raio.marca, transformOrigin: 'left' },
});
