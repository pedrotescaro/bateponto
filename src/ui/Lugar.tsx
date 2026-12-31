import { Pressable, StyleSheet, Text } from 'react-native';

import { Icone } from './Icone';
import { cores, raio, texto } from './tokens';

/** O espaço vazio, do tamanho do que vai entrar ali. Tocar nele põe alguma coisa. */
export function Lugar({ children, onPress }: { children: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.lugar, pressed && styles.apertado]}>
      <Icone nome="mais" tamanho={20} />
      <Text style={[texto.corpo, styles.letra]}>{children}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lugar: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderRadius: raio.campo, borderWidth: 2, borderStyle: 'dashed', borderColor: '#D99AAB', paddingHorizontal: 14, paddingVertical: 10 },
  apertado: { transform: [{ scale: 0.98 }] },
  letra: { color: cores.tinta, fontFamily: 'Outfit_500Medium', flexShrink: 1 },
});
