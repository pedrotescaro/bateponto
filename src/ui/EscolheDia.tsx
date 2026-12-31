import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DIAS, DIAS_CURTOS, diaDaSemana, diaNaTela, MESES, semanasDoMes, somaMeses } from '@/dominio/datas';

import { BotaoRedondo } from './BotaoRedondo';
import { cores, raio, texto } from './tokens';
import { vibraLeve } from './vibra';

type Props = { passado?: boolean; hoje: string; escolhido: string | null; aoEscolher: (dia: string) => void };

/** Calendário pequeno pra escolher um dia de hoje em diante. */
export function EscolheDia({ passado = false, hoje, escolhido, aoEscolher }: Props) {
  const [mes, setMes] = useState(() => somaMeses(escolhido && (passado || escolhido > hoje) ? escolhido : hoje, 0));
  return (
    <View style={styles.folha}>
      <View style={styles.topo}>
        <BotaoRedondo icone="voltar" rotulo="Mês anterior" fundo={cores.palha} desligado={!passado && mes <= somaMeses(hoje, 0)} onPress={() => setMes(somaMeses(mes, -1))} />
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[texto.cartao, styles.mes]}>
          {MESES[Number(mes.slice(5, 7)) - 1].replace(/^./, (c) => c.toUpperCase())}
          {mes.slice(0, 4) !== hoje.slice(0, 4) && ` ${mes.slice(0, 4)}`}
        </Text>
        <BotaoRedondo icone="seguinte" rotulo="Mês seguinte" desligado={passado && mes >= somaMeses(hoje, 0)} fundo={cores.palha} onPress={() => setMes(somaMeses(mes, 1))} />
      </View>
      <View style={styles.semana}>
        {DIAS_CURTOS.map((n) => (
          <Text key={n} maxFontSizeMultiplier={1.15} style={styles.nome}>
            {n}
          </Text>
        ))}
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Dia" style={styles.dias}>
        {semanasDoMes(mes).map((s) => (
          <View key={s[0]} style={styles.semana}>
            {s.map((d) => {
              if (d.slice(0, 7) !== mes.slice(0, 7)) return <View key={d} style={styles.dia} />;
              const este = d === escolhido;
              const passou = passado ? d > hoje : d < hoje;
              return (
                <Pressable
                  key={d}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: este, disabled: passou }}
                  aria-checked={este}
                  disabled={passou}
                  accessibilityLabel={`${d === hoje ? 'Hoje, ' : ''}${DIAS[diaDaSemana(d)]}, ${diaNaTela(d).slice(0, 5)}`}
                  onPress={() => {
                    vibraLeve();
                    aoEscolher(d);
                  }}
                  style={({ pressed }) => [styles.dia, d === hoje && styles.hoje, este && styles.este, pressed && styles.apertado]}>
                  <Text maxFontSizeMultiplier={1.15} style={[styles.numero, passou && styles.passou, este && { color: cores.papel }]}>
                    {Number(d.slice(8))}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  folha: { backgroundColor: cores.papel, borderRadius: raio.cartao, padding: 12, gap: 8 },
  topo: { flexDirection: 'row', alignItems: 'center' },
  mes: { flex: 1, textAlign: 'center', color: cores.tinta },
  semana: { flexDirection: 'row' },
  nome: { flex: 1, textAlign: 'center', fontFamily: 'Outfit_500Medium', fontSize: 13, lineHeight: 18, color: cores.apagado },
  dias: { gap: 2 },
  dia: { flex: 1, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  hoje: { borderWidth: 2, borderColor: cores.tinta },
  este: { backgroundColor: cores.tinta },
  apertado: { transform: [{ scale: 0.94 }] },
  numero: { fontFamily: 'Fredoka_600SemiBold', fontSize: 18, lineHeight: 22, color: cores.tinta },
  passou: { color: '#C3A5B1' },
});
