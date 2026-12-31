import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, type ScrollViewInstance, StyleSheet, Text, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { type AnimatedRef, scrollTo, type SharedValue, useAnimatedStyle, useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { tempo } from '@/dominio/datas';
import type { Bloco } from '@/dominio/lista';
import { emHora, encaixa, FIM_DO_DIA, GRADE, janela, type Lugares, pausas, trecho } from '@/dominio/plano';
import { usePouso } from '@/tico/Palco';
import { Marquinha } from '@/ui/Batido';
import { Icone } from '@/ui/Icone';
import { Papel } from '@/ui/Papel';
import { CURVA, MACIA } from '@/ui/ritmo';
import { cores, espaco, texto } from '@/ui/tokens';
import { type Tom, tomDe } from '@/ui/tons';
import { vibraLeve } from '@/ui/vibra';

import { ICONE_DO_TIPO, NOME_DO_TIPO } from './nomes';
import { noDia, type Plano } from './usePlano';

/** A rolagem da página, pra ela andar sozinha quando o bloco chega na beirada. */
export type Rolagem = { ref: AnimatedRef<ScrollViewInstance>; y: SharedValue<number>; fim: SharedValue<number> };

/** Onde os blocos começam, da esquerda. Antes disso são as horas. */
const MARGEM = 62;
const LADO = 12;
const ENCAIXE = { duration: 200, dampingRatio: 1 } as const;
const HORAS_A_MAIS = 180;

type Pego = { id: string; inicio: number; dura: number; dedo: number; rolagem: number };
type Props = { p: Plano; data: string; hoje: string; rolagem: Rolagem; aoPegar: () => void; aoAbrir: (b: Bloco) => void };

/** O dia em pé: cada estudo do tamanho da duração, e as pausas entre eles. Segurar um bloco levanta ele. */
export function LinhaDoDia({ p, data, hoje, rolagem, aoPegar, aoAbrir }: Props) {
  const { fontScale, height } = useWindowDimensions();
  /** Pontos por minuto. Cresce com a letra do sistema. */
  const escala = (88 * Math.max(1, Math.min(1.4, fontScale))) / 60;
  const passou = data < hoje;
  const blocos = p.doDia(data).filter((b) => b.hora);
  const lista = useMemo(() => blocos.map(noDia), [blocos]);
  const vaga = p.vaga(data);
  const tamanho = p.tamanho(data);
  const [mais, setMais] = useState({ cedo: 0, tarde: 0 });
  const base = janela(vaga === null ? lista : [...lista, { inicio: vaga, dura: tamanho }]);
  const de = Math.max(0, base.de - mais.cedo);
  const ate = Math.min(FIM_DO_DIA, base.ate + mais.tarde);
  const y = (min: number) => (min - de) * escala;

  const [levantado, setLevantado] = useState<{ id: string; lugares: Lugares } | null>(null);
  /** Já soltou, mas ainda não acabou de guardar. Até lá vale o que está na tela, não o que está no banco. */
  const [guardando, setGuardando] = useState<Lugares | null>(null);
  const naTela = levantado?.lugares ?? guardando;
  const soltouEm = useRef(0);
  const area = useRef<ViewInstance>(null);
  const lugares = useSharedValue<Lugares>({});
  const pego = useSharedValue<Pego | null>(null);
  const dedo = useSharedValue(0);
  const alvo = useSharedValue(-1);

  useEffect(() => {
    if (!pego.get() && !guardando) lugares.set(Object.fromEntries(lista.map((b) => [b.id, b.inicio])));
  }, [lista, lugares, pego, guardando]);

  // No navegador do celular, a página não pode rolar enquanto o bloco está na mão.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = area.current as unknown as HTMLElement | null;
    const segura = (e: TouchEvent) => {
      if (pego.get() && e.cancelable) e.preventDefault();
    };
    el?.addEventListener('touchmove', segura, { passive: false });
    return () => el?.removeEventListener('touchmove', segura);
  }, [pego]);

  const andou = (id: string, l: Lugares) => {
    vibraLeve();
    setLevantado({ id, lugares: l });
  };

  /** Põe o bloco no encaixe mais perto do dedo e abre espaço nos outros. */
  const segue = () => {
    'worklet';
    const eu = pego.get();
    if (!eu) return;
    const cru = eu.inicio + (dedo.get() - eu.dedo + rolagem.y.get() - eu.rolagem) / escala;
    const novo = Math.max(de, Math.min(ate - eu.dura, Math.round(cru / GRADE) * GRADE));
    if (novo === alvo.get()) return;
    alvo.set(novo);
    const l = encaixa(lista, eu, novo);
    if (!l || l[eu.id] === lugares.get()[eu.id]) return;
    lugares.set(l);
    scheduleOnRN(andou, eu.id, l);
  };

  const quadro = useFrameCallback(() => {
    if (!pego.get()) return;
    const topo = 110;
    const pe = height - 170;
    const longe = dedo.get() < topo ? dedo.get() - topo : dedo.get() > pe ? dedo.get() - pe : 0;
    if (!longe) return;
    const novo = Math.max(0, Math.min(rolagem.fim.get(), rolagem.y.get() + Math.max(-11, Math.min(11, longe * 0.14))));
    if (Math.abs(novo - rolagem.y.get()) < 0.5) return;
    scrollTo(rolagem.ref, 0, novo, false);
    segue();
  }, false);

  const pega = (id: string, l: Lugares) => {
    vibraLeve();
    setLevantado({ id, lugares: l });
    quadro.setActive(true);
    aoPegar();
  };
  const solta = useCallback(
    async (id: string, l: Lugares) => {
      quadro.setActive(false);
      soltouEm.current = Date.now();
      setLevantado(null);
      setGuardando(l);
      // Se não deu pra guardar, cada um volta pro lugar que está no banco.
      await p.solta(data, id, l);
      setGuardando(null);
    },
    [quadro, p, data],
  );

  /** O Tico senta no próximo da fila. Sem nada marcado, no lugar vazio. */
  const daVez = blocos.find((b) => !b.feito_em && (data !== hoje || noDia(b).inicio + b.minutos > p.agora)) ?? blocos.find((b) => !b.feito_em) ?? blocos[blocos.length - 1];
  const assento = daVez ? noDia(daVez).inicio : vaga;
  /** Quem está logo acima dele deixa o canto livre. */
  const vizinho = daVez && lista.find((b) => b.id !== daVez.id && b.inicio < noDia(daVez).inicio && (noDia(daVez).inicio - b.inicio - b.dura) * escala < 50)?.id;

  const horas = Array.from({ length: Math.floor((ate - de) / 60) + 1 }, (_, i) => de + i * 60);
  const comAgora = data === hoje && p.agora >= de && p.agora <= ate;
  return (
    <Papel style={styles.papel}>
      <Mais direcao="subir" some={de === 0} onPress={() => setMais((m) => ({ ...m, cedo: m.cedo + HORAS_A_MAIS }))}>
        Ver mais cedo
      </Mais>
      <View ref={area} style={[styles.grade, { height: (ate - de) * escala }]}>
        {horas.map((h) => (
          <View key={h} style={[styles.hora, { top: y(h) - 10 }]}>
            <Text maxFontSizeMultiplier={1.2} style={styles.horaLetra}>
              {h === FIM_DO_DIA ? '24:00' : emHora(h)}
            </Text>
            <View style={styles.risco} />
          </View>
        ))}
        {!passou && (
          // Atalho pra quem toca: o leitor de tela usa o botão de pôr estudo.
          <Pressable
            aria-hidden
            focusable={false}
            importantForAccessibility="no-hide-descendants"
            onPress={(e) => {
              if (Date.now() - soltouEm.current < 300) return;
              // No navegador o toque chega como clique do mouse, com outro nome pra posição.
              const { locationY, offsetY } = e.nativeEvent as { locationY?: number; offsetY?: number };
              p.novo(data, Math.floor((de + (locationY ?? offsetY ?? 0) / escala) / GRADE) * GRADE);
            }}
            style={styles.livre}
          />
        )}
        {pausas(lista).map((x) => (
          <Animated.View key={x.inicio} style={[styles.pausa, styles.some, { top: y(x.inicio), height: x.dura * escala, opacity: naTela ? 0 : 1 }]}>
            <View style={styles.pontos} />
            <Icone nome="cafe" tamanho={15} cor={cores.apagado} />
            <Text maxFontSizeMultiplier={1.2} style={styles.pausaLetra}>
              Pausa de {x.dura} min
            </Text>
            <View style={styles.pontos} />
          </Animated.View>
        ))}
        {vaga !== null && (
          <Animated.View style={[styles.lugar, styles.some, { top: y(vaga), height: Math.max(48, tamanho * escala), opacity: naTela ? 0 : 1 }]}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Pôr um estudo às ${emHora(vaga)}`} onPress={() => p.novo(data)} style={({ pressed }) => [styles.vaga, pressed && styles.apertado]}>
              <Icone nome="mais" tamanho={18} />
              <Text style={[texto.corpo, styles.vagaLetra]}>{blocos.length ? 'Pôr mais um' : 'Pôr um estudo'}</Text>
            </Pressable>
          </Animated.View>
        )}
        {comAgora && (
          <View style={[styles.agora, { top: y(p.agora) - 5 }]}>
            <View style={styles.agoraPonto} />
            <View style={styles.agoraRisco} />
          </View>
        )}
        {levantado && blocos.some((b) => b.id === levantado.id) && <Lugarzinho b={blocos.find((b) => b.id === levantado.id) as Bloco} topo={y} escala={escala} />}
        {/* Esta camada começa à meia-noite. Assim, mostrar mais horas não mexe em nenhum bloco. */}
        <View style={[styles.camada, { top: -de * escala, bottom: 0 }]}>
          {blocos.map((b) => (
            <Peca
              key={b.id}
              b={b}
              tom={tomDe(b.materia, p.materias)}
              escala={escala}
              lugares={lugares}
              levantado={levantado?.id === b.id}
              hora={naTela?.[b.id] ?? noDia(b).inicio}
              canto={b.id === vizinho}
              arrasta={!passou && !b.feito_em && !guardando}
              aoAbrir={() => Date.now() - soltouEm.current > 300 && aoAbrir(b)}
              aoPegar={(dedoY) => {
                'worklet';
                const n = noDiaLeve(lista, b.id);
                if (!n) return;
                pego.set({ ...n, dedo: dedoY, rolagem: rolagem.y.get() });
                dedo.set(dedoY);
                alvo.set(n.inicio);
                scheduleOnRN(pega, b.id, lugares.get());
              }}
              aoMover={(dedoY) => {
                'worklet';
                dedo.set(dedoY);
                segue();
              }}
              aoSoltar={() => {
                'worklet';
                if (!pego.get()) return;
                pego.set(null);
                scheduleOnRN(solta, b.id, lugares.get());
              }}
            />
          ))}
        </View>
        {assento !== null && <Assento key={`${assento}-${de}-${escala}`} topo={y(assento)} />}
      </View>
      <Mais direcao="descer" some={ate === FIM_DO_DIA} onPress={() => setMais((m) => ({ ...m, tarde: m.tarde + HORAS_A_MAIS }))}>
        Ver mais tarde
      </Mais>
    </Papel>
  );
}

function noDiaLeve(lista: readonly { id: string; inicio: number; dura: number }[], id: string) {
  'worklet';
  return lista.find((x) => x.id === id);
}

/** Onde o Tico pisa. Muda de lugar junto com o bloco da vez. */
function Assento({ topo }: { topo: number }) {
  const { ref, onLayout } = usePouso({ tamanho: 64, x: 0.5, y: 0 });
  return <View ref={ref} onLayout={onLayout} collapsable={false} style={[styles.assento, { top: topo + 4 }]} />;
}

/** O lugar de onde o bloco saiu. */
function Lugarzinho({ b, topo, escala }: { b: Bloco; topo: (min: number) => number; escala: number }) {
  const n = noDia(b);
  return <View style={[styles.deOnde, { top: topo(n.inicio) + 1, height: n.dura * escala - 2 }]} />;
}

type PropsDaPeca = {
  b: Bloco;
  tom: Tom;
  escala: number;
  lugares: SharedValue<Lugares>;
  levantado: boolean;
  /** A hora que ele mostra. Muda enquanto a pessoa arrasta. */
  hora: number;
  canto: boolean;
  arrasta: boolean;
  aoAbrir: () => void;
  aoPegar: (dedoY: number) => void;
  aoMover: (dedoY: number) => void;
  aoSoltar: () => void;
};

function Peca({ b, tom, escala, lugares, levantado, hora, canto, arrasta, aoAbrir, aoPegar, aoMover, aoSoltar }: PropsDaPeca) {
  const reduzido = useReducedMotion();
  const { inicio } = noDia(b);
  const lugar = useDerivedValue(() => {
    const alvo = lugares.get()[b.id] ?? inicio;
    return reduzido ? alvo : withSpring(alvo, levantado ? ENCAIXE : MACIA);
  }, [b.id, inicio, reduzido, levantado]);
  const ar = useDerivedValue(() => withTiming(levantado ? 1 : 0, { duration: 170, easing: CURVA.chega }), [levantado]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ translateY: lugar.get() * escala }, { scale: reduzido ? 1 : 1 + 0.03 * ar.get() }] }), [escala, reduzido]);
  const sombra = useAnimatedStyle(() => ({ opacity: ar.get() }));
  const pan = usePanGesture({
    // No navegador, rolar com o dedo em cima de um bloco rola a página. O detector também recebe isso, mas perde a
    // cada atualização do gesto.
    // @ts-expect-error a biblioteca aceita a opção aqui, só não mostra no tipo
    touchAction: 'pan-y',
    enabled: arrasta,
    activateAfterLongPress: 200,
    onActivate: (e) => aoPegar(e.absoluteY),
    onUpdate: (e) => aoMover(e.absoluteY),
    onFinalize: () => aoSoltar(),
  });

  const altura = b.minutos * escala;
  const feito = !!b.feito_em;
  const passos = b.passos.length ? `${b.passos.filter((x) => x.feito).length} de ${b.passos.length} passos` : '';
  const tipo = b.tipo ? NOME_DO_TIPO[b.tipo] : '';
  const letra = feito ? cores.apagado : tom.letra;
  const apoio = feito ? cores.apagado : tom.apoio;
  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      <Animated.View style={[styles.peca, { height: altura, zIndex: levantado ? 2 : 1 }, estilo]}>
        <Animated.View style={[styles.sombra, sombra]} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={[b.titulo, b.materia, tipo, trecho(inicio, b.minutos), tempo(b.minutos), passos, feito && 'feito'].filter(Boolean).join(', ')}
          accessibilityHint={arrasta ? 'Abre o estudo. Segurando, dá pra arrastar pra outro horário.' : 'Abre o estudo'}
          onPress={aoAbrir}
          hitSlop={altura < 44 ? { top: 4, bottom: 4 } : undefined}
          style={({ pressed }) => [styles.dentro, { backgroundColor: feito ? cores.creme : tom.fundo }, altura < 50 && styles.baixa, altura < 34 && styles.fina, canto && styles.canto, pressed && !levantado && styles.apertado]}>
          <View style={styles.textos}>
            <Text numberOfLines={altura > 100 || (canto && altura > 72) ? 2 : 1} maxFontSizeMultiplier={1.4} style={[styles.titulo, altura < 34 && styles.pequeno, { color: letra }]}>
              {b.titulo}
            </Text>
            {altura >= 40 && (
              <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[styles.detalhe, { color: apoio }]}>
                {levantado ? trecho(hora, b.minutos) : [emHora(hora), b.materia || tempo(b.minutos)].join(', ')}
              </Text>
            )}
            {altura > 84 && !canto && !!(tipo || passos) && (
              <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[styles.detalhe, { color: apoio }]}>
                {[tipo, passos].filter(Boolean).join(', ')}
              </Text>
            )}
          </View>
          {feito ? <Marquinha largura={Math.min(canto ? 36 : 46, altura * 0.9)} /> : b.tipo && altura >= 34 && !canto && <Icone nome={ICONE_DO_TIPO[b.tipo]} tamanho={18} cor={letra} />}
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}

function Mais({ children, direcao, some, onPress }: { children: string; direcao: 'subir' | 'descer'; some: boolean; onPress: () => void }) {
  if (some) return <View style={styles.semMais} />;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.mais}>
      <Icone nome={direcao} tamanho={16} cor={cores.apagado} />
      <Text style={styles.maisLetra}>{children}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  papel: { paddingTop: 2, paddingHorizontal: 0, paddingBottom: 12 },
  mais: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: espaco.toque, paddingHorizontal: 12 },
  semMais: { height: 40 },
  maisLetra: { fontFamily: 'Outfit_600SemiBold', fontSize: 14, lineHeight: 20, color: cores.apagado },
  grade: { marginVertical: 8 },
  hora: { position: 'absolute', left: 0, right: LADO, height: 20, flexDirection: 'row', alignItems: 'center' },
  horaLetra: { width: MARGEM - 8, paddingLeft: 14, fontFamily: 'Outfit_500Medium', fontSize: 13, lineHeight: 20, color: cores.apagado, fontVariant: ['tabular-nums'] },
  risco: { flex: 1, height: 2, borderRadius: 1, backgroundColor: cores.creme, marginLeft: 8 },
  livre: { position: 'absolute', left: MARGEM, right: LADO, top: 0, bottom: 0 },
  camada: { ...StyleSheet.absoluteFill, pointerEvents: 'box-none' },
  some: { transitionProperty: 'opacity', transitionDuration: 140 },
  lugar: { position: 'absolute', left: MARGEM, right: LADO },
  pausa: { position: 'absolute', left: MARGEM, right: LADO, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, pointerEvents: 'none', backgroundColor: cores.papel },
  pausaLetra: { fontFamily: 'Outfit_500Medium', fontSize: 13, lineHeight: 18, color: cores.apagado },
  pontos: { flex: 1, borderTopWidth: 2, borderStyle: 'dashed', borderColor: '#E9C3CC' },
  vaga: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: '#D99AAB', backgroundColor: cores.papel },
  vagaLetra: { color: cores.tinta, fontFamily: 'Outfit_500Medium' },
  agora: { position: 'absolute', left: MARGEM - 9, right: LADO, height: 10, flexDirection: 'row', alignItems: 'center', pointerEvents: 'none' },
  agoraPonto: { width: 10, height: 10, borderRadius: 5, backgroundColor: cores.blush },
  agoraRisco: { flex: 1, height: 2.5, backgroundColor: cores.blush },
  deOnde: { position: 'absolute', left: MARGEM, right: LADO, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: '#D99AAB', pointerEvents: 'none' },
  assento: { position: 'absolute', right: LADO + 12, width: 60, height: 1, pointerEvents: 'none' },
  peca: { position: 'absolute', top: 0, left: MARGEM, right: LADO, paddingVertical: 1 },
  sombra: { ...StyleSheet.absoluteFill, borderRadius: 14, boxShadow: '0px 10px 22px rgba(67, 20, 42, 0.28)' },
  dentro: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 7, overflow: 'hidden' },
  baixa: { paddingVertical: 2 },
  fina: { paddingVertical: 0, borderRadius: 9 },
  canto: { paddingRight: 72 },
  apertado: { transform: [{ scale: 0.98 }] },
  textos: { flex: 1 },
  titulo: { fontFamily: 'Outfit_600SemiBold', fontSize: 16, lineHeight: 20 },
  pequeno: { fontSize: 13, lineHeight: 17 },
  detalhe: { fontFamily: 'Outfit_500Medium', fontSize: 13, lineHeight: 18, fontVariant: ['tabular-nums'] },
});
