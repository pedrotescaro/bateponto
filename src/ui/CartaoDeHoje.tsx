import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { DIAS, diaDaSemana, diaNaTela } from '@/dominio/datas';

import { Batido } from './Batido';
import { Papel } from './Papel';
import { cores, raio, texto } from './tokens';
import { useBaque } from './useBaque';

type Props = { dia: string; batido: boolean; baixo?: boolean };

/** O cartão do dia, com o espaço do carimbo. Quando a batida chega, ele afunda e volta. */
export function CartaoDeHoje({ dia, batido, baixo = false }: Props) {
  const { cartao, tinta } = useBaque(batido);
  return (
    <Animated.View style={[styles.cartao, cartao]}>
      <Papel style={styles.papel}>
        <Text style={[texto.apoio, { color: cores.tinta }]}>
          {DIAS[diaDaSemana(dia)]}, {diaNaTela(dia).slice(0, 5)}
        </Text>
        <View style={[styles.vaga, baixo && styles.vagaBaixa, batido && styles.vagaCheia]}>
          {batido ? (
            <Animated.View style={tinta}>
              <Batido largura={baixo ? 140 : 168} />
            </Animated.View>
          ) : (
            <Text style={[texto.apoio, { color: cores.apagado }]}>carimbo de hoje</Text>
          )}
        </View>
      </Papel>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cartao: { width: 320, maxWidth: '100%', transformOrigin: '50% 100%' },
  papel: { alignItems: 'center', paddingTop: 28 },
  vaga: {
    marginTop: 10,
    minWidth: 196,
    minHeight: 88,
    borderRadius: raio.campo,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#E9C3CC',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  vagaBaixa: { minHeight: 70 },
  vagaCheia: { borderColor: 'transparent' },
});
