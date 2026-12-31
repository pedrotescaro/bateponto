import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Carta } from '@/dominio/revisao';
import { Carimbo } from '@/ui/Batido';
import { Etiqueta } from '@/ui/Cartao';
import { CURVA } from '@/ui/ritmo';
import { cores, espaco, fontes, raio, texto } from '@/ui/tokens';
import type { Tom } from '@/ui/tons';
import { vibraLeve } from '@/ui/vibra';

/** Quanto cada carta de baixo aparece por baixo da de cima. */
export const DEGRAU = 13;
/** A partir daqui, soltar já vale. É também onde o carimbo fica com a tinta cheia. */
const VALE = 0.35;
const PETELECO = 800;

/** O carimbo ganha tinta com a distância e assenta no papel quando soltar já vale. */
function tinta(quanto: number) {
  'worklet';
  const k = Math.max(0, Math.min(1, quanto));
  return { opacity: k, transform: [{ scale: 1.18 - 0.18 * k }] };
}

type Props = {
  carta: Carta;
  /** O lugar dela na fila de hoje. */
  ordem: number;
  /** Quantas cartas já saíram, com o meio do caminho junto. As de baixo sobem por ele. */
  passo: SharedValue<number>;
  /** Pra que lado ela foi. Vazio enquanto está no baralho. */
  foi?: boolean;
  /** É a de cima. */
  vez: boolean;
  virada: boolean;
  aoVirar: () => void;
  /** Volta falso quando não deu pra contar, e a carta volta pro lugar. */
  aoDecidir: (lembrei: boolean) => boolean;
  largura: number;
  altura: number;
  tom: Tom;
};

