import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Respostas } from '@/dominio/abertura';
import { diaDaSemana, diaNaTela, semanaDe, tempo } from '@/dominio/datas';
import { diaOuNovo, sequencia, situacao } from '@/dominio/dia';
import { sugestao } from '@/dominio/estudo';
import { deQuando, doDia } from '@/dominio/lista';
import { paraRever } from '@/dominio/revisao';
import { LinhaDoLembrete } from '@/lembretes/Linhas';
import type { Lembretes as Dados } from '@/lembretes/useLembretes';
import type { Plano } from '@/plano/usePlano';
import { usePouso } from '@/tico/Palco';
import type { Estado } from '@/tico/desenho';
import { Balao } from '@/ui/Balao';
import { Botao, BotaoDeTexto } from '@/ui/Botao';
import { BotaoRedondo } from '@/ui/BotaoRedondo';
import { Cabeca } from '@/ui/Cabeca';
import { Cartao, Etiqueta } from '@/ui/Cartao';
import { CartaoDePonto, type DiaNoCartao } from '@/ui/CartaoDePonto';
import { FonteDosTopicos } from '@/ui/Fonte';
import { Icone, type NomeDeIcone } from '@/ui/Icone';
import { Linha } from '@/ui/Linha';
import { Lugar } from '@/ui/Lugar';
import { Entra } from '@/ui/Passagem';
import { cores, espaco, raio, texto } from '@/ui/tokens';
import { tomDe } from '@/ui/tons';

import { frases } from './frases';
import { Painel } from './Painel';
import type { Diario } from './useDiario';

/** Quanto o Tico pisa pra dentro do cartão. */
const PISA = 6;
export const tamanhoNoCartao = (altura: number) => (altura < 610 ? 64 : altura < 720 ? 84 : 108);

type Props = { d: Diario; r: Respostas; p: Plano; l: Dados; estado: Estado; reage: (e: Estado, ms?: number) => void; aoMedirQueda: (q: number) => void };

