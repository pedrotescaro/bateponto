import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { diaNaTela } from '@/dominio/datas';
import { idDoTopico } from '@/dominio/estudo';
import { porcento } from '@/dominio/provas';
import type { Diario } from '@/hoje/useDiario';
import { Barras } from '@/ui/Barras';
import { Cartao } from '@/ui/Cartao';
import { Cena } from '@/ui/Cena';
import { Fonte } from '@/ui/Fonte';
import { Papel } from '@/ui/Papel';
import { Entra, Passagem, type Sentido } from '@/ui/Passagem';
import { Pilula } from '@/ui/Seletor';
import { cores, texto } from '@/ui/tokens';

import type { Provas } from './useProvas';

const nomeDe = (c: Provas['levantamentos'][number]) => c.nome ?? c.materia;
const curtaData = (dia: string) => diaNaTela(dia).slice(0, 5);

/** O que já caiu, com a base à vista, e quanto cada matéria vale. Nada aqui é previsão. */
export function MaisCaiu({ d, v }: { d: Diario; v: Provas }) {
  const { levantamentos, fatias, prova } = v;
  const [qual, setQual] = useState<{ i: number; sentido: Sentido }>({ i: 0, sentido: 1 });
  const c = levantamentos[qual.i];
  const fala = c ? 'Isso já caiu. Não é promessa.' : 'Desta eu não achei levantamento.';
  return (
    <>
      <Cena fala={fala} />
      <Entra logo>
        <Papel style={styles.papel}>
          {c ? (
            <>
              {levantamentos.length > 1 && (
                <View accessibilityRole="radiogroup" accessibilityLabel="Matéria" style={styles.pilulas}>
                  {levantamentos.map((x, i) => (
                    <Pilula key={nomeDe(x)} nome={nomeDe(x)} escolhida={i === qual.i} fundo={cores.creme} onPress={() => setQual((q) => ({ i, sentido: i >= q.i ? 1 : -1 }))} />
                  ))}
                </View>
              )}
              <Passagem chave={nomeDe(c)} sentido={qual.sentido}>
                <Entra ordem={-1}>
                  <Levantamento c={c} d={d} v={v} />
                </Entra>
              </Passagem>
            </>
          ) : (
            <Text style={[texto.corpo, styles.letra]}>{v.doCatalogo ? 'Quando aparecer um com fonte, ele entra aqui.' : `Só mostro número com fonte, e de ${prova.nome} eu não tenho nenhuma.`}</Text>
          )}
        </Papel>
      </Entra>
      {fatias.length > 0 && v.quadro && (
        <Entra ordem={2}>
          <Cartao titulo="Quanto vale cada matéria">
            <Text style={[texto.apoio, styles.apagada]}>Porcentagem da prova objetiva.</Text>
            <Barras linhas={fatias.map((f) => ({ nome: f.nome, valor: f.fatia, rotulo: porcento(f.fatia), detalhe: `${f.questoes} questões${f.materias.length > 1 ? ` pras ${f.materias.length} matérias juntas` : ''}` }))} />
            <Text style={[texto.apoio, styles.apagada]}>Conta minha, com as questões e os pesos do edital.</Text>
            <Fonte url={v.quadro.fonte.url}>{`${v.quadro.fonte.titulo}. Conferido em ${curtaData(v.quadro.fonte.conferido_em)}`}</Fonte>
          </Cartao>
        </Entra>
      )}
    </>
  );
}

function Levantamento({ c, d, v }: { c: Provas['levantamentos'][number]; d: Diario; v: Provas }) {
  const abre = (a: (typeof c)['assuntos'][number]) => {
    const ids = a.topicos.map((t) => idDoTopico(v.chave, t.materia, t.titulo)).filter((id) => v.acha(id));
    if (!ids.length) return undefined;
    return () => d.setGaveta(ids.length === 1 ? { tipo: 'topico', id: ids[0] } : { tipo: 'assunto', nome: a.nome, ids });
  };
  return (
    <View style={styles.levantamento}>
      <View>
        <Text accessibilityRole="header" style={[texto.cartao, styles.letra]}>
          {nomeDe(c)}
        </Text>
        <Text style={[texto.apoio, styles.apagada]}>Porcentagem das questões desta matéria.</Text>
      </View>
      <Barras linhas={c.assuntos.map((a) => ({ nome: a.nome, valor: a.parte, rotulo: porcento(a.parte), onPress: abre(a) }))} />
      <Text style={[texto.apoio, styles.letra]}>
        {c.base}
        {c.fora > 0 && ` ${c.fora === 1 ? 'Um assunto ficou' : `${c.fora} assuntos ficaram`} de fora porque não ${c.fora === 1 ? 'está' : 'estão'} no edital do seu cargo.`}
      </Text>
      <Fonte url={c.fonte.url}>{`${c.fonte.titulo}. Conferido em ${curtaData(c.fonte.conferido_em)}`}</Fonte>
      {c.outro && (
        <View style={styles.outro}>
          <Text style={[texto.apoio, styles.forte]}>Nem todo mundo concorda</Text>
          <Text style={[texto.apoio, styles.letra]}>{c.outro.texto}</Text>
          {c.outro.fonte.url !== c.fonte.url && <Fonte url={c.outro.fonte.url}>{`${c.outro.fonte.titulo}. Conferido em ${curtaData(c.outro.fonte.conferido_em)}`}</Fonte>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  papel: { paddingTop: 42, paddingHorizontal: 18, paddingBottom: 30, gap: 18 },
  pilulas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  levantamento: { gap: 8 },
  letra: { color: cores.tinta },
  forte: { color: cores.tinta, fontFamily: 'Outfit_600SemiBold' },
  apagada: { color: cores.apagado },
  outro: { backgroundColor: cores.creme, borderRadius: 18, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, gap: 2 },
});
