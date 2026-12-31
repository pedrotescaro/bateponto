import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { desenhoDaMateria, desenhoDe } from '@/desenhos/desenhos';
import { MESES } from '@/dominio/datas';
import { BotaoDeTexto } from '@/ui/Botao';
import { Figurinha } from '@/ui/Figurinha';
import { CURVA } from '@/ui/ritmo';
import { cores, fontes, texto } from '@/ui/tokens';

import type { Ficha, ItemDaFicha } from './ficha';
import { formata } from './formata';

const CABEM = 6;

/** Texto com **forte** no meio. */
function Linha({ children, style }: { children: string; style?: object }) {
  return (
    <Text selectable style={[s.texto, style]}>
      {children.split('**').map((p, i) => (i % 2 ? <Text key={i} style={s.forte}>{p}</Text> : p))}
    </Text>
  );
}

/** A resposta escrita, com título, passos e itens. A mesma peça serve enquanto o texto chega e depois. */
export function Escrita({ mensagem, pergunta, chegando = false }: { mensagem: string; pergunta?: string; chegando?: boolean }) {
  const { titulo, desenho, partes } = formata(mensagem, pergunta);
  return (
    <View style={s.pilha}>
      {!!titulo && (
        <View style={s.linha}>
          {desenho && <Figurinha nome={desenho} tamanho={46} ordem={chegando ? 0 : undefined} />}
          <Text accessibilityRole="header" selectable style={[s.titulo, s.cresce]}>{titulo}</Text>
        </View>
      )}
      {partes.map((p, i) =>
        p.tipo === 'texto' ? (
          <Linha key={i}>{p.texto}</Linha>
        ) : p.tipo === 'exemplo' ? (
          <View key={i} style={s.exemplo}>
            <Text style={s.rotulo}>Exemplo</Text>
            <Linha>{p.texto}</Linha>
          </View>
        ) : (
          <View key={i} style={s.item}>
            <View style={s.marca}>
              {p.numero ? <Text style={s.numero}>{p.numero}</Text> : p.desenho ? <Figurinha nome={p.desenho} tamanho={34} /> : <View style={s.ponto} />}
            </View>
            <Linha style={s.noItem}>{p.texto}</Linha>
          </View>
        ),
      )}
    </View>
  );
}

/** Folhinha de bolso, no lugar da figurinha quando o que importa é o dia. */
function Dia({ data }: { data: string }) {
  const [, mes, dia] = data.split('-');
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={s.folhinha}>
      <Text maxFontSizeMultiplier={1.2} style={s.mes}>{data ? MESES[+mes - 1].slice(0, 3) : 'data'}</Text>
      <Text maxFontSizeMultiplier={1.2} style={s.dia}>{data ? +dia : '?'}</Text>
    </View>
  );
}

const Desenho = ({ item, tamanho, ordem }: { item: ItemDaFicha; tamanho: number; ordem?: number }) =>
  item.data !== undefined ? <Dia data={item.data} />
  : item.materia ? <Figurinha nome={desenhoDaMateria(item.materia, item.tema)} tamanho={tamanho} ordem={ordem} />
  : item.tema ? <Figurinha nome={desenhoDe(item.tema)} tamanho={tamanho} ordem={ordem} />
  : null;

/** Quanto já foi. O número está sempre escrito perto. */
function Medida({ parte, ordem = 0, viva }: { parte: number; ordem?: number; viva: boolean }) {
  const reduzido = useReducedMotion();
  const anda = viva && !reduzido;
  const t = useSharedValue(anda ? 0 : 1);
  useEffect(() => {
    if (anda) t.set(withDelay(180 + Math.min(ordem, 6) * 45, withTiming(1, { duration: 520, easing: CURVA.chega })));
  }, [t, anda, ordem]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ translateX: `${(t.get() - 1) * 101}%` }] }));
  return (
    <View aria-hidden style={s.trilho}>
      <Animated.View style={[s.barra, { width: `${parte ? Math.max(3, parte * 100) : 0}%` }, estilo]} />
    </View>
  );
}

/** A marquinha de "feito", batida na hora em que salvou. */
export function Selo({ children, viva }: { children: string; viva: boolean }) {
  const reduzido = useReducedMotion();
  const bate = viva && !reduzido;
  const t = useSharedValue(bate ? 0 : 1);
  useEffect(() => {
    if (bate) t.set(withDelay(200, withTiming(1, { duration: 240, easing: CURVA.chega })));
  }, [t, bate]);
  const estilo = useAnimatedStyle(() => ({ opacity: Math.min(1, t.get() * 2), transform: [{ rotate: '-6deg' }, { scale: 1.35 - 0.35 * t.get() }] }));
  return (
    <Animated.View style={[s.selo, estilo]}>
      <Text maxFontSizeMultiplier={1.3} style={s.seloLetra}>{children}</Text>
    </Animated.View>
  );
}

