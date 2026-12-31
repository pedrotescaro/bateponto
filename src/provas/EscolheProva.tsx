import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { ProvaDoCatalogo } from '@/conteudo/provas';
import { diaNaTela } from '@/dominio/datas';
import { BotaoDeTexto } from '@/ui/Botao';
import { achou } from '@/ui/busca';
import { Campo } from '@/ui/Campo';
import { Opcao } from '@/ui/Opcao';
import { cores, texto } from '@/ui/tokens';

/** Quantas aparecem antes de a pessoa procurar ou pedir o resto. */
const PRIMEIRAS = 6;

type Props = {
  lista: readonly ProvaDoCatalogo[];
  /** O id da escolhida, `outro` ou vazio. Com uma escolhida, as outras saem da frente. */
  escolhida: string;
  escolhe: (p: ProvaDoCatalogo) => void;
  outra: { titulo: string; apoio: string; onPress: () => void };
  tico?: boolean;
};

/** A lista de provas do catálogo, com busca. A saída pra digitar a própria prova fica sempre à mão. */
export function EscolheProva({ lista, escolhida, escolhe, outra, tico = false }: Props) {
  const [filtro, busca] = useState('');
  const [todas, mostraTodas] = useState(false);
  const buscando = !!filtro.trim();
  const achadas = escolhida ? lista.filter((p) => p.id === escolhida) : buscando ? lista.filter((p) => achou(filtro, `${p.nome} ${p.banca} ${p.busca ?? ''}`)) : lista;
  const naTela = escolhida || buscando || todas ? achadas : achadas.slice(0, PRIMEIRAS);
  const parada = buscando || todas;
  return (
    <View style={styles.tudo}>
      {!escolhida && lista.length > PRIMEIRAS && <Campo rotulo="Buscar prova" placeholder="Tribunal, polícia, banco, estado…" value={filtro} onChangeText={busca} autoCorrect={false} />}
      {!escolhida && buscando && (
        <Text accessibilityLiveRegion="polite" style={[texto.apoio, styles.letra]}>
          {!achadas.length ? 'Essa eu não tenho. Põe ela aqui embaixo.' : achadas.length === 1 ? 'Achei 1 prova' : `Achei ${achadas.length} provas`}
        </Text>
      )}
      <View style={styles.lista} accessibilityRole="radiogroup" accessibilityLabel="Prova">
        {naTela.map((p, i) => (
          <Opcao
            key={p.id}
            ordem={parada ? 0 : i}
            titulo={p.nome}
            apoio={`Banca ${p.banca}, ${p.data ? diaNaTela(p.data) : 'sem data'}`}
            escolhida={p.id === escolhida}
            tico={tico}
            onPress={() => escolhe(p)}
          />
        ))}
        {!escolhida && naTela.length < achadas.length && <BotaoDeTexto onPress={() => mostraTodas(true)}>{`Ver as ${achadas.length} provas`}</BotaoDeTexto>}
        {(!escolhida || escolhida === 'outro') && <Opcao ordem={parada ? 0 : naTela.length} titulo={outra.titulo} apoio={outra.apoio} escolhida={escolhida === 'outro'} tico={tico} onPress={outra.onPress} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tudo: { gap: 12 },
  lista: { gap: 10 },
  letra: { color: cores.tinta },
});
