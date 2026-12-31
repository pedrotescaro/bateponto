import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { desenhoDaMateria } from '@/desenhos/desenhos';
import { DIAS_CURTOS, diaDaSemana, tempo } from '@/dominio/datas';
import { emHora } from '@/dominio/plano';
import { BotaoDeTexto } from '@/ui/Botao';
import { Figurinha } from '@/ui/Figurinha';
import { Surge } from '@/ui/Passagem';
import { CURVA } from '@/ui/ritmo';
import { cores, fontes, texto } from '@/ui/tokens';
import { tomDe } from '@/ui/tons';

import type { BlocoTico, Cartao } from './acoes';
import { Selo } from './Fichas';

const CABEM = 7;
/** Quando cai o primeiro estudo e o tempo entre um e outro, em ms. */
const [ESPERA, PASSO] = [420, 95];

type Props = { plano: Cartao; materias: readonly string[]; /** Monta na frente da pessoa. Sem isso, já vem pronto. */ monta?: boolean; salvo?: boolean; /** Acabou de salvar: a marquinha bate. */ carimba?: boolean };

/** A semana sendo montada: os espaços já estão lá, tracejados, e os estudos vão caindo neles. */
export function CartaoPlano({ plano, materias, monta = false, salvo = false, carimba = false }: Props) {
  const reduzido = useReducedMotion();
  const [vivo] = useState(monta && !reduzido);
  const [limite, mostra] = useState(CABEM);
  const [pronto, acaba] = useState(!vivo);
  const { blocos } = plano;
  const datas = [...new Set(blocos.map((b) => b.data))];
  const vistas = datas.slice(0, limite);
  const caem = Math.min(blocos.filter((b) => datas.indexOf(b.data) < CABEM).length, 16);
  useEffect(() => {
    if (pronto) return;
    const t = setTimeout(() => acaba(true), ESPERA + caem * PASSO);
    return () => clearTimeout(t);
  }, [pronto, caem]);
  const revisoes = blocos.filter((b) => b.tipo === 'revisao').length;
  const estudos = blocos.length - revisoes;
  const conta = [
    tempo(blocos.reduce((n, b) => n + b.dura, 0)),
    estudos && `${estudos} ${estudos === 1 ? 'estudo' : 'estudos'}`,
    revisoes && `${revisoes} ${revisoes === 1 ? 'revisão' : 'revisões'}`,
  ].filter(Boolean);
  const provas = [...new Set(blocos.flatMap((b) => b.prova ?? []))];
  return (
    <View style={s.pilha}>
      <View style={s.topo}>
        <View style={s.cresce}>
          <Surge key={pronto ? 'pronto' : 'montando'} viva={vivo && pronto}>
            <Text accessibilityRole="header" style={s.titulo}>{pronto ? plano.titulo : 'Fechado, vou montar aqui.'}</Text>
          </Surge>
          <Text style={s.sub}>{plano.subtitulo}</Text>
        </View>
        {salvo && <Selo viva={carimba}>Salvo</Selo>}
      </View>
      <View style={s.faixa}>
        <Text style={s.forte}>{conta.join(' • ')}</Text>
        {provas.length > 1 && provas.map((nome) => (
          <Text key={nome} style={s.sub}>{nome}: {tempo(blocos.reduce((n, b) => n + (b.prova === nome ? b.dura : 0), 0))}</Text>
        ))}
      </View>
      {vistas.map((data) => (
        <View key={data} style={s.dia}>
          <View style={s.quando}>
            <Text maxFontSizeMultiplier={1.3} style={s.sub}>{DIAS_CURTOS[diaDaSemana(data)]}</Text>
            <Text maxFontSizeMultiplier={1.3} style={s.numero}>{+data.slice(8)}</Text>
          </View>
          <View style={s.vagas}>
            {blocos.map((b, i) => b.data === data && (
              <View key={i}>
                {!pronto && <View style={s.vaga} />}
                <Cai ordem={vivo ? Math.min(i, 15) : undefined}>
                  <Estudo b={b} materias={materias} />
                </Cai>
              </View>
            ))}
          </View>
        </View>
      ))}
      {limite < datas.length && <BotaoDeTexto onPress={() => mostra(limite + CABEM)}>{`Ver mais dias (${datas.length - limite})`}</BotaoDeTexto>}
      {limite > CABEM && <BotaoDeTexto onPress={() => mostra(CABEM)}>Mostrar menos</BotaoDeTexto>}
      {!!plano.alerta && <Text style={s.sub}>{plano.alerta}</Text>}
    </View>
  );
}

function Estudo({ b, materias }: { b: BlocoTico; materias: readonly string[] }) {
  const tom = tomDe(b.materia, materias);
  return (
    <View style={[s.estudo, { backgroundColor: tom.fundo }]}>
      <Figurinha nome={desenhoDaMateria(b.materia, b.titulo)} tamanho={38} />
      <View style={s.cresce}>
        <Text style={[s.nome, { color: tom.letra }]}>{b.tipo === 'revisao' ? 'Revisar ' : ''}{b.titulo}</Text>
        <View style={s.apoio}>
          <Text style={[texto.apoio, { color: tom.apoio }]}>{emHora(b.inicio)} • {tempo(b.dura)}</Text>
          <Text style={[texto.apoio, { color: tom.apoio }]}>{b.prova ?? b.materia}</Text>
        </View>
      </View>
    </View>
  );
}

function Cai({ ordem, children }: { ordem?: number; children: React.ReactNode }) {
  const t = useSharedValue(ordem === undefined ? 1 : 0);
  useEffect(() => {
    if (ordem !== undefined) t.set(withDelay(ESPERA + ordem * PASSO, withTiming(1, { duration: 380, easing: CURVA.chega })));
  }, [t, ordem]);
  const estilo = useAnimatedStyle(() => ({ opacity: Math.min(1, t.get() * 2.5), transform: [{ translateY: (t.get() - 1) * 22 }] }));
  return <Animated.View style={estilo}>{children}</Animated.View>;
}

const s = StyleSheet.create({
  pilha: { gap: 12 },
  topo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  titulo: { ...texto.cartao, color: cores.tinta },
  sub: { ...texto.apoio, color: cores.apagado },
  forte: { fontFamily: fontes.textoForte, color: cores.tinta, fontSize: 16, lineHeight: 21 },
  faixa: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 2, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: cores.creme, borderRadius: 16 },
  dia: { flexDirection: 'row', gap: 10 },
  quando: { width: 32, alignItems: 'center', paddingTop: 5 },
  numero: { fontFamily: fontes.titulo, fontSize: 20, lineHeight: 24, color: cores.tinta },
  vagas: { flex: 1, minWidth: 0, gap: 6 },
  vaga: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: '#E9C3CC' },
  estudo: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, padding: 9, minHeight: 56 },
  cresce: { flex: 1, minWidth: 0 },
  /** O nome da matéria desce inteiro quando não cabe do lado da hora. */
  apoio: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10 },
  nome: { fontFamily: fontes.textoForte, fontSize: 15, lineHeight: 19 },
});
