import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeOut,
  type SharedValue,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { CURVA, MACIA, MOLE } from '@/ui/ritmo';

import { ALTURA, ANDA, CAIXA, caminho, caminhoLingua, CHAO, CORES, CORPO, type Estado, type Extra, EXTRAS, type Pose, POSES, type Traco } from './desenho';
import { carimbada, FIM_CARIMBADA, FIM_PULO, IMPACTO, LIVRE, NEUTRO, pulo } from './movimento';

const PathVivo = Animated.createAnimatedComponent(Path);
const EllipseViva = Animated.createAnimatedComponent(Ellipse);
const CircleVivo = Animated.createAnimatedComponent(Circle);

const ROSTO = { duration: 220, easing: CURVA.anda };
const VIEWBOX = `${CAIXA.x} ${CAIXA.y} ${CAIXA.largura} ${CAIXA.altura}`;
const VOLTA = Math.PI * 2;
/** Distância do meio até onde a borracha apoia quando ele tomba. */
const QUINA = 76;

/** O que o palco conta enquanto ele voa: pra onde o cabo ficou, em graus, e quanto ele está no ar. */
export type Embalo = { cabo: number; ar: number };

export type TicoProps = {
  estado?: Estado;
  /** Altura em pontos, da ponta do cabo até a borracha. */
  tamanho?: number;
  /** Pra onde os olhos vão, de -1 a 1. Vence o olhar do estado enquanto não for nulo. */
  olhar?: SharedValue<{ x: number; y: number } | null>;
  /** Quantos pontos abaixo do lugar dele a carimbada acerta. */
  queda?: number;
  /** De 0 a 1: o quanto a pessoa está apertando o Tico contra o papel. */
  pressao?: SharedValue<number>;
  embalo?: SharedValue<Embalo>;
  /** Cor do "zz", que precisa contrastar com o fundo. */
  corDoTexto?: string;
  aoBater?: () => void;
  aoTerminar?: () => void;
};

const NENHUM = 0;
const CARIMBADA = 1;
const PULO = 2;

function quadro(clipe: number, ms: number, queda: number) {
  'worklet';
  return clipe === CARIMBADA ? carimbada(ms, queda) : clipe === PULO ? pulo(ms) : NEUTRO;
}

type Partes = {
  tudo: SharedValue<number[]>;
  cabo: SharedValue<number[]>;
  clipe: SharedValue<number>;
  ms: SharedValue<number>;
  alvo: SharedValue<number>;
};

/** Troca de estado sem salto: soma o que o clipe estava fazendo à pose e segue dali. */
function entraNaPose(v: Partes, tudo: number[], cabo: number[], clipe: number, queda: number, seco: boolean) {
  'worklet';
  const q = quadro(v.clipe.get(), v.ms.get(), v.alvo.get());
  const [y, giro, ex, ey] = v.tudo.get();
  const [cy, cg, cx, ce] = v.cabo.get();
  v.clipe.set(clipe);
  v.alvo.set(queda);
  v.ms.set(0);
  if (seco) {
    v.tudo.set(tudo);
    v.cabo.set(cabo);
    return;
  }
  v.tudo.set([y + q.y, giro + q.giro, ex * (1 + 0.7 * q.amassa), ey * (1 - q.amassa)]);
  v.cabo.set([cy + q.cabo, cg + q.caboGiro, cx, ce]);
  v.tudo.set(withSpring(tudo, MACIA));
  v.cabo.set(withSpring(cabo, MOLE));
  if (clipe !== NENHUM) {
    const fim = clipe === CARIMBADA ? FIM_CARIMBADA : FIM_PULO;
    v.ms.set(withTiming(fim, { duration: fim, easing: Easing.linear }));
  }
}

/** Relógio que só anda pra frente. Mudar o período não dá salto, porque continua de onde está. */
function giraRelogio(ciclo: SharedValue<number>, periodo: number) {
  'worklet';
  const agora = ciclo.get();
  const inteiro = Math.floor(agora) + 1;
  const linear = (ms: number) => ({ duration: ms, easing: Easing.linear });
  ciclo.set(withSequence(withTiming(inteiro, linear((inteiro - agora) * periodo)), withRepeat(withTiming(inteiro + 1, linear(periodo)), -1)));
}

