import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { CURVA } from './ritmo';
import { cores, espaco, texto } from './tokens';

type PropsDoTocavel = { children: ReactNode; giro?: number; /** Balança por cima, como coisa pendurada na parede. */ pendurado?: boolean };

/** Todo objeto em cena responde ao toque: balança e volta. É enfeite, então o leitor de tela pula. */
export function Tocavel({ children, giro = 6, pendurado = false }: PropsDoTocavel) {
  const g = useSharedValue(0);
  const reduzido = useReducedMotion();
  const estilo = useAnimatedStyle(() => ({ transform: [{ rotate: `${g.get()}deg` }] }));
  return (
    <Pressable
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      focusable={false}
      hitSlop={8}
      onPress={() => {
        if (!reduzido) g.set(withSequence(withTiming(giro, { duration: 130, easing: CURVA.chega }), withSpring(0, { duration: 700, dampingRatio: 0.32 })));
      }}>
      <Animated.View style={[{ transformOrigin: pendurado ? '50% 0%' : '50% 100%' }, estilo]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Almofada de tinta, aberta. */
export function Almofada({ largura = 118 }: { largura?: number }) {
  return (
    <Svg width={largura} height={largura * 0.52} viewBox="0 0 118 61">
      <Rect x={2} y={24} width={114} height={36} rx={12} fill={cores.vinho} />
      <Path d="M92 24H104Q116 24 116 36V48Q116 60 104 60H78Q94 48 92 24Z" fill={cores.tinta} />
      <Rect x={8} y={12} width={102} height={26} rx={13} fill="#B93A60" />
      <Rect x={8} y={8} width={102} height={24} rx={12} fill={cores.blush} />
      <Path d="M22 17H52" stroke="#F7B7C6" strokeWidth={5} strokeLinecap="round" />
      <Rect x={18} y={46} width={30} height={5} rx={2.5} fill="#A8506F" />
    </Svg>
  );
}

/** Cartão pequeno já carimbado, pra encher a cena. */
export function CartaoMini({ largura = 92, dia, giro = 0 }: { largura?: number; dia: string; giro?: number }) {
  return (
    <View style={{ width: largura, transform: [{ rotate: `${giro}deg` }] }}>
      <Svg width={largura} height={largura * 1.1} viewBox="0 0 92 101">
        <Path d="M0 14Q0 0 14 0H78Q92 0 92 14V95L82.8 101L73.6 95L64.4 101L55.2 95L46 101L36.8 95L27.6 101L18.4 95L9.2 101L0 95Z" fill={cores.papel} />
        <Path d="M78 0Q92 0 92 14V95L82.8 101L76 96.5Q86 50 74 0Z" fill="#FBE9ED" />
        <G transform="rotate(-7 46 58)">
          <Rect x={13} y={42} width={66} height={32} rx={8} fill="none" stroke={cores.blush} strokeWidth={4} />
          <Path d="M36 58L43 65L57 50" stroke={cores.blush} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </G>
      </Svg>
      <Text allowFontScaling={false} style={styles.diaMini}>
        {dia}
      </Text>
    </View>
  );
}

/** Crachá pendurado num prego, que vai sendo preenchido enquanto a pessoa digita. */
export function Cracha({ nome, linha = 'Olá, eu sou', largura = 210 }: { nome: string; linha?: string; largura?: number }) {
  return (
    <View style={[styles.cracha, { width: largura }]}>
      <Svg width={120} height={64} viewBox="0 0 120 64" style={[styles.cordao, { left: largura / 2 - 60 }]}>
        <Path d="M60 8L36 56M60 8L84 56" stroke={cores.blush} strokeWidth={7} strokeLinecap="round" />
        <Circle cx={60} cy={8} r={7} fill={cores.tinta} />
        <Circle cx={57.5} cy={5.5} r={2} fill="#B98494" />
        <Rect x={26} y={50} width={20} height={14} rx={5} fill={cores.vinho} />
        <Rect x={74} y={50} width={20} height={14} rx={5} fill={cores.vinho} />
      </Svg>
      <View style={styles.tarja}>
        <Text style={[texto.apoio, { color: cores.tinta }]}>{linha}</Text>
      </View>
      <View style={styles.nome}>
        {nome ? (
          <Text style={[texto.tela, styles.nomeLetra]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
            {nome}
          </Text>
        ) : (
          <View style={styles.vazio} />
        )}
      </View>
    </View>
  );
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** Folhinha de mesa. `data` em AAAA-MM-DD, ou vazia quando ainda não saiu. */
export function Folhinha({ data }: { data: string }) {
  const [, mes, dia] = data.split('-');
  return (
    <View style={styles.folhinha}>
      <View style={styles.mes}>
        <Text style={[texto.apoio, styles.mesLetra]}>{data ? MESES[+mes - 1] : 'data'}</Text>
      </View>
      <Text style={[texto.tela, styles.diaGrande, !data && { color: cores.apagado }]}>{data ? +dia : '?'}</Text>
      <Svg width={96} height={12} viewBox="0 0 96 12" style={styles.argolas}>
        <Ellipse cx={26} cy={6} rx={4} ry={6} fill={cores.vinho} />
        <Ellipse cx={70} cy={6} rx={4} ry={6} fill={cores.vinho} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  diaMini: { position: 'absolute', top: 11, left: 12, fontFamily: 'Outfit_600SemiBold', fontSize: 13, color: cores.tinta },
  cracha: { borderRadius: 24, backgroundColor: cores.papel, marginTop: 58 },
  cordao: { position: 'absolute', top: -58, zIndex: 1 },
  tarja: { backgroundColor: cores.blush, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 16, paddingBottom: 8, paddingHorizontal: 18 },
  nome: { minHeight: 92, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 12 },
  nomeLetra: { color: cores.tinta },
  vazio: { height: 0, borderBottomWidth: 3, borderStyle: 'dashed', borderColor: '#E9C3CC', marginTop: 24 },
  folhinha: { width: 96, borderRadius: 18, backgroundColor: cores.papel, alignItems: 'center', paddingBottom: 6 },
  mes: { alignSelf: 'stretch', backgroundColor: cores.blush, borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingTop: 10, paddingBottom: 3, alignItems: 'center' },
  mesLetra: { color: cores.tinta, fontFamily: 'Outfit_600SemiBold' },
  diaGrande: { color: cores.tinta, fontSize: 38, lineHeight: 50, minHeight: espaco.toque },
  argolas: { position: 'absolute', top: -5, left: 0 },
});
