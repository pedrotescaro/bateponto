import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { caminho, CORES, CORPO, POSES } from './desenho';

/** O Tico sem movimento, pra lugar pequeno e fixo como a barra. O que anima é `<Tico />`. */
export function TicoParado({ tamanho = 44 }: { tamanho?: number }) {
  const p = POSES.parado;
  return (
    <Svg width={tamanho} height={(tamanho * 238) / 214} viewBox="13 8 214 238">
      <Path d={CORPO.borracha} fill={CORES.borracha} />
      <Path d={CORPO.borrachaSombra} fill={CORES.borrachaSombra} />
      <Path d={CORPO.haste} fill={CORES.haste} />
      <Path d={CORPO.bloco} fill={CORES.corpo} />
      <Path d={CORPO.blocoSombra} fill={CORES.sombra} />
      <Path d={CORPO.sombraDoCabo} fill={CORES.sombra} />
      <Path d={CORPO.cabo} fill={CORES.corpo} />
      <Path d={CORPO.caboSombra} fill={CORES.sombra} />
      <Path d={CORPO.caboLuz} stroke={CORES.luz} strokeWidth={9} strokeLinecap="round" fill="none" />
      {[p.olhoE, p.olhoD].map((o, i) => (
        <Path key={i} d={caminho(o)} fill={CORES.traco} />
      ))}
      {[p.brilhoE, p.brilhoD].map((b, i) => (
        <Ellipse key={i} cx={b[0]} cy={b[1]} rx={b[2]} ry={b[3]} fill="#FFFFFF" />
      ))}
      <Circle cx={47} cy={177} r={9} fill={CORES.bochecha} opacity={0.8} />
      <Circle cx={193} cy={177} r={9} fill={CORES.bochecha} opacity={0.8} />
      <Path d={caminho(p.boca)} fill={CORES.traco} />
    </Svg>
  );
}
