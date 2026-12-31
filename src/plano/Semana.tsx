import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { DIAS, DIAS_CURTOS, diaDaSemana, diaNaTela, tempo } from '@/dominio/datas';
import { diaOuNovo, situacao } from '@/dominio/dia';
import type { Bloco } from '@/dominio/lista';
import { trecho } from '@/dominio/plano';
import type { Diario } from '@/hoje/useDiario';
import { Marquinha } from '@/ui/Batido';
import { Cena } from '@/ui/Cena';
import { FonteDosTopicos } from '@/ui/Fonte';
import { Icone } from '@/ui/Icone';
import { Papel } from '@/ui/Papel';
import { Entra } from '@/ui/Passagem';
import { CURVA } from '@/ui/ritmo';
import { cores, espaco } from '@/ui/tokens';
import { tomDe } from '@/ui/tons';

import { noDia, type Plano } from './usePlano';

/** A semana num cartão de ponto: uma linha por dia, com o que está marcado nela. */
export function Semana({ d, p, aoAbrir }: { d: Diario; p: Plano; aoAbrir: (b: Bloco) => void }) {
  const acabou = p.semana[6] < d.hoje;
  const fala = acabou ? 'Essa semana já foi.' : p.semanaVazia ? (p.podeMontar ? 'Quer que eu monte?' : 'Toca num dia que eu anoto.') : p.podeMontar ? 'Ainda cabe estudo aqui.' : 'Semana no jeito.';
  // Só a semana recém-montada entra devagar, um dia de cada vez.
  const [montagens, setMontagens] = useState(p.montagem);
  const [montando, setMontando] = useState(false);
  if (montagens !== p.montagem) {
    setMontagens(p.montagem);
    setMontando(true);
  }
  let ordem = 0;
  return (
    <>
      <Cena fala={fala} alta={!acabou} acao={p.podeMontar ? { nome: p.semanaVazia ? 'Montar a semana' : 'Encher os vazios', onPress: () => void p.monta() } : undefined} />
      <Entra logo>
        <Papel style={styles.papel}>
          {p.semana.map((data, i) => {
            const semana = diaDaSemana(data);
            const eHoje = data === d.hoje;
            const dia = diaOuNovo(d.dias, data, d.metas);
            const lista = p.doDia(data);
            const bateu = data <= d.hoje && !!d.dias[data] && situacao(dia) === 'batido';
            return (
              <View key={data} style={[styles.linha, i > 0 && styles.divisa]}>
                <Pressable accessibilityRole="button" accessibilityLabel={`${eHoje ? 'Hoje, ' : ''}${DIAS[semana]}, ${diaNaTela(data).slice(0, 5)}${bateu ? ', batido' : ''}`} accessibilityHint="Abre o dia" onPress={() => p.abreDia(data)} style={({ pressed }) => [styles.dia, eHoje && styles.diaHoje, pressed && styles.apertado]}>
                  <Text maxFontSizeMultiplier={1.2} style={[styles.nome, eHoje && { color: cores.papel }]}>
                    {DIAS_CURTOS[semana]}
                  </Text>
                  <Text maxFontSizeMultiplier={1.2} style={[styles.numero, eHoje && { color: cores.papel }]}>
                    {Number(data.slice(8))}
                  </Text>
                </Pressable>
                <View style={styles.meio}>
                  {lista.map((b) => (
                    <Surge key={b.id} atraso={montando ? 160 + 130 * ordem++ : 0} parado={!montando}>
                      <Tira b={b} p={p} aoAbrir={() => aoAbrir(b)} />
                    </Surge>
                  ))}
                  {!lista.length &&
                    (data < d.hoje || dia.meta === 0 ? (
                      <Text style={styles.nada}>{dia.meta === 0 && !dia.minutos ? 'folga' : dia.minutos ? `${tempo(dia.minutos)} de estudo` : bateu ? 'dia batido' : 'nada marcado'}</Text>
                    ) : (
                      <Pressable accessibilityRole="button" accessibilityLabel={`Pôr um estudo ${semana % 6 === 0 ? 'no' : 'na'} ${DIAS[semana]}`} onPress={() => p.novo(data)} style={({ pressed }) => [styles.vaga, pressed && styles.apertado]}>
                        <Icone nome="mais" tamanho={18} cor={cores.apagado} />
                      </Pressable>
                    ))}
                </View>
                {bateu && <Marquinha largura={44} />}
              </View>
            );
          })}
        </Papel>
      </Entra>
      {p.catalogo?.fonte && (
        <Entra ordem={2}>
          <FonteDosTopicos fonte={p.catalogo.fonte} noMeio />
        </Entra>
      )}
    </>
  );
}

