import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnUI } from 'react-native-worklets';

import { TicoParado } from '@/tico/TicoParado';

import { Icone, type NomeDeIcone } from './Icone';
import { CURVA } from './ritmo';
import { cores, raio } from './tokens';
import { vibraLeve } from './vibra';

export const ABAS = ['hoje', 'plano', 'tico', 'provas', 'lembretes'] as const;
export type Aba = (typeof ABAS)[number];

const DADOS: Record<Aba, { nome: string; icone?: NomeDeIcone }> = {
  hoje: { nome: 'Hoje', icone: 'hoje' },
  plano: { nome: 'Plano', icone: 'plano' },
  tico: { nome: 'Poc' },
  provas: { nome: 'Provas', icone: 'provas' },
  lembretes: { nome: 'Lembretes', icone: 'sino' },
};

const BORDA = 8;
const MARCA = 50;
const DURA = 340;

type Marca = { de: SharedValue<number>; para: SharedValue<number>; t: SharedValue<number> };

/** Trocar de aba no meio do caminho parte de onde a marca está. */
function levaMarca(m: Marca, x: number, seco: boolean) {
  'worklet';
  const agora = m.de.get() + (m.para.get() - m.de.get()) * m.t.get();
  m.de.set(seco ? x : agora);
  m.para.set(x);
  m.t.set(seco ? 1 : 0);
  if (!seco) m.t.set(withTiming(1, { duration: DURA, easing: CURVA.anda }));
}

/** Pílula flutuante. A aba ativa é um carimbo: ele se levanta, anda até a próxima e pousa. */
export function Barra({ ativa, aoMudar }: { ativa: Aba; aoMudar: (a: Aba) => void }) {
  const [largura, setLargura] = useState(0);
  const reduzido = useReducedMotion();
  const de = useSharedValue(0);
  const para = useSharedValue(0);
  const t = useSharedValue(1);
  const visivel = useSharedValue(ativa === 'tico' ? 0 : 1);
  const medida = useRef(0);

  useEffect(() => {
    if (!largura) return;
    const coluna = (largura - BORDA * 2) / ABAS.length;
    const x = BORDA + coluna * ABAS.indexOf(ativa) + (coluna - MARCA) / 2;
    // Mudou o tamanho da barra: só reposiciona.
    scheduleOnUI(levaMarca, { de, para, t }, x, reduzido || medida.current !== largura);
    medida.current = largura;
    // Indo pro Tico, a marca entra atrás do botão dele e some.
    visivel.set(withTiming(ativa === 'tico' ? 0 : 1, { duration: 200, easing: Easing.linear }));
  }, [ativa, largura, reduzido, de, para, t, visivel]);

  const marca = useAnimatedStyle(() => {
    const v = t.get();
    const ar = 4 * v * (1 - v);
    const lado = Math.sign(para.get() - de.get());
    return {
      opacity: visivel.get(),
      transform: [
        { translateX: de.get() + (para.get() - de.get()) * v },
        { translateY: -5 * ar },
        { rotate: `${6 * lado * ar}deg` },
        { scaleX: 1 + 0.06 * ar },
        { scaleY: 1 - 0.06 * ar },
      ],
    };
  });

  return (
    <View style={styles.barra} accessibilityRole="tablist" onLayout={(e) => setLargura(e.nativeEvent.layout.width)}>
      {largura > 0 && (
        <Animated.View style={[styles.marca, marca]}>
          <Svg width={MARCA} height={46} viewBox="0 0 50 46">
            <Path d="M25 0C32 0 36 3 36 6.5C36 9.5 32 10.5 30 13H37Q50 13 50 25V34Q50 46 38 46H12Q0 46 0 34V25Q0 13 13 13H20C18 10.5 14 9.5 14 6.5C14 3 18 0 25 0Z" fill={cores.tinta} />
          </Svg>
        </Animated.View>
      )}
      {ABAS.map((a) => (
        <ItemDaBarra
          key={a}
          larguraCurta={largura < 315}
          estreita={largura < 345}
          aba={a}
          ativa={a === ativa}
          onPress={() => {
            if (a !== ativa) vibraLeve();
            aoMudar(a);
          }}
        />
      ))}
    </View>
  );
}

function ItemDaBarra({ larguraCurta, estreita, aba, ativa, onPress }: { larguraCurta: boolean; estreita: boolean; aba: Aba; ativa: boolean; onPress: () => void }) {
  const { nome, icone } = DADOS[aba];
  const aperto = useSharedValue(1);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: aperto.get() }] }));
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: ativa }}
      aria-selected={ativa}
      accessibilityLabel={nome}
      onPress={onPress}
      onPressIn={() => aperto.set(withTiming(0.93, { duration: 110 }))}
      onPressOut={() => aperto.set(withTiming(1, { duration: 180, easing: CURVA.chega }))}
      style={styles.aba}>
      <Animated.View style={[styles.dentro, estilo]}>
        {icone ? (
          <View style={styles.icone}>
            {/* Dois ícones, um em cada cor. A troca é um esmaecer, junto com a chegada da marca. */}
            <Animated.View style={[styles.troca, { opacity: ativa ? 0 : 1 }]}>
              <Icone nome={icone} />
            </Animated.View>
            <Animated.View style={[styles.troca, styles.porCima, { opacity: ativa ? 1 : 0 }]}>
              <Icone nome={icone} cor={cores.papel} />
            </Animated.View>
          </View>
        ) : (
          <Animated.View style={[styles.tico, { backgroundColor: ativa ? cores.tinta : cores.blush, transform: [{ scale: ativa ? 1.08 : 1 }] }]}>
            <TicoParado tamanho={44} />
          </Animated.View>
        )}
        <Animated.Text maxFontSizeMultiplier={1.1} numberOfLines={1} adjustsFontSizeToFit style={[styles.nome, estreita && { fontSize: 11 }, { color: ativa ? cores.tinta : cores.apagado }]}>
          {aba === 'lembretes' && larguraCurta ? 'Avisos' : nome}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  barra: { flexDirection: 'row', backgroundColor: cores.papel, borderRadius: raio.pilula, paddingHorizontal: BORDA, height: 78 },
  marca: { position: 'absolute', left: 0, top: 4, transformOrigin: '50% 100%' },
  aba: { flex: 1 },
  dentro: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 8 },
  icone: { height: 34, width: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 3 },
  troca: { transitionProperty: 'opacity', transitionDuration: 160, transitionDelay: '90ms' },
  porCima: { position: 'absolute' },
  tico: {
    position: 'absolute',
    top: -22,
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: cores.papel,
    transitionProperty: ['backgroundColor', 'transform'],
    transitionDuration: 260,
    transitionTimingFunction: 'ease-out',
  },
  nome: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, lineHeight: 17, transitionProperty: 'color', transitionDuration: 200 },
});
