import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import { novoId } from '@/dados/banco';
import { guardaCarta, tiraCarta } from '@/dados/caderno';
import { diaNaTela } from '@/dominio/datas';
import { type Carta, cartaNova } from '@/dominio/revisao';
import type { Diario } from '@/hoje/useDiario';
import type { Plano } from '@/plano/usePlano';
import type { Estado } from '@/tico/desenho';
import { Palco, TAMANHO_BASE } from '@/tico/Palco';
import { Botao, BotaoDeTexto } from '@/ui/Botao';
import { BotaoRedondo } from '@/ui/BotaoRedondo';
import { Cabeca } from '@/ui/Cabeca';
import { Cena } from '@/ui/Cena';
import { Mesa } from '@/ui/Mesa';
import { Entra, Passagem, useCorQuePassa } from '@/ui/Passagem';
import { Reparticao } from '@/ui/Reparticao';
import { COM_TECLADO, useMargens } from '@/ui/teclado';
import { cores, espaco, raio, texto } from '@/ui/tokens';
import { tomDe } from '@/ui/tons';

import { Escreve } from './Escreve';
import { Fim, QUEDA, Rever, tamanhoNoFim } from './Rever';
import { useRodada } from './useRodada';

type Props = { aberta: boolean; d: Diario; p: Plano; aoFechar: () => void };

/** A revisão ocupa a tela inteira, por cima da aba em que a pessoa estava. */
export function Revisao({ aberta, ...resto }: Props) {
  const reduzido = useReducedMotion();
  return (
    <Modal visible={aberta} onRequestClose={resto.aoFechar} animationType={reduzido ? 'fade' : 'slide'} statusBarTranslucent navigationBarTranslucent>
      <GestureHandlerRootView style={styles.cheia}>
        <Tela {...resto} />
      </GestureHandlerRootView>
    </Modal>
  );
}

type Onde = { tela: 'rever' } | { tela: 'lista' } | { tela: 'carta'; carta: Carta; de: 'rever' | 'lista' };

function Tela({ d, p, aoFechar }: Omit<Props, 'aberta'>) {
  const { top, bottom } = useMargens();
  const { height } = useWindowDimensions();
  const cartas = d.caderno?.cartas ?? [];
  const [onde, vai] = useState<Onde>({ tela: 'rever' });
  const [estado, setEstado] = useState<Estado>('parado');
  const relogio = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const reage = useCallback((e: Estado, ms?: number) => {
    clearTimeout(relogio.current);
    setEstado(e);
    if (ms) relogio.current = setTimeout(() => setEstado('parado'), ms);
  }, []);

  useEffect(() => () => clearTimeout(relogio.current), []);

  const rodada = useRodada(d, reage);
  const { acabou } = rodada;
  const recomeca = (das: readonly Carta[]) => {
    rodada.recomeca(das);
    vai({ tela: 'rever' });
  };
  const guarda = async (f: () => Promise<unknown>, de: 'rever' | 'lista') => {
    const depois = await d.aplica(f);
    if (!depois) return false;
    if (de === 'lista' && depois.cartas.length) vai({ tela: 'lista' });
    else recomeca(depois.cartas);
    return true;
  };
  const nova = () => vai({ tela: 'carta', de: onde.tela === 'lista' ? 'lista' : 'rever', carta: cartaNova(novoId(), p.chave, d.hoje) });
  const voltar = () => (onde.tela === 'carta' && onde.de === 'lista' ? vai({ tela: 'lista' }) : recomeca(cartas));

  const fundo = useCorQuePassa(onde.tela === 'rever' && acabou ? cores.blush : cores.creme);
  const estiloFundo = useAnimatedStyle(() => ({ backgroundColor: fundo.get() }));
  const revendo = onde.tela === 'rever' && rodada.fila.length > 0;
  const chave = onde.tela === 'carta' ? 'carta' : onde.tela === 'lista' ? 'lista' : revendo ? `rever${rodada.vez}${acabou ? 'fim' : ''}` : 'nada';
  const editando = onde.tela === 'carta' && cartas.some((c) => c.id === onde.carta.id);

  return (
    <Animated.View style={[styles.cheia, estiloFundo]}>
      <Reparticao />
      <Palco
        estado={estado}
        queda={(QUEDA * TAMANHO_BASE) / tamanhoNoFim(height)}
        aoBater={rodada.bateu}
        aoTerminar={() => reage('piscadela', 1600)}
        style={[styles.cheia, { paddingTop: top + 8 }]}>
        <View style={styles.barra}>
          <BotaoRedondo icone={onde.tela === 'rever' ? 'fechar' : 'voltar'} rotulo={onde.tela === 'rever' ? 'Fechar' : 'Voltar'} onPress={onde.tela === 'rever' ? aoFechar : voltar} />
          {revendo ? <Andamento feitas={rodada.respostas.length} total={rodada.fila.length} /> : <View style={styles.cheia} />}
          {onde.tela !== 'carta' && <BotaoRedondo icone="mais" rotulo="Nova carta" onPress={nova} />}
        </View>
        <Passagem chave={chave} sentido={onde.tela === 'rever' && !acabou ? -1 : 1} style={styles.cheia}>
          {onde.tela === 'carta' ? (
            <KeyboardAvoidingView behavior={COM_TECLADO} style={styles.cheia}>
              <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.rolagem, { paddingBottom: 24 + bottom }]}>
                <Cabeca titulo={editando ? 'Mudar a *carta*' : 'Carta *nova*'} />
                <Cena fala="Uma ideia só por carta." />
                <Entra ordem={2} style={styles.papel}>
                  <Escreve
                    key={onde.carta.id}
                    carta={onde.carta}
                    materias={p.materias}
                    aoGuardar={(c) => guarda(() => guardaCarta(c), onde.de)}
                    aoTirar={editando ? () => guarda(() => tiraCarta(onde.carta.id), onde.de) : undefined}
                  />
                </Entra>
              </ScrollView>
            </KeyboardAvoidingView>
          ) : onde.tela === 'lista' ? (
            <ScrollView contentContainerStyle={[styles.rolagem, { paddingBottom: 24 + bottom }]}>
              <Cabeca titulo="Minhas *cartas*" />
              <Cena fala="Toca numa pra mudar." />
              <View style={styles.lista}>
                {cartas.map((c, i) => (
                  <Entra key={c.id} ordem={i + 1}>
                    <Pressable accessibilityRole="button" onPress={() => vai({ tela: 'carta', carta: c, de: 'lista' })} style={({ pressed }) => [styles.item, pressed && styles.apertado]}>
                      <View style={[styles.aba, { backgroundColor: tomDe(c.materia, p.materias).fundo }]} />
                      <View style={styles.cheia}>
                        <Text numberOfLines={2} style={[texto.corpo, styles.forte]}>
                          {c.frente}
                        </Text>
                        <Text style={[texto.apoio, styles.apagada]}>
                          {c.materia} • {c.proxima_em <= d.hoje ? 'pra rever' : `volta ${diaNaTela(c.proxima_em).slice(0, 5)}`}
                        </Text>
                      </View>
                    </Pressable>
                  </Entra>
                ))}
              </View>
            </ScrollView>
          ) : revendo && acabou ? (
            <Fim rodada={rodada} hoje={d.hoje} aoFechar={aoFechar} />
          ) : revendo ? (
            <Rever rodada={rodada} materias={p.materias} aoVerTodas={() => vai({ tela: 'lista' })} />
          ) : (
            <Nada cartas={cartas} nova={nova} lista={() => vai({ tela: 'lista' })} />
          )}
        </Passagem>
      </Palco>
    </Animated.View>
  );
}

