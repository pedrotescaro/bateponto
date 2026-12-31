import { useEffect, useRef } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { mostrador, porExtenso } from '@/dominio/cronometro';
import { faltam, paraDia } from '@/dominio/datas';
import { diaOuNovo } from '@/dominio/dia';
import { usePouso } from '@/tico/Palco';
import type { Estado } from '@/tico/desenho';
import { BotaoRedondo } from '@/ui/BotaoRedondo';
import { Cabeca } from '@/ui/Cabeca';
import { Entra } from '@/ui/Passagem';
import { cores } from '@/ui/tokens';
import { vibraBom } from '@/ui/vibra';

import { Barrinha } from './Painel';
import type { Diario } from './useDiario';
import { useSegundos } from './useSegundos';

/** O relógio andando. Só ele, o Tico quieto e o botão de parar, que fica na mesa. */
export function Foco({ d, reage }: { d: Diario; reage: (e: Estado, ms?: number) => void }) {
  const { height } = useWindowDimensions();
  const inicio = d.cronometro?.inicio ?? null;
  const segundos = useSegundos(inicio);
  const dia = diaOuNovo(d.dias, inicio ? paraDia(new Date(inicio)) : d.hoje, d.metas);
  const total = dia.minutos + segundos / 60;
  const chegou = dia.meta > 0 && total >= dia.meta;
  const { ref, onLayout } = usePouso({ tamanho: height < 720 ? 150 : 210 });

  // Bateu a meta com o relógio andando: ele comemora uma vez e volta a ficar quieto.
  const antes = useRef(chegou);
  useEffect(() => {
    if (chegou && !antes.current) {
      vibraBom();
      reage('feliz', 1100);
    }
    antes.current = chegou;
  }, [chegou, reage]);

  const resta = Math.ceil(dia.meta - total);
  return (
    <>
      <Entra>
        <BotaoRedondo icone="voltar" rotulo="Voltar pro cartão" onPress={() => d.setFoco(false)} />
      </Entra>
      <Cabeca titulo="Agora é *foco*" apoio={d.cronometro?.oque?.titulo ?? 'Pode largar o celular. Eu conto.'} />
      <Entra ordem={2} style={styles.relogio}>
        <Digitos segundos={segundos} />
        {(chegou || dia.meta > 0) && <Barrinha quanto={chegou ? 1 : total / dia.meta} />}
        <Text accessibilityLiveRegion="polite" style={styles.resta}>
          {chegou ? 'Meta batida. Pode parar quando quiser.' : dia.meta > 0 ? `${faltam(resta)} pro carimbo` : 'Hoje é folga. Tudo que vier é lucro.'}
        </Text>
      </Entra>
      <View style={styles.cena}>
        <View ref={ref} onLayout={onLayout} collapsable={false} style={styles.pe} />
      </View>
    </>
  );
}

/** Cada número tem a mesma largura: o relógio não treme quando muda. */
function Digitos({ segundos }: { segundos: number }) {
  const t = mostrador(segundos);
  const corpo = t.length > 5 ? 60 : 88;
  return (
    <View accessible accessibilityRole="timer" accessibilityLabel={porExtenso(segundos)} style={styles.digitos}>
      {[...t].map((c, i) => (
        <Text key={i} allowFontScaling={false} style={[styles.digito, { fontSize: corpo, lineHeight: corpo * 1.12, width: corpo * (c === ':' ? 0.3 : 0.62) }]}>
          {c}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  relogio: { gap: 12, paddingTop: 8 },
  digitos: { flexDirection: 'row', justifyContent: 'center' },
  digito: { fontFamily: 'Fredoka_600SemiBold', color: cores.papel, textAlign: 'center' },
  resta: { fontFamily: 'Outfit_500Medium', fontSize: 16, lineHeight: 24, color: cores.tinta, textAlign: 'center' },
  cena: { flexGrow: 1, minHeight: 160, justifyContent: 'flex-end', alignItems: 'center' },
  pe: { width: 180, height: 1 },
});
