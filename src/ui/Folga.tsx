import { StyleSheet, Text, useWindowDimensions } from 'react-native';

import { cores } from './tokens';

/** A palavra dentro do espaço de folga. Em tela estreita ela deita, porque não cabe em pé. */
export function Folga() {
  const { width } = useWindowDimensions();
  return (
    <Text maxFontSizeMultiplier={1} style={[styles.letra, width < 345 && styles.deitada]}>
      folga
    </Text>
  );
}

const styles = StyleSheet.create({
  letra: { fontFamily: 'Outfit_500Medium', fontSize: 13, lineHeight: 18, color: cores.apagado },
  deitada: { width: 44, flexShrink: 0, textAlign: 'center', transform: [{ rotate: '-90deg' }] },
});