/** O cartão de hoje: semana, relógio, marcar à mão, o que estudar e os lembretes. */
export function CartaoDoDia({ d, r, p, l, estado, reage, aoMedirQueda }: Props) {
  const { height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const altura = height - top - bottom;
  const baixa = altura < 720;
  const tamanho = tamanhoNoCartao(altura);
  const cartas = d.caderno?.cartas ?? [];
  const vencidas = paraRever(cartas, d.hoje).length;
  const revisao = !cartas.length
    ? 'Pergunta de um lado, resposta do outro. O que escapar volta amanhã.'
    : vencidas
      ? 'Tenta lembrar antes de virar.'
      : `Tudo em dia. A próxima volta em ${diaNaTela(cartas[0].proxima_em).slice(0, 5)}.`;
  const coluna = diaDaSemana(d.hoje);
  const { ref, onLayout } = usePouso({ tamanho });

  const semana = semanaDe(d.hoje).map((data): DiaNoCartao => {
    const dia = diaOuNovo(d.dias, data, d.metas);
    return { ...dia, como: data > d.hoje ? 'futuro' : data === d.hoje ? d.como : d.dias[data] ? situacao(dia) : 'antes' };
  });
  const soma = (k: 'minutos' | 'meta') => semana.reduce((a, x) => a + (x.como === 'antes' ? 0 : x[k]), 0);
  const t = frases({
    r,
    hoje: d.hoje,
    dia: d.dia,
    como: d.como,
    seguidos: sequencia(d.dias, d.hoje),
    estudando: !!d.cronometro,
    passou: d.passou,
    batendo: d.batendo,
  });

  return (
    <>
      {/* Sem balão na tela baixa, a origem do primeiro carimbo vai pra linha de apoio. */}
      <Cabeca escura={d.como === 'folga'} titulo={t.titulo} apoio={baixa && t.daAbertura ? t.fala : t.apoio} />
      <View>
        {!baixa && (
          <View style={styles.fala}>
            <Balao espera={480} ponta={(10 + ((coluna + 0.5) * 330) / 7) / 350}>
              {estado === 'carimbando' ? '' : t.fala}
            </Balao>
          </View>
        )}
        {/* O Tico fica em cima da coluna de hoje. É dali que ele cai pra carimbar. */}
        <View style={[styles.colunas, { height: tamanho - PISA }]}>
          {semana.map((x) => (
            <View key={x.data} style={styles.coluna}>
              {x.data === d.hoje && (
                <Pressable
                  ref={ref}
                  onLayout={onLayout}
                  accessibilityRole="button"
                  accessibilityLabel="Tocar no Poc"
                  accessibilityHint={t.fala}
                  onPress={() => estado !== 'carimbando' && reage('feliz', 1100)}
                  style={{ width: tamanho * 0.92, height: tamanho }}
                />
              )}
            </View>
          ))}
        </View>
        <Entra ordem={2}>
          <CartaoDePonto
            dias={semana}
            hoje={d.hoje}
            baixo={baixa}
            resumo={soma('minutos') ? `${tempo(soma('minutos'))} de ${tempo(soma('meta'))}` : `${tempo(soma('meta'))} no plano`}
            aoTocar={(data) => d.setGaveta({ tipo: 'dia', data })}
            aoMedir={(y) => aoMedirQueda(y - PISA)}
          />
        </Entra>
      </View>
      <Entra ordem={3} style={styles.bloco}>
        <Painel d={d} />
        {!d.batendo && (d.como === 'aberto' || d.como === 'folga') && (
          <View style={styles.dupla}>
            <Marcar icone="certo" onPress={() => d.marca('batido')}>
              Bati
            </Marcar>
            {d.como === 'aberto' && (
              <Marcar icone="fechar" onPress={() => d.marca('nao_batido')}>
                Não bati
              </Marcar>
            )}
          </View>
        )}
        {(d.como === 'nao' || (d.como === 'batido' && !d.batidoPelosMinutos)) && <BotaoDeTexto onPress={() => d.marca(null)}>Desmarcar</BotaoDeTexto>}
      </Entra>
      <Entra ordem={4}>
        <Estudos d={d} p={p} />
      </Entra>
      <Entra ordem={5}>
        <Cartao titulo="Revisão">
          <View style={styles.revisao}>
            <Pilha materias={paraRever(cartas, d.hoje).slice(0, 3).map((c) => tomDe(c.materia, p.materias).fundo)} />
            <Text style={[texto.corpo, styles.revisaoTexto]}>{revisao}</Text>
          </View>
          {vencidas ? (
            <Botao tom="amarelo" onPress={() => d.setGaveta({ tipo: 'cartas' })}>{vencidas === 1 ? 'Rever 1 carta' : `Rever ${vencidas} cartas`}</Botao>
          ) : (
            <BotaoDeTexto onPress={() => d.setGaveta({ tipo: 'cartas' })}>Abrir cartas</BotaoDeTexto>
          )}
        </Cartao>
      </Entra>
      <Entra ordem={6}>
        <Lembretes d={d} l={l} />
      </Entra>
    </>
  );
}

/** O montinho de hoje, com a cor das matérias. Sem nada pra rever, só o lugar. */
function Pilha({ materias }: { materias: readonly string[] }) {
  return (
    <View aria-hidden style={styles.montinho}>
      {materias.length ? (
        materias.map((fundo, i) => <View key={i} style={[styles.cartinha, { backgroundColor: fundo, zIndex: -i, transform: [{ rotate: `${[-7, 5, 14][i]}deg` }, { translateX: i * 5 }] }]} />)
      ) : (
        <View style={[styles.cartinha, styles.semCarta]} />
      )}
    </View>
  );
}

function Marcar({ children, icone, onPress }: { children: string; icone: NomeDeIcone; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.marcar, pressed && styles.apertado]}>
      <Icone nome={icone} tamanho={18} />
      <Text style={[texto.corpo, styles.marcarLetra]}>{children}</Text>
    </Pressable>
  );
}

