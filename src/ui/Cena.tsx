import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { usePouso } from '@/tico/Palco';

import { Balao } from './Balao';
import { BotaoCurto } from './Botao';
import { Entra } from './Passagem';

type Props = { fala: string; /** A resposta pro que ele perguntou, logo embaixo do balão. */ acao?: { nome: string; onPress: () => void }; /** Guarda o lugar da resposta, pra nada pular quando ela some. */ alta?: boolean; /** Quanto a borda em que ele pisa fica abaixo do topo da peça seguinte. */ degrau?: number; /** Quanto a fala demora. O padrão espera ele pousar. */ espera?: number };

/** O Tico em pé na borda do papel de baixo, falando pro lado. */
export function Cena({ fala, acao, alta = false, degrau = 0, espera = 480 }: Props) {
  const { height } = useWindowDimensions();
  const tamanho = alta ? 100 : height < 720 ? 74 : 92;
  const { ref, onLayout } = usePouso({ tamanho });
  return (
    <View style={[styles.cena, { minHeight: alta ? 112 : tamanho - 6 }]}>
      <View ref={ref} onLayout={onLayout} collapsable={false} style={{ width: tamanho * 0.92, height: tamanho, marginBottom: -6 - degrau }} />
      <View style={styles.fala}>
        <View style={styles.linha}>
          <Balao bico="esquerda" espera={espera}>
            {fala}
          </Balao>
        </View>
        {acao && (
          <Entra ordem={3}>
            <BotaoCurto onPress={acao.onPress}>{acao.nome}</BotaoCurto>
          </Entra>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // O papel vem logo embaixo, então a cena come o espaço entre os dois.
  cena: { flexDirection: 'row', alignItems: 'flex-end', gap: 14, paddingLeft: 22, marginBottom: -18, zIndex: 1 },
  fala: { flex: 1, alignSelf: 'stretch', alignItems: 'flex-start', gap: 8, paddingBottom: 12 },
  // A linha toda, pra fala antiga não quebrar enquanto some.
  linha: { alignSelf: 'stretch', flexDirection: 'row' },
});
