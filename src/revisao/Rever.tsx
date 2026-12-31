import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { quandoVolta, resumoDaRevisao, revisa } from '@/dominio/revisao';
import { usePouso } from '@/tico/Palco';
import { Carimbo } from '@/ui/Batido';
import { Botao, BotaoDeTexto } from '@/ui/Botao';
import { Cabeca } from '@/ui/Cabeca';
import { Cena } from '@/ui/Cena';
import { Mesa } from '@/ui/Mesa';
import { Entra } from '@/ui/Passagem';
import { cores, espaco, raio, texto } from '@/ui/tokens';
import { tomDe } from '@/ui/tons';
import { useBaque } from '@/ui/useBaque';

import { DEGRAU, Ficha } from './Ficha';
import type { Rodada } from './useRodada';

type Props = { rodada: Rodada; materias: readonly string[]; aoVerTodas: () => void };

/** O baralho de hoje, uma carta por vez. */
export function Rever({ rodada, materias, aoVerTodas }: Props) {
  const { fila, respostas, virada, fala, passo, decide, volta, vira } = rodada;
  const [caixa, setCaixa] = useState<{ largura: number; altura: number }>();
  const n = respostas.length;
  return (
    <>
      <View style={styles.meio}>
        <Cabeca titulo="Você *lembra?*" />
        <View style={styles.pilha}>
          <Cena fala={fala} />
          <Entra ordem={2} de="baixo" style={styles.cheio}>
            <View style={styles.cheio} onLayout={({ nativeEvent: { layout: l } }) => setCaixa({ largura: l.width, altura: Math.min(440, l.height - DEGRAU * 2 - 6) })}>
              {caixa &&
                fila
                  .map((carta, i) => (i < n - 1 || i > n + 3 ? null : (
                    <Ficha
                      key={carta.id}
                      carta={carta}
                      ordem={i}
                      passo={passo}
                      foi={respostas[i]}
                      vez={i === n}
                      virada={i === n ? virada : i < n}
                      aoVirar={vira}
                      aoDecidir={decide}
                      tom={tomDe(carta.materia, materias)}
                      {...caixa}
                    />
                  )))}
            </View>
          </Entra>
        </View>
      </View>
      <Mesa cor={cores.rosa}>
        <View style={styles.botoes}>
          {/* Depois da última, os botões ficam como estavam até a tela mudar. */}
          {virada || n === fila.length ? (
            <>
              <Botao key="rever" compacto tom="papel" onPress={() => decide(false)}>
                Rever
              </Botao>
              <Botao compacto onPress={() => decide(true)}>
                Lembrei
              </Botao>
            </>
          ) : (
            <Botao compacto onPress={vira}>
              Ver resposta
            </Botao>
          )}
        </View>
        <BotaoDeTexto onPress={n ? volta : aoVerTodas}>{n ? 'Voltar uma carta' : 'Minhas cartas'}</BotaoDeTexto>
      </Mesa>
    </>
  );
}

/** Do lugar dele até o papel, em pontos. */
export const QUEDA = 78;
export const tamanhoNoFim = (altura: number) => (altura < 700 ? 88 : 116);

/** O recibo da revisão: o que foi e quando cada uma volta. Ele carimba em cima. */
export function Fim({ rodada, hoje, aoFechar }: { rodada: Rodada; hoje: string; aoFechar: () => void }) {
  const { fila, respostas, batida, volta } = rodada;
  const { height } = useWindowDimensions();
  const tamanho = tamanhoNoFim(height);
  const { ref, onLayout } = usePouso({ tamanho });
  const { cartao, tinta } = useBaque(batida);
  return (
    <>
      <View style={styles.meio}>
        <Cabeca titulo="Baralho em *dia*" apoio={resumoDaRevisao(respostas)} />
        <View style={[styles.cheio, styles.recibo]}>
          <View ref={ref} onLayout={onLayout} collapsable={false} style={{ width: tamanho * 0.92, height: tamanho, marginBottom: -6 }} />
          <Entra ordem={1} de="baixo" style={styles.papelArea}>
            <Animated.View style={[styles.papel, cartao]}>
              <View style={styles.marca}>
                <Animated.View style={tinta}>
                  <Carimbo largura={150}>EM DIA</Carimbo>
                </Animated.View>
              </View>
              <ScrollView tabIndex={Platform.OS === 'web' ? 0 : undefined} style={styles.lista} contentContainerStyle={{ paddingBottom: 14 }}>
                {fila.map((c, i) => (
                  <View key={c.id} accessible style={[styles.linha, i > 0 && styles.risco]}>
                    <Text numberOfLines={2} style={[texto.corpo, styles.nome]}>
                      {c.frente}
                    </Text>
                    <Text style={[texto.apoio, { color: cores.apagado }]}>volta {quandoVolta(revisa(c, respostas[i] ?? false, hoje).intervalo)}</Text>
                  </View>
                ))}
              </ScrollView>
            </Animated.View>
          </Entra>
        </View>
      </View>
      <Mesa>
        <Botao onPress={aoFechar}>Voltar pro cartão</Botao>
        <BotaoDeTexto onPress={volta}>Voltar uma carta</BotaoDeTexto>
      </Mesa>
    </>
  );
}

const styles = StyleSheet.create({
  meio: { flex: 1, width: '100%', maxWidth: 430, alignSelf: 'center', paddingHorizontal: espaco.margem, paddingBottom: 40, gap: 10 },
  cheio: { flex: 1 },
  // O `Cena` come 18 do que vem embaixo, pra ele pisar no papel.
  pilha: { flex: 1, gap: 12 },
  botoes: { flexDirection: 'row', gap: 10 },
  recibo: { alignItems: 'center' },
  papelArea: { alignSelf: 'stretch', flexShrink: 1 },
  papel: { backgroundColor: cores.papel, borderRadius: raio.cartao, flexShrink: 1, overflow: 'hidden' },
  marca: { height: 104, alignItems: 'center', justifyContent: 'center' },
  lista: { flexGrow: 0, flexShrink: 1, paddingHorizontal: espaco.margem },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingVertical: 6 },
  risco: { borderTopWidth: 1.5, borderTopColor: cores.palha },
  nome: { flex: 1, color: cores.tinta, lineHeight: 21 },
});
