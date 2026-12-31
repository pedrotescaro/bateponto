import { type RefObject, useEffect, useRef } from 'react';
import { type ScrollViewInstance, StyleSheet, Text, View } from 'react-native';

import type { FonteDoDado } from '@/conteudo/fonte';
import { DIAS, diaDaSemana, diaNaTela } from '@/dominio/datas';
import { type AvisoDeData, contagem } from '@/dominio/provas';
import type { Diario } from '@/hoje/useDiario';
import type { Plano } from '@/plano/usePlano';
import { Botao, BotaoCurto, BotaoDeTexto } from '@/ui/Botao';
import { Cabeca } from '@/ui/Cabeca';
import { Cena } from '@/ui/Cena';
import { Fonte } from '@/ui/Fonte';
import { Icone } from '@/ui/Icone';
import { Papel } from '@/ui/Papel';
import { Entra, Passagem } from '@/ui/Passagem';
import { Recolhe } from '@/ui/Recolhe';
import { Seletor } from '@/ui/Seletor';
import { cores, texto } from '@/ui/tokens';

import { AProva } from './AProva';
import { MaisCaiu } from './MaisCaiu';
import { Materias } from './Materias';
import { Pasta } from './Pasta';
import { type Provas as Dados, VISOES, type Visao } from './useProvas';

const NOMES: Record<Visao, string> = { materias: 'Matérias', caiu: 'Mais caiu', prova: 'A prova' };
const OPCOES = VISOES.map((valor) => ({ valor, nome: NOMES[valor] }));
const curta = (dia: string) => diaNaTela(dia).slice(0, 5);

type Props = { d: Diario; v: Dados; p: Plano; rolagem: RefObject<ScrollViewInstance | null>; /** Onde a página está rolada agora. */ rolado: RefObject<number> };

/** A aba Provas: o que estudar, o que já caiu e quando é. */
export function Provas({ d, v, p, rolagem, rolado }: Props) {
  // Abrir a pasta leva pro topo. Fechar devolve pro lugar em que a pessoa estava.
  const onde = useRef(0);
  const pasta = v.pasta?.nome;
  const antes = useRef(pasta);
  useEffect(() => {
    if (antes.current === pasta) return;
    antes.current = pasta;
    if (pasta) onde.current = rolado.current;
    rolagem.current?.scrollTo({ y: pasta ? 0 : onde.current, animated: false });
  }, [pasta, rolagem, rolado]);

  if (!v.tem || v.semCargo) return <SemProva d={d} v={v} />;
  const { prova } = v;
  return (
    <>
      <Cabeca titulo={contagem(prova, d.hoje)} apoio={prova.data ? `${prova.nome}: ${DIAS[diaDaSemana(prova.data)]}, ${curta(prova.data)}.` : v.doCatalogo ? `${prova.nome}. Sem data oficial quando conferi, em ${curta(v.doCatalogo.fontes[0].conferido_em)}.` : `${prova.nome}. Quando sair, é só pôr aqui.`} />
      <Recolhe vao={18} peca={v.aviso && v.doCatalogo ? <Aviso v={v} aviso={v.aviso} fonte={v.doCatalogo.fontes[0]} /> : null}>
        <Seletor rotulo="Ver" opcoes={OPCOES} escolhida={v.visao} aoMudar={v.mudaVisao} />
        <Passagem chave={v.pasta ? `pasta ${v.pasta.nome}` : v.visao} sentido={v.sentido} style={styles.vista}>
          {v.pasta ? <Pasta d={d} v={v} p={p} m={v.pasta} /> : v.visao === 'materias' ? <Materias d={d} v={v} /> : v.visao === 'caiu' ? <MaisCaiu d={d} v={v} /> : <AProva d={d} v={v} />}
        </Passagem>
      </Recolhe>
    </>
  );
}

/** Data que mudou não pode passar batido: fica em cima de tudo até a pessoa dizer que viu. */
function Aviso({ v, aviso: { tipo, antes, agora }, fonte }: { v: Dados; aviso: AvisoDeData; fonte: FonteDoDado }) {
  return (
    <Entra logo>
      <View accessibilityRole="alert" style={styles.aviso}>
        <View style={styles.avisoTopo}>
          <Icone nome="sino" />
          <Text style={[texto.cartao, styles.avisoTitulo]}>{tipo === 'mudou' ? 'A data mudou' : 'Sua data está diferente'}</Text>
        </View>
        <Text style={[texto.corpo, styles.letra]}>{tipo === 'mudou' ? `Era ${curta(antes)}, agora é ${diaNaTela(agora)}.` : `Aqui está ${curta(antes)}. No edital é ${diaNaTela(agora)}.`}</Text>
        <Fonte url={fonte.url}>{`${fonte.titulo}. Conferido em ${curta(fonte.conferido_em)}`}</Fonte>
        <View style={styles.avisoAcoes}>
          <BotaoCurto onPress={() => v.viuAData(tipo === 'difere' ? agora : undefined)}>{tipo === 'difere' ? `Usar ${curta(agora)}` : 'Anotado'}</BotaoCurto>
          {tipo === 'difere' && <BotaoDeTexto onPress={() => v.viuAData()}>Deixar como está</BotaoDeTexto>}
        </View>
      </View>
    </Entra>
  );
}

/** Quem entrou só pra se organizar, ou quem tinha um cargo que saiu da lista. */
function SemProva({ d, v }: { d: Diario; v: Dados }) {
  const cargo = v.semCargo;
  return (
    <>
      <Cabeca titulo={cargo ? 'Qual é o *cargo?*' : 'Qual é a *prova?*'} apoio={cargo ? `Os cargos de ${v.prova.nome} mudaram na minha lista.` : 'Pode ser concurso, Enem ou a prova da escola.'} />
      <View style={styles.vazia}>
        <Cena fala={cargo ? 'Escolhe de novo que eu acho a pasta.' : 'Me conta e eu arrumo a gaveta.'} />
        <Entra logo style={styles.papelVazio}>
          <Papel style={styles.papel}>
            <Text style={[texto.corpo, styles.letra, styles.centro]}>{cargo ? 'O que você já estudou continua guardado.' : 'Aqui ficam as matérias, o que mais caiu e as datas.'}</Text>
            <Botao onPress={() => d.setGaveta({ tipo: 'prova', onde: cargo ? 'frente' : 'nova' })}>{cargo ? 'Escolher o cargo' : 'Escolher a prova'}</Botao>
          </Papel>
        </Entra>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  vista: { gap: 18, flexGrow: 1 },
  aviso: { backgroundColor: cores.amarelo, borderRadius: 24, paddingHorizontal: 18, paddingVertical: 14, gap: 2 },
  avisoAcoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  avisoTopo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avisoTitulo: { flex: 1, color: cores.tinta },
  letra: { color: cores.tinta },
  centro: { textAlign: 'center' },
  vazia: { flexGrow: 1, justifyContent: 'center', gap: 18 },
  papelVazio: { alignSelf: 'stretch' },
  papel: { paddingTop: 48, paddingHorizontal: 20, paddingBottom: 30, gap: 14 },
});
