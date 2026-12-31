import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { DIAS, diaDaSemana, diaNaTela, distancia, MESES } from '@/dominio/datas';
import { diaOuNovo } from '@/dominio/dia';
import type { Bloco } from '@/dominio/lista';
import type { Diario } from '@/hoje/useDiario';
import type { Estado } from '@/tico/desenho';
import { BotaoRedondo } from '@/ui/BotaoRedondo';
import { Cabeca } from '@/ui/Cabeca';
import { Entra, Passagem } from '@/ui/Passagem';
import { Seletor } from '@/ui/Seletor';

import { Dia, Faixa } from './Dia';
import type { Rolagem } from './LinhaDoDia';
import { Mes } from './Mes';
import { Semana } from './Semana';
import { type Plano as Dados, VISOES, type Visao } from './usePlano';

const NOMES: Record<Visao, string> = { dia: 'Dia', semana: 'Semana', mes: 'Mês' };
const OPCOES = VISOES.map((valor) => ({ valor, nome: NOMES[valor] }));
const UNIDADE: Record<Visao, [string, string]> = { dia: ['Dia anterior', 'Dia seguinte'], semana: ['Semana anterior', 'Semana seguinte'], mes: ['Mês anterior', 'Mês seguinte'] };
const maiuscula = (t: string) => t.replace(/^./, (c) => c.toUpperCase());

type Props = { d: Diario; p: Dados; reage: (e: Estado | null, ms?: number) => void; rolagem: Rolagem; children?: ReactNode };

/** A aba Plano: o mesmo plano visto de perto, de longe e de mais longe. */
export function Plano({ d, p, reage, rolagem, children }: Props) {
  const { width } = useWindowDimensions();
  const estreita = width < 345;
  const { visao, dia } = p;
  const aoAbrir = (b: Bloco) => d.setGaveta({ tipo: 'bloco', id: b.id });
  const botoes = (
    <View style={[styles.setas, !estreita && styles.noTopo]}>
      <BotaoRedondo icone="voltar" rotulo={UNIDADE[visao][0]} onPress={() => p.anda(-1)} />
      <BotaoRedondo icone="seguinte" rotulo={UNIDADE[visao][1]} onPress={() => p.anda(1)} />
    </View>
  );
  const chave = visao === 'dia' ? dia : visao === 'semana' ? `semana ${p.semana[0]}` : dia.slice(0, 7);
  return (
    <>
      <View>
        <Cabeca titulo={titulo(p)} apoio={apoio(d, p)} />
        {!estreita && botoes}
      </View>
      <View style={styles.escolha}>
        <View style={styles.cresce}>
          <Seletor rotulo="Ver por" opcoes={OPCOES} escolhida={visao} aoMudar={p.mudaVisao} />
        </View>
        {estreita && botoes}
        {/* Sempre no lugar, pro seletor não mudar de tamanho. */}
        <BotaoRedondo icone="hoje" rotulo="Voltar pra hoje" desligado={!p.longe} onPress={p.voltaPraHoje} />
      </View>
      {children}
      {/* A de fora troca a visão. A de dentro troca o dia, e aí a faixa dos dias fica parada. */}
      <Passagem chave={visao} sentido={p.sentido} style={styles.vista}>
        {visao === 'dia' && (
          <Entra>
            <Faixa d={d} p={p} />
          </Entra>
        )}
        <Passagem chave={chave} sentido={p.sentido} style={styles.vista}>
          {visao === 'dia' ? (
            <Dia d={d} p={p} rolagem={rolagem} aoPegar={() => reage('pensando')} aoAbrir={aoAbrir} />
          ) : visao === 'semana' ? (
            <Semana d={d} p={p} aoAbrir={aoAbrir} />
          ) : (
            <Mes d={d} p={p} />
          )}
        </Passagem>
      </Passagem>
    </>
  );
}

function titulo({ visao, dia }: Dados): string {
  if (visao === 'dia') return `*${maiuscula(DIAS[diaDaSemana(dia)])}* ${Number(dia.slice(8))}`;
  if (visao === 'semana') return 'Sua *semana*';
  return `*${maiuscula(MESES[Number(dia.slice(5, 7)) - 1])}*`;
}

function apoio(d: Diario, p: Dados): string {
  const { visao, dia, semana } = p;
  if (visao === 'dia') {
    if (dia === p.prova?.data) return `Dia da prova: ${p.prova.nome}.`;
    const nada = diaOuNovo(d.dias, dia, d.metas).meta === 0 ? 'Folga' : 'Nada marcado';
    return `${distancia(d.hoje, dia)}. ${p.resumo(p.doDia(dia)) || nada}.`;
  }
  if (visao === 'semana') return `${diaNaTela(semana[0]).slice(0, 5)} a ${diaNaTela(semana[6]).slice(0, 5)}. ${p.resumo(semana.flatMap(p.doDia)) || 'Nada marcado'}.`;
  return `${dia.slice(0, 4)}. ${p.resumo(p.blocos.filter((b) => b.data.startsWith(dia.slice(0, 7)))) || 'Nada marcado'}.`;
}

const styles = StyleSheet.create({
  setas: { flexDirection: 'row', gap: 6 },
  noTopo: { position: 'absolute', right: 0, top: -4 },
  escolha: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cresce: { flexGrow: 1, flexBasis: 200 },
  vista: { gap: 18, flexGrow: 1 },
});
