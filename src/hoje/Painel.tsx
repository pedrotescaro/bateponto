import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useDerivedValue, withTiming } from 'react-native-reanimated';

import { mostrador, porExtenso } from '@/dominio/cronometro';
import { tempo } from '@/dominio/datas';
import { falta } from '@/dominio/dia';
import { Botao } from '@/ui/Botao';
import { BotaoRedondo } from '@/ui/BotaoRedondo';
import type { NomeDeIcone } from '@/ui/Icone';
import { CURVA } from '@/ui/ritmo';
import { cores, espaco, fontes, raio } from '@/ui/tokens';

import type { Diario } from './useDiario';
import { useSegundos } from './useSegundos';

type Quadro = { rotulo: string; valor: string; botao: string; icone: NomeDeIcone; faz: () => void };

/** O relógio de ponto: a meta, quanto falta e a ação do momento. */
export function Painel({ d }: { d: Diario }) {
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const compacto = height - top - bottom < 840 || width < 360;
  const segundos = useSegundos(d.cronometro?.inicio ?? null);
  const comeca = () => d.comeca(null);
  const q: Quadro = d.cronometro
    ? { rotulo: d.cronometro.oque?.titulo ?? 'Estudando', valor: mostrador(segundos), botao: 'Abrir o relógio', icone: 'relogio', faz: () => d.setFoco(true) }
    : d.como === 'batido' || d.batendo
      ? { rotulo: d.dia.minutos ? 'Estudado hoje' : 'Meta do dia', valor: d.dia.minutos || d.dia.meta ? tempo(d.dia.minutos || d.dia.meta) : 'Folga', botao: 'Estudar mais', icone: 'tocar', faz: comeca }
      : d.como === 'nao' && !d.passou && falta(d.dia)
        ? { rotulo: 'Ficou faltando', valor: tempo(falta(d.dia)), botao: 'Jogar pra amanhã', icone: 'avancar', faz: d.passaPraAmanha }
        : d.como === 'nao'
          ? { rotulo: 'Meta de amanhã', valor: d.amanha ? tempo(d.amanha) : 'Folga', botao: 'Estudar um pouco', icone: 'tocar', faz: comeca }
          : d.como === 'folga'
            ? { rotulo: 'Meta do dia', valor: 'Folga', botao: 'Estudar mesmo assim', icone: 'tocar', faz: comeca }
            : { rotulo: d.dia.minutos ? 'Estudado hoje' : 'Meta de hoje', valor: tempo(d.dia.minutos || d.dia.meta), botao: 'Começar', icone: 'tocar', faz: comeca };

  const feitos = d.dia.minutos + (d.cronometro ? segundos / 60 : 0);
  const quanto = d.dia.meta ? Math.min(1, feitos / d.dia.meta) : feitos > 0 ? 1 : 0;
  return (
    <View style={[styles.painel, compacto && styles.compacto]}>
      <View style={styles.linha}>
        <View style={styles.textos}>
          <Text testID="rotulo-da-meta" numberOfLines={1} style={styles.rotulo}>
            {q.rotulo}
          </Text>
          <Text maxFontSizeMultiplier={1.4} accessibilityLabel={d.cronometro ? porExtenso(segundos) : undefined} style={[styles.valor, compacto && { fontSize: 30, lineHeight: 34 }]}>
            {q.valor}
          </Text>
        </View>
        <BotaoRedondo icone="lapis" rotulo="Mudar a meta" onPress={() => d.setGaveta({ tipo: 'meta' })} fundo={cores.tinta} cor={cores.papel} />
      </View>
      <Barrinha quanto={quanto} />
      <View style={{ flexDirection: compacto ? 'row' : 'column', gap: 8 }}>
        <Botao compacto={compacto} tom="amarelo" icone={compacto && q.botao.length > 9 ? undefined : q.icone} onPress={q.faz}>
          {q.botao}
        </Botao>
        <Botao compacto={compacto} tom="papel" icone={compacto ? undefined : 'mais'} onPress={() => d.setGaveta({ tipo: 'registro', data: d.hoje })}>
          Adicionar tempo
        </Botao>
      </View>
    </View>
  );
}

/** Quanto da meta já foi. */
export function Barrinha({ quanto, rotulo = 'Meta de hoje' }: { quanto: number; rotulo?: string }) {
  const v = useDerivedValue(() => withTiming(quanto, { duration: 420, easing: CURVA.anda }), [quanto]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ translateX: `${(v.get() - 1) * 100}%` }] }));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={rotulo}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(quanto * 100) }}
      style={styles.trilho}>
      <Animated.View style={[styles.cheio, estilo]} />
    </View>
  );
}

const styles = StyleSheet.create({
  painel: { backgroundColor: cores.blush, borderRadius: raio.cartao, padding: 16, paddingTop: 14, gap: 12 },
  compacto: { padding: 12, paddingTop: 8, gap: 6 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  textos: { flex: 1, paddingLeft: 4 },
  // Branco no blush dá 3,2 de contraste. Só passa em letra grande e grossa: não diminua.
  rotulo: { fontFamily: fontes.textoForte, fontSize: 18, lineHeight: 24, color: cores.papel },
  valor: { fontFamily: fontes.titulo, fontSize: 38, lineHeight: 44, color: cores.papel, fontVariant: ['tabular-nums'] },
  trilho: { height: 10, borderRadius: 5, backgroundColor: 'rgba(67,20,42,0.2)', overflow: 'hidden', marginHorizontal: espaco.margem - 16 },
  cheio: { ...StyleSheet.absoluteFill, borderRadius: 5, backgroundColor: cores.amarelo },
});