/** Sem carta pra hoje: ou ainda não tem nenhuma, ou está tudo visto. */
function Nada({ cartas, nova, lista }: { cartas: readonly Carta[]; nova: () => void; lista: () => void }) {
  const tem = cartas.length > 0;
  return (
    <>
      <View style={styles.vazia}>
        <Cabeca titulo={tem ? 'Nada pra *rever*' : 'Sua primeira *carta*'} apoio={tem ? `A próxima volta em ${diaNaTela(cartas[0].proxima_em).slice(0, 5)}.` : 'Pergunta de um lado, resposta do outro.'} />
        <View style={styles.pilha}>
          <Cena fala={tem ? 'Tudo revisto por hoje!' : 'O que escapar, eu trago de volta.'} />
          <Entra ordem={2} de="baixo" style={styles.cheia}>
            <Pressable accessibilityRole="button" accessibilityLabel={tem ? 'Escrever mais uma carta' : 'Escrever a primeira carta'} onPress={nova} style={styles.lugar}>
              <Text style={[texto.cartao, { color: cores.apagado }]}>Cabe uma carta aqui</Text>
            </Pressable>
          </Entra>
        </View>
      </View>
      <Mesa cor={cores.rosa}>
        <Botao onPress={nova}>Escrever uma carta</Botao>
        {tem && <BotaoDeTexto onPress={lista}>Minhas cartas</BotaoDeTexto>}
      </Mesa>
    </>
  );
}

/** Um quadradinho por carta, que se preenche. Com muita carta, uma barra só. */
function Andamento({ feitas, total }: { feitas: number; total: number }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={`${feitas} de ${total} cartas`} style={styles.andamento}>
      {total <= 12 ? (
        Array.from({ length: total }, (_, i) => <View key={i} style={[styles.casa, i < feitas && styles.casaCheia]} />)
      ) : (
        <View style={styles.casa}>
          <View style={[styles.casaCheia, styles.casa, { flex: 0, width: `${(feitas / total) * 100}%` }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cheia: { flex: 1 },
  barra: { width: '100%', maxWidth: 430, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: espaco.margem, marginBottom: 10 },
  andamento: { flex: 1, flexDirection: 'row', gap: 5 },
  casa: { flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(67, 20, 42, 0.14)', transitionProperty: 'backgroundColor', transitionDuration: 240 },
  casaCheia: { backgroundColor: cores.tinta },
  rolagem: { width: '100%', maxWidth: 430, alignSelf: 'center', paddingHorizontal: espaco.margem, gap: 12 },
  papel: { backgroundColor: cores.rosa, borderRadius: raio.cartao, padding: espaco.margem, gap: 14 },
  lista: { gap: 8 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, backgroundColor: cores.papel, borderRadius: raio.campo, padding: 14 },
  aba: { width: 26, height: 36, borderRadius: 7, transform: [{ rotate: '-6deg' }] },
  apertado: { transform: [{ scale: 0.98 }] },
  forte: { color: cores.tinta, fontFamily: 'Outfit_600SemiBold', lineHeight: 21 },
  apagada: { color: cores.apagado },
  vazia: { flex: 1, width: '100%', maxWidth: 430, alignSelf: 'center', paddingHorizontal: espaco.margem, paddingBottom: 46, gap: 10 },
  pilha: { flex: 1, gap: 12 },
  lugar: { flex: 1, maxHeight: 380, borderRadius: raio.cartao, borderWidth: 2.5, borderStyle: 'dashed', borderColor: cores.chiclete, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
