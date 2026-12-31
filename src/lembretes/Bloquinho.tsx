import { type ReactNode, useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { entende, type Entendido } from '@/dominio/entende';
import type { Estado } from '@/tico/desenho';
import { BotaoCurto } from '@/ui/Botao';
import { Cena } from '@/ui/Cena';
import { Icone } from '@/ui/Icone';
import { Entra } from '@/ui/Passagem';
import { cores, espaco } from '@/ui/tokens';

import { falaDoBloquinho } from './frases';
import type { Lembretes } from './useLembretes';

const PAUTA = 34;
const TARJA = 26;
const agora = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

type Props = { compacto: boolean; l: Lembretes; hoje: string; /** A tela já parou de entrar: ele responde na hora. */ assentou: boolean; reage: (e: Estado | null, ms?: number) => void };

/** O bloco de recado. A pessoa escreve do jeito que fala e o Tico, em pé na borda, diz o que entendeu. */
export function Bloquinho({ compacto, l, hoje, assentou, reage }: Props) {
  const { escrito } = l;
  const [lido, setLido] = useState(() => entende(escrito, hoje, agora()));
  const [saindo, setSaindo] = useState<{ id: number; texto: string } | null>(null);
  // Espera a pessoa parar um instante. Sem isso ele leria "às 1" no meio de "às 14h".
  useEffect(() => {
    const espera = setTimeout(() => setLido(entende(escrito, hoje, agora())), escrito ? 260 : 0);
    return () => clearTimeout(espera);
  }, [escrito, hoje]);

  const vazio = !escrito.trim();
  const rascunho = (o: Entendido) => ({ nota: '', assunto: l.assunto ?? '', ...o });
  const escreve = (t: string) => {
    l.escreve(t);
    reage(t.trim() ? 'ouvindo' : null);
  };
  const anota = async () => {
    const o = entende(escrito, hoje, agora());
    if (!o.titulo) return;
    const deu = await l.guarda({ lembrete: null, vez: null, doBloco: true, daGaveta: false }, rascunho(o));
    if (deu) Keyboard.dismiss();
    if (deu) setSaindo((a) => ({ id: (a?.id ?? 0) + 1, texto: escrito }));
  };

  return (
    <View>
      <Cena alta={!compacto} espera={assentou ? 60 : 480} fala={l.anotado ?? falaDoBloquinho(lido, !vazio, hoje)} />
      <Entra logo>
        <View style={styles.bloco}>
          <View style={[styles.deBaixo, styles.terceira]} />
          <View style={[styles.deBaixo, styles.segunda]} />
          <View style={styles.folha}>
            <View style={styles.tarja} />
            <Escrita>
              <TextInput
                accessibilityLabel="Escrever um lembrete"
                accessibilityHint="O dia e a hora podem ir no meio do texto"
                placeholder="Dentista sexta às 14h"
                // O exemplo só volta depois que a folha passou por cima dele.
                placeholderTextColor={saindo ? 'transparent' : cores.apagado}
                selectionColor={cores.blush}
                value={escrito}
                onChangeText={escreve}
                onBlur={() => reage(null)}
                multiline
                maxLength={200}
                returnKeyType="done"
                submitBehavior="blurAndSubmit"
                onSubmitEditing={() => void anota()}
                style={[styles.letra, compacto && { height: PAUTA * 2 }]}
              />
            </Escrita>
            <View style={styles.pe}>
              <Pressable accessibilityRole="button" onPress={() => l.comeca(rascunho(entende(escrito, hoje, agora())), true)} style={({ pressed }) => [styles.detalhes, pressed && styles.apertado]}>
                <Icone nome="lapis" tamanho={18} />
                <Text style={styles.detalhesLetra}>Detalhes</Text>
              </Pressable>
              <BotaoCurto desligado={vazio} onPress={() => void anota()}>
                Anotar
              </BotaoCurto>
            </View>
          </View>
          {saindo && <Arrancada key={saindo.id} texto={saindo.texto} aoSair={() => setSaindo(null)} />}
        </View>
      </Entra>
    </View>
  );
}

/** A pauta, com uma linha embaixo de cada linha de texto. */
function Escrita({ children }: { children: ReactNode }) {
  const [altura, setAltura] = useState(PAUTA * 2);
  return (
    <View onLayout={(e) => setAltura(e.nativeEvent.layout.height)} style={styles.escrita}>
      {Array.from({ length: Math.max(1, Math.round((altura - 10) / PAUTA)) }, (_, i) => (
        <View key={i} style={[styles.pauta, { top: 10 + PAUTA * (i + 1) - 3 }]} />
      ))}
      {children}
    </View>
  );
}

/** A folha escrita sai do bloco e desce pro lugar dela. */
function Arrancada({ texto: escrito, aoSair }: { texto: string; aoSair: () => void }) {
  const reduzido = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(
      withTiming(1, { duration: reduzido ? 120 : 560, easing: Easing.linear }, (fim) => {
        if (fim) scheduleOnRN(aoSair);
      }),
    );
  }, [t, reduzido, aoSair]);
  const estilo = useAnimatedStyle(() => {
    const v = t.get();
    // Primeiro descola de um lado, depois cai encolhendo pra dentro da lista.
    const solta = Math.min(1, v / 0.35);
    const cai = Math.max(0, (v - 0.2) / 0.8);
    return { opacity: v < 0.55 ? 1 : 1 - (v - 0.55) / 0.45, transform: reduzido ? [] : [{ translateY: 170 * cai * cai + 8 * solta }, { translateX: 10 * cai }, { rotate: `${3.5 * solta - 1.5 * cai}deg` }, { scale: 1 - 0.12 * cai }] };
  });
  return (
    <Animated.View aria-hidden importantForAccessibility="no-hide-descendants" style={[styles.folha, styles.arrancada, estilo]}>
      <Escrita>
        <Text style={styles.letra}>{escrito}</Text>
      </Escrita>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bloco: { marginBottom: 10 },
  folha: { flexGrow: 1, backgroundColor: cores.palha, borderRadius: 16, overflow: 'hidden' },
  tarja: { height: TARJA, backgroundColor: cores.vinho },
  escrita: { paddingHorizontal: 18, paddingTop: 10 },
  pauta: { position: 'absolute', left: 0, right: 0, height: 1.5, backgroundColor: '#F1D592' },
  // As folhas que ainda faltam usar.
  deBaixo: { position: 'absolute', left: 0, right: 0, height: 40, borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  segunda: { bottom: -5, left: 3, right: 3, backgroundColor: '#F9D98A' },
  terceira: { bottom: -10, left: 7, right: 7, backgroundColor: cores.mel },
  letra: { minHeight: PAUTA * 2, fontFamily: 'Outfit_500Medium', fontSize: 21, lineHeight: PAUTA, color: cores.tinta, padding: 0, textAlignVertical: 'top', outlineStyle: 'none' as never },
  pe: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 14 },
  detalhes: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: espaco.toque, paddingRight: 12 },
  detalhesLetra: { fontFamily: 'Outfit_600SemiBold', fontSize: 16, lineHeight: 21, color: cores.tinta },
  apertado: { transform: [{ scale: 0.97 }] },
  // Solta da tarja, que fica no bloco.
  arrancada: { position: 'absolute', top: TARJA, left: 0, right: 0, bottom: 0, pointerEvents: 'none', borderTopLeftRadius: 3, borderTopRightRadius: 3, borderTopWidth: 2, borderTopColor: cores.mel, transformOrigin: '0% 0%' },
});