const FOLEGO: Partial<Record<Estado, number>> = { foco: 0.35, carimbando: 0, dormindo: 1.8 };

/** O Tico não decide o próprio estado: quem usa diz qual é. Pra leitor de tela ele é decorativo. */
export function Tico({
  estado = 'parado',
  tamanho = 200,
  olhar,
  queda = 0,
  pressao,
  embalo,
  corDoTexto = CORES.traco,
  aoBater,
  aoTerminar,
}: TicoProps) {
  const esc = tamanho / ALTURA;
  // Toda camada recebe este tamanho: o ponto de apoio é uma porcentagem dele.
  const caixa = { width: CAIXA.largura * esc, height: CAIXA.altura * esc };
  const pose = POSES[estado];
  const reduzido = useReducedMotion();

  const tudo = useSharedValue([...POSES.parado.tudo]);
  const cabo = useSharedValue([...POSES.parado.cabo]);
  const clipe = useSharedValue(NENHUM);
  const ms = useSharedValue(0);
  const alvo = useSharedValue(0);
  const rosto = useSharedValue([...POSES.parado.rosto]);
  const olhoE = useSharedValue([...pose.olhoE]);
  const olhoD = useSharedValue([...pose.olhoD]);
  const brilhoE = useSharedValue([...pose.brilhoE]);
  const brilhoD = useSharedValue([...pose.brilhoD]);
  const boca = useSharedValue([...pose.boca]);
  const lingua = useSharedValue([...pose.lingua]);
  const centro = useSharedValue(pose.centroOlhos);
  const pisca = useSharedValue(1);
  const ciclo = useSharedValue(0);
  const folego = useSharedValue(0);
  const balanco = useSharedValue(0);

  // Rosto: muda sempre, até com movimento reduzido. Uma piscada no meio esconde a troca do olho.
  const primeira = useRef(true);
  useEffect(() => {
    const p = POSES[estado];
    const batendo = estado === 'carimbando' && !reduzido;
    // Na carimbada ele mira primeiro e só aperta os olhos chegando no papel.
    const vai = <T extends number | number[]>(v: SharedValue<T>, qual: (p: Pose) => T) =>
      v.set(batendo ? (withSequence(withTiming(qual(POSES.foco), ROSTO), withDelay(IMPACTO - ROSTO.duration - 110, withTiming(qual(p), { duration: 110 }))) as T) : (withTiming(qual(p), ROSTO) as T));
    vai(olhoE, (q) => q.olhoE);
    vai(olhoD, (q) => q.olhoD);
    vai(brilhoE, (q) => q.brilhoE);
    vai(brilhoD, (q) => q.brilhoD);
    vai(boca, (q) => q.boca);
    vai(lingua, (q) => q.lingua);
    vai(centro, (q) => q.centroOlhos);
    rosto.set(p.rosto);
    if (!reduzido && !batendo && !primeira.current) pisca.set(withSequence(withTiming(0.12, { duration: 90 }), withTiming(1, { duration: 190, easing: CURVA.chega })));
    primeira.current = false;
  }, [estado, reduzido, rosto, olhoE, olhoD, brilhoE, brilhoD, boca, lingua, centro, pisca]);

  // Corpo e cabo.
  useEffect(() => {
    const p = POSES[estado];
    const clipeNovo = reduzido ? NENHUM : estado === 'carimbando' ? CARIMBADA : estado === 'feliz' ? PULO : NENHUM;
    const base = estado === 'carimbando' ? POSES.parado : p;
    // O desenho parado do `feliz` é no ar. Aqui quem sobe e desce é o pulo.
    const corpo = clipeNovo || reduzido ? [0, base.tudo[1], 1, 1] : base.tudo;
    scheduleOnUI(entraNaPose, { tudo, cabo, clipe, ms, alvo }, [...corpo], [...base.cabo], clipeNovo, queda / esc, reduzido);
    folego.set(withSpring(FOLEGO[estado] ?? 1, MACIA));
    balanco.set(withSpring(estado === 'pensando' ? 1 : 0, MACIA));
  }, [estado, reduzido, queda, esc, tudo, cabo, clipe, ms, alvo, folego, balanco]);

  // Avisos da carimbada. Saem no quadro em que a borracha encosta, não num relógio à parte.
  const avisos = useRef({ aoBater, aoTerminar });
  useEffect(() => {
    avisos.current = { aoBater, aoTerminar };
  });
  const bateu = useCallback(() => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    avisos.current.aoBater?.();
  }, []);
  const terminou = useCallback(() => avisos.current.aoTerminar?.(), []);
  useAnimatedReaction(
    () => (clipe.get() === CARIMBADA ? ms.get() : -1),
    (agora, antes) => {
      if (antes === null || antes < 0) return;
      if (agora >= IMPACTO && antes < IMPACTO) scheduleOnRN(bateu);
      if (agora >= LIVRE && antes < LIVRE) scheduleOnRN(terminou);
    },
  );
  useEffect(() => {
    if (estado !== 'carimbando' || !reduzido) return;
    const bater = setTimeout(bateu, 0);
    const fim = setTimeout(terminou, 200);
    return () => {
      clearTimeout(bater);
      clearTimeout(fim);
    };
  }, [estado, reduzido, bateu, terminou]);

  // Respiração. Um relógio só, que nunca recomeça do zero. Para com movimento reduzido e com o app no fundo.
  const periodo = estado === 'dormindo' ? 5000 : 3600;
  useEffect(() => {
    if (reduzido) return;
    scheduleOnUI(giraRelogio, ciclo, periodo);
    const ouvinte = AppState.addEventListener('change', (s) => (s === 'active' ? scheduleOnUI(giraRelogio, ciclo, periodo) : cancelAnimation(ciclo)));
    return () => {
      ouvinte.remove();
      cancelAnimation(ciclo);
    };
  }, [periodo, reduzido, ciclo]);

  const podePiscar = pose.pisca && !reduzido;
  useEffect(() => {
    if (!podePiscar) return;
    let relogio: ReturnType<typeof setTimeout>;
    const espera = () => {
      relogio = setTimeout(
        () => {
          pisca.set(withSequence(withTiming(0.08, { duration: 80 }), withTiming(1, { duration: 170, easing: CURVA.chega })));
          espera();
        },
        3000 + Math.random() * 3000,
      );
    };
    espera();
    return () => clearTimeout(relogio);
  }, [podePiscar, pisca]);

  // Os olhos perseguem o alvo com mola. Sem isso eles saltam quando o dedo sai da tela.
  const mira = useDerivedValue(() => {
    const a = olhar?.get();
    const [x, y] = rosto.get();
    return withSpring(a ? [a.x * ANDA.x, a.y * ANDA.y] : [x, y], MACIA);
  });

  const agora = useDerivedValue(() => quadro(clipe.get(), ms.get(), alvo.get()));

  const estiloTudo = useAnimatedStyle(() => {
    const q = agora.get();
    const [y, g, ex, ey] = tudo.get();
    const r = Math.sin(VOLTA * ciclo.get()) * folego.get();
    const p = pressao ? pressao.get() : 0;
    const giro = g + q.giro;
    // Tomba apoiado na quina da borracha, sem entrar no chão.
    const ergue = QUINA * Math.abs(Math.sin((giro * Math.PI) / 180));
    return {
      transform: [
        { translateY: (y + q.y - ergue) * esc },
        { rotate: `${giro}deg` },
        { scaleX: ex * (1 + 0.7 * q.amassa) * (1 - 0.007 * r) * (1 + 0.07 * p) },
        { scaleY: ey * (1 - q.amassa) * (1 + 0.011 * r) * (1 - 0.11 * p) },
      ],
    };
  });
  const estiloCabo = useAnimatedStyle(() => {
    const q = agora.get();
    const [y, giro, ex, ey] = cabo.get();
    const c = ciclo.get();
    // Atrasado em relação ao corpo.
    const r = Math.sin(VOLTA * c - 0.9) * folego.get();
    const p = pressao ? pressao.get() : 0;
    return {
      transform: [
        { translateY: (y + q.cabo - 1.3 * r + 18 * p) * esc },
        { rotate: `${giro + q.caboGiro + (embalo ? embalo.get().cabo : 0) + 0.2 * mira.get()[0] + 5 * balanco.get() * Math.sin(VOLTA * 3 * c)}deg` },
        { scaleX: ex },
        { scaleY: ey },
      ],
    };
  });
  const estiloRosto = useAnimatedStyle(() => {
    const [x, y] = mira.get();
    return { transform: [{ translateX: x * esc }, { translateY: y * esc }] };
  });
  const estiloChao = useAnimatedStyle(() => {
    const q = agora.get();
    const [y, , ex] = tudo.get();
    const perto = q.chao * (1 - 0.6 * Math.min(1, Math.abs(y) / 96)) * (1 - (embalo ? embalo.get().ar : 0));
    return { opacity: perto, transform: [{ translateY: q.chaoY * esc }, { scaleX: ex * (0.72 + 0.28 * perto) }] };
  });

  return (
    <View style={caixa} pointerEvents="none" accessibilityElementsHidden aria-hidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.camada, caixa, styles.apoio, estiloChao]}>
        <Svg {...caixa} viewBox={VIEWBOX}>
          <Ellipse cx={120} cy={CHAO.cy} rx={CHAO.rx} ry={CHAO.ry} fill={CORES.traco} opacity={CHAO.opacidade} />
        </Svg>
      </Animated.View>

      <Animated.View style={[styles.camada, caixa, styles.apoio, estiloTudo]}>
        <Svg {...caixa} viewBox={VIEWBOX} style={styles.camada}>
          <Path d={CORPO.borracha} fill={CORES.borracha} />
          <Path d={CORPO.borrachaSombra} fill={CORES.borrachaSombra} />
        </Svg>
        <Animated.View style={[styles.camada, caixa, styles.apoioCabo, estiloCabo]}>
          <Svg {...caixa} viewBox={VIEWBOX}>
            <Path d={CORPO.haste} fill={CORES.haste} />
          </Svg>
        </Animated.View>
        <Svg {...caixa} viewBox={VIEWBOX} style={styles.camada}>
          <Path d={CORPO.bloco} fill={CORES.corpo} />
          <Path d={CORPO.blocoSombra} fill={CORES.sombra} />
          <Path d={CORPO.blocoLuz} stroke={CORES.luz} strokeWidth={8} strokeLinecap="round" fill="none" />
          <Path d={CORPO.sombraDoCabo} fill={CORES.sombra} />
        </Svg>
        <Animated.View style={[styles.camada, caixa, styles.apoioCabo, estiloCabo]}>
          <Svg {...caixa} viewBox={VIEWBOX}>
            <Path d={CORPO.cabo} fill={CORES.corpo} />
            <Path d={CORPO.caboSombra} fill={CORES.sombra} />
            <Path d={CORPO.caboLuz} stroke={CORES.luz} strokeWidth={9} strokeLinecap="round" fill="none" />
          </Svg>
        </Animated.View>
        <Animated.View style={[styles.camada, caixa, estiloRosto]}>
          <Svg {...caixa} viewBox={VIEWBOX}>
            <Ellipse cx={47} cy={177} rx={12} ry={7} fill={CORES.bochecha} opacity={0.8} />
            <Ellipse cx={193} cy={177} rx={12} ry={7} fill={CORES.bochecha} opacity={0.8} />
            <Olho forma={olhoE} brilho={brilhoE} centro={centro} pisca={pisca} />
            <Olho forma={olhoD} brilho={brilhoD} centro={centro} pisca={pisca} />
            <Boca forma={boca} lingua={lingua} />
          </Svg>
        </Animated.View>
      </Animated.View>

      {pose.extra && !(pose.extra === 'impacto' && reduzido) && (
        <Animated.View key={pose.extra} exiting={FadeOut.duration(120)} style={[styles.camada, caixa]}>
          {EXTRAS[pose.extra].map((t, i) => (
            <TracoVivo key={t.d} tipo={pose.extra!} traco={t} ordem={i} esc={esc} cor={t.cor === 'texto' ? corDoTexto : t.cor} ciclo={ciclo} ms={ms} alvo={alvo} />
          ))}
        </Animated.View>
      )}
    </View>
  );
}

