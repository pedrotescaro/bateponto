import { Pressable, StyleSheet, Text, View } from 'react-native';

import { tempo } from '@/dominio/datas';
import { type MateriaDaProva, porcento, quantosVistos } from '@/dominio/provas';
import type { Diario } from '@/hoje/useDiario';
import { Cena } from '@/ui/Cena';
import { FonteDosTopicos } from '@/ui/Fonte';
import { FormaDePasta, ORELHA } from '@/ui/FormaDePasta';
import { Icone } from '@/ui/Icone';
import { Entra } from '@/ui/Passagem';
import { cores, espaco, texto } from '@/ui/tokens';
import { tomDe } from '@/ui/tons';
import { vibraLeve } from '@/ui/vibra';

import type { Provas } from './useProvas';

/** Onde fica a orelha de cada pasta. A primeira vai pra direita, porque o Tico pisa na esquerda. */
const LADOS = [1, 0, 0.55];
export const topicos = (n: number) => (n === 1 ? '1 tópico' : `${n} tópicos`);

/** A gaveta do arquivo: uma pasta por matéria, uma ficha por tópico. */
export function Materias({ d, v }: { d: Diario; v: Provas }) {
  const { lista, ideia, vistos, total } = v;
  const fala = ideia ? `Bora de ${ideia.materia}?${ideia.fatia ? ` Vale ${porcento(ideia.fatia)} da objetiva.` : ''}` : total ? 'Você já viu tudo daqui.' : 'Me conta o que cai que eu arquivo.';
  const nova = () => d.setGaveta({ tipo: 'novaMateria' });
  return (
    <>
      <Cena fala={fala} alta degrau={lista.length ? ORELHA : 0} acao={ideia ? { nome: 'Abrir a pasta', onPress: () => v.abrePasta(ideia.materia) } : total ? undefined : { nome: 'Pôr uma matéria', onPress: nova }} />
      <View>
        <View style={styles.pastas}>
          {lista.map((m, i) => (
            <Entra key={m.nome} ordem={i} style={i > 0 && styles.porCima}>
              <Pasta m={m} v={v} lado={LADOS[i % 3]} />
            </Entra>
          ))}
        </View>
        {/* A frente da gaveta, com a etiqueta no porta-cartão. */}
        <Entra logo style={[styles.frente, !lista.length && styles.sozinha]}>
          <View style={styles.porta}>
            <Text style={styles.conta}>{total ? `${vistos} de ${total}` : 'Vazia'}</Text>
            <Text style={[texto.apoio, styles.deQue]}>{total ? 'tópicos vistos' : 'ainda sem matéria'}</Text>
          </View>
          {lista.length > 0 && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                vibraLeve();
                nova();
              }}
              style={({ pressed }) => [styles.puxador, pressed && styles.apertada]}>
              <Icone nome="mais" tamanho={18} />
              <Text style={styles.puxadorLetra}>Outra matéria</Text>
            </Pressable>
          )}
        </Entra>
      </View>
      <Entra ordem={3}>
        <FonteDosTopicos fonte={v.fonte} noMeio />
      </Entra>
    </>
  );
}

function Pasta({ m, v, lado }: { m: MateriaDaProva; v: Provas; lado: number }) {
  const tom = tomDe(m.nome, v.materias);
  const vistos = quantosVistos(m);
  const n = m.topicos.length;
  const questoes = v.fatias.find((f) => f.materias.length === 1 && f.nome === m.nome)?.questoes;
  const estudado = v.tempoDe(m.nome);
  const conta = n ? `${vistos} de ${n}` : 'Sem tópicos';
  const orelha = questoes ? `${questoes} questões` : topicos(n);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[m.nome, questoes && orelha, n ? `${conta} tópicos vistos` : conta, estudado && `${tempo(estudado)} de estudo`].filter(Boolean).join(', ')}
      accessibilityHint="Abre a pasta"
      onPress={() => {
        vibraLeve();
        v.abrePasta(m.nome);
      }}
      style={({ pressed }) => [styles.pasta, pressed && styles.puxada]}>
      <FormaDePasta cor={tom.fundo} lado={lado} orelha={<Text style={[styles.orelha, { color: tom.apoio }]}>{orelha}</Text>} style={styles.dentro}>
        <View style={styles.linha}>
          <Text style={[styles.nome, { color: tom.letra }]}>{m.nome}</Text>
          <Text style={[texto.apoio, styles.quantos, { color: tom.apoio }]}>{conta}</Text>
        </View>
        {n > 0 && (
          <View style={styles.fichas} aria-hidden importantForAccessibility="no-hide-descendants">
            {m.topicos.map((t) => (
              <View key={t.id} style={styles.ficha}>
                <View style={[styles.furo, { backgroundColor: tom.letra }, t.visto && styles.cheia]} />
                {t.visto && <Icone nome="certo" tamanho={11} cor={tom.fundo} />}
              </View>
            ))}
          </View>
        )}
        {estudado > 0 && <Text style={[texto.apoio, { color: tom.apoio }]}>{tempo(estudado)} de estudo</Text>}
      </FormaDePasta>
    </Pressable>
  );
}

const POR_BAIXO = ORELHA + 20;

const styles = StyleSheet.create({
  pastas: { paddingHorizontal: 8 },
  // A de trás passa por baixo da orelha e do canto redondo da próxima.
  porCima: { marginTop: -POR_BAIXO },
  pasta: { transitionProperty: 'transform', transitionDuration: 160 },
  puxada: { transform: [{ translateY: -5 }] },
  dentro: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: POR_BAIXO + 12, gap: 10 },
  linha: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 12 },
  nome: { flexGrow: 1, flexShrink: 1, flexBasis: 150, fontFamily: 'Fredoka_600SemiBold', fontSize: 21, lineHeight: 26 },
  quantos: { fontFamily: 'Outfit_600SemiBold', fontVariant: ['tabular-nums'] },
  orelha: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, lineHeight: 18 },
  fichas: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  ficha: { width: 15, height: 15, alignItems: 'center', justifyContent: 'center' },
  furo: { ...StyleSheet.absoluteFill, borderRadius: 5, opacity: 0.2 },
  cheia: { opacity: 1 },
  frente: { marginTop: -POR_BAIXO, borderRadius: 24, borderTopLeftRadius: 14, borderTopRightRadius: 14, backgroundColor: cores.tinta, padding: 14, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  sozinha: { marginTop: 0 },
  porta: { flexGrow: 1, backgroundColor: cores.papel, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8 },
  conta: { fontFamily: 'Fredoka_600SemiBold', fontSize: 22, lineHeight: 26, color: cores.tinta, fontVariant: ['tabular-nums'] },
  deQue: { color: cores.apagado },
  puxador: { minHeight: espaco.toque, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: espaco.toque / 2, backgroundColor: cores.amarelo, paddingLeft: 14, paddingRight: 18, paddingVertical: 10 },
  puxadorLetra: { fontFamily: 'Outfit_600SemiBold', fontSize: 15, lineHeight: 20, color: cores.tinta },
  apertada: { transform: [{ scale: 0.97 }] },
});