function Estudos({ d, p }: { d: Diario; p: Plano }) {
  const [pulos, setPulos] = useState(0);
  const lista = doDia(d.caderno?.blocos ?? [], d.hoje);
  const { catalogo } = p;
  const ideia = catalogo && sugestao(p.chave, catalogo.materias, p.fora, d.hoje, pulos);
  return (
    <Cartao titulo="Pra estudar hoje" style={styles.lista}>
      {lista.map((b) => (
        <Linha
          key={b.id}
          titulo={b.titulo}
          detalhe={[deQuando(b, d.hoje), b.materia, b.hora].filter(Boolean).join(', ')}
          feito={!!b.feito_em}
          aoMarcar={() => d.marcaBloco(b)}
          aoAbrir={() => d.setGaveta({ tipo: 'bloco', id: b.id })}
        >
          {!b.feito_em && !d.cronometro && (
            <BotaoRedondo icone="tocar" rotulo={`Estudar ${b.titulo} agora`} fundo={cores.palha} onPress={() => d.comeca({ titulo: b.titulo, bloco: b.id })} />
          )}
        </Linha>
      ))}
      {ideia && (
        <View style={styles.ideia}>
          <View style={styles.ideiaLinha}>
            <View style={styles.ideiaTextos}>
              <Etiqueta>Sugestão</Etiqueta>
              <Text style={[texto.corpo, styles.ideiaTitulo]}>{ideia.titulo}</Text>
              <Text style={[texto.apoio, { color: cores.apagado }]}>{ideia.materia}</Text>
            </View>
            <BotaoRedondo icone="outra" rotulo="Ver outra sugestão" fundo={cores.palha} onPress={() => setPulos((p) => p + 1)} />
            <BotaoRedondo
              icone="mais"
              rotulo={`Pôr ${ideia.titulo} em hoje`}
              fundo={cores.tinta}
              cor={cores.papel}
              onPress={() =>
                void d.poeEstudo({
                  titulo: ideia.titulo,
                  data: d.hoje,
                  hora: null,
                  materia: ideia.materia,
                  topico: ideia.id,
                  minutos: p.tamanho(d.hoje),
                  tipo: 'teoria',
                })
              }
            />
          </View>
          <FonteDosTopicos fonte={catalogo.fonte} />
        </View>
      )}
      <Lugar onPress={() => p.novo(d.hoje)}>{lista.length || ideia ? 'Pôr outra coisa' : 'O que vai ser hoje?'}</Lugar>
    </Cartao>
  );
}

function Lembretes({ d, l }: { d: Diario; l: Dados }) {
  return (
    <Cartao titulo="Lembretes de hoje" style={styles.lista}>
      {l.deHoje.map((v) => (
        <LinhaDoLembrete key={v.id} v={v} l={l} hoje={d.hoje} />
      ))}
      <Lugar onPress={() => l.comeca({ data: d.hoje, assunto: '' })}>{l.deHoje.length ? 'Anotar outro' : 'Anotar um lembrete'}</Lugar>
    </Cartao>
  );
}

const styles = StyleSheet.create({
  revisao: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  revisaoTexto: { flex: 1, color: cores.tinta },
  montinho: { width: 52, height: 58, zIndex: 0 },
  cartinha: { position: 'absolute', left: 2, top: 4, width: 38, height: 50, borderRadius: 9 },
  semCarta: { borderWidth: 2, borderStyle: 'dashed', borderColor: cores.chiclete, transform: [{ rotate: '-7deg' }] },
  fala: { marginBottom: 14 },
  colunas: { flexDirection: 'row', paddingHorizontal: 10, gap: 3, zIndex: 1, pointerEvents: 'box-none' },
  coluna: { flex: 1, alignItems: 'center', pointerEvents: 'box-none' },
  bloco: { gap: 10 },
  dupla: { flexDirection: 'row', gap: 10 },
  marcar: {
    flex: 1,
    minHeight: espaco.toque + 4,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: raio.pilula,
    backgroundColor: cores.papel,
    paddingHorizontal: 14,
  },
  marcarLetra: { color: cores.tinta, fontFamily: 'Outfit_600SemiBold' },
  apertado: { transform: [{ scale: 0.97 }] },
  lista: { paddingHorizontal: 14, paddingVertical: 18, gap: 8 },
  ideia: { borderRadius: raio.campo, borderWidth: 2, borderStyle: 'dashed', borderColor: '#D99AAB', paddingHorizontal: 12, paddingTop: 12 },
  ideiaLinha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ideiaTextos: { flex: 1, gap: 2 },
  ideiaTitulo: { color: cores.tinta, fontFamily: 'Outfit_600SemiBold', lineHeight: 21, marginTop: 6 },
});
