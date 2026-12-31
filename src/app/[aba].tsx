import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Keyboard, KeyboardAvoidingView, Platform, ScrollView, type ScrollViewInstance, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedRef, useAnimatedStyle, useScrollOffset, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAbertura } from '@/abertura/useAbertura';
import { INICIAL } from '@/dominio/abertura';
import { CartaoDoDia, tamanhoNoCartao } from '@/hoje/CartaoDoDia';
import { Foco } from '@/hoje/Foco';
import { Gavetas } from '@/hoje/Gavetas';
import { Conta } from '@/conta/Conta';
import { cliente } from '@/conta/cliente';
import { sincronizarTico } from '@/agente/nuvem';
import { Conversa } from '@/agente/Conversa';
import { ComTico } from '@/hoje/Outras';
import { Abrindo, NaoAbriu } from '@/hoje/Situacoes';
import { useDiario } from '@/hoje/useDiario';
import { Lembretes } from '@/lembretes/Lembretes';
import { useAvisos } from '@/lembretes/useAvisos';
import { useLembretes } from '@/lembretes/useLembretes';
import { Plano } from '@/plano/Plano';
import { usePlano } from '@/plano/usePlano';
import { Provas } from '@/provas/Provas';
import { useProvas } from '@/provas/useProvas';
import type { Estado } from '@/tico/desenho';
import { Palco, TAMANHO_BASE } from '@/tico/Palco';
import { ABAS, type Aba, Barra } from '@/ui/Barra';
import { Botao, BotaoDeTexto } from '@/ui/Botao';
import { Mesa } from '@/ui/Mesa';
import { Passagem, type Sentido, useCorQuePassa } from '@/ui/Passagem';
import { Recado } from '@/ui/Recado';
import { Reparticao } from '@/ui/Reparticao';
import { CURVA, PASSAGEM } from '@/ui/ritmo';
import { useMargens } from '@/ui/teclado';
import { cores, espaco } from '@/ui/tokens';

const ehAba = (a: unknown): a is Aba => (ABAS as readonly unknown[]).includes(a);
const FUNDOS = { batido: cores.rosa, nao: cores.creme, folga: cores.vinho, aberto: cores.creme } as const;

/** As cinco abas moram numa tela só. Por isso o Tico voa de uma pra outra em vez de sumir. */
export default function Abas() {
  const [entrou, setEntrou] = useState<string | null>(cliente ? null : '');
  useEffect(() => {
    if (!entrou) return;
    void sincronizarTico(entrou);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void sincronizarTico(entrou);
    });
    return () => sub.remove();
  }, [entrou]);
  useEffect(() => {
    if (!cliente) return;
    const { data } = cliente.auth.onAuthStateChange((_, session) => setEntrou(session?.user.id ?? ''));
    return () => data.subscription.unsubscribe();
  }, []);
  const { aba } = useLocalSearchParams<{ aba: string }>();
  const { r, muda, pronto, falhou, tentaDeNovo } = useAbertura();
  if (!ehAba(aba)) return <Redirect href="/" />;
  if (falhou)
    return (
      <SafeAreaView style={[styles.tela, { backgroundColor: cores.creme }]}>
        <ScrollView contentContainerStyle={styles.rolagem}>
          <Palco estado="preocupado" style={[styles.palco, styles.vista]}>
            <NaoAbriu deNovo={tentaDeNovo} />
          </Palco>
        </ScrollView>
      </SafeAreaView>
    );
  if (!pronto) return <View style={[styles.tela, { backgroundColor: cores.creme }]} />;
  if (!r.concluida_em) return <Redirect href="/abertura" />;
  if (entrou === null) return <View style={[styles.tela, { backgroundColor: cores.amarelo }]} />;
  if (!entrou) return <Redirect href="/entrar" />;
  return <Dentro key={entrou} aba={aba} r={r} muda={muda} />;
}

type Props = { aba: Aba } & Pick<ReturnType<typeof useAbertura>, 'r' | 'muda'>;

