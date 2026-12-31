import { createContext, type ReactNode, type RefObject, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, type StyleProp, StyleSheet, View, type ViewInstance, type ViewStyle } from 'react-native';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { useSaindo } from '@/ui/Passagem';
import { CURVA } from '@/ui/ritmo';

import { ALTURA, APOIO, CAIXA } from './desenho';
import { FIM_VOO, trilha, voo } from './movimento';
import { Tico, type TicoProps } from './Tico';

/** Onde ficam os pés do Tico, em pontos do palco. */
type Lugar = { x: number; y: number; tamanho: number };
type Contexto = { raiz: RefObject<ViewInstance | null>; versao: number; vai: (l: Lugar) => void };

const PalcoContexto = createContext<Contexto | null>(null);

/** O Tico é desenhado uma vez neste tamanho e depois só muda de escala. */
export const TAMANHO_BASE = 264;
const L = (CAIXA.largura * TAMANHO_BASE) / ALTURA;
const A = (CAIXA.altura * TAMANHO_BASE) / ALTURA;
const PES = ((APOIO.y - CAIXA.y) / CAIXA.altura) * A;
/** Ajuste pequeno, como o teclado abrindo, só desliza. */
const DESLIZE = 240;

/** `arco` é a altura do pulo em pontos. Zero quer dizer que ele só desliza. */
type Viagem = { de: Lugar; para: Lugar; arco: number; lado: number };

function onde({ de, para, arco }: Viagem, ms: number): Lugar {
  'worklet';
  const { k, alto } = arco ? voo(ms) : { k: trilha(ms, [[0, 0], [DESLIZE, 1, 'suave']]), alto: 0 };
  return { x: de.x + (para.x - de.x) * k, y: de.y + (para.y - de.y) * k - arco * alto, tamanho: de.tamanho + (para.tamanho - de.tamanho) * k };
}

function parte(v: { viagem: SharedValue<Viagem>; ms: SharedValue<number>; chega: SharedValue<number> }, para: Lugar, primeira: boolean, seco: boolean) {
  'worklet';
  if (primeira || seco) {
    v.viagem.set({ de: para, para, arco: 0, lado: 0 });
    v.ms.set(FIM_VOO);
    v.chega.set(0);
    v.chega.set(seco ? withTiming(1, { duration: 120 }) : withDelay(80, withTiming(1, { duration: 460, easing: CURVA.chega })));
    return;
  }
  // Se já estava voando, parte de onde está.
  const de = onde(v.viagem.get(), v.ms.get());
  const dx = para.x - de.x;
  const longe = Math.hypot(dx, para.y - de.y);
  const pula = longe > 40;
  const fim = pula ? FIM_VOO : DESLIZE;
  v.viagem.set({ de, para, arco: pula ? Math.min(92, 26 + longe * 0.16) : 0, lado: Math.max(-1, Math.min(1, dx / 110)) });
  v.ms.set(0);
  v.ms.set(withTiming(fim, { duration: fim, easing: Easing.linear }));
}

type Props = Omit<TicoProps, 'tamanho' | 'embalo'> & { children: ReactNode; style?: StyleProp<ViewStyle> };