/** Um estudo na linha da semana. */
function Tira({ b, p, aoAbrir }: { b: Bloco; p: Plano; aoAbrir: () => void }) {
  const { width } = useWindowDimensions();
  const tom = tomDe(b.materia, p.materias);
  const feito = !!b.feito_em;
  const cor = feito ? cores.apagado : tom.letra;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[b.titulo, b.materia, b.hora ? trecho(noDia(b).inicio, b.minutos) : 'sem hora', feito && 'feito'].filter(Boolean).join(', ')}
      onPress={aoAbrir}
      style={({ pressed }) => [styles.tira, { backgroundColor: feito ? cores.creme : tom.fundo }, pressed && styles.apertado]}>
      {!!b.hora && width > 345 && (
        <Text maxFontSizeMultiplier={1.3} style={[styles.hora, { color: cor }]}>
          {b.hora}
        </Text>
      )}
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.titulo, { color: cor }]}>
        {b.titulo}
      </Text>
      {feito && <Marquinha largura={30} />}
    </Pressable>
  );
}

/** O papel cai no tracejado, que some por baixo. Um por vez, quando o Tico monta a semana. */
function Surge({ atraso, parado, children }: { atraso: number; parado: boolean; children: React.ReactNode }) {
  const reduzido = useReducedMotion();
  // Só importa como estava quando nasceu.
  const [seco] = useState(parado);
  const v = useSharedValue(seco ? 1 : 0);
  const espera = useRef(atraso);
  useEffect(() => {
    if (!seco) v.set(reduzido ? withTiming(1, { duration: 120 }) : withDelay(espera.current, withTiming(1, { duration: 340, easing: CURVA.chega })));
  }, [v, seco, reduzido]);
  const estilo = useAnimatedStyle(() => ({ opacity: Math.min(1, v.get() * 1.6), transform: [{ translateY: reduzido ? 0 : -14 * (1 - v.get()) }, { scale: reduzido ? 1 : 1.06 - 0.06 * v.get() }] }));
  const lugar = useAnimatedStyle(() => ({ opacity: 1 - v.get() }));
  return (
    <View>
      {!seco && <Animated.View style={[styles.lugar, lugar]} />}
      <Animated.View style={estilo}>{children}</Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  papel: { paddingTop: 34, paddingHorizontal: 12, paddingBottom: 20 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, minHeight: 60 },
  divisa: { borderTopWidth: 2, borderTopColor: cores.creme },
  dia: { width: espaco.toque, minHeight: espaco.toque, borderRadius: 14, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  diaHoje: { backgroundColor: cores.tinta },
  apertado: { transform: [{ scale: 0.97 }] },
  nome: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, lineHeight: 16, color: cores.apagado },
  numero: { fontFamily: 'Fredoka_600SemiBold', fontSize: 20, lineHeight: 24, color: cores.tinta },
  meio: { flex: 1, gap: 6 },
  tira: { minHeight: 44, borderRadius: 13, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 6 },
  hora: { fontFamily: 'Outfit_500Medium', fontSize: 14, lineHeight: 20, fontVariant: ['tabular-nums'] },
  titulo: { flex: 1, fontFamily: 'Outfit_600SemiBold', fontSize: 15, lineHeight: 20 },
  nada: { fontFamily: 'Outfit_500Medium', fontSize: 14, lineHeight: 20, color: cores.apagado, paddingLeft: 12 },
  lugar: { ...StyleSheet.absoluteFill, borderRadius: 13, borderWidth: 2, borderStyle: 'dashed', borderColor: '#D99AAB' },
  vaga: { minHeight: 44, borderRadius: 13, borderWidth: 2, borderStyle: 'dashed', borderColor: '#D99AAB', alignItems: 'center', justifyContent: 'center' },
});
