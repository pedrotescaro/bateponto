import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { cores } from './tokens';

/**
 * Silhueta de arquivo, prateleira e relógio de parede. É cenário: não responde a toque.
 * Usa transparência, então fica no tom de qualquer fundo, até no meio da troca de cor.
 */
export function Reparticao({ noite = false }: { noite?: boolean }) {
  const cor = noite ? cores.papel : cores.tinta;
  return (
    <View style={[StyleSheet.absoluteFill, styles.camada]} aria-hidden importantForAccessibility="no-hide-descendants">
      <Svg width={450} height={420} viewBox="-30 0 450 420" style={styles.desenho}>
        <G fill={cor} opacity={0.07}>
          <Rect x={-24} y={196} width={124} height={240} rx={14} />
          <Rect x={284} y={186} width={150} height={10} rx={5} />
          <Rect x={296} y={118} width={18} height={68} rx={4} />
          <Rect x={317} y={106} width={22} height={80} rx={4} />
          <Path d="M346 118L364 114L380 182L362 186Z" />
          <Rect x={284} y={318} width={150} height={10} rx={5} />
          <Rect x={300} y={270} width={64} height={48} rx={8} />
          <Rect x={368} y={250} width={24} height={68} rx={4} />
          <Circle cx={62} cy={120} r={38} />
        </G>
        <G fill={cor} opacity={0.08}>
          <Rect x={-12} y={212} width={100} height={52} rx={8} />
          <Rect x={-12} y={274} width={100} height={52} rx={8} />
          <Rect x={-12} y={336} width={100} height={52} rx={8} />
          <Rect x={301} y={128} width={8} height={18} rx={3} />
          <Rect x={323} y={118} width={10} height={22} rx={3} />
          <Rect x={318} y={286} width={28} height={8} rx={4} />
        </G>
        <G fill={cor} opacity={0.1}>
          <Rect x={24} y={232} width={28} height={8} rx={4} />
          <Rect x={24} y={294} width={28} height={8} rx={4} />
          <Rect x={24} y={356} width={28} height={8} rx={4} />
        </G>
        <Path d="M62 98V120L76 130" stroke={cor} opacity={0.12} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  camada: { pointerEvents: 'none', overflow: 'hidden' },
  desenho: { position: 'absolute', bottom: 0, left: '50%', marginLeft: -225 },
});
