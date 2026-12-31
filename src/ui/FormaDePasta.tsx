import { type ReactNode, useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const n1 = (v: number) => Math.round(v * 10) / 10;

/** Contorno de uma pasta de arquivo: a orelha sai de cima, e onde ela encontra a pasta a curva vira pra dentro. */
export function contornoDaPasta(l: number, a: number, orelha: { x: number; l: number; a: number }, canto = 20, pe = 0): string {
  const c = 14;
  const topo = orelha.a;
  const de = Math.max(0, orelha.x);
  const ate = Math.min(l, orelha.x + orelha.l);
  // Orelha encostada na borda não tem curva daquele lado.
  const esquerda = de < canto + c ? `M0 ${c}Q0 0 ${c} 0` : `M0 ${topo + canto}Q0 ${topo} ${canto} ${topo}H${n1(de - c)}Q${n1(de)} ${topo} ${n1(de)} ${topo - c}V${c}Q${n1(de)} 0 ${n1(de + c)} 0`;
  const direita = ate > l - canto - c ? `H${n1(l - c)}Q${n1(l)} 0 ${n1(l)} ${c}` : `H${n1(ate - c)}Q${n1(ate)} 0 ${n1(ate)} ${c}V${topo - c}Q${n1(ate)} ${topo} ${n1(ate + c)} ${topo}H${n1(l - canto)}Q${n1(l)} ${topo} ${n1(l)} ${topo + canto}`;
  return `${esquerda}${direita}V${n1(a - pe)}Q${n1(l)} ${n1(a)} ${n1(l - pe)} ${n1(a)}H${pe}Q0 ${n1(a)} 0 ${n1(a - pe)}Z`;
}

/** Altura da orelha fechada. */
export const ORELHA = 30;

type Props = {
  cor: string;
  /** Onde a orelha fica: 0 encosta na esquerda, 1 na direita. */
  lado: number;
  /** O que está escrito na orelha. */
  orelha: ReactNode;
  alturaDaOrelha?: number;
  /** Raio de baixo, quando a pasta está fora da gaveta. */
  pe?: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Pasta de arquivo com a orelha no tamanho do que está escrito nela. */
export function FormaDePasta({ cor, lado, orelha, alturaDaOrelha = ORELHA, pe = 0, children, style }: Props) {
  const [t, setT] = useState({ l: 0, a: 0 });
  const [o, setO] = useState({ l: 0, a: alturaDaOrelha });
  return (
    <View onLayout={({ nativeEvent: { layout } }) => setT({ l: layout.width, a: layout.height })}>
      {t.l > 0 && o.l > 0 && (
        <Svg width={t.l} height={t.a} style={styles.fundo}>
          <Path d={contornoDaPasta(t.l, t.a, { x: (t.l - o.l) * lado, l: o.l, a: o.a }, 20, pe)} fill={cor} />
        </Svg>
      )}
      <View onLayout={({ nativeEvent: { layout } }) => setO({ l: layout.width, a: layout.height })} style={[styles.orelha, { minHeight: alturaDaOrelha, left: `${lado * 100}%`, transform: [{ translateX: `${-lado * 100}%` }] }]}>
        {orelha}
      </View>
      <View style={style}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  fundo: { position: 'absolute', left: 0, top: 0 },
  orelha: { alignSelf: 'flex-start', maxWidth: '70%', justifyContent: 'center', paddingHorizontal: 18 },
});