function Dentro({ aba, r, muda }: Props) {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const { top, bottom } = useMargens();
  const baixa = height - top - bottom < 720;
  const rolagem = useAnimatedRef<ScrollViewInstance>();
  const rolado = useScrollOffset(rolagem);
  /** Até onde a página rola. */
  const fimDaRolagem = useSharedValue(0);
  const rolou = useRef(0);
  const [cara, setCara] = useState<Estado | null>(null);
  const [queda, setQueda] = useState(120);
  const [mesa, setMesa] = useState(86 + bottom);
  const volta = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(volta.current), []);

  const reage = useCallback((e: Estado | null, ms?: number) => {
    clearTimeout(volta.current);
    setCara(e);
    if (ms) volta.current = setTimeout(() => setCara(null), ms);
  }, []);
  const carimba = useCallback((atraso: number) => {
    const longe = rolou.current > 30;
    if (longe) rolagem.current?.scrollTo({ y: 0, animated: true });
    clearTimeout(volta.current);
    volta.current = setTimeout(() => setCara('carimbando'), Math.max(atraso, longe ? 380 : 0));
  }, [rolagem]);
  const d = useDiario({ r, muda, reage, carimba });
  const v = useProvas({ d, r, muda, reage });
  const p = usePlano({ d, r, v, reage });

  const troca = useCallback(
    (nova: Aba) => {
      reage(null);
      d.carimbou();
      router.setParams({ aba: nova });
    },
    // `d` muda a cada desenho, mas o que se usa dele não.
    [reage, router, d],
  );
  const a = useAvisos({ d, r });
  const l = useLembretes({ d, a, reage, irPra: (nova) => nova !== aba && troca(nova) });

  const [teclado, setTeclado] = useState(false);
  useEffect(() => {
    const abre = Keyboard.addListener('keyboardDidShow', () => setTeclado(true));
    const fecha = Keyboard.addListener('keyboardDidHide', () => setTeclado(false));
    return () => {
      abre.remove();
      fecha.remove();
    };
  }, []);

  const naHoje = aba === 'hoje';
  const noPlano = aba === 'plano';
  const nasProvas = aba === 'provas';
  const nosLembretes = aba === 'lembretes';
  const vista = d.falhou ? 'falhou' : !d.caderno ? 'abrindo' : !naHoje ? aba : d.noFoco ? 'foco' : 'hoje';
  const noFoco = vista === 'foco';
  const [sentido, setSentido] = useState<Sentido>(1);
  const [antes, setAntes] = useState(vista);
  if (antes !== vista) {
    // O relógio fica pra dentro do cartão: entrar nele é avançar.
    const ordem = (v: string) => (v === 'foco' ? 0.5 : Math.max(0, ABAS.indexOf(v as Aba)));
    setAntes(vista);
    setSentido(ordem(vista) >= ordem(antes) ? 1 : -1);
  }
  useEffect(() => rolagem.current?.scrollTo({ y: 0, animated: false }), [vista, rolagem]);

  // No Android, voltar leva pro cartão antes de sair do app.
  useEffect(() => {
    const ouvinte = BackHandler.addEventListener('hardwareBackPress', () => {
      if (noFoco) d.setFoco(false);
      else if (nasProvas && v.pasta) v.fechaPasta();
      else if (!naHoje) troca('hoje');
      else return false;
      return true;
    });
    return () => ouvinte.remove();
  }, [noFoco, naHoje, nasProvas, d, v, troca]);

  const fundo = aba === 'tico' ? cores.rosa : noPlano || nosLembretes ? cores.rosa : nasProvas ? cores.creme : noFoco ? cores.blush : vista === 'hoje' ? FUNDOS[d.como] : cores.creme;
  const escura = fundo === cores.vinho;
  const cor = useCorQuePassa(fundo);
  const estiloFundo = useAnimatedStyle(() => ({ backgroundColor: cor.get() }));
  const quieto: Estado = d.falhou ? 'preocupado' : !naHoje ? 'parado' : d.cronometro ? 'foco' : d.como === 'folga' ? 'dormindo' : 'parado';
  const estado = cara ?? quieto;

  return (
    <Animated.View style={[styles.tela, estiloFundo]}>
      <StatusBar style={escura ? 'light' : 'dark'} />
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.tela}>
        <Some a={!noFoco && naHoje} cobre>
          <Reparticao />
        </Some>
        {/* No iPhone a própria rolagem se ajusta. No Android quem encolhe é esta caixa. */}
        <KeyboardAvoidingView enabled={Platform.OS === 'android'} behavior="padding" style={styles.tela}>
        <ScrollView
          ref={rolagem}
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={styles.rolagem}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onContentSizeChange={(_, h) => fimDaRolagem.set(Math.max(0, h - height + top))}
          onScroll={(e) => {
            rolou.current = e.nativeEvent.contentOffset.y;
          }}>
          <Palco
            estado={estado}
            corDoTexto={escura ? cores.papel : cores.tinta}
            queda={(queda * TAMANHO_BASE) / tamanhoNoCartao(height - top - bottom)}
            aoBater={d.carimbou}
            aoTerminar={() => reage('piscadela', 1600)}
            style={[styles.palco, baixa && { paddingTop: 10 }, { paddingBottom: noFoco ? mesa + 38 : 132 + bottom }]}>
            <Passagem chave={vista} sentido={sentido} style={[styles.vista, baixa && { gap: 12 }]}>
              {vista === 'falhou' ? (
                <NaoAbriu deNovo={d.tentaDeNovo} />
              ) : vista === 'abrindo' ? (
                <Abrindo />
              ) : aba === 'tico' ? (
                <ComTico v={v} perguntar={a.nuncaPerguntou} d={d} p={p} r={r} reage={reage} irPraHoje={() => troca('hoje')} />
              ) : noPlano ? (
                <Plano d={d} p={p} reage={reage} rolagem={{ ref: rolagem, y: rolado, fim: fimDaRolagem }}>
                  <Conversa noPlano d={d} p={p} v={v} reage={reage} perguntaHorario={(titulo, hora) => {
                    if (a.nuncaPerguntou) d.setGaveta({ tipo: 'avisos', exemplo: { titulo, hora } });
                    return a.nuncaPerguntou;
                  }} />
                </Plano>
              ) : nasProvas ? (
                <Provas d={d} v={v} p={p} rolagem={rolagem} rolado={rolou} />
              ) : nosLembretes ? (
                <Lembretes escrevendo={teclado && !d.gaveta} d={d} l={l} a={a} reage={reage} />
              ) : noFoco ? (
                <Foco d={d} reage={reage} />
              ) : (
                <>
                  <CartaoDoDia d={d} r={r} p={p} l={l} estado={estado} reage={reage} aoMedirQueda={setQueda} />
                  {__DEV__ && (
                    <BotaoDeTexto
                      escuro={escura}
                      onPress={() => {
                        muda(() => INICIAL);
                        setTimeout(() => router.replace('/abertura'), 60);
                      }}>
                      Refazer a abertura (só em teste)
                    </BotaoDeTexto>
                  )}
                </>
              )}
              <Conta d={d} r={r} muda={muda} escuro={escura} visivel={vista==='hoje'||vista==='tico'} />
            </Passagem>
          </Palco>
        </ScrollView>
        </KeyboardAvoidingView>
        <View style={[styles.embaixo, { bottom: 16 + bottom }, teclado && { display: 'none' }]}>
          {(!naHoje || noFoco) && (
            <View style={styles.recado}>
              <Recado recado={d.recado} aoSumir={d.somePraSempre} />
            </View>
          )}
          <Some a={noFoco}>
            {/* Da barra pra baixo é só fundo: nenhum texto da lista aparece cortado ali. */}
            <Animated.View style={[styles.pe, { bottom: -16 - bottom, height: 56 + bottom }, estiloFundo]} />
            <Barra ativa={aba} aoMudar={(a) => a !== aba && troca(a)} />
          </Some>
        </View>
        {naHoje && !noFoco && d.gaveta?.tipo !== 'registro' && (
          <View style={[styles.embaixo, { top: top + 8 }]}>
            <Recado recado={d.recado} aoSumir={d.somePraSempre} />
          </View>
        )}
        <View style={styles.mesa} onLayout={(e) => setMesa(e.nativeEvent.layout.height)}>
          <Some a={!noFoco} desce={150}>
            <Mesa>
              <Botao onPress={d.para}>Parar e guardar</Botao>
            </Mesa>
          </Some>
        </View>
      </SafeAreaView>
      <Gavetas d={d} r={r} p={p} v={v} l={l} a={a} irPraHoje={() => !naHoje && troca('hoje')} />
    </Animated.View>
  );
}

