import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icone, type NomeDeIcone } from './Icone';
import { CURVA } from './ritmo';
import { cores, espaco, raio, texto } from './tokens';
import { vibraLeve } from './vibra';

type Props = {
  children: string;
  onPress: () => void;
  desligado?: boolean;
  /** `amarelo` em fundo blush, `tinta` em mesa clara. `papel` é a saída alternativa. */
  compacto?: boolean;
  tom?: 'amarelo' | 'tinta' | 'papel';
  icone?: NomeDeIcone;
};

/** Fica bege até a resposta valer e então acende. */
export function Botao({ children, onPress, compacto, desligado = false, tom = 'tinta', icone }: Props) {
  const aperto = useSharedValue(1);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: aperto.get() }] }));
  const fundo = desligado ? cores.bege : cores[tom];
  const letra = desligado ? cores.apagado : tom === 'tinta' ? cores.papel : cores.tinta;
  return (
    <Animated.View style={[styles.fundo, compacto && { flex: 1 }, { backgroundColor: fundo }, estilo]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: desligado }}
        disabled={desligado}
        onPress={onPress}
        onPressIn={() => aperto.set(withTiming(0.97, { duration: 120 }))}
        onPressOut={() => aperto.set(withTiming(1, { duration: 200, easing: CURVA.chega }))}
        style={[styles.botao, compacto && styles.compacto]}>
        <Animated.Text style={[texto.cartao, styles.letra, compacto && { fontSize: 16, lineHeight: 19 }, { color: letra }]}>{children}</Animated.Text>
        {icone && <Icone nome={icone} tamanho={20} cor={letra} />}
      </Pressable>
    </Animated.View>
  );
}

/** Uma resposta rápida, no tamanho do que está escrito nela. */
export function BotaoCurto({ children, onPress, desligado = false }: { children: string; onPress: () => void; desligado?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: desligado }}
      disabled={desligado}
      onPress={() => {
        vibraLeve();
        onPress();
      }}
      style={({ pressed }) => [styles.curto, desligado && { backgroundColor: cores.bege }, pressed && styles.apertado]}>
      <Text style={[styles.letraCurta, desligado && { color: cores.apagado }]}>{children}</Text>
    </Pressable>
  );
}

/** Ação de apoio, sem fundo. */
export function BotaoDeTexto({ children, onPress, papel = 'button', escuro = false }: { children: string; onPress: () => void; papel?: 'button' | 'link'; /** Em fundo vinho. */ escuro?: boolean }) {
  return (
    <View style={styles.linha}>
      <Pressable accessibilityRole={papel} onPress={onPress} style={styles.deTexto}>
        <Text style={[texto.apoio, styles.sublinhado, escuro && { color: cores.claro }]}>{children}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fundo: { borderRadius: raio.pilula, transitionProperty: 'backgroundColor', transitionDuration: 240 },
  botao: {
    minHeight: espaco.toque + 10,
    borderRadius: raio.pilula,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  compacto: { flexGrow: 1, paddingHorizontal: 6, minHeight: 48, paddingVertical: 6, gap: 4 },
  letra: { flexShrink: 1, textAlign: 'center', fontSize: 19, lineHeight: 24, transitionProperty: 'color', transitionDuration: 240 },
  curto: { transitionProperty: 'backgroundColor', transitionDuration: 240, minHeight: espaco.toque, justifyContent: 'center', borderRadius: espaco.toque / 2, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: cores.tinta },
  apertado: { transform: [{ scale: 0.97 }] },
  letraCurta: { fontFamily: 'Fredoka_600SemiBold', fontSize: 17, lineHeight: 22, color: cores.papel, textAlign: 'center' },
  linha: { alignItems: 'center' },
  deTexto: { minHeight: espaco.toque, justifyContent: 'center', paddingHorizontal: 16 },
  sublinhado: { color: cores.tinta, textDecorationLine: 'underline' },
});
