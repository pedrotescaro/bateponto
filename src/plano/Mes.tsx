import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DIAS, DIAS_CURTOS, diaDaSemana, diaNaTela, semanasDoMes, tempo } from '@/dominio/datas';
import { situacao } from '@/dominio/dia';
import type { Diario } from '@/hoje/useDiario';
import { Marquinha } from '@/ui/Batido';
import { Cartao } from '@/ui/Cartao';
import { Cena } from '@/ui/Cena';
import { Entra } from '@/ui/Passagem';
import { cores, raio } from '@/ui/tokens';
import { tomDe } from '@/ui/tons';

import { estudos, type Plano } from './usePlano';

/** O calendário de mesa. Cada quadrado abre o dia. */
export function Mes({ d, p }: { d: Diario; p: Plano }) {
  const mes = p.dia.slice(0, 7);
  const semanas = semanasDoMes(p.dia);
  const doMes = p.blocos.filter((b) => b.data.startsWith(mes));
  const temProva = p.prova?.data.startsWith(mes);
  const porMateria = Object.entries(
    doMes.reduce<Record<string, number>>((a, b) => {
      const nome = b.materia || 'Sem matéria';
      a[nome] = (a[nome] ?? 0) + b.minutos;
      return a;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  return (
    <>
      <Cena fala={temProva && p.prova ? `Dia ${Number(p.prova.data.slice(8))} é a prova.` : 'Toca num dia pra abrir.'} />
      <Entra logo>
        <View style={styles.folha}>
          <View style={[styles.argola, { right: '43%' }]} />
          <View style={[styles.argola, { right: '14%' }]} />
          <View style={styles.topo}>
            {DIAS_CURTOS.map((n) => (
              <Text key={n} maxFontSizeMultiplier={1.15} style={styles.nome}>
                {n}
              </Text>
            ))}
          </View>
          <View style={styles.dias}>
            {semanas.map((s) => (
              <View key={s[0]} style={styles.semana}>
                {s.map((data) => {
                  if (!data.startsWith(mes)) return <View key={data} style={styles.dia} />;
                  const lista = p.doDia(data);
                  const eProva = data === p.prova?.data;
                  const bateu = data <= d.hoje && !!d.dias[data] && situacao(d.dias[data]) === 'batido';
                  return (
                    <Pressable
                      key={data}
                      accessibilityRole="button"
                      accessibilityLabel={`${data === d.hoje ? 'Hoje, ' : ''}${DIAS[diaDaSemana(data)]}, ${diaNaTela(data).slice(0, 5)}, ${eProva ? `prova: ${p.prova?.nome}, ` : ''}${lista.length ? estudos(lista.length) : 'nada marcado'}${bateu ? ', batido' : ''}`}
                      onPress={() => p.abreDia(data)}
                      style={({ pressed }) => [styles.dia, lista.length > 0 && { backgroundColor: cores.creme }, data === d.hoje && styles.hoje, eProva && { backgroundColor: cores.tinta }, pressed && styles.apertado]}>
                      <Text maxFontSizeMultiplier={1.15} style={[styles.numero, eProva && { color: cores.amarelo }]}>
                        {Number(data.slice(8))}
                      </Text>
                      <View style={styles.sinais}>
                        {eProva ? (
                          <Text maxFontSizeMultiplier={1} style={styles.prova}>
                            prova
                          </Text>
                        ) : bateu ? (
                          <Marquinha largura={26} />
                        ) : (
                          lista.slice(0, 3).map((b) => <View key={b.id} style={[styles.sinal, { backgroundColor: tomDe(b.materia, p.materias).fundo }]} />)
                        )}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      </Entra>
      {porMateria.length > 0 && (
        <Entra ordem={2}>
          <Cartao titulo="Tempo por matéria">
            {porMateria.map(([nome, min]) => {
              const tom = tomDe(nome === 'Sem matéria' ? '' : nome, p.materias);
              return (
                <View key={nome} accessible accessibilityLabel={`${nome}, ${tempo(min)}`} style={styles.materia}>
                  <View style={styles.materiaTopo}>
                    <Text style={styles.materiaNome}>{nome}</Text>
                    <Text style={styles.materiaTempo}>{tempo(min)}</Text>
                  </View>
                  <View style={styles.trilho}>
                    <View style={[styles.barra, { width: `${(100 * min) / porMateria[0][1]}%`, backgroundColor: tom.fundo }]} />
                  </View>
                </View>
              );
            })}
          </Cartao>
        </Entra>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  folha: { backgroundColor: cores.papel, borderRadius: raio.cartao },
  // As duas ficam pra direita: na esquerda quem pisa é o Tico.
  argola: { position: 'absolute', top: -7, width: 10, height: 18, borderRadius: 5, backgroundColor: cores.vinho, zIndex: 1 },
  topo: { flexDirection: 'row', backgroundColor: cores.blush, borderTopLeftRadius: raio.cartao, borderTopRightRadius: raio.cartao, paddingHorizontal: 8, paddingTop: 16, paddingBottom: 8 },
  nome: { flex: 1, textAlign: 'center', fontFamily: 'Outfit_600SemiBold', fontSize: 13, lineHeight: 18, color: cores.tinta },
  dias: { padding: 8, gap: 3 },
  semana: { flexDirection: 'row', gap: 3 },
  dia: { flex: 1, height: 54, borderRadius: 12, alignItems: 'center', paddingTop: 6, gap: 1 },
  hoje: { borderWidth: 2, borderColor: cores.tinta, paddingTop: 4 },
  apertado: { transform: [{ scale: 0.95 }] },
  numero: { fontFamily: 'Fredoka_600SemiBold', fontSize: 17, lineHeight: 21, color: cores.tinta },
  sinais: { height: 20, flexDirection: 'row', alignItems: 'center', gap: 3 },
  sinal: { width: 9, height: 9, borderRadius: 5 },
  prova: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, lineHeight: 16, color: cores.amarelo },
  materia: { gap: 5 },
  materiaTopo: { flexDirection: 'row', gap: 12 },
  materiaNome: { flex: 1, fontFamily: 'Outfit_600SemiBold', fontSize: 15, lineHeight: 20, color: cores.tinta },
  materiaTempo: { fontFamily: 'Outfit_500Medium', fontSize: 15, lineHeight: 20, color: cores.apagado, fontVariant: ['tabular-nums'] },
  trilho: { height: 12, borderRadius: 6, backgroundColor: cores.creme, overflow: 'hidden' },
  barra: { height: 12, borderRadius: 6 },
});
