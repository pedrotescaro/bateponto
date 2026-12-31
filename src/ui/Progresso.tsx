import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withTiming } from 'react-native-reanimated';

import { Icone } from './Icone';
import { cores, espaco, raio, texto } from './tokens';

type Props = { etapa?: string; passo: number; total: number; /** Em fundo vinho. */ escura?: boolean; onVoltar: () => void };

/** Tira de ponto: um espaço por pergunta, preenchido quando ela é respondida. */
export function Progresso({ etapa, passo, total, escura = false, onVoltar }: Props) {
  return (
    <View style={styles.linha}>
      <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={onVoltar} style={styles.voltar}>
        <Icone nome="voltar" tamanho={24} />
      </Pressable>
      <View style={{ flex: 1, gap: 5 }}>
        {etapa && <Text style={[texto.apoio, { color: escura ? cores.claro : cores.tinta }]}>{etapa}</Text>}
        <View
          style={styles.tira}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`Passo ${passo} de ${total}`}
          accessibilityValue={{ min: 0, max: total, now: passo }}>
          {Array.from({ length: total }, (_, i) => (
            <Espaco key={i} cheio={i < passo} escura={escura} />
          ))}
        </View>
      </View>
    </View>
  );
}

function Espaco({ cheio, escura }: { cheio: boolean; escura: boolean }) {
  const v = useDerivedValue(() => withTiming(cheio ? 1 : 0, { duration: 260 }), [cheio]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scaleX: v.get() }] }));
  return (
    <View style={[styles.espaco, escura && styles.espacoEscuro]}>
      <Animated.View style={[styles.cheio, escura && styles.cheioEscuro, estilo]} />
    </View>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  voltar: { width: espaco.toque, height: espaco.toque, borderRadius: raio.pilula, backgroundColor: cores.papel, alignItems: 'center', justifyContent: 'center', paddingRight: 2 },
  tira: { flexDirection: 'row', gap: 5 },
  espaco: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: 'rgba(67,20,42,0.16)' },
  cheio: { ...StyleSheet.absoluteFill, borderRadius: 4, backgroundColor: cores.tinta, transformOrigin: 'left' },
  espacoEscuro: { backgroundColor: 'rgba(255,255,255,0.24)' },
  cheioEscuro: { backgroundColor: cores.amarelo },
});
