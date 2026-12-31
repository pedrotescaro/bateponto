import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { DIAS, DIAS_CURTOS, diaDaSemana, diaNaTela, diasEntre } from '@/dominio/datas';
import { type DiaDeLembretes, nomeDaRepeticao, type Vez } from '@/dominio/lembretes';
import { deQuando } from '@/dominio/lista';
import { Etiqueta } from '@/ui/Cartao';
import { Linha } from '@/ui/Linha';
import { cores } from '@/ui/tokens';

import type { Lembretes } from './useLembretes';

/** Um lembrete na lista. A mesma linha no cartão de hoje e na aba. */
export function LinhaDoLembrete({ v, l, hoje }: { v: Vez; l: Lembretes; hoje: string }) {
  const { lembrete } = v;
  const detalhe = [deQuando(v, hoje), lembrete.repete && nomeDaRepeticao(lembrete.repete, lembrete.data ?? v.data), lembrete.assunto].filter(Boolean).join(', ');
  const linha = (
    <Linha titulo={v.titulo} detalhe={detalhe.replace(/^./, (c) => c.toUpperCase())} feito={!!v.feito_em} aoMarcar={() => l.marca(v)} aoAbrir={() => l.abre(lembrete, v)}>
      {!!v.hora && <Etiqueta tom="palha">{v.hora}</Etiqueta>}
    </Linha>
  );
  // O que a pessoa acabou de anotar cai do bloquinho.
  return lembrete.id === l.novo ? <Animated.View entering={FadeInUp.duration(360).delay(120)}>{linha}</Animated.View> : linha;
}

/** Um dia: a folhinha dele na esquerda e o que tem nele do lado. */
export function DiaDaLista({ dia, l, hoje }: { dia: DiaDeLembretes; l: Lembretes; hoje: string }) {
  const { data, vezes } = dia;
  const n = diasEntre(hoje, data);
  return (
    <View style={styles.dia}>
      <View accessible accessibilityRole="header" accessibilityLabel={`${n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : DIAS[diaDaSemana(data)]}, ${diaNaTela(data).slice(0, n > 330 ? 10 : 5)}`} style={styles.folhinha}>
        <Text maxFontSizeMultiplier={1.15} style={[styles.semana, n === 0 && { backgroundColor: cores.blush }]}>
          {DIAS_CURTOS[diaDaSemana(data)]}
        </Text>
        <Text maxFontSizeMultiplier={1.15} style={styles.numero}>
          {Number(data.slice(8))}
        </Text>
        <Text maxFontSizeMultiplier={1.15} style={styles.mes}>
          {MESES[Number(data.slice(5, 7)) - 1]}
        </Text>
      </View>
      <View style={styles.linhas}>
        {vezes.map((v) => (
          <LinhaDoLembrete key={v.id} v={v} l={l} hoje={hoje} />
        ))}
      </View>
    </View>
  );
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const styles = StyleSheet.create({
  dia: { flexDirection: 'row', gap: 6 },
  folhinha: { width: 50, alignSelf: 'flex-start', marginTop: 4, borderRadius: 14, backgroundColor: cores.creme, alignItems: 'center', paddingBottom: 5, overflow: 'hidden' },
  semana: { alignSelf: 'stretch', textAlign: 'center', backgroundColor: cores.amarelo, fontFamily: 'Outfit_600SemiBold', fontSize: 13, lineHeight: 20, color: cores.tinta },
  numero: { fontFamily: 'Fredoka_600SemiBold', fontSize: 22, lineHeight: 26, color: cores.tinta, fontVariant: ['tabular-nums'] },
  mes: { fontFamily: 'Outfit_500Medium', fontSize: 13, lineHeight: 15, color: cores.apagado },
  linhas: { flex: 1 },
});
