import { useState } from 'react';
import { StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';

import { cores, raio, texto } from './tokens';

type Props = Omit<TextInputProps, 'style'> & {
  /** Sempre à vista. O exemplo dentro do campo some quando a pessoa digita. */
  rotulo: string;
  /** Diz o que houve e o que fazer. */
  erro?: string;
  /** Dentro de um cartão branco, o campo fica creme. */
  claro?: boolean;
};

export function Campo({ rotulo, erro, claro = false, onFocus, onBlur, ...resto }: Props) {
  const [foco, setFoco] = useState(false);
  return (
    <View style={styles.tudo}>
      <Text style={[texto.apoio, styles.rotulo]}>{rotulo}</Text>
      <TextInput
        accessibilityLabel={rotulo}
        accessibilityHint={erro}
        aria-invalid={!!erro}
        placeholderTextColor={cores.apagado}
        selectionColor={cores.blush}
        onFocus={(e) => {
          setFoco(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFoco(false);
          onBlur?.(e);
        }}
        {...resto}
        style={[styles.campo, claro && styles.claro, foco && styles.foco, !!erro && styles.comErro]}
      />
      {!!erro && (
        <Text style={[texto.apoio, styles.erro]} accessibilityLiveRegion="polite">
          {erro}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tudo: { gap: 6 },
  rotulo: { color: cores.tinta },
  campo: {
    minHeight: 60,
    borderRadius: raio.campo,
    borderWidth: 2,
    borderColor: cores.papel,
    backgroundColor: cores.papel,
    paddingHorizontal: 18,
    paddingVertical: 12,
    fontFamily: 'Outfit_500Medium',
    fontSize: 20,
    color: cores.tinta,
    outlineStyle: 'none' as never,
  },
  claro: { backgroundColor: cores.creme, borderColor: cores.creme, minHeight: 52, fontSize: 17 },
  foco: { borderColor: cores.tinta },
  comErro: { borderColor: cores.blush },
  erro: { color: cores.tinta },
});