/** Área onde o Tico anda. Ele é um só: quem muda é o lugar, marcado com `usePouso`. */
export function Palco({ children, style, ...tico }: Props) {
  const raiz = useRef<ViewInstance>(null);
  const [versao, setVersao] = useState(0);
  const ultimo = useRef<Lugar | null>(null);
  const reduzido = useReducedMotion();
  const viagem = useSharedValue<Viagem>({ de: { x: 0, y: 0, tamanho: TAMANHO_BASE }, para: { x: 0, y: 0, tamanho: TAMANHO_BASE }, arco: 0, lado: 0 });
  const ms = useSharedValue(FIM_VOO);
  const chega = useSharedValue(0);

  const vai = useCallback(
    (l: Lugar) => {
      const antes = ultimo.current;
      if (antes && Math.hypot(l.x - antes.x, l.y - antes.y) < 1 && Math.abs(antes.tamanho - l.tamanho) < 1) return;
      ultimo.current = l;
      scheduleOnUI(parte, { viagem, ms, chega }, l, !antes, reduzido);
    },
    [reduzido, viagem, ms, chega],
  );

  const contexto = useMemo(() => ({ raiz, versao, vai }), [versao, vai]);
  const embalo = useDerivedValue(() => {
    const v = viagem.get();
    if (!v.arco) return { cabo: 0, ar: 0 };
    const q = voo(ms.get());
    return { cabo: 10 * q.arrasta * v.lado, ar: Math.min(1, q.alto * 1.6) };
  });
  const estilo = useAnimatedStyle(() => {
    const v = viagem.get();
    const l = onde(v, ms.get());
    const q = v.arco ? voo(ms.get()) : null;
    const e = l.tamanho / TAMANHO_BASE;
    const c = chega.get();
    return {
      opacity: Math.min(1, c * 1.5),
      transform: [
        { translateX: l.x - L / 2 },
        { translateY: l.y - PES + (reduzido ? 0 : 34 * (1 - c)) },
        { rotate: `${q ? 7 * q.inclina * v.lado : 0}deg` },
        { scaleX: e * (1 + (q ? 0.7 * q.amassa : 0)) },
        { scaleY: e * (1 - (q ? q.amassa : 0)) },
      ],
    };
  });

  return (
    <PalcoContexto.Provider value={contexto}>
      <View ref={raiz} collapsable={false} style={style} onLayout={() => setVersao((v) => v + 1)}>
        {children}
        <Animated.View style={[styles.tico, estilo]}>
          <Tico {...tico} embalo={embalo} tamanho={TAMANHO_BASE} />
        </Animated.View>
      </View>
    </PalcoContexto.Provider>
  );
}

/** Lugar de uma peça no palco, sem contar o deslocamento da animação de entrada. */
function mede(peca: ViewInstance, raiz: ViewInstance, pronto: (x: number, y: number, l: number, a: number) => void) {
  if (Platform.OS !== 'web') {
    peca.measureLayout(raiz, pronto, () => {});
    return;
  }
  // Na web o `measureLayout` soma a transformação. Aqui não.
  const alvo = peca as unknown as HTMLElement;
  let x = 0;
  let y = 0;
  for (let el: HTMLElement | null = alvo; el && el !== (raiz as unknown as HTMLElement); el = el.offsetParent as HTMLElement | null) {
    x += el.offsetLeft;
    y += el.offsetTop;
  }
  pronto(x, y, alvo.offsetWidth, alvo.offsetHeight);
}

type Pouso = {
  /** Só um lugar por vez. */
  ativo?: boolean;
  tamanho: number;
  /** Ponto da peça onde ele pisa, de 0 a 1. O padrão é o meio da borda de baixo. */
  x?: number;
  y?: number;
};

/** Marca uma peça como lugar do Tico. Ponha `ref` e `onLayout` nela. */
export function usePouso({ ativo: pedido = true, tamanho, x = 0.5, y = 1 }: Pouso) {
  const palco = useContext(PalcoContexto);
  // Seção que está indo embora não chama mais o Tico.
  const saindo = useSaindo();
  const ativo = pedido && !saindo;
  const ref = useRef<ViewInstance>(null);
  const onLayout = useCallback(() => {
    const raiz = palco?.raiz.current;
    if (!ativo || !palco || !raiz || !ref.current) return;
    mede(ref.current, raiz, (esquerda, topo, largura, altura) => palco.vai({ x: esquerda + largura * x, y: topo + altura * y, tamanho }));
  }, [palco, ativo, tamanho, x, y]);
  useEffect(onLayout, [onLayout]);
  return { ref, onLayout };
}

const styles = StyleSheet.create({
  tico: { position: 'absolute', left: 0, top: 0, width: L, height: A, pointerEvents: 'none', transformOrigin: [L / 2, PES, 0] },
});
