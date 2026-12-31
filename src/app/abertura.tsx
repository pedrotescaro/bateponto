import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Keyboard, KeyboardAvoidingView, ScrollView, type ScrollViewInstance, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Atrapalha, Nome, ObjetivoPasso, Oi, Ponto, type PropsDoPasso, ProvaPasso, tamanhoDoPonto, Tempo } from '@/abertura/passos';
import { SeuPlano } from '@/abertura/SeuPlano';
import { useAbertura } from '@/abertura/useAbertura';
import { guardaAbertura } from '@/dados/abertura';
import { provaDoCatalogo } from '@/conteudo/provas';
import { type Passo, passosDe, valePasso, vizinho } from '@/dominio/abertura';
import { paraDia } from '@/dominio/datas';
import type { Estado } from '@/tico/desenho';
import { Palco, TAMANHO_BASE } from '@/tico/Palco';
import { Botao } from '@/ui/Botao';
import { Mesa } from '@/ui/Mesa';
import { Entra, Passagem, type Sentido, Troca, useCorQuePassa } from '@/ui/Passagem';
import { Progresso } from '@/ui/Progresso';
import { Reparticao } from '@/ui/Reparticao';
import { COM_TECLADO } from '@/ui/teclado';
import { cores, espaco, texto } from '@/ui/tokens';

const TELAS: Record<Passo, { fundo: string; botao: string; Conteudo: (p: PropsDoPasso) => React.ReactNode }> = {
  oi: { fundo: cores.blush, botao: 'Bora começar', Conteudo: Oi },
  nome: { fundo: cores.creme, botao: 'Continuar', Conteudo: Nome },
  objetivo: { fundo: cores.rosa, botao: 'Continuar', Conteudo: ObjetivoPasso },
  prova: { fundo: cores.creme, botao: 'Continuar', Conteudo: ProvaPasso },
  atrapalha: { fundo: cores.rosa, botao: 'Ver meu plano', Conteudo: Atrapalha },
  tempo: { fundo: cores.vinho, botao: 'Continuar', Conteudo: Tempo },
  plano: { fundo: cores.creme, botao: 'Montar meu cartão', Conteudo: SeuPlano },
  ponto: { fundo: cores.blush, botao: 'Abrir meu cartão', Conteudo: Ponto },
};
/** Da base do Tico, em cima do papel, até o pé do espaço do carimbo. */
const QUEDA = 144;

