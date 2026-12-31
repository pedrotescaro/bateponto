import { useState } from 'react';
import { Text, View } from 'react-native';
import { achou } from './busca';
import { Campo } from './Campo';
import { Opcao } from './Opcao';
import { cores, texto } from './tokens';

export function Cargos({ cargos, escolhido, escolhe }: { cargos: readonly { nome: string }[]; escolhido: string; escolhe: (nome: string) => void }) {
  const [filtro, busca] = useState('');
  const lista = cargos.filter((c) => achou(filtro, c.nome));
  return (
    <>
      {cargos.length > 8 && <Campo rotulo="Buscar cargo" placeholder="Ex. Engenharia Civil" value={filtro} onChangeText={busca} autoCorrect={false} />}
      {!lista.length && <Text style={[texto.corpo, { color: cores.tinta }]}>Não achei esse cargo. Tente outra palavra.</Text>}
      <View style={{ gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel="Cargo">
        {lista.map((c, i) => (
          <Opcao key={c.nome} baixa ordem={i} titulo={c.nome} escolhida={escolhido === c.nome} onPress={() => escolhe(c.nome)} />
        ))}
      </View>
    </>
  );
}
