import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { provasAbertas } from '@/conteudo/provas';
import { alternaFolga, metasDaSemana, mudaMinutos } from '@/dominio/abertura';
import { diaNaTela, paraDia, tempo } from '@/dominio/datas';
import type { Estado } from '@/tico/desenho';
import { Palco, usePouso } from '@/tico/Palco';
import { ABAS, type Aba, Barra } from '@/ui/Barra';
import { Balao } from '@/ui/Balao';
import { Botao } from '@/ui/Botao';
import { Cabeca } from '@/ui/Cabeca';
import { Campo } from '@/ui/Campo';
import { Cartao, Etiqueta } from '@/ui/Cartao';
import { CartaoSemana } from '@/ui/CartaoSemana';
import { Opcao } from '@/ui/Opcao';
import { Entra, Passagem, type Sentido, useCorQuePassa } from '@/ui/Passagem';
import { Passador } from '@/ui/Passador';
import { cores, espaco, texto } from '@/ui/tokens';

type PropsDaSecao = { reage: (e: Estado) => void };

const SECOES: Record<Aba, { titulo: string; apoio: string; fundo: string; tico: Estado; Conteudo: (p: PropsDaSecao) => React.ReactNode }> = {
  hoje: { titulo: 'O cartão de *hoje*', apoio: 'Cartão da semana e cartão simples.', fundo: cores.creme, tico: 'parado', Conteudo: SecaoHoje },
  plano: { titulo: 'Montar o *plano*', apoio: 'Opção e passador.', fundo: cores.rosa, tico: 'pensando', Conteudo: SecaoPlano },
  tico: { titulo: 'Falar com o *Poc*', apoio: 'Balão e pouso.', fundo: cores.blush, tico: 'ouvindo', Conteudo: SecaoTico },
  provas: { titulo: 'As suas *provas*', apoio: 'Vieram do catálogo, com fonte.', fundo: cores.creme, tico: 'foco', Conteudo: SecaoProvas },
  lembretes: { titulo: 'Um *lembrete* novo', apoio: 'Campo, erro e botão.', fundo: cores.rosa, tico: 'parado', Conteudo: SecaoLembretes },
};

/** Só pra desenvolvimento: as peças do app em cinco abas, com a passagem de uma pra outra. Nada daqui é guardado. */
export default function Pecas() {
  const [aba, setAba] = useState<Aba>('hoje');
  const [sentido, setSentido] = useState<Sentido>(1);
  const [cara, setCara] = useState<Estado | null>(null);
  const { bottom } = useSafeAreaInsets();
  const { titulo, apoio, fundo, tico, Conteudo } = SECOES[aba];
  const cor = useCorQuePassa(fundo);
  const estilo = useAnimatedStyle(() => ({ backgroundColor: cor.get() }));
  const troca = (nova: Aba) => {
    if (nova === aba) return;
    setSentido(ABAS.indexOf(nova) > ABAS.indexOf(aba) ? 1 : -1);
    setCara(null);
    setAba(nova);
  };
  return (
    <Animated.View style={[styles.tela, estilo]}>
      <StatusBar style="dark" />
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.tela}>
        <ScrollView contentContainerStyle={styles.rolagem} keyboardShouldPersistTaps="handled">
          <Palco estado={cara ?? tico} style={styles.palco}>
            <Passagem chave={aba} sentido={sentido} style={styles.secao}>
              <Cabeca titulo={titulo} apoio={apoio} />
              <Conteudo reage={setCara} />
            </Passagem>
          </Palco>
        </ScrollView>
        <View style={[styles.barra, { bottom: 16 + bottom }]}>
          <Barra ativa={aba} aoMudar={troca} />
        </View>
      </SafeAreaView>
    </Animated.View>
  );
}

function SecaoHoje() {
  const [folgas, setFolgas] = useState<number[]>([0]);
  const metas = metasDaSemana({ minutos: 45, folgas });
  const { ref, onLayout } = usePouso({ tamanho: 100, x: 0.8, y: 0.02 });
  return (
    <>
      <View ref={ref} onLayout={onLayout} collapsable={false} style={styles.comTico}>
        <Entra ordem={2}>
          <CartaoSemana metas={metas} titulo={`${tempo(metas.reduce((a, b) => a + b, 0))} na semana`} resumo="Toque num dia pra virar folga" aoTocar={(d) => setFolgas((f) => alternaFolga(f, d))} />
        </Entra>
      </View>
      <Entra ordem={3}>
        <Cartao titulo="Ler o capítulo 3">
          <Text style={[texto.corpo, styles.tinta]}>Das 19:00 às 19:45.</Text>
          <View style={styles.etiquetas}>
            <Etiqueta>Português</Etiqueta>
            <Etiqueta tom="palha">45 min</Etiqueta>
          </View>
        </Cartao>
      </Entra>
    </>
  );
}