export default function Abertura() {
  const router = useRouter();
  const { height: altura } = useWindowDimensions();
  const { r, muda, pronto, guardou, falhou, tentaDeNovo } = useAbertura();
  const [estado, setEstado] = useState<Estado>('parado');
  const [batido, setBatido] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erroFinal, setErroFinal] = useState(false);
  const [sentido, setSentido] = useState<Sentido>(1);
  const [dataErrada, setDataErrada] = useState(false);
  const volta = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const rolagem = useRef<ScrollViewInstance>(null);
  const olhar = useSharedValue<{ x: number; y: number } | null>(null);
  const pressao = useSharedValue(0);
  const hoje = paraDia(new Date());

  const { fundo, botao, Conteudo } = TELAS[r.passo];
  const forte = fundo === cores.blush;
  const escura = fundo === cores.vinho;
  const passos = passosDe(r.objetivo);
  const vale = valePasso(r, hoje, dataErrada, !!provaDoCatalogo(r.prova.modelo)?.cargos.some((c) => c.nome));

  const reage = useCallback((e: Estado, ms?: number) => {
    clearTimeout(volta.current);
    setEstado(e);
    if (ms) volta.current = setTimeout(() => setEstado('parado'), ms);
  }, []);
  useEffect(() => () => clearTimeout(volta.current), []);

  const anda = useCallback(
    (para: Sentido) => {
      Keyboard.dismiss();
      setSentido(para);
      olhar.set(null);
      pressao.set(0);
      setDataErrada(false);
      reage('parado');
      rolagem.current?.scrollTo({ y: 0, animated: false });
      muda((a) => ({ ...a, passo: vizinho(a, para) ?? a.passo }));
    },
    [muda, olhar, pressao, reage],
  );

  // No Android, o botão de voltar do aparelho volta uma pergunta.
  useEffect(() => {
    const ouvinte = BackHandler.addEventListener('hardwareBackPress', () => {
      if (r.passo === 'oi' || batido) return false;
      anda(-1);
      return true;
    });
    return () => ouvinte.remove();
  }, [r.passo, batido, anda]);

  const cor = useCorQuePassa(fundo);
  const estiloFundo = useAnimatedStyle(() => ({ backgroundColor: cor.get() }));

  if (falhou) return (
    <SafeAreaView style={[styles.tela, { backgroundColor: cores.creme, justifyContent: 'center', padding: espaco.margem, gap: 20 }]}>
      <Text style={styles.aviso}>Não consegui abrir suas respostas.</Text>
      <Botao onPress={tentaDeNovo}>Tentar de novo</Botao>
    </SafeAreaView>
  );
  if (!pronto) return <View style={[styles.tela, { backgroundColor: cores.blush }]} />;

  const carimba = () => {
    if (estado !== 'carimbando' && !batido) reage('carimbando');
  };
  const segue = () => {
    if (r.passo === 'ponto') {
      if (salvando || !r.concluida_em) return;
      setSalvando(true);
      guardaAbertura(r, (ok) => {
        setSalvando(false);
        setErroFinal(!ok);
        if (ok) router.replace('/entrar');
      }, true);
    }
    else if (vale) anda(1);
  };

  return (
    <Animated.View style={[styles.tela, estiloFundo]}>
      <StatusBar style={escura ? 'light' : 'dark'} />
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.tela}>
        <KeyboardAvoidingView behavior={COM_TECLADO} style={styles.tela}>
          <View style={styles.tela}>
            <Reparticao />
            <View style={styles.topo}>
              <Troca chave={r.passo !== 'oi' && !batido ? 'com' : 'sem'}>
                {r.passo !== 'oi' && !batido ? (
                  <Entra>
                    <Progresso etapa={r.passo === 'atrapalha' ? '2 de 3  ·  Seus desafios' : r.passo === 'plano' || r.passo === 'ponto' ? '3 de 3  ·  Seu plano' : '1 de 3  ·  Sua rotina'} passo={passos.indexOf(r.passo) + 1} total={passos.length} escura={escura} onVoltar={() => anda(-1)} />
                  </Entra>
                ) : null}
              </Troca>
            </View>
            <ScrollView ref={rolagem} style={[styles.tela, styles.acimaDaMesa]} contentContainerStyle={styles.rolagem} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
              // No último passo o cartão precisa estar à vista, mesmo com letra grande.
              onContentSizeChange={() => {
                if (r.passo === 'ponto') rolagem.current?.scrollToEnd({ animated: false });
              }}>
              <Palco
                style={styles.palco}
                estado={estado}
                olhar={olhar}
                pressao={pressao}
                queda={(QUEDA * TAMANHO_BASE) / tamanhoDoPonto(altura)}
                aoBater={() => {
                  setBatido(true);
                  muda((a) => ({ ...a, concluida_em: hoje }));
                }}
                aoTerminar={() => reage('piscadela', 1600)}>
                <Passagem chave={r.passo} sentido={sentido} style={[styles.passo, altura < 730 && { gap: 12 }]}>
                  <Conteudo {...{ r, hoje, muda, reage, segue, olhar, pressao, setDataErrada, batido, carimbando: estado === 'carimbando', carimba }} />
                </Passagem>
              </Palco>
            </ScrollView>
          </View>
          <Mesa cor={forte ? cores.creme : cores.blush}>
            {/* Um botão só em todo passo: a mesa não muda de altura no meio da troca. */}
            {r.passo === 'ponto' && !batido ? (
              <Botao tom="papel" onPress={carimba}>
                Prefiro só tocar
              </Botao>
            ) : (
              <Botao tom={r.passo === 'ponto' ? 'tinta' : 'amarelo'} icone="avancar" desligado={!vale || salvando} onPress={segue}>
                {botao}
              </Botao>
            )}
            {(!guardou || erroFinal) && (
              <Text accessibilityLiveRegion="polite" style={[texto.apoio, styles.aviso]}>
                Não consegui guardar no aparelho. Se fechar agora, as respostas somem.
              </Text>
            )}
          </Mesa>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  topo: { width: '100%', maxWidth: 430, alignSelf: 'center', paddingHorizontal: espaco.margem, paddingTop: 8, minHeight: 60 },
  acimaDaMesa: { marginBottom: 34 },
  rolagem: { flexGrow: 1, width: '100%', maxWidth: 430, alignSelf: 'center' },
  palco: { flexGrow: 1, paddingHorizontal: espaco.margem, paddingTop: 14, paddingBottom: 6 },
  passo: { flexGrow: 1, gap: 20 },
  aviso: { textAlign: 'center', color: cores.tinta, paddingVertical: 6 },
});
