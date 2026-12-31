import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { GestureDetector, useHoverGesture, usePanGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Cabeca } from '@/ui/Cabeca';
import { paraDia } from '@/dominio/datas';
import { ESTADOS, type Estado } from '@/tico/desenho';
import { Tico } from '@/tico/Tico';
import { Balao } from '@/ui/Balao';
import { Botao } from '@/ui/Botao';
import { CartaoDeHoje } from '@/ui/CartaoDeHoje';
import { Mesa } from '@/ui/Mesa';
import { Almofada, Folhinha, Tocavel } from '@/ui/Objetos';
import { useCorQuePassa } from '@/ui/Passagem';
import { Reparticao } from '@/ui/Reparticao';
import { cores, espaco, raio, texto } from '@/ui/tokens';

type Cena = { nome: string; titulo: string; apoio: string; fala: string; fundo: string; escura?: boolean };

const BATIDA = { titulo: 'Meta do dia *batida*', apoio: 'O carimbo fica no cartão da semana.', fundo: cores.blush };
const CENAS: Record<Estado, Cena> = {
  parado: { nome: 'Quieto', titulo: 'Oi, eu sou o *Poc*', apoio: 'Moro nesta mesa e cuido do seu cartão.', fala: 'Toca em mim!', fundo: cores.blush },
  ouvindo: { nome: 'Te ouvindo', titulo: 'Fala que eu *escuto*', apoio: 'Prova, tarefa ou lembrete.', fala: 'Pode falar, eu anoto.', fundo: cores.creme },
  pensando: { nome: 'Pensando', titulo: 'Deixa eu *pensar*', apoio: 'Vendo onde isso cabe na semana.', fala: 'Hmm, quinta tem espaço…', fundo: cores.rosa },
  foco: { nome: 'Em foco', titulo: 'Agora é *foco*', apoio: 'O cronômetro tá rodando.', fala: 'Fico quietinho.', fundo: cores.blush },
  feliz: { nome: 'Feliz', titulo: 'Mais um tópico *visto*', apoio: 'Ele sai da lista de hoje.', fala: 'Boa! Esse já foi.', fundo: cores.rosa },
  carimbando: { nome: 'Carimbando', ...BATIDA, fala: '' },
  piscadela: { nome: 'Piscadela', ...BATIDA, fala: 'Carimbado. Esse ninguém tira.' },
  preocupado: { nome: 'Sem internet', titulo: 'A internet *caiu*', apoio: 'O que você marcar fica guardado aqui.', fala: 'Pode seguir sem ela.', fundo: cores.rosa },
  dormindo: { nome: 'De folga', titulo: 'Hoje é *folga*', apoio: 'Folga também tá no plano.', fala: 'Zzz…', fundo: cores.vinho, escura: true },
};

/** Em tela baixa o Tico encolhe, pro cartão inteiro caber. */
const tamanhoDoTico = (altura: number) => Math.round(Math.max(104, Math.min(214, altura - 640)));
const QUEDA = 134;

