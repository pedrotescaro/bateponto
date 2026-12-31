import { useRef } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withTiming } from 'react-native-reanimated';

import { DIAS, DIAS_CURTOS, diaDaSemana, diaNaTela, tempo, tempoCurto } from '@/dominio/datas';
import type { Dia, Situacao } from '@/dominio/dia';

import { Marquinha } from './Batido';
import { Folga } from './Folga';
import { Icone } from './Icone';
import { Papel } from './Papel';
import { CURVA } from './ritmo';
import { cores, raio, texto } from './tokens';
import { useBaque } from './useBaque';

/** `futuro` ainda não chegou e `antes` é de antes de a pessoa começar. */
export type DiaNoCartao = Dia & { como: Situacao | 'futuro' | 'antes' };

type Props = {
  dias: readonly DiaNoCartao[];
  hoje: string;
  resumo: string;
  /** Pra tela pequena: o mesmo cartão em menos altura. */
  baixo?: boolean;
  aoTocar: (data: string) => void;
  /** Do topo do cartão até o pé do espaço do dia, em pontos. É a queda da carimbada. */
  aoMedir?: (y: number) => void;
};

const FALA: Record<DiaNoCartao['como'], string> = { batido: 'batido', nao: 'não bateu', folga: 'folga', aberto: 'em aberto', futuro: '', antes: '' };

/** O cartão de ponto: um espaço por dia, e a marca do Tico em cada dia batido. */
export function CartaoDePonto({ dias, hoje, resumo, baixo = false, aoTocar, aoMedir }: Props) {
  const { cartao, tinta } = useBaque(dias.some((d) => d.data === hoje && d.como === 'batido'));
  const { width } = useWindowDimensions();
  /** Largura de um dia, pra marca não invadir o vizinho. */
  const coluna = (Math.min(430, width) - 78) / 7;
  const partes = useRef({ linha: 0, vaga: 0 });
  const mede = (o: Partial<typeof partes.current>) => {
    Object.assign(partes.current, o);
    if (partes.current.linha && partes.current.vaga) aoMedir?.(partes.current.linha + partes.current.vaga);
  };
  return (
    <Animated.View style={[styles.cartao, cartao]}>
      <Papel style={styles.papel}>
        <View style={[styles.topo, baixo && styles.topoBaixo]}>
          <Text accessibilityRole="header" style={[texto.cartao, styles.titulo, baixo && { fontSize: 17 }]}>
            Cartão da semana
          </Text>
          <Text style={[texto.apoio, { color: cores.apagado }]}>{resumo}</Text>
        </View>
        <View style={styles.dias} onLayout={(e) => mede({ linha: e.nativeEvent.layout.y })}>
          {dias.map((d) => {
            const eHoje = d.data === hoje;
            const parado = d.como === 'futuro' || d.como === 'antes';
            const semana = diaDaSemana(d.data);
            const estudou = d.minutos > 0 ? `, ${tempo(d.minutos)} de estudo` : '';
            const meta = d.meta > 0 && d.como !== 'folga' ? `, meta de ${tempo(d.meta)}` : '';
            const fala = d.como === 'futuro' && d.meta === 0 ? ', folga' : FALA[d.como] ? `, ${FALA[d.como]}` : '';
            return (
              <Pressable
                key={d.data}
                accessibilityRole={parado ? undefined : 'button'}
                accessibilityLabel={`${eHoje ? 'Hoje, ' : ''}${DIAS[semana]}, ${diaNaTela(d.data).slice(0, 5)}${fala}${estudou}${meta}`}
                accessibilityHint={parado ? undefined : 'Abre pra corrigir'}
                disabled={parado}
                onPress={() => aoTocar(d.data)}
                style={({ pressed }) => [styles.dia, pressed && styles.apertado]}>
                <View style={[styles.nome, eHoje && styles.nomeHoje]}>
                  <Text maxFontSizeMultiplier={1.15} style={[styles.nomeLetra, eHoje && { color: cores.papel }]}>
                    {DIAS_CURTOS[semana]}
                  </Text>
                </View>
                <View style={[styles.vaga, baixo && { height: 48 }]} onLayout={eHoje ? (e) => mede({ vaga: e.nativeEvent.layout.y + e.nativeEvent.layout.height }) : undefined}>
                  <Vaga d={d} eHoje={eHoje} coluna={coluna} tinta={tinta} />
                </View>
              </Pressable>
            );
          })}
        </View>
      </Papel>
    </Animated.View>
  );
}

