import { Pressable, StyleSheet } from 'react-native';

import { Icone, type NomeDeIcone } from './Icone';
import { cores, espaco, raio } from './tokens';

type Props = { icone: NomeDeIcone; /** O que ele faz, pro leitor de tela. */ rotulo: string; onPress: () => void; fundo?: string; cor?: string; desligado?: boolean };

export function BotaoRedondo({ icone, rotulo, onPress, fundo = cores.papel, cor = cores.tinta, desligado = false }: Props) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={rotulo} accessibilityState={{ disabled: desligado }} disabled={desligado} onPress={onPress} style={({ pressed }) => [styles.botao, { backgroundColor: fundo }, desligado && styles.desligado, pressed && styles.apertado]}>
      <Icone nome={icone} cor={cor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  botao: { width: espaco.toque, height: espaco.toque, borderRadius: raio.pilula, alignItems: 'center', justifyContent: 'center', transitionProperty: 'opacity', transitionDuration: 180 },
  desligado: { opacity: 0.45 },
  apertado: { transform: [{ scale: 0.94 }] },
});
