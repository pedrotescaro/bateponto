import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icone } from './Icone';
import { cores, espaco, raio, texto } from './tokens';
import { vibraLeve } from './vibra';

type Props = { rotulo: string; valor: string; menos: string; mais: string; aoMudar: (sentido: -1 | 1) => void; noFim?: boolean; noComeco?: boolean };

/** Número grande com menos e mais do lado. */
export function Passador({ rotulo, valor, menos, mais, aoMudar, noFim = false, noComeco = false }: Props) {
  const botao = (sentido: -1 | 1, nome: string, parado: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={nome}
      accessibilityState={{ disabled: parado }}
      disabled={parado}
      onPress={() => {
        vibraLeve();
        aoMudar(sentido);
      }}
      style={({ pressed }) => [styles.botao, parado && styles.parado, pressed && styles.apertado]}>
      <Icone nome={sentido < 0 ? 'menos' : 'mais'} cor={parado ? cores.apagado : cores.tinta} />
    </Pressable>
  );
  return (
    <View style={styles.linha}>
      <View style={styles.textos}>
        <Text style={[texto.apoio, { color: cores.apagado }]}>{rotulo}</Text>
        <Text style={[texto.tela, styles.valor]} accessibilityLiveRegion="polite">
          {valor}
        </Text>
      </View>
      {botao(-1, menos, noComeco)}
      {botao(1, mais, noFim)}
    </View>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  textos: { flex: 1 },
  valor: { color: cores.tinta, fontSize: 30, lineHeight: 36, fontVariant: ['tabular-nums'] },
  botao: { width: espaco.toque + 4, height: espaco.toque + 4, borderRadius: raio.pilula, backgroundColor: cores.palha, alignItems: 'center', justifyContent: 'center' },
  parado: { backgroundColor: cores.bege },
  apertado: { transform: [{ scale: 0.95 }] },
});
