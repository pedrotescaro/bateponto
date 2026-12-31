import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import type { Lembrete } from '@/dominio/lembretes';
import { Caixa } from '@/ui/Linha';
import { cores, espaco, texto } from '@/ui/tokens';
import { vibraLeve } from '@/ui/vibra';

import type { Lembretes } from './useLembretes';

const PAPEIS = [cores.amarelo, cores.papel, cores.creme] as const;
const GIROS = [-1.4, 1.1, 0.7, -0.9, 1.5] as const;
/** O bilhete não troca de cor quando outro sai do mural. */
const jeito = (id: string) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
/** Uma ideia do tamanho, pra equilibrar as duas colunas. */
const peso = (l: Lembrete) => 3 + Math.ceil(l.titulo.length / 14) + Math.min(4, Math.ceil(l.nota.length / 20));

/** Bilhetes sem data, colados na parede em duas colunas. */
export function Mural({ l }: { l: Lembretes }) {
  const { width } = useWindowDimensions();
  const n = width < 340 ? 1 : 2;
  const colunas = Array.from({ length: n }, () => ({ alto: 0, lista: [] as Lembrete[] }));
  // O mais novo fica em cima.
  for (const b of [...l.bilhetesNoFiltro].reverse()) {
    const c = colunas.reduce((a, x) => (x.alto < a.alto ? x : a));
    c.lista.push(b);
    c.alto += peso(b);
  }
  return (
    <View style={styles.tudo}>
      <Text accessibilityRole="header" style={[texto.cartao, styles.titulo]}>
        Bilhetes
      </Text>
      <View style={styles.colunas}>
        {colunas.map((c, i) => (
          <View key={i} style={styles.coluna}>
            {c.lista.map((b) => (
              <Bilhete key={b.id} b={b} l={l} />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

function Bilhete({ b, l }: { b: Lembrete; l: Lembretes }) {
  const k = jeito(b.id);
  return (
    <Animated.View entering={b.id === l.novo ? FadeInUp.duration(360).delay(120) : undefined}>
      <View style={[styles.bilhete, { backgroundColor: PAPEIS[k % PAPEIS.length], transform: [{ rotate: `${GIROS[k % GIROS.length]}deg` }] }]}>
        <View style={[styles.fita, k % 2 ? styles.fitaTorta : null]} />
        <Pressable accessibilityRole="button" accessibilityLabel={`Mudar ${b.titulo}`} onPress={() => l.abre(b, null)} style={styles.textos}>
          <Text style={styles.nome}>{b.titulo}</Text>
          {!!b.nota && (
            <Text numberOfLines={5} style={[texto.apoio, styles.letra]}>
              {b.nota}
            </Text>
          )}
        </Pressable>
        <View style={styles.pe}>
          <Text style={[texto.apoio, styles.assunto]}>{b.assunto}</Text>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: false }}
            aria-checked={false}
            accessibilityLabel={b.titulo}
            onPress={() => {
              vibraLeve();
              l.marcaBilhete(b);
            }}>
            <Caixa feito={false} />
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tudo: { gap: 18 },
  titulo: { color: cores.tinta },
  colunas: { flexDirection: 'row', gap: 12 },
  coluna: { flex: 1, gap: 18 },
  bilhete: { borderRadius: 6, borderBottomRightRadius: 22, paddingTop: 18, paddingLeft: 14, paddingRight: 6, paddingBottom: 2 },
  fita: { position: 'absolute', top: -8, left: '34%', width: 46, height: 17, borderRadius: 2, backgroundColor: '#E36887B8' },
  fitaTorta: { left: '44%', transform: [{ rotate: '-4deg' }] },
  textos: { minHeight: espaco.toque, gap: 4, paddingRight: 8 },
  nome: { fontFamily: 'Outfit_600SemiBold', fontSize: 17, lineHeight: 22, color: cores.tinta },
  letra: { color: cores.tinta },
  pe: { flexDirection: 'row', alignItems: 'center' },
  assunto: { flex: 1, color: cores.tinta },
});
