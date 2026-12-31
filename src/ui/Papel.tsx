import { type ReactNode, useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { cores } from './tokens';

/** Contorno do cartão: canto redondo em cima e picote embaixo, no tamanho que o conteúdo pedir. */
export function contornoDoPapel(l: number, a: number, canto = 24, dente = 8): string {
  const n = Math.max(1, Math.round(l / 20));
  const passo = l / n;
  const base = a - dente;
  const r = (v: number) => Math.round(v * 10) / 10;
  let d = `M0 ${canto}Q0 0 ${canto} 0H${r(l - canto)}Q${r(l)} 0 ${r(l)} ${canto}V${r(base)}`;
  for (let i = n; i > 0; i--) d += `L${r((i - 0.5) * passo)} ${r(a)}L${r((i - 1) * passo)} ${r(base)}`;
  return d + 'Z';
}

/** Furo de verdade: o que estiver atrás do papel aparece. */
const furo = (x: number) => `M${x - 8} 26a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z`;

type Props = { children: ReactNode; style?: StyleProp<ViewStyle> };

/** O papel do cartão de ponto. Cresce com a letra do sistema. */
export function Papel({ children, style }: Props) {
  const [t, setT] = useState({ l: 0, a: 0 });
  return (
    <View style={[styles.papel, style]} onLayout={({ nativeEvent: { layout } }) => setT({ l: layout.width, a: layout.height })}>
      {t.l > 0 && (
        <Svg width={t.l} height={t.a} style={styles.fundo}>
          <Path d={contornoDoPapel(t.l, t.a) + furo(26) + furo(t.l - 26)} fill={cores.papel} fillRule="evenodd" />
        </Svg>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  papel: { paddingTop: 16, paddingBottom: 26, paddingHorizontal: 14 },
  fundo: { position: 'absolute', left: 0, top: 0 },
});