/** Só pra desenvolvimento: todos os estados do Tico em cena. As outras peças ficam em `/pecas`. */
export default function Vitrine() {
  const [estado, setEstado] = useState<Estado>('parado');
  const [batido, setBatido] = useState(false);
  // Na carimbada a cena só troca no impacto. Até lá fica a que já estava na tela.
  const [antes, setAntes] = useState<Cena>(CENAS.parado);
  const cena = estado === 'carimbando' && !batido ? antes : CENAS[estado];
  const volta = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const reduzido = useReducedMotion();
  const { width: largura, height: altura } = useWindowDimensions();
  const tico = tamanhoDoTico(altura);
  const comObjetos = altura >= 760;

  const muda = (novo: Estado, depois?: { estado: Estado; ms: number }) => {
    clearTimeout(volta.current);
    setEstado(novo);
    if (depois) volta.current = setTimeout(() => setEstado(depois.estado), depois.ms);
  };
  useEffect(() => () => clearTimeout(volta.current), []);

  const cor = useCorQuePassa(cena.fundo);
  const fundo = useAnimatedStyle(() => ({ backgroundColor: cor.get() }));

  // Olhos seguem o dedo ou o cursor.
  const olhar = useSharedValue<{ x: number; y: number } | null>(null);
  const mira = (x: number, y: number) => {
    'worklet';
    const prende = (v: number) => Math.max(-1, Math.min(1, v));
    olhar.set({ x: prende((x - 175) / 150), y: prende((y - 130) / 130) });
  };
  const solta = () => {
    'worklet';
    olhar.set(null);
  };
  const cursor = useHoverGesture({ onUpdate: (e) => mira(e.x, e.y), onFinalize: solta });
  const dedo = usePanGesture({ minDistance: 4, onUpdate: (e) => mira(e.x, e.y), onFinalize: solta });
  const gestos = useSimultaneousGestures(cursor, dedo);

  // No celular as etiquetas não cabem todas: a escolhida vem pro meio.
  const lista = useRef<ScrollViewInstance>(null);
  const lugares = useRef<Partial<Record<Estado, number>>>({});
  useEffect(() => {
    const meio = lugares.current[estado];
    if (meio !== undefined) lista.current?.scrollTo({ x: Math.max(0, meio - Math.min(largura, 430) / 2), animated: !reduzido });
  }, [estado, largura, reduzido]);

  const ocupado = estado === 'carimbando';
  const carimbar = () => {
    if (batido) {
      setBatido(false);
      muda('parado');
      return;
    }
    setAntes(cena);
    muda('carimbando');
  };
  const hoje = paraDia(new Date());

  return (
    <Animated.View style={[styles.tela, fundo]}>
      <StatusBar style={cena.escura ? 'light' : 'dark'} />
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.tela}>
        <View style={styles.tela}>
          <Reparticao noite={cena.fundo === cores.vinho} />
          <ScrollView contentContainerStyle={styles.rolagem} showsVerticalScrollIndicator={false}>
            <View style={styles.topo}>
              <Cabeca titulo={cena.titulo} apoio={altura >= 700 ? cena.apoio : undefined} escura={cena.escura} />
            </View>

            <GestureDetector gesture={gestos}>
              <View style={styles.cena} collapsable={false}>
                {/* Subindo, ele passaria por cima do balão. */}
                <Balao>{ocupado ? '' : cena.fala}</Balao>
                <View style={[styles.tico, { marginTop: tico * 0.16, marginBottom: -tico * 0.075 }]}>
                  <Tico
                    estado={estado}
                    tamanho={tico}
                    olhar={olhar}
                    queda={QUEDA}
                    corDoTexto={cena.escura ? cores.papel : cores.tinta}
                    aoBater={() => setBatido(true)}
                    aoTerminar={() => muda('piscadela', { estado: 'parado', ms: 1600 })}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Tocar no Poc"
                    disabled={ocupado}
                    onPress={() => muda('feliz', { estado: 'parado', ms: 1200 })}
                    style={styles.toque}
                  />
                </View>

                <CartaoDeHoje dia={hoje} batido={batido} baixo={altura < 720} />
                {comObjetos && (
                  <>
                    <View style={styles.folhinha}>
                      <Tocavel giro={5} pendurado>
                        <Folhinha data={hoje} />
                      </Tocavel>
                    </View>
                    <View style={styles.almofada}>
                      <Tocavel giro={4}>
                        <Almofada largura={96} />
                      </Tocavel>
                    </View>
                  </>
                )}
              </View>
            </GestureDetector>
          </ScrollView>
        </View>

        <Mesa cor={cores.creme}>
          <ScrollView ref={lista} horizontal showsHorizontalScrollIndicator={false} style={styles.fila} contentContainerStyle={styles.etiquetas}>
            {ESTADOS.filter((e) => e !== 'carimbando').map((e) => {
              const ativa = e === estado;
              return (
                <Pressable
                  key={e}
                  accessibilityRole="button"
                  accessibilityState={{ selected: ativa }}
                  disabled={ocupado}
                  onPress={() => muda(e)}
                  onLayout={({ nativeEvent: { layout } }) => {
                    lugares.current[e] = layout.x + layout.width / 2;
                  }}
                  style={styles.toqueDaEtiqueta}>
                  <Animated.View style={[styles.etiqueta, { backgroundColor: ativa ? cores.tinta : cores.papel }]}>
                    <Animated.Text style={[texto.apoio, styles.troca, { color: ativa ? cores.papel : cores.tinta }]}>{CENAS[e].nome}</Animated.Text>
                  </Animated.View>
                </Pressable>
              );
            })}
          </ScrollView>
          <Botao onPress={carimbar} desligado={ocupado}>
            {batido ? 'Trocar o cartão' : 'Bater o ponto'}
          </Botao>
          <Link href="/pecas" style={[texto.apoio, styles.link]}>
            Ver as outras peças
          </Link>
        </Mesa>
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  rolagem: { flexGrow: 1, width: '100%', maxWidth: 430, alignSelf: 'center' },
  topo: { paddingHorizontal: espaco.margem, paddingTop: 24 },
  cena: { flexGrow: 1, justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: espaco.margem, paddingTop: 12, paddingBottom: 42 },
  tico: { zIndex: 1 },
  toque: { ...StyleSheet.absoluteFill, marginHorizontal: 24 },
  folhinha: { position: 'absolute', left: 12, bottom: 366 },
  almofada: { position: 'absolute', right: 6, bottom: 24, zIndex: 2 },
  fila: { marginHorizontal: -espaco.margem, marginBottom: 6 },
  etiquetas: { flexGrow: 1, paddingHorizontal: espaco.margem, gap: 8 },
  toqueDaEtiqueta: { borderRadius: raio.pilula },
  etiqueta: { minHeight: espaco.toque, justifyContent: 'center', paddingHorizontal: 16, borderRadius: raio.pilula, transitionProperty: 'backgroundColor', transitionDuration: 220 },
  troca: { transitionProperty: 'color', transitionDuration: 220 },
  link: { alignSelf: 'center', color: cores.tinta, textDecorationLine: 'underline', paddingVertical: 12, paddingHorizontal: 16 },
});