function Vaga({ d, eHoje, coluna, tinta }: { d: DiaNoCartao; eHoje: boolean; coluna: number; tinta: ReturnType<typeof useBaque>['tinta'] }) {
  if (d.como === 'batido')
    return (
      <Animated.View style={eHoje && tinta}>
        <Marquinha largura={coluna * (eHoje ? 1.04 : 0.94)} />
      </Animated.View>
    );
  if (d.como === 'nao')
    return (
      <View style={[styles.cheia, { backgroundColor: cores.creme }]}>
        <Icone nome="menos" tamanho={18} cor={cores.apagado} />
      </View>
    );
  const folga = d.meta === 0;
  if (d.como === 'antes' || folga || (d.como === 'aberto' && !eHoje))
    return (
      <View style={[styles.cheia, styles.tracejada, d.como === 'antes' && styles.fraca]}>
        {folga && d.como !== 'antes' && <Folga />}
        {!folga && d.minutos > 0 && <Numero min={d.minutos} />}
      </View>
    );
  return (
    <View style={[styles.cheia, { backgroundColor: cores.palha }, eHoje && styles.vagaHoje]}>
      {eHoje && <Tinteiro quanto={Math.min(1, d.minutos / d.meta)} />}
      <Numero min={d.meta} />
    </View>
  );
}

/** O espaço de hoje vai enchendo de tinta conforme a pessoa estuda. */
function Tinteiro({ quanto }: { quanto: number }) {
  const v = useDerivedValue(() => withTiming(quanto, { duration: 420, easing: CURVA.anda }), [quanto]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scaleY: v.get() }] }));
  return <Animated.View style={[styles.tinteiro, estilo]} />;
}

function Numero({ min }: { min: number }) {
  const [n, unidade] = tempoCurto(min);
  return (
    <>
      <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={styles.numero}>
        {n}
      </Text>
      {!!unidade && (
        <Text maxFontSizeMultiplier={1.15} style={styles.unidade}>
          {unidade}
        </Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  cartao: { transformOrigin: '50% 100%' },
  papel: { paddingHorizontal: 10 },
  topo: { alignItems: 'center', marginBottom: 10, paddingHorizontal: 28 },
  topoBaixo: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 8, marginBottom: 6 },
  titulo: { color: cores.tinta, fontSize: 19, lineHeight: 23, textAlign: 'center' },
  dias: { flexDirection: 'row', gap: 3 },
  dia: { flex: 1, gap: 5 },
  apertado: { transform: [{ scale: 0.96 }] },
  nome: { borderRadius: raio.pilula, paddingVertical: 2, alignItems: 'center' },
  nomeHoje: { backgroundColor: cores.tinta },
  nomeLetra: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, lineHeight: 18, color: cores.tinta },
  vaga: { height: 58, alignItems: 'center', justifyContent: 'center' },
  cheia: { ...StyleSheet.absoluteFill, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  tracejada: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#E9C3CC' },
  fraca: { opacity: 0.45 },
  vagaHoje: { borderWidth: 2, borderColor: cores.tinta },
  tinteiro: { ...StyleSheet.absoluteFill, backgroundColor: cores.mel, transformOrigin: '50% 100%' },
  numero: { fontFamily: 'Fredoka_600SemiBold', fontSize: 17, lineHeight: 20, color: cores.tinta },
  unidade: { fontFamily: 'Outfit_500Medium', fontSize: 13, lineHeight: 15, color: cores.tinta },
});
