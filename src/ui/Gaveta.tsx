import { createContext, type ReactNode, useCallback, useContext, useEffect, useLayoutEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { BotaoRedondo } from './BotaoRedondo';
import { CURVA } from './ritmo';
import { COM_TECLADO, useMargens } from './teclado';
import { cores, espaco, texto } from './tokens';

const PeContexto = createContext<(pe: ReactNode) => void>(() => {});

/** O botão principal de uma gaveta comprida. Fica preso embaixo, à vista, enquanto o resto rola. */
export function PeDaGaveta({ children }: { children: ReactNode }) {
  const poe = useContext(PeContexto);
  useLayoutEffect(() => poe(children), [poe, children]);
  useLayoutEffect(() => () => poe(null), [poe]);
  return null;
}

type Props = { aberta: boolean; titulo: string; aoFechar: () => void; children: ReactNode };

/** Gaveta da mesa: abre de baixo, com uma coisa só pra resolver. Fecha puxando, tocando fora ou no x. */
export function Gaveta({ aberta, titulo, aoFechar, children }: Props) {
  const { bottom } = useMargens();
  const reduzido = useReducedMotion();
  const [montada, setMontada] = useState(aberta);
  // Enquanto fecha, continua mostrando o que tinha.
  const [dentro, setDentro] = useState({ titulo, children });
  if (aberta && !montada) setMontada(true);
  if (aberta && (dentro.children !== children || dentro.titulo !== titulo)) setDentro({ titulo, children });

  const [pe, setPe] = useState<ReactNode>(null);

  /** De 0, aberta, a 1, fechada. */
  const v = useSharedValue(1);
  const altura = useSharedValue(480);
  const some = useCallback(() => setMontada(false), []);
  useEffect(() => {
    if (aberta) v.set(reduzido ? withTiming(0, { duration: 120 }) : withSpring(0, { duration: 340, dampingRatio: 0.92 }));
    else
      v.set(
        withTiming(1, { duration: reduzido ? 120 : 220, easing: CURVA.chega }, (fim) => {
          if (fim) scheduleOnRN(some);
        }),
      );
  }, [aberta, reduzido, v, some]);

  const puxa = usePanGesture({
    onUpdate: (e) => {
      // Pra cima ela resiste, porque já está toda aberta.
      v.set((e.translationY > 0 ? e.translationY : e.translationY * 0.12) / altura.get());
    },
    onDeactivate: (e) => {
      if (v.get() > 0.3 || e.velocityY > 700) scheduleOnRN(aoFechar);
      else v.set(withSpring(0, { duration: 320, dampingRatio: 0.85, velocity: e.velocityY / altura.get() }));
    },
  });

  const painel = useAnimatedStyle(() => ({ opacity: reduzido ? 1 - v.get() : 1, transform: [{ translateY: reduzido ? 0 : v.get() * (altura.get() + 40) }] }));
  const fundo = useAnimatedStyle(() => ({ opacity: 0.5 * Math.max(0, 1 - v.get()) }));

  return (
    <Modal visible={montada} transparent statusBarTranslucent navigationBarTranslucent onRequestClose={aoFechar} animationType="none">
      <GestureHandlerRootView style={styles.tela}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: cores.noite }, fundo]} />
        <Pressable aria-hidden focusable={false} importantForAccessibility="no-hide-descendants" onPress={aoFechar} style={StyleSheet.absoluteFill} />
        <KeyboardAvoidingView behavior={COM_TECLADO} style={styles.baixo}>
          <Animated.View onLayout={(e) => altura.set(e.nativeEvent.layout.height)} style={[styles.painel, { pointerEvents: aberta ? 'auto' : 'none' }, painel]}>
            <GestureDetector gesture={puxa}>
              <View style={styles.topo}>
                <View style={styles.puxador} />
                <View style={styles.linha}>
                  <Text accessibilityRole="header" style={[texto.cartao, styles.titulo]}>
                    {dentro.titulo}
                  </Text>
                  <BotaoRedondo icone="fechar" rotulo="Fechar" onPress={aoFechar} />
                </View>
              </View>
            </GestureDetector>
            <ScrollView keyboardShouldPersistTaps="handled" style={styles.rolagem} contentContainerStyle={[styles.dentro, { paddingBottom: pe ? 20 : 20 + bottom }]}>
              <PeContexto.Provider value={setPe}>{dentro.children}</PeContexto.Provider>
            </ScrollView>
            {!!pe && <View style={[styles.pe, { paddingBottom: 16 + bottom }]}>{pe}</View>}
            {/* A mola passa um pouco do ponto: isto evita ver o fundo embaixo. */}
            <View style={styles.sobra} />
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  baixo: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', pointerEvents: 'box-none' },
  painel: { width: '100%', maxWidth: 470, maxHeight: '92%', backgroundColor: cores.creme, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  topo: { paddingTop: 10, paddingHorizontal: espaco.margem, paddingBottom: 12, gap: 8 },
  puxador: { alignSelf: 'center', width: 52, height: 6, borderRadius: 3, backgroundColor: '#CDBFA9' },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titulo: { flex: 1, color: cores.tinta },
  rolagem: { flexShrink: 1 },
  dentro: { paddingHorizontal: espaco.margem, gap: 14 },
  pe: { paddingHorizontal: espaco.margem, paddingTop: 12, borderTopWidth: 2, borderTopColor: cores.bege },
  sobra: { position: 'absolute', left: 0, right: 0, bottom: -60, height: 60, backgroundColor: cores.creme },
});