function SecaoPlano({ reage }: PropsDaSecao) {
  const [escolha, setEscolha] = useState(0);
  const [minutos, setMinutos] = useState(45);
  return (
    <>
      <View style={[styles.lista, styles.comTicoPequeno]} accessibilityRole="radiogroup">
        {['Português', 'Raciocínio lógico', 'Informática'].map((o, i) => (
          <Opcao
            key={o}
            ordem={i}
            tico
            titulo={o}
            escolhida={escolha === i}
            onPress={() => {
              setEscolha(i);
              reage('parado');
            }}
          />
        ))}
      </View>
      <Entra ordem={5}>
        <Cartao>
          <Passador rotulo="Por dia" valor={tempo(minutos)} menos="Menos tempo" mais="Mais tempo" aoMudar={(s) => setMinutos((m) => mudaMinutos(m, s))} />
        </Cartao>
      </Entra>
    </>
  );
}

function SecaoTico({ reage }: PropsDaSecao) {
  const { ref, onLayout } = usePouso({ tamanho: 210 });
  return (
    <View style={styles.cena}>
      <Balao>Pode falar, eu anoto.</Balao>
      <Pressable ref={ref} onLayout={onLayout} accessibilityRole="button" accessibilityLabel="Tocar no Poc" onPress={() => reage('feliz')} style={styles.toque} />
    </View>
  );
}

function SecaoProvas() {
  const { ref, onLayout } = usePouso({ tamanho: 84, x: 0.84, y: 0.03 });
  const lista = provasAbertas(paraDia(new Date())).slice(0, 4);
  return (
    <View ref={ref} onLayout={onLayout} collapsable={false} style={[styles.lista, styles.comTico]}>
      {lista.map((p, i) => (
        <Entra key={p.id} ordem={i + 2}>
          <Cartao titulo={p.nome}>
            <Text style={[texto.corpo, styles.tinta]}>{diaNaTela(p.data)}</Text>
            <Etiqueta tom="palha">{`Banca ${p.banca}`}</Etiqueta>
          </Cartao>
        </Entra>
      ))}
    </View>
  );
}

function SecaoLembretes() {
  const [nome, setNome] = useState('');
  const [hora, setHora] = useState('25:00');
  const horaBoa = /^([01]\d|2[0-3]):[0-5]\d$/.test(hora);
  const { ref, onLayout } = usePouso({ tamanho: 130 });
  return (
    <>
      <Entra ordem={2}>
        <Campo rotulo="O que é" placeholder="Levar o documento" value={nome} onChangeText={setNome} />
      </Entra>
      <Entra ordem={3}>
        <Campo rotulo="Horário" value={hora} onChangeText={setHora} erro={horaBoa ? undefined : 'Esse horário não existe. Vai de 00:00 a 23:59.'} />
      </Entra>
      <Entra ordem={4}>
        <Botao desligado={!nome.trim() || !horaBoa} onPress={() => setNome('')}>
          Criar lembrete
        </Botao>
      </Entra>
      <View ref={ref} onLayout={onLayout} collapsable={false} style={styles.embaixo} />
    </>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  tinta: { color: cores.tinta },
  rolagem: { flexGrow: 1, width: '100%', maxWidth: 430, alignSelf: 'center' },
  palco: { flexGrow: 1, padding: espaco.margem, paddingTop: 24, paddingBottom: 132 },
  secao: { flexGrow: 1, gap: 20 },
  lista: { gap: 12 },
  comTico: { marginTop: 84 },
  comTicoPequeno: { marginTop: 40 },
  etiquetas: { flexDirection: 'row', gap: 8 },
  cena: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 28 },
  toque: { width: 190, height: 210 },
  embaixo: { flexGrow: 1, minHeight: 140 },
  barra: { position: 'absolute', left: 0, right: 0, paddingHorizontal: 14, maxWidth: 430, width: '100%', marginHorizontal: 'auto' },
});