type TracoProps = {
  tipo: Extra;
  traco: Traco;
  ordem: number;
  esc: number;
  cor: string;
  ciclo: SharedValue<number>;
  ms: SharedValue<number>;
  alvo: SharedValue<number>;
};
const EM_ONDA: ReadonlySet<Extra> = new Set(['som', 'pontos', 'zz']);

/** Um traço em volta do Tico. Cada um sai um pouco depois do outro, andando pro lado dele. */
function TracoVivo({ tipo, traco, ordem, esc, cor, ciclo, ms, alvo }: TracoProps) {
  const chega = useSharedValue(0);
  const impacto = tipo === 'impacto';
  const onda = EM_ONDA.has(tipo);
  const [rx, ry] = traco.rumo;
  useEffect(() => {
    chega.set(withDelay((tipo === 'festa' ? 240 : 140) + ordem * 60, withTiming(1, { duration: 320, easing: CURVA.chega })));
  }, [chega, tipo, ordem]);
  const estilo = useAnimatedStyle(() => {
    if (impacto) {
      const t = Math.max(0, Math.min(1, (ms.get() - IMPACTO) / 360));
      const anda = (26 * (1 - (1 - t) * (1 - t)) - 6) * esc;
      return { opacity: t > 0 ? 1 - t * t : 0, transform: [{ translateX: rx * anda }, { translateY: ry * anda + alvo.get() * esc }] };
    }
    const t = chega.get();
    const v = onda ? Math.sin(VOLTA * 2 * ciclo.get() - ordem * 1.1) : 0;
    const anda = (14 * (t - 1) + 2.5 * v) * esc;
    return { opacity: t * (onda ? 0.78 + 0.22 * v : 1), transform: [{ translateX: rx * anda }, { translateY: ry * anda }] };
  });
  const caixa = { width: CAIXA.largura * esc, height: CAIXA.altura * esc };
  return (
    <Animated.View style={[styles.camada, caixa, estilo]}>
      <Svg {...caixa} viewBox={VIEWBOX}>
        {traco.espessura ? <Path d={traco.d} stroke={cor} strokeWidth={traco.espessura} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : <Path d={traco.d} fill={cor} />}
      </Svg>
    </Animated.View>
  );
}

