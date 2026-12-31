import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { distancia, tempo } from '@/dominio/datas';
import { quantosVistos } from '@/dominio/provas';
import type { Diario } from '@/hoje/useDiario';
import type { Plano } from '@/plano/usePlano';
import { usePouso } from '@/tico/Palco';
import { BotaoDeTexto } from '@/ui/Botao';
import { BotaoRedondo } from '@/ui/BotaoRedondo';
import { Campo } from '@/ui/Campo';
import { Cartao } from '@/ui/Cartao';
import { FonteDosTopicos } from '@/ui/Fonte';
import { FormaDePasta } from '@/ui/FormaDePasta';
import { Icone } from '@/ui/Icone';
import { Linha } from '@/ui/Linha';
import { Entra } from '@/ui/Passagem';
import { cores, espaco, texto } from '@/ui/tokens';
import { tomDe } from '@/ui/tons';

import type { Provas } from './useProvas';

/** Uma matéria aberta: a pasta com a lista dela dentro. A orelha é o caminho de volta. */
export function Pasta({ d, v, p, m }: { d: Diario; v: Provas; p: Plano; m: NonNullable<Provas['pasta']> }) {
  const [novo, setNovo] = useState('');
  const { ref, onLayout } = usePouso({ tamanho: 84 });
  const tom = tomDe(m.nome, v.materias);
  const vistos = quantosVistos(m);
  const n = m.topicos.length;
  const estudado = v.tempoDe(m.nome);
  const poe = async () => {
    if (novo.trim() && (await v.poe(m.nome, novo))) setNovo('');
  };
  const quando = (id: string) => {
    const b = p.blocos.find((x) => x.topico === id && !x.feito_em);
    return b && `No plano: ${distancia(d.hoje, b.data).toLowerCase()}${b.hora ? `, ${b.hora}` : ''}`;
  };
  return (
    <>
      <Entra logo de="baixo">
        <View ref={ref} onLayout={onLayout} collapsable={false} style={styles.tico} />
        <FormaDePasta
          cor={tom.fundo}
          lado={0}
          pe={24}
          alturaDaOrelha={espaco.toque}
          orelha={
            <Pressable accessibilityRole="button" accessibilityLabel="Voltar pras matérias" onPress={v.fechaPasta} style={styles.volta}>
              <Icone nome="voltar" tamanho={20} cor={tom.letra} />
              <Text style={[styles.voltaLetra, { color: tom.letra }]}>Matérias</Text>
            </Pressable>
          }
          style={styles.dentro}>
          <View style={styles.topo}>
            <Text accessibilityRole="header" style={[styles.nome, { color: tom.letra }]}>
              {m.nome}
            </Text>
            <Text style={[texto.apoio, styles.conta, { color: tom.apoio }]}>{[n ? `${vistos} de ${n} vistos` : 'Nenhum tópico na lista', estudado && `${tempo(estudado)} de estudo`].filter(Boolean).join(', ')}</Text>
          </View>
          <Cartao style={styles.folha}>
            {m.topicos.map((t, i) => (
              <View key={t.id} style={i > 0 && styles.divisa}>
                <Linha titulo={t.titulo} detalhe={quando(t.id)} feito={t.visto} aoMarcar={() => v.marca(m.nome, t)} aoAbrir={() => d.setGaveta({ tipo: 'topico', id: t.id })} verbo="Abrir">
                  <Icone nome="seguinte" tamanho={18} cor={cores.apagado} />
                </Linha>
              </View>
            ))}
            <View style={styles.novo}>
              <View style={styles.cresce}>
                <Campo rotulo={n ? 'Mais um tópico' : 'Primeiro tópico'} placeholder="Provas anteriores" value={novo} onChangeText={setNovo} maxLength={120} returnKeyType="done" submitBehavior="submit" onSubmitEditing={() => void poe()} claro />
              </View>
              <BotaoRedondo icone="mais" rotulo="Pôr este tópico" fundo={novo.trim() ? cores.tinta : cores.bege} cor={novo.trim() ? cores.papel : cores.apagado} onPress={() => void poe()} />
            </View>
          </Cartao>
        </FormaDePasta>
      </Entra>
      {m.escondidos.length > 0 && <BotaoDeTexto onPress={() => v.trazDeVolta(m.nome)}>{m.escondidos.length === 1 ? 'Trazer de volta o que tirei' : `Trazer de volta os ${m.escondidos.length} que tirei`}</BotaoDeTexto>}
      <FonteDosTopicos fonte={v.fonte} noMeio />
    </>
  );
}

const styles = StyleSheet.create({
  // Ele pisa na borda da pasta, do lado que a orelha não ocupa.
  tico: { alignSelf: 'flex-end', width: 78, height: 84, marginRight: 24, marginBottom: -84 + espaco.toque - 16, zIndex: 1, pointerEvents: 'none' },
  volta: { minHeight: espaco.toque, marginHorizontal: -18, paddingLeft: 12, paddingRight: 20, flexDirection: 'row', alignItems: 'center', gap: 4 },
  voltaLetra: { fontFamily: 'Outfit_600SemiBold', fontSize: 15, lineHeight: 20 },
  dentro: { padding: 8, paddingTop: 14, paddingBottom: 10 },
  topo: { paddingHorizontal: 12, paddingBottom: 14, gap: 2 },
  nome: { fontFamily: 'Fredoka_600SemiBold', fontSize: 26, lineHeight: 31 },
  conta: { fontFamily: 'Outfit_600SemiBold' },
  folha: { borderRadius: 18, paddingVertical: 8, paddingLeft: 6, paddingRight: 14, gap: 0 },
  divisa: { borderTopWidth: 2, borderTopColor: cores.creme },
  novo: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingLeft: 10, paddingTop: 12, paddingBottom: 8 },
  cresce: { flex: 1 },
});
