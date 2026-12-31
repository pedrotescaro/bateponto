import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import type { Carta } from '@/dominio/revisao';
import { Botao, BotaoDeTexto } from '@/ui/Botao';
import { Campo } from '@/ui/Campo';
import { cores, espaco, raio, texto } from '@/ui/tokens';

type Props = {
  carta: Carta;
  materias: readonly string[];
  /** Volta falso quando o aparelho não deixou guardar. */
  aoGuardar: (c: Carta) => Promise<boolean>;
  aoTirar?: () => Promise<boolean>;
};

/** Escrever ou mudar uma carta: pergunta de um lado, resposta do outro. */
export function Escreve({ carta, materias, aoGuardar, aoTirar }: Props) {
  const [c, muda] = useState(carta);
  const [certeza, pergunta] = useState(false);
  const [falhou, avisa] = useState(false);
  const guardando = useRef(false);
  const uma = async (f: () => Promise<boolean>) => {
    if (guardando.current) return;
    guardando.current = true;
    avisa(!(await f()));
    guardando.current = false;
  };
  return (
    <>
      <Campo rotulo="Pergunta" multiline value={c.frente} maxLength={400} onChangeText={(frente) => muda({ ...c, frente })} />
      <Campo rotulo="Resposta" multiline value={c.verso} maxLength={1200} onChangeText={(verso) => muda({ ...c, verso })} />
      <Campo rotulo="Matéria" value={c.materia} maxLength={100} onChangeText={(materia) => muda({ ...c, materia })} />
      {!!materias.length && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.fila} contentContainerStyle={styles.materias}>
          {materias.map((m) => {
            const esta = m === c.materia;
            return (
              <Pressable key={m} accessibilityRole="button" accessibilityLabel={`Matéria ${m}`} accessibilityState={{ selected: esta }} onPress={() => muda({ ...c, materia: m })} style={[styles.materia, esta && styles.esta]}>
                <Text style={[texto.apoio, { color: esta ? cores.papel : cores.tinta }]}>{m}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      {falhou && (
        <Text style={[texto.corpo, { color: cores.tinta }]} accessibilityLiveRegion="polite">
          O aparelho não deixou guardar. Tenta de novo?
        </Text>
      )}
      <Botao desligado={!c.frente.trim() || !c.verso.trim()} onPress={() => void uma(() => aoGuardar({ ...c, materia: c.materia.trim() || 'Geral' }))}>
        Guardar carta
      </Botao>
      {aoTirar && <BotaoDeTexto onPress={() => (certeza ? void uma(aoTirar) : pergunta(true))}>{certeza ? 'Confirmar exclusão' : 'Excluir carta'}</BotaoDeTexto>}
    </>
  );
}

const styles = StyleSheet.create({
  fila: { flexGrow: 0, marginHorizontal: -espaco.margem },
  materias: { gap: 8, paddingHorizontal: espaco.margem },
  materia: { minHeight: espaco.toque, justifyContent: 'center', paddingHorizontal: 16, borderRadius: raio.pilula, backgroundColor: cores.papel },
  esta: { backgroundColor: cores.tinta },
});
