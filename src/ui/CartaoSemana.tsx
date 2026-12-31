import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DIAS, DIAS_CURTOS, tempoCurto } from '@/dominio/datas';

import { Folga } from './Folga';
import { Papel } from './Papel';
import { cores, texto } from './tokens';
import { vibraLeve } from './vibra';

type Props = {
  /** Minutos por dia, de domingo a sábado. Zero é folga. */
  metas: readonly number[];
  titulo: string;
  resumo: string;
  aoTocar?: (dia: number) => void;
};

/** O cartão de ponto da semana. Com `aoTocar`, cada dia alterna entre estudo e folga. */
export function CartaoSemana({ metas, titulo, resumo, aoTocar }: Props) {
  return (
    <Papel style={styles.papel}>
      <View style={styles.topo}>
        <Text style={[texto.cartao, styles.titulo]}>{titulo}</Text>
        <Text style={[texto.apoio, { color: cores.apagado }]}>{resumo}</Text>
      </View>
      <View style={styles.dias}>
        {metas.map((m, d) => {
          const [n, unidade] = tempoCurto(m);
          return (
            <Pressable
              key={d}
              accessibilityRole={aoTocar ? 'switch' : undefined}
              accessibilityState={aoTocar ? { checked: m > 0 } : undefined}
              aria-checked={aoTocar ? m > 0 : undefined}
              accessibilityLabel={`${DIAS[d]}, ${m > 0 ? `${n} ${unidade}` : 'folga'}`}
              disabled={!aoTocar}
              onPress={() => {
                vibraLeve();
                aoTocar?.(d);
              }}
              style={styles.dia}>
              <Text maxFontSizeMultiplier={1.2} style={[texto.apoio, styles.nome]}>
                {DIAS_CURTOS[d]}
              </Text>
              <View style={[styles.vaga, m > 0 && styles.comMeta]}>
                {m === 0 && <View style={styles.folga} />}
                {m === 0 ? (
                  <Folga />
                ) : (
                  <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.numero}>
                    {n}
                  </Text>
                )}
                {m > 0 && !!unidade && (
                  <Text maxFontSizeMultiplier={1.2} style={styles.unidade}>
                    {unidade}
                  </Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Papel>
  );
}

const styles = StyleSheet.create({
  papel: { paddingHorizontal: 10 },
  topo: { alignItems: 'center', marginBottom: 10, paddingHorizontal: 28 },
  titulo: { color: cores.tinta, fontSize: 19, lineHeight: 23, textAlign: 'center' },
  dias: { flexDirection: 'row', gap: 3 },
  dia: { flex: 1, alignItems: 'stretch', gap: 4 },
  nome: { color: cores.tinta, textAlign: 'center', fontSize: 13, lineHeight: 18 },
  vaga: { height: 54, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  comMeta: { backgroundColor: cores.palha },
  folga: { ...StyleSheet.absoluteFill, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: '#E9C3CC' },
  numero: { fontFamily: 'Fredoka_600SemiBold', fontSize: 17, lineHeight: 20, color: cores.tinta },
  unidade: { fontFamily: 'Outfit_500Medium', fontSize: 13, lineHeight: 15, color: cores.tinta },
});
