import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { usePouso } from '@/tico/Palco';
import { Botao } from '@/ui/Botao';
import { Cabeca } from '@/ui/Cabeca';
import { Papel } from '@/ui/Papel';
import { Entra } from '@/ui/Passagem';
import { cores, texto } from '@/ui/tokens';

/** Abrindo os dados. Quase sempre é instantâneo, então só aparece se demorar. */
export function Abrindo() {
  const [demorou, setDemorou] = useState(false);
  useEffect(() => {
    const espera = setTimeout(() => setDemorou(true), 350);
    return () => clearTimeout(espera);
  }, []);
  if (!demorou) return null;
  return (
    <>
      <Cabeca titulo="Pegando seu *cartão*" />
      <Entra ordem={2} style={styles.espera}>
        <Papel>
          <View style={styles.dias}>
            {Array.from({ length: 7 }, (_, i) => (
              <View key={i} style={styles.vaga} />
            ))}
          </View>
        </Papel>
      </Entra>
    </>
  );
}

/** O banco do aparelho não abriu. Diz o que houve e o que fazer, sem prometer o que não dá pra saber. */
export function NaoAbriu({ deNovo }: { deNovo: () => void }) {
  const { ref, onLayout } = usePouso({ tamanho: 160 });
  return (
    <>
      <Cabeca titulo="O cartão *não abriu*" apoio="O aparelho não deixou ler os seus dados agora." />
      <View style={styles.cena}>
        <View ref={ref} onLayout={onLayout} collapsable={false} style={styles.pe} />
        <Papel style={styles.papel}>
          <Text style={[texto.corpo, styles.letra]}>{Platform.OS === 'web' ? 'Se o app estiver aberto em outra aba, fecha ela e tenta de novo.' : 'Fechar e abrir o app costuma resolver.'}</Text>
          {/* No navegador o banco só solta com a página nova. */}
          <Botao onPress={Platform.OS === 'web' ? () => location.reload() : deNovo}>Tentar de novo</Botao>
        </Papel>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  espera: { marginTop: 120 },
  dias: { flexDirection: 'row', gap: 4, paddingTop: 34 },
  vaga: { flex: 1, height: 58, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: '#E9C3CC' },
  cena: { flexGrow: 1, justifyContent: 'center' },
  pe: { alignSelf: 'center', width: 140, height: 160, marginBottom: -7, zIndex: 1 },
  papel: { paddingTop: 44, paddingHorizontal: 20, paddingBottom: 30, gap: 14 },
  letra: { color: cores.tinta, textAlign: 'center' },
});
