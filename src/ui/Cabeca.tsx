import { StyleSheet, Text, View } from 'react-native';

import { Entra, Troca } from './Passagem';
import { Titulo } from './Titulo';
import { cores, texto } from './tokens';

/** Título com a palavra marcada e uma linha de apoio embaixo. */
export function Cabeca({ titulo, apoio, escura = false }: { titulo: string; apoio?: string; escura?: boolean }) {
  return (
    <View style={styles.cabeca}>
      <Troca chave={titulo}>
        <Entra>
          <Titulo cor={escura ? cores.papel : cores.tinta}>{titulo}</Titulo>
        </Entra>
      </Troca>
      {!!apoio && (
        <Troca chave={apoio}>
          <Entra ordem={1}>
            <Text style={[texto.corpo, { color: escura ? cores.claro : cores.tinta }]}>{apoio}</Text>
          </Entra>
        </Troca>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ cabeca: { gap: 8 } });
