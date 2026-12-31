import Svg, { G, Path, Rect, Text } from 'react-native-svg';

import { cores, fontes } from './tokens';

/** A marca pequena, pra um dia da semana ou um item feito. Pra leitor de tela, quem fala é a peça em volta. */
export function Marquinha({ largura = 44 }: { largura?: number }) {
  return (
    <Svg width={largura} height={largura * 0.76} viewBox="0 0 58 44" aria-hidden>
      <G transform="rotate(-8 29 22)">
        <Rect x={4} y={6} width={50} height={32} rx={9} fill="none" stroke={cores.blush} strokeWidth={4.5} />
        <Path d="M19 22.5L26 29.5L40 15" stroke={cores.blush} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </G>
    </Svg>
  );
}

/** A marca que o Tico deixa. */
export const Batido = (p: { largura?: number; papel?: string }) => <Carimbo {...p}>BATIDO</Carimbo>;

/** Um carimbo com a palavra que for. `papel` é a cor de trás, usada nas falhas de tinta. */
export function Carimbo({ children, largura = 168, papel = cores.papel, cor = cores.blush, giro = -6 }: { children: string; largura?: number; papel?: string; cor?: string; giro?: number }) {
  return (
    <Svg width={largura} height={largura * 0.44} viewBox="0 0 200 88" accessibilityLabel={children.charAt(0) + children.slice(1).toLowerCase()} accessibilityRole="image">
      <G transform={`rotate(${giro} 100 44)`}>
        <Rect x={10} y={14} width={180} height={60} rx={12} fill="none" stroke={cor} strokeWidth={6} />
        <Rect x={19} y={23} width={162} height={42} rx={6} fill="none" stroke={cor} strokeWidth={2.5} />
        <Text x={100} y={56} textAnchor="middle" fontFamily={fontes.titulo} fontSize={children.length > 6 ? 30 : 33} letterSpacing={2.5} fill={cor}>
          {children}
        </Text>
        <Path
          d="M34 13L48 19M150 72L171 77M186 34L193 46M62 40L69 43M118 52L124 48M96 33L101 36M20 60L12 66M140 36L143 44M80 57L88 55"
          stroke={papel}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </G>
    </Svg>
  );
}