/** O que o Tico mostra: um lembrete, um estudo, o dia, a prova. `viva` é a que acabou de chegar. */
export function CartaoFicha({ ficha, viva = false, carimba = false }: { ficha: Ficha; viva?: boolean; carimba?: boolean }) {
  const [tudo, mostra] = useState(false);
  const itens = ficha.itens ?? [];
  const vistos = tudo ? itens : itens.slice(0, CABEM);
  return (
    <View style={s.pilha}>
      <View style={s.topo}>
        <View style={s.linha}>
          <Desenho item={ficha} tamanho={54} ordem={viva ? 0 : undefined} />
          <View style={s.cresce}>
            <Text accessibilityRole="header" selectable style={s.titulo}>{ficha.titulo}</Text>
            {!!ficha.sub && <Text style={s.sub}>{ficha.sub}</Text>}
          </View>
          {!!ficha.selo && <Selo viva={carimba}>{ficha.selo}</Selo>}
        </View>
        {ficha.parte !== undefined && <Medida parte={ficha.parte} viva={viva} />}
      </View>
      {vistos.map((i, n) => (
        <View key={n} style={s.linha}>
          <Desenho item={i} tamanho={40} ordem={viva ? n + 1 : undefined} />
          <View style={s.cresce}>
            <View style={s.linhaDoItem}>
              <Text selectable style={[s.nome, s.cresce]}>{i.titulo}</Text>
              {!!i.lado && <Text style={s.lado}>{i.lado}</Text>}
            </View>
            {!!i.sub && <Text style={s.sub}>{i.sub}</Text>}
            {i.parte !== undefined && <Medida parte={i.parte} ordem={n + 1} viva={viva} />}
          </View>
        </View>
      ))}
      {itens.length > CABEM && <BotaoDeTexto onPress={() => mostra(!tudo)}>{tudo ? 'Mostrar menos' : `Ver mais ${itens.length - CABEM}`}</BotaoDeTexto>}
      {!!ficha.nota && <Text style={s.sub}>{ficha.nota}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  pilha: { gap: 12 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  linhaDoItem: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  cresce: { flex: 1, minWidth: 0 },
  topo: { backgroundColor: cores.creme, borderRadius: 18, padding: 12, gap: 10 },
  titulo: { ...texto.cartao, fontSize: 20, lineHeight: 25, color: cores.tinta },
  sub: { ...texto.apoio, color: cores.apagado },
  texto: { ...texto.corpo, color: cores.tinta, flexShrink: 1 },
  forte: { fontFamily: fontes.textoForte },
  nome: { fontFamily: fontes.textoMedio, fontSize: 16, lineHeight: 21, color: cores.tinta },
  lado: { fontFamily: fontes.textoForte, fontSize: 14, lineHeight: 20, color: cores.tinta, fontVariant: ['tabular-nums'] },
  item: { flexDirection: 'row', gap: 10 },
  noItem: { flex: 1, paddingTop: 3 },
  marca: { width: 34, minHeight: 30, alignItems: 'center', justifyContent: 'flex-start' },
  numero: { fontFamily: fontes.titulo, fontSize: 16, lineHeight: 30, minWidth: 30, textAlign: 'center', borderRadius: 15, overflow: 'hidden', backgroundColor: cores.amarelo, color: cores.tinta },
  ponto: { width: 10, height: 10, borderRadius: 5, marginTop: 10, backgroundColor: cores.blush },
  exemplo: { backgroundColor: cores.rosa, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  rotulo: { ...texto.apoio, fontFamily: fontes.textoForte, color: cores.vinho },
  folhinha: { width: 46, borderRadius: 12, overflow: 'hidden', backgroundColor: cores.papel, borderWidth: 2, borderColor: cores.blush },
  mes: { fontFamily: fontes.textoForte, fontSize: 13, lineHeight: 17, textAlign: 'center', backgroundColor: cores.blush, color: cores.tinta },
  dia: { fontFamily: fontes.titulo, fontSize: 19, lineHeight: 26, textAlign: 'center', color: cores.tinta },
  trilho: { height: 9, borderRadius: 5, overflow: 'hidden', backgroundColor: cores.rosa, marginTop: 5 },
  barra: { height: 9, borderRadius: 5, backgroundColor: cores.blush },
  selo: { borderWidth: 2.5, borderColor: cores.blush, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  seloLetra: { fontFamily: fontes.titulo, fontSize: 14, lineHeight: 19, color: cores.vinho },
});