export function Ficha({ carta, ordem, passo, foi, vez, virada, aoVirar, aoDecidir, largura, altura, tom }: Props) {
  const reduzido = useReducedMotion();
  const fora = largura + 140;
  const x = useSharedValue(foi === undefined ? 0 : foi ? fora : -fora);
  const some = useSharedValue(foi === undefined ? 1 : 0);
  const giro = useSharedValue(0);
  const pegou = useSharedValue(0);
  const passou = useSharedValue(false);

  // Saiu pelo botão, pelo dedo ou voltou atrás: parte sempre de onde está.
  useEffect(() => {
    if (foi === undefined) {
      x.set(reduzido ? 0 : withSpring(0, { duration: 420, dampingRatio: 0.84 }));
      some.set(withTiming(1, { duration: 120 }));
    } else if (reduzido) some.set(withTiming(0, { duration: 120 }));
    else x.set(withTiming(foi ? fora : -fora, { duration: 300, easing: CURVA.chega }));
  }, [foi, fora, reduzido, x, some]);
  useEffect(() => {
    giro.set(withTiming(virada ? 1 : 0, { duration: reduzido ? 120 : 340, easing: CURVA.anda }));
  }, [virada, reduzido, giro]);

  // Na web, soltar a carta arrastada também conta como toque. Não pode virar ela.
  const arrastando = useRef(false);
  const pega = () => {
    arrastando.current = true;
  };
  const larga = () => {
    setTimeout(() => {
      arrastando.current = false;
    }, 80);
  };
  const toca = () => {
    if (!arrastando.current) aoVirar();
  };

  const decide = (lembrei: boolean) => {
    if (aoDecidir(lembrei)) return;
    x.set(withSpring(0, { duration: 420, dampingRatio: 0.84 }));
    passo.set(withTiming(ordem, { duration: 200 }));
  };
  const gesto = usePanGesture({
    enabled: vez && virada,
    activeOffsetX: [-12, 12],
    failOffsetY: [-16, 16],
    // Pega a carta onde ela estiver, até no meio da volta.
    onActivate: (e) => {
      pegou.set(x.get() - e.translationX);
      passou.set(false);
      scheduleOnRN(pega);
    },
    onUpdate: (e) => {
      const novo = pegou.get() + e.translationX;
      x.set(novo);
      const parte = Math.abs(novo) / (largura * VALE);
      passo.set(ordem + Math.min(1, parte));
      if (parte >= 1 !== passou.get()) {
        passou.set(parte >= 1);
        if (parte >= 1) scheduleOnRN(vibraLeve);
      }
    },
    onDeactivate: (e) => {
      scheduleOnRN(larga);
      const onde = x.get();
      // Um peteleco vale, se for pro lado em que a carta já está.
      const vale = !e.canceled && (Math.abs(e.velocityX) > PETELECO ? e.velocityX * onde > 0 : Math.abs(onde) > largura * VALE);
      if (vale) {
        x.set(withTiming(onde > 0 ? fora : -fora, { duration: 300, easing: CURVA.chega }));
        scheduleOnRN(decide, onde > 0);
        return;
      }
      x.set(withSpring(0, { duration: 420, dampingRatio: 0.8, velocity: e.velocityX }));
      passo.set(withTiming(ordem, { duration: 260, easing: CURVA.chega }));
    },
  });

  const lugar = useAnimatedStyle(() => {
    const e = Math.max(0, Math.min(3, ordem - passo.get()));
    const lado = x.get();
    return {
      opacity: some.get() * interpolate(e, [2, 2.6], [1, 0], 'clamp'),
      transform: [{ translateX: lado }, { translateY: e * DEGRAU }, { rotate: `${Math.max(-12, Math.min(12, (lado / largura) * 18))}deg` }, { scale: 1 - e * 0.05 }],
    };
  });
  // Gira até ficar de lado, troca a face e termina de girar. Assim nenhuma das duas precisa ser espelhada.
  const vira = useAnimatedStyle(() => {
    if (reduzido) return { transform: [] };
    const g = giro.get();
    return { transform: [{ perspective: 1100 }, { translateY: -14 * Math.sin(Math.PI * g) }, { rotateY: `${g < 0.5 ? g * 180 : g * 180 - 180}deg` }] };
  });
  const frente = useAnimatedStyle(() => ({ opacity: reduzido ? 1 - giro.get() : giro.get() < 0.5 ? 1 : 0 }));
  const verso = useAnimatedStyle(() => ({ opacity: reduzido ? giro.get() : giro.get() < 0.5 ? 0 : 1 }));
  // O `x` é lido aqui, e não dentro de `tinta`: o Reanimated só acompanha o que vê no próprio estilo.
  const sim = useAnimatedStyle(() => tinta(x.get() / (largura * VALE)));
  const nao = useAnimatedStyle(() => tinta(-x.get() / (largura * VALE)));

  return (
    <Animated.View
      aria-hidden={!vez}
      importantForAccessibility={vez ? 'auto' : 'no-hide-descendants'}
      style={[styles.carta, { width: largura, height: altura, zIndex: 100 - ordem, pointerEvents: vez ? 'auto' : 'none' }, lugar]}>
      <GestureDetector gesture={gesto}>
        <Animated.View style={[styles.cheia, vira]}>
          <Animated.View aria-hidden={virada} importantForAccessibility={virada ? 'no-hide-descendants' : 'auto'} style={[styles.face, { backgroundColor: tom.fundo, pointerEvents: vez && !virada ? 'auto' : 'none' }, frente]}>
            <Face materia={carta.materia} lado="Pergunta" cor={tom.letra} aoVirar={toca} pilula={{ fundo: cores.papel, cor: cores.tinta }}>
              {carta.frente}
            </Face>
          </Animated.View>
          <Animated.View aria-hidden={!virada} importantForAccessibility={virada ? 'auto' : 'no-hide-descendants'} style={[styles.face, { backgroundColor: cores.papel, pointerEvents: vez && virada ? 'auto' : 'none' }, verso]}>
            <Face materia={carta.materia} lado="Resposta" cor={cores.tinta} aoVirar={toca} pilula={{ fundo: tom.fundo, cor: tom.letra }} pergunta={carta.frente}>
              {carta.verso}
            </Face>
            <Animated.View aria-hidden style={[styles.carimbo, { left: 14 }, sim]}>
              <Carimbo largura={156}>LEMBREI</Carimbo>
            </Animated.View>
            <Animated.View aria-hidden style={[styles.carimbo, { right: 14 }, nao]}>
              <Carimbo largura={156} cor={cores.vinho} giro={6}>
                REVER
              </Carimbo>
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

/** Quanto mais texto, menor a letra. Nunca menor que a do corpo do app. */
const letra = (t: string) =>
  t.length < 70 ? { fontFamily: fontes.titulo, fontSize: 28, lineHeight: 34 } : t.length < 170 ? texto.cartao : { fontFamily: fontes.textoMedio, fontSize: 17, lineHeight: 25 };

function Face({ materia, lado, cor, pilula, pergunta, aoVirar, children }: { materia: string; lado: string; cor: string; pilula: { fundo: string; cor: string }; /** No verso, a pergunta fica em cima, pequena. */ pergunta?: string; aoVirar: () => void; children: string }) {
  return (
    <ScrollView style={styles.cheia} contentContainerStyle={styles.dentro} showsVerticalScrollIndicator={false}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${lado}: ${children}`} accessibilityHint="Vira a carta" onPress={aoVirar} style={styles.miolo}>
        <Etiqueta fundo={pilula.fundo} cor={pilula.cor}>
          {materia}
        </Etiqueta>
        <View style={styles.baixo}>
          {!!pergunta && <Text style={[texto.apoio, { color: cores.apagado }]}>{pergunta}</Text>}
          <Text style={[letra(children), { color: cor }]}>{children}</Text>
        </View>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  carta: { position: 'absolute', top: 0, left: 0, transformOrigin: 'bottom center' },
  cheia: { flex: 1 },
  face: { ...StyleSheet.absoluteFill, borderRadius: raio.cartao, overflow: 'hidden' },
  dentro: { flexGrow: 1 },
  miolo: { flexGrow: 1, padding: 22, gap: espaco.margem, justifyContent: 'space-between' },
  baixo: { gap: 8 },
  carimbo: { position: 'absolute', top: 52, pointerEvents: 'none' },
});