/** Uma peça que sai deslizando e depois desmonta: fora da tela ela não pode receber foco nem ocupar espaço. */
function Some({ a: escondida, desce = 130, cobre = false, children }: { a: boolean; desce?: number; /** Fica atrás de tudo e só esmaece. */ cobre?: boolean; children: ReactNode }) {
  const [montada, setMontada] = useState(!escondida);
  if (!escondida && !montada) setMontada(true);
  const v = useSharedValue(escondida ? 1 : 0);
  useEffect(() => {
    v.set(withTiming(escondida ? 1 : 0, { duration: PASSAGEM.cor, easing: CURVA.anda }));
    if (!escondida) return;
    const espera = setTimeout(() => setMontada(false), PASSAGEM.cor);
    return () => clearTimeout(espera);
  }, [escondida, v]);
  const estilo = useAnimatedStyle(() => ({ opacity: 1 - v.get(), transform: [{ translateY: cobre ? 0 : desce * v.get() }] }));
  if (!montada) return null;
  // Quem decide o toque é a camada de fora. A animada grava o estilo direto no elemento e, na web, o `none` ficaria preso.
  return (
    <View style={[cobre && StyleSheet.absoluteFill, escondida ? styles.preso : styles.solto]}>
      <Animated.View style={[cobre && StyleSheet.absoluteFill, estilo]}>{children}</Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  solto: { pointerEvents: 'box-none' },
  preso: { pointerEvents: 'none' },
  tela: { flex: 1, overflow: 'hidden' },
  rolagem: { flexGrow: 1, width: '100%', maxWidth: 430, alignSelf: 'center' },
  palco: { flexGrow: 1, paddingHorizontal: espaco.margem, paddingTop: 20 },
  vista: { flexGrow: 1, gap: 18 },
  embaixo: { position: 'absolute', left: 0, right: 0, paddingHorizontal: 14, maxWidth: 430, width: '100%', marginHorizontal: 'auto', pointerEvents: 'box-none' },
  pe: { position: 'absolute', left: -14, right: -14 },
  recado: { marginBottom: 30, zIndex: 1, pointerEvents: 'box-none' },
  mesa: { position: 'absolute', left: 0, right: 0, bottom: 0, pointerEvents: 'box-none' },
});
