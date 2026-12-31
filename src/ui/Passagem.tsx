import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { CURVA, PASSAGEM } from './ritmo';

type Folha = { chave: string; node: ReactNode };
const SaindoContexto = createContext(false);
/** Verdadeiro dentro de uma seção que já está indo embora. */
export const useSaindo = () => useContext(SaindoContexto);

type PropsDaTroca = { /** Mudou a chave, mudou o conteúdo. */ chave: string; children: ReactNode; style?: StyleProp<ViewStyle> };

/**
 * Troca um conteúdo por outro sem buraco: o antigo fica parado onde estava, por baixo, e esmaece.
 * Não usa o `exiting` do Reanimated porque na web a cópia dele sai do lugar e cobre o resto.
 */
export function Troca({ chave, children, style }: PropsDaTroca) {
  const [folhas, setFolhas] = useState<{ atual: Folha; antiga: Folha | null }>({ atual: { chave, node: children }, antiga: null });
  // Guarda o que está na tela, pra ainda ter o que mostrar quando a chave mudar.
  if (folhas.atual.chave !== chave) setFolhas({ atual: { chave, node: children }, antiga: folhas.atual });
  else if (folhas.atual.node !== children) setFolhas({ ...folhas, atual: { chave, node: children } });

  const { antiga } = folhas;
  useEffect(() => {
    if (!antiga) return;
    const limpa = setTimeout(() => setFolhas((f) => ({ ...f, antiga: null })), PASSAGEM.sai + 60);
    return () => clearTimeout(limpa);
  }, [antiga]);

  return (
    <View style={style}>
      {antiga && antiga.chave !== chave && (
        <Camada key={antiga.chave} saindo style={style}>
          {antiga.node}
        </Camada>
      )}
      <Camada key={chave} saindo={false} style={style}>
        {children}
      </Camada>
    </View>
  );
}

function Camada({ saindo, children, style }: { saindo: boolean; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [tamanho, setTamanho] = useState<{ width: number; height: number }>();
  const visivel = useDerivedValue(() => withTiming(saindo ? 0 : 1, { duration: PASSAGEM.sai }), [saindo]);
  const estilo = useAnimatedStyle(() => ({ opacity: visivel.get() }));
  // Dentro de uma seção que está indo embora, tudo está indo embora.
  const deFora = useSaindo();
  return (
    <SaindoContexto.Provider value={saindo || deFora}>
      <Animated.View
        aria-hidden={saindo}
        importantForAccessibility={saindo ? 'no-hide-descendants' : 'auto'}
        onLayout={({ nativeEvent: { layout } }) => {
          if (!saindo) setTamanho({ width: layout.width, height: layout.height });
        }}
        style={[style, saindo && [{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }, tamanho], estilo]}>
        {children}
      </Animated.View>
    </SaindoContexto.Provider>
  );
}

/** 1 quando a pessoa avança, -1 quando volta. Quem entra vem desse lado. */
export type Sentido = 1 | -1;
const SentidoContexto = createContext<Sentido>(1);

/** Troca de seção: a antiga esmaece no lugar e a nova entra com `Entra`, vinda do lado certo. */
export function Passagem({ sentido = 1, ...troca }: PropsDaTroca & { sentido?: Sentido }) {
  return (
    <SentidoContexto.Provider value={sentido}>
      <Troca {...troca} />
    </SentidoContexto.Provider>
  );
}

type PropsDoEntra = { children: ReactNode; /** Cada degrau entra um pouco depois do anterior. */ ordem?: number; /** De onde vem. `baixo` é pra peça que sai de dentro de outra. `cima` é pra que cai no lugar com a tela já parada. */ de?: 'lado' | 'baixo' | 'cima'; /** Folha que toma o lugar de outra igual: entra na hora, pra não aparecer o fundo entre as duas. */ logo?: boolean; /** Já estava na tela com outra cara. Só aparece. */ parado?: boolean; style?: StyleProp<ViewStyle> };

/** Um bloco entrando. Desliza pouco e freia, em vez de aparecer do nada. */
export function Entra({ children, ordem = 0, de: pedido = 'lado', logo = false, parado = false, style }: PropsDoEntra) {
  const sentidoAgora = useContext(SentidoContexto);
  // Só o lado de quando chegou importa.
  const [sentido] = useState(sentidoAgora);
  const [de] = useState(pedido);
  const reduzido = useReducedMotion();
  const t = useSharedValue(parado ? 1 : 0);
  const chegou = useRef(parado);
  useEffect(() => {
    if (chegou.current) return;
    chegou.current = true;
    t.set(reduzido ? withTiming(1, { duration: 120 }) : withDelay(logo ? 0 : 70 + Math.min(ordem, 6) * PASSAGEM.degrau, withTiming(1, { duration: PASSAGEM.entra, easing: CURVA.chega })));
  }, [t, reduzido, ordem, logo]);
  const estilo = useAnimatedStyle(() => ({
    // Peça que cobre o que estava ali fica inteira logo, senão um texto aparece por dentro do outro.
    opacity: Math.min(1, t.get() * (de === 'baixo' ? 3 : 1.4)),
    transform: reduzido ? [] : de === 'baixo' ? [{ translateY: (1 - t.get()) * 44 }] : de === 'cima' ? [{ translateY: (t.get() - 1) * 26 }] : [{ translateX: (1 - t.get()) * 30 * sentido }],
  }));
  return <Animated.View style={[style, estilo]}>{children}</Animated.View>;
}

/** Uma palavra no lugar de outra, com uma `key` pra cada. A antiga sai na hora: duas frases por cima uma da outra não se leem. */
export function Surge({ children, style, viva = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; viva?: boolean }) {
  const reduzido = useReducedMotion();
  const t = useSharedValue(viva ? 0 : 1);
  useEffect(() => {
    t.set(withTiming(1, { duration: 220, easing: CURVA.chega }));
  }, [t]);
  const estilo = useAnimatedStyle(() => ({ opacity: Math.min(1, 0.15 + t.get()), transform: [{ translateY: reduzido ? 0 : (1 - t.get()) * 7 }] }));
  return <Animated.View style={[style, estilo]}>{children}</Animated.View>;
}

/** A cor de agora, a caminho da próxima. Trocar no meio parte de onde está. */
export function useCorQuePassa(cor: string) {
  return useDerivedValue(() => withTiming(cor, { duration: PASSAGEM.cor, easing: CURVA.anda }), [cor]);
}