type OlhoProps = {
  forma: SharedValue<number[]>;
  brilho: SharedValue<number[]>;
  centro: SharedValue<number>;
  pisca: SharedValue<number>;
};

function Olho({ forma, brilho, centro, pisca }: OlhoProps) {
  const contorno = useAnimatedProps(() => ({ d: caminho(forma.get(), centro.get(), pisca.get()) }));
  // O brilho achata junto com a pálpebra.
  const luz = useAnimatedProps(() => {
    const b = brilho.get();
    const c = centro.get();
    const p = pisca.get();
    return { cx: b[0], cy: c + (b[1] - c) * p, rx: b[2], ry: b[3] * p, opacity: b[4] };
  });
  const reflexo = useAnimatedProps(() => {
    const b = brilho.get();
    const c = centro.get();
    const p = pisca.get();
    return { cx: b[5], cy: c + (b[6] - c) * p, opacity: b[4] * 0.45 * p };
  });
  return (
    <>
      <PathVivo animatedProps={contorno} fill={CORES.traco} />
      <EllipseViva animatedProps={luz} fill="#FFFFFF" />
      <CircleVivo animatedProps={reflexo} r={3.4} fill="#FFFFFF" />
    </>
  );
}

function Boca({ forma, lingua }: { forma: SharedValue<number[]>; lingua: SharedValue<number[]> }) {
  const contorno = useAnimatedProps(() => ({ d: caminho(forma.get()) }));
  const dentro = useAnimatedProps(() => {
    const [aparece, y, e] = lingua.get();
    return { d: caminhoLingua(y, e), opacity: Math.max(0, aparece * 4 - 3) };
  });
  return (
    <>
      <PathVivo animatedProps={contorno} fill={CORES.traco} />
      <PathVivo animatedProps={dentro} fill={CORES.lingua} />
    </>
  );
}

const styles = StyleSheet.create({
  camada: { position: 'absolute', left: 0, top: 0 },
  apoio: { transformOrigin: '50% 94.9%' },
  apoioCabo: { transformOrigin: '50% 35.3%' },
});
