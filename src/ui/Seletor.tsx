import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { interpolateColor, type SharedValue, useAnimatedStyle, useDerivedValue, useReducedMotion, withTiming } from 'react-native-reanimated';

import { CURVA } from './ritmo';
import { cores, espaco, raio } from './tokens';
import { vibraLeve } from './vibra';

const BORDA = 5;

type Props<T extends string> = { opcoes: readonly { valor: T; nome: string }[]; escolhida: T; aoMudar: (v: T) => void; rotulo: string };

/** Duas ou três visões da mesma coisa. A marca escura desliza até a escolhida. */
export function Seletor<T extends string>({ opcoes, escolhida, aoMudar, rotulo }: Props<T>) {
  const [largura, setLargura] = useState(0);
  const reduzido = useReducedMotion();
  const i = opcoes.findIndex((o) => o.valor === escolhida);
  const coluna = (largura - BORDA * 2) / opcoes.length;
  const lugar = useDerivedValue(() => (reduzido ? i : withTiming(i, { duration: 300, easing: CURVA.anda })), [i, reduzido]);
  const marca = useAnimatedStyle(() => ({ transform: [{ translateX: lugar.get() * coluna }] }), [coluna]);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={rotulo} onLayout={(e) => setLargura(e.nativeEvent.layout.width)} style={styles.tudo}>
      {largura > 0 && <Animated.View style={[styles.marca, { width: coluna }, marca]} />}
      {opcoes.map((o, n) => (
        <Pressable
          key={o.valor}
          accessibilityRole="radio"
          accessibilityState={{ checked: o.valor === escolhida }}
          aria-checked={o.valor === escolhida}
          onPress={() => {
            if (o.valor === escolhida) return;
            vibraLeve();
            aoMudar(o.valor);
          }}
          style={styles.opcao}>
          <Nome lugar={lugar} n={n}>
            {o.nome}
          </Nome>
        </Pressable>
      ))}
    </View>
  );
}

/** Só clareia quando a marca chega embaixo dele. */
function Nome({ children, lugar, n }: { children: string; lugar: SharedValue<number>; n: number }) {
  const estilo = useAnimatedStyle(() => ({ color: interpolateColor(Math.abs(lugar.get() - n), [0.25, 0.6], [cores.papel, cores.tinta]) }), [n]);
  return (
    <Animated.Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={[styles.nome, estilo]}>
      {children}
    </Animated.Text>
  );
}

/** A mesma ideia, solta: pílulas que quebram a linha. */
export function Pilula({ nome, escolhida, fundo = cores.papel, cor = cores.tinta, onPress, papel = 'radio' }: { nome: string; escolhida: boolean; fundo?: string; cor?: string; onPress: () => void; papel?: 'radio' | 'button' }) {
  return (
    <Pressable
      accessibilityRole={papel}
      accessibilityState={papel === 'radio' ? { checked: escolhida } : undefined}
      aria-checked={papel === 'radio' ? escolhida : undefined}
      onPress={() => {
        vibraLeve();
        onPress();
      }}
      style={({ pressed }) => [styles.pilula, { backgroundColor: escolhida ? cores.tinta : fundo }, pressed && styles.apertada]}>
      <Text style={[styles.nome, { color: escolhida ? cores.papel : cor }]}>{nome}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tudo: { flexDirection: 'row', height: espaco.toque + 2, borderRadius: raio.pilula, backgroundColor: cores.papel, padding: BORDA },
  marca: { position: 'absolute', left: BORDA, top: BORDA, bottom: BORDA, borderRadius: raio.pilula, backgroundColor: cores.tinta },
  opcao: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  nome: { fontFamily: 'Outfit_600SemiBold', fontSize: 15, lineHeight: 20 },
  pilula: { minHeight: 44, justifyContent: 'center', borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, maxWidth: '100%' },
  apertada: { transform: [{ scale: 0.97 }] },
});
