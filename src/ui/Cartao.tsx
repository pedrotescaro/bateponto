import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { cores, raio, texto } from './tokens';

/** Bloco de papel. Separa por cor, sem sombra: sombra é só do que dá pra arrastar. */
export function Cartao({ titulo, children, style }: { titulo?: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.cartao, style]}>
      {!!titulo && (
        <Text accessibilityRole="header" style={[texto.cartao, { color: cores.tinta }]}>
          {titulo}
        </Text>
      )}
      {children}
    </View>
  );
}

/** Pílula pequena: matéria, horário, fonte. */
export function Etiqueta({ children, tom = 'marca', fundo = cores[tom], cor = cores.tinta }: { children: string; tom?: 'marca' | 'palha' | 'papel'; /** O tom da matéria. */ fundo?: string; cor?: string }) {
  return (
    <View style={[styles.etiqueta, { backgroundColor: fundo }]}>
      <Text style={[texto.apoio, styles.letra, { color: cor }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cartao: { backgroundColor: cores.papel, borderRadius: raio.cartao, padding: 20, gap: 12 },
  etiqueta: { alignSelf: 'flex-start', borderRadius: raio.pilula, paddingHorizontal: 12, paddingVertical: 4 },
  letra: { color: cores.tinta, fontSize: 13, lineHeight: 18 },
});
