import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Icone } from '@/ui/Icone';
import { Entra } from '@/ui/Passagem';
import { MACIA } from '@/ui/ritmo';
import { cores, fontes, texto } from '@/ui/tokens';

export const fundo = '#321124';
export const vidro = '#593449';
const aceso = '#70495F';

function Ponto({ ordem }: { ordem: number }) {
  const t = useSharedValue(0);
  const reduzido = useReducedMotion();
  useEffect(() => {
    if (!reduzido)
      t.set(
        withDelay(
          100 * ordem,
          withRepeat(withSequence(withTiming(1, { duration: 190 }), withTiming(0, { duration: 220 }), withTiming(0, { duration: 420 })), -1),
        ),
      );
    return () => cancelAnimation(t);
  }, [t, ordem, reduzido]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ translateY: -5 * t.get() }], opacity: 0.55 + 0.45 * t.get() }));
  return <Animated.View style={[s.ponto, estilo]} />;
}
export function Digitando() {
  return (
    <View accessible accessibilityLabel="Poc está escrevendo" style={s.pontos}>
      {[0, 1, 2].map((i) => (
        <Ponto key={i} ordem={i} />
      ))}
    </View>
  );
}

type Props = {
  inicio: boolean;
  baixo: boolean;
  mensagem: string;
  ideias: string[];
  ocupado: boolean;
  escreve: (valor: string) => void;
  envia: (frase: string) => void;
  parar: () => void;
  foco: (ativo: boolean) => void;
};
export function Mensagem({ inicio, baixo, mensagem, ideias, ocupado, escreve, envia, parar, foco }: Props) {
  const [mais, abre] = useState(false);
  const [ativo, ativa] = useState(false);
  const [altura, ajusta] = useState(0);
  const [exemplo, troca] = useState(0);
  const campo = useRef<ComponentRef<typeof TextInput>>(null);
  const reduzido = useReducedMotion();
  const t = useSharedValue(0);
  const botao = useSharedValue(0);
  const pronto = !!mensagem.trim();
  useEffect(() => {
    if (!inicio || reduzido || mensagem || ativo) return;
    const id = setInterval(() => troca((n) => (n + 1) % 3), 3500);
    return () => clearInterval(id);
  }, [ativo, inicio, mensagem, reduzido]);
  useEffect(() => {
    t.set(reduzido ? Number(mais) : withSpring(Number(mais), MACIA));
  }, [t, mais, reduzido]);
  useEffect(() => {
    botao.set(reduzido ? Number(pronto) : withSpring(Number(pronto), MACIA));
  }, [pronto, botao, reduzido]);
  const giro = useAnimatedStyle(() => ({ transform: [{ rotate: 45 * t.get() + 'deg' }] }));
  const tamanho = useAnimatedStyle(() => ({ transform: [{ scale: 0.92 + 0.08 * botao.get() }] }));
  const grande = inicio && !baixo;
  const mostra = (valor: string) => {
    abre(false);
    escreve(valor);
    requestAnimationFrame(() => campo.current?.focus());
  };
  const mandar = (valor: string) => {
    if (!valor.trim() || ocupado) return;
    abre(false);
    ajusta(0);
    envia(valor);
  };
  const atalho = ['Estudei 30 min de ', 'Me lembra de ', 'Monta minha semana', 'Explique '];
  const dicas = ['Estudei 30 min de matemática', 'Me lembra de revisar amanhã', 'Explique a regra de três'];
  return (
    <View style={{ gap: 10 }}>
      {mais && (
        <Entra de="baixo" logo style={s.atalhos}>
          {['Registrar tempo', 'Criar lembrete', 'Planejar semana', 'Tirar dúvida'].map((nome, i) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={nome}
              key={nome}
              onPress={() => mostra(atalho[i] + mensagem)}
              style={({ pressed }) => [s.atalho, pressed && s.toque]}
            >
              <Icone nome={(['relogio', 'sino', 'plano', 'livro'] as const)[i]} tamanho={18} cor={cores.amarelo} />
              <Text style={s.letra}>{nome}</Text>
            </Pressable>
          ))}
        </Entra>
      )}
      <View style={[s.caixa, grande ? s.grande : s.compacta, ativo && s.ativa]}>
        <Pressable
          accessibilityLabel={mais ? 'Fechar atalhos' : 'Atalhos de estudo'}
          accessibilityRole="button"
          accessibilityState={{ expanded: mais }}
          onPress={() => {
            Keyboard.dismiss();
            abre(!mais);
          }}
          style={({ pressed }) => [s.controle, pressed && s.toque]}
        >
          <Animated.View style={giro}>
            <Icone nome="mais" cor={cores.papel} tamanho={24} />
          </Animated.View>
        </Pressable>
        <View collapsable={false} style={grande ? s.campoGrande : s.campo}>
          {grande && !mensagem && !ativo && (
            <View pointerEvents="none" aria-hidden style={s.dica}>
              <Entra key={exemplo} logo de="baixo">
                <Text numberOfLines={2} style={s.exemplo}>
                  {dicas[exemplo]}
                </Text>
              </Entra>
            </View>
          )}
          <TextInput
            ref={campo}
            accessibilityLabel="O que você precisa?"
            value={mensagem}
            onChangeText={escreve}
            onFocus={() => {
              ativa(true);
              foco(true);
              abre(false);
            }}
            onBlur={() => {
              ativa(false);
              foco(false);
            }}
            placeholder={grande ? (ativo ? 'Escreva sua mensagem…' : '') : 'Pergunta mais'}
            placeholderTextColor="#E5CED9"
            selectionColor={cores.amarelo}
            multiline
            maxLength={600}
            returnKeyType="send"
            submitBehavior="submit"
            onSubmitEditing={(evento) => mandar(evento.nativeEvent.text)}
            onContentSizeChange={(e) => ajusta(e.nativeEvent.contentSize.height)}
            style={[s.input, grande ? s.alto : { height: Math.max(36, Math.min(baixo ? 60 : 104, altura)) }]}
          />
        </View>
        {grande && <Text style={s.rotulo}>Mensagem</Text>}
        <Animated.View style={tamanho}>
          <Pressable
            accessibilityLabel={ocupado ? 'Parar resposta' : 'Enviar'}
            accessibilityRole="button"
            disabled={!ocupado && !pronto}
            accessibilityState={{ disabled: !ocupado && !pronto }}
            onPress={() => (ocupado ? parar() : mandar(mensagem))}
            style={({ pressed }) => [s.controle, s.mandar, pronto && s.pronto, pressed && s.toque]}
          >
            <Icone nome={ocupado ? 'parar' : 'enviar'} tamanho={24} />
          </Pressable>
        </Animated.View>
      </View>
      {inicio && !baixo && !mais && (
        <View style={s.ideias}>
          {ideias.map((ideia, i) => (
            <Entra key={ideia} de="baixo" ordem={i + 1}>
              <Pressable accessibilityRole="button" onPress={() => mandar(ideia)} style={({ pressed }) => [s.pilula, pressed && s.toque]}>
                <Text style={s.letra}>{ideia}</Text>
              </Pressable>
            </Entra>
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  caixa: {
    backgroundColor: vidro,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    padding: 6,
  },
  ativa: { borderColor: '#BE849E', backgroundColor: aceso },
  grande: { paddingTop: 80, height: 142 },
  compacta: { minHeight: 64 },
  campoGrande: { position: 'absolute', top: 12, left: 20, right: 20, height: 66, overflow: 'hidden' },
  campo: { flex: 1, minWidth: 0, paddingHorizontal: 4 },
  input: {
    fontFamily: fontes.textoMedio,
    color: cores.papel,
    fontSize: 17,
    lineHeight: 24,
    paddingVertical: 5,
    paddingHorizontal: 0,
    outlineStyle: 'none' as never,
    textAlignVertical: 'center',
  },
  alto: { height: 66, fontSize: 20, lineHeight: 26, textAlignVertical: 'top' },
  dica: { position: 'absolute', top: 5, left: 0, right: 0 },
  exemplo: { fontFamily: fontes.textoMedio, fontSize: 20, lineHeight: 26, color: '#E5CED9' },
  rotulo: { ...texto.apoio, color: '#F3DDE8', flex: 1, paddingLeft: 4 },
  controle: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  mandar: { backgroundColor: cores.papel },
  pronto: { backgroundColor: cores.amarelo },
  toque: { opacity: 0.8, transform: [{ scale: 0.96 }] },
  ideias: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center', paddingTop: 6 },
  pilula: { backgroundColor: '#512E42', borderRadius: 30, minHeight: 44, paddingHorizontal: 14, paddingVertical: 10, justifyContent: 'center' },
  letra: { ...texto.apoio, color: cores.papel, flexShrink: 1 },
  atalhos: { flexDirection: 'row', flexWrap: 'wrap', borderRadius: 24, padding: 8, backgroundColor: vidro },
  atalho: { flexDirection: 'row', flexGrow: 1, flexBasis: '50%', alignItems: 'center', gap: 8, minHeight: 50, padding: 8 },
  pontos: { flexDirection: 'row', height: 26, gap: 5, alignItems: 'center', paddingHorizontal: 4 },
  ponto: { width: 8, height: 8, borderRadius: 4, backgroundColor: cores.vinho },
});
