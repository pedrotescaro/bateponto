import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { CURVA } from './ritmo';
import { cores, espaco, raio, texto } from './tokens';

export type DadosDoRecado = { id: number; texto: string; desfaz?: () => void };

const FICA = 6000;

/** Um bilhete curto em cima da barra, com o desfazer. Some sozinho. */
export function Recado({ recado, aoSumir }: { recado: DadosDoRecado | null; aoSumir: (id: number) => void }) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.lugar}>
      {recado && <Bilhete key={recado.id} recado={recado} aoSumir={aoSumir} />}
    </View>
  );
}

function Bilhete({ recado, aoSumir }: { recado: DadosDoRecado; aoSumir: (id: number) => void }) {
  const reduzido = useReducedMotion();
  const v = useSharedValue(0);
  useEffect(() => {
    v.set(withTiming(1, { duration: 260, easing: CURVA.chega }));
    const some = setTimeout(() => v.set(withTiming(0, { duration: 160 })), FICA - 160);
    const fim = setTimeout(() => aoSumir(recado.id), FICA);
    return () => {
      clearTimeout(some);
      clearTimeout(fim);
    };
  }, [v, recado.id, aoSumir]);
  const estilo = useAnimatedStyle(() => ({ opacity: v.get(), transform: [{ translateY: reduzido ? 0 : 18 * (1 - v.get()) }] }));
  return (
    <Animated.View style={[styles.bilhete, estilo]}>
      <Text style={[texto.apoio, styles.letra]}>{recado.texto}</Text>
      {recado.desfaz && (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            recado.desfaz?.();
            aoSumir(recado.id);
          }}
          style={styles.botao}>
          <Text style={[texto.apoio, styles.desfazer]}>Desfazer</Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  lugar: { pointerEvents: 'box-none' },
  bilhete: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', maxWidth: '100%', minHeight: espaco.toque + 4, borderRadius: raio.campo, backgroundColor: cores.tinta, paddingLeft: 18, paddingRight: 6 },
  letra: { color: cores.papel, flexShrink: 1, paddingVertical: 10, paddingRight: 12 },
  botao: { minHeight: espaco.toque, justifyContent: 'center', paddingHorizontal: 12 },
  desfazer: { color: cores.amarelo, fontFamily: 'Outfit_600SemiBold' },
});
