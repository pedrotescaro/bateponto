import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Icone } from './Icone';
import { CURVA } from './ritmo';
import { cores, espaco, texto } from './tokens';

export type LinhaDaBarra = { nome: string; valor: number; /** O número como se lê. */ rotulo: string; detalhe?: string; onPress?: () => void };

/** Barras deitadas, da maior pra menor, todas saindo da mesma linha. O nome e o número estão sempre escritos. */
export function Barras({ linhas }: { linhas: readonly LinhaDaBarra[] }) {
  const maior = Math.max(...linhas.map((l) => l.valor));
  return (
    <View>
      {linhas.map((l, i) => {
        const dentro = (
          <>
            <View style={styles.cresce}>
              <View style={styles.topo}>
                <Text style={[texto.corpo, styles.nome]}>{l.nome}</Text>
                <Text style={styles.valor}>{l.rotulo}</Text>
              </View>
              <Barra parte={l.valor / maior} ordem={i} />
              {!!l.detalhe && <Text style={[texto.apoio, styles.detalhe]}>{l.detalhe}</Text>}
            </View>
            {l.onPress && <Icone nome="seguinte" tamanho={18} cor={cores.apagado} />}
          </>
        );
        return l.onPress ? (
          <Pressable key={l.nome} accessibilityRole="button" accessibilityLabel={[l.nome, l.rotulo, l.detalhe].filter(Boolean).join(', ')} onPress={l.onPress} style={({ pressed }) => [styles.linha, pressed && styles.apertada]}>
            {dentro}
          </Pressable>
        ) : (
          <View key={l.nome} style={styles.linha}>
            {dentro}
          </View>
        );
      })}
    </View>
  );
}

/** Desliza de trás da linha de base, sem esticar a ponta redonda. */
function Barra({ parte, ordem }: { parte: number; ordem: number }) {
  const reduzido = useReducedMotion();
  const v = useSharedValue(reduzido ? 1 : 0);
  useEffect(() => {
    if (!reduzido) v.set(withDelay(200 + Math.min(ordem, 6) * 45, withTiming(1, { duration: 520, easing: CURVA.chega })));
  }, [v, ordem, reduzido]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ translateX: `${(v.get() - 1) * 101}%` }] }));
  return (
    <View style={styles.trilho}>
      <Animated.View style={[styles.barra, { width: `${Math.max(2, parte * 100)}%` }, estilo]} />
    </View>
  );
}

const styles = StyleSheet.create({
  linha: { minHeight: espaco.toque, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  apertada: { opacity: 0.7 },
  cresce: { flex: 1, gap: 6 },
  topo: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  nome: { flex: 1, color: cores.tinta, fontFamily: 'Outfit_500Medium', lineHeight: 21 },
  valor: { fontFamily: 'Fredoka_600SemiBold', fontSize: 17, lineHeight: 21, color: cores.tinta, fontVariant: ['tabular-nums'] },
  trilho: { height: 12, overflow: 'hidden', borderLeftWidth: 2, borderLeftColor: cores.tinta },
  barra: { height: 12, backgroundColor: cores.blush, borderTopRightRadius: 5, borderBottomRightRadius: 5 },
  detalhe: { color: cores.apagado },
});
