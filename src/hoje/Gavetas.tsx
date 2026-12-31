import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { alternaFolga, mudaHora, mudaMinutos, MINUTOS, metasDaSemana, type Respostas } from '@/dominio/abertura';
import { DIAS, diaDaSemana, diaNaTela, tempo } from '@/dominio/datas';
import { diaOuNovo, mudaEstudado, type Resultado } from '@/dominio/dia';
import { Botao, BotaoDeTexto } from '@/ui/Botao';
import { CartaoSemana } from '@/ui/CartaoSemana';
import { Cartao } from '@/ui/Cartao';
import { Gaveta } from '@/ui/Gaveta';
import { Opcao } from '@/ui/Opcao';
import { Passador } from '@/ui/Passador';
import { cores, texto } from '@/ui/tokens';

import { EditarLembrete, EscolherAvisos } from '@/lembretes/GavetasDosLembretes';
import type { Avisos } from '@/lembretes/useAvisos';
import type { Lembretes } from '@/lembretes/useLembretes';
import { EditarBloco, VerBloco } from '@/plano/GavetasDoPlano';
import type { Plano } from '@/plano/usePlano';
import { EditarProva, NovaMateria, VerAssunto, VerTopico } from '@/provas/GavetasDasProvas';
import type { Provas } from '@/provas/useProvas';

import { novoId } from '@/dados/banco';
import { guardaCarta } from '@/dados/caderno';
import { cartaNova } from '@/dominio/revisao';
import { Escreve } from '@/revisao/Escreve';
import { Revisao } from '@/revisao/Revisao';
import { RegistroManual } from './RegistroManual';
import type { Diario, Gavetas as Qual } from './useDiario';

type Props = { d: Diario; r: Respostas; p: Plano; v: Provas; l: Lembretes; a: Avisos; irPraHoje: () => void };

/** As gavetas de todas as abas. Uma aberta por vez. */
export function Gavetas({ d, r, p, v, l, a, irPraHoje }: Props) {
  const g = d.gaveta;
  const bloco = g?.tipo === 'bloco' ? p.blocos.find((b) => b.id === g.id) : undefined;
  const topico = g?.tipo === 'topico' ? v.acha(g.id) : null;
  return (
    <>
    <Revisao aberta={g?.tipo === 'cartas'} d={d} p={p} aoFechar={() => d.setGaveta(null)} />
    <Gaveta aberta={!!g && g.tipo !== 'cartas'} titulo={g ? (topico?.topico.titulo ?? titulo(g, d)) : ''} aoFechar={() => d.setGaveta(null)}>
      {g?.tipo === 'cartaDoTopico' && (
        <Escreve
          carta={{ ...cartaNova(novoId(), p.chave, d.hoje), materia: g.materia, topico: g.topico, frente: g.titulo }}
          materias={p.materias}
          aoGuardar={async (c) => {
            const ok = await d.aplica(() => guardaCarta(c), 'Carta guardada.');
            if (ok) d.setGaveta(null);
            return !!ok;
          }}
        />
      )}
      {g?.tipo === 'registro' && <RegistroManual d={d} p={p} inicial={g.data} />}
      {g?.tipo === 'dia' && <CorrigirDia key={g.data} d={d} data={g.data} />}
      {g?.tipo === 'meta' && <MudarMeta d={d} r={r} />}
      {g?.tipo === 'longa' && <SessaoLonga d={d} minutos={g.minutos} />}
      {g?.tipo === 'lembrete' && <EditarLembrete key={g.vez?.id ?? g.lembrete?.id ?? 'novo'} d={d} l={l} a={a} g={g} />}
      {g?.tipo === 'avisos' && <EscolherAvisos d={d} r={r} a={a} exemplo={g.exemplo} />}
      {bloco && (
        <VerBloco
          d={d}
          p={p}
          b={bloco}
          aoEstudar={() => {
            d.comeca({ titulo: bloco.titulo, bloco: bloco.id });
            irPraHoje();
          }}
        />
      )}
      {g?.tipo === 'editarBloco' && <EditarBloco key={g.bloco?.id ?? 'novo'} d={d} p={p} bloco={g.bloco} rascunho={g.rascunho} falhou={g.falhou} />}
      {topico && <VerTopico d={d} v={v} p={p} x={topico} aoEstudar={irPraHoje} />}
      {g?.tipo === 'assunto' && <VerAssunto d={d} v={v} ids={g.ids} />}
      {g?.tipo === 'novaMateria' && <NovaMateria d={d} v={v} />}
      {g?.tipo === 'prova' && <EditarProva d={d} v={v} onde={g.onde} />}
    </Gaveta>
    </>
  );
}

function titulo(g: Qual, d: Diario): string {
  if (g.tipo === 'cartas') return '';
  if (g.tipo === 'cartaDoTopico') return 'Carta nova';
  if (g.tipo === 'registro') return 'Adicionar tempo';
  if (g.tipo === 'dia') return g.data === d.hoje ? 'Hoje' : `${DIAS[diaDaSemana(g.data)]}, ${diaNaTela(g.data).slice(0, 5)}`.replace(/^./, (c) => c.toUpperCase());
  if (g.tipo === 'meta') return 'Sua meta';
  if (g.tipo === 'longa') return `Foram ${tempo(g.minutos)} sem parar`;
  if (g.tipo === 'bloco') return d.caderno?.blocos.find((b) => b.id === g.id)?.titulo ?? '';
  if (g.tipo === 'editarBloco') return g.bloco ? 'Mudar o estudo' : 'O que vai estudar?';
  if (g.tipo === 'assunto') return g.nome;
  if (g.tipo === 'novaMateria') return 'Matéria nova';
  if (g.tipo === 'prova') return g.onde === 'nova' ? 'Qual é a prova?' : 'Mudar a prova';
  if (g.tipo === 'topico') return '';
  if (g.tipo === 'avisos') return g.exemplo ? 'Te chamo na hora?' : 'Avisos no celular';
  if (!g.lembrete) return 'Lembrete novo';
  return g.lembrete.data ? 'Mudar o lembrete' : 'Mudar o bilhete';
}

const MARCAS: readonly { valor: Resultado | null; nome: string; conta: string }[] = [
  { valor: null, nome: 'Pelo tempo', conta: 'Bate sozinho quando chega na meta' },
  { valor: 'batido', nome: 'Bati', conta: 'Vale mesmo sem o tempo todo' },
  { valor: 'nao_batido', nome: 'Não bati', conta: 'Fica marcado só pra você saber' },
];

function CorrigirDia({ d, data }: { d: Diario; data: string }) {
  const dia = diaOuNovo(d.dias, data, d.metas);
  const [minutos, setMinutos] = useState(dia.minutos);
  const [resultado, setResultado] = useState(dia.resultado);
  return (
    <>
      <Cartao>
        <Passador rotulo="Tempo estudado" valor={minutos ? tempo(minutos) : 'Nada'} menos="Menos tempo" mais="Mais tempo" noComeco={minutos === 0} noFim={minutos >= 600} aoMudar={(s) => setMinutos((m) => mudaEstudado(m, s))} />
      </Cartao>
      <Botao tom="papel" icone="mais" desligado={minutos !== dia.minutos || resultado !== dia.resultado} onPress={() => d.setGaveta({ tipo: 'registro', data })}>Adicionar tempo</Botao>
      <View style={styles.opcoes} accessibilityRole="radiogroup">
        {MARCAS.map((m, i) => (
          <Opcao key={m.nome} ordem={i} titulo={m.nome} apoio={m.conta} escolhida={resultado === m.valor} onPress={() => setResultado(m.valor)} />
        ))}
      </View>
      <Botao desligado={minutos === dia.minutos && resultado === dia.resultado} onPress={() => d.corrige(dia, minutos, resultado)}>
        Guardar
      </Botao>
    </>
  );
}

function MudarMeta({ d, r }: { d: Diario; r: Respostas }) {
  const [o, setO] = useState({ minutos: r.minutos, hora: r.hora, folgas: r.folgas });
  const metas = metasDaSemana(o);
  return (
    <>
      <Cartao>
        <Passador
          rotulo="Por dia"
          valor={tempo(o.minutos)}
          menos="Menos tempo"
          mais="Mais tempo"
          noComeco={o.minutos <= MINUTOS[0]}
          noFim={o.minutos >= MINUTOS[MINUTOS.length - 1]}
          aoMudar={(s) => setO((a) => ({ ...a, minutos: mudaMinutos(a.minutos, s) }))}
        />
        <Passador rotulo="A que horas" valor={o.hora} menos="Mais cedo" mais="Mais tarde" aoMudar={(s) => setO((a) => ({ ...a, hora: mudaHora(a.hora, s) }))} />
      </Cartao>
      <CartaoSemana metas={metas} titulo={`${tempo(metas.reduce((a, b) => a + b, 0))} na semana`} resumo="Toque num dia pra virar folga" aoTocar={(x) => setO((a) => ({ ...a, folgas: alternaFolga(a.folgas, x) }))} />
      <Text style={[texto.apoio, styles.nota]}>Vale de hoje em diante. O que passou não muda.</Text>
      <Botao desligado={o.folgas.length === 7} onPress={() => d.mudaMeta(o)}>
        Guardar a meta
      </Botao>
    </>
  );
}

/** Relógio esquecido ligado acontece. Pergunta, sem supor. */
function SessaoLonga({ d, minutos }: { d: Diario; minutos: number }) {
  const teto = Math.min(600, minutos);
  const [valem, setValem] = useState(Math.min(teto, Math.max(15, d.dia.meta || 60)));
  return (
    <>
      <Cartao>
        <Passador rotulo="Quanto disso foi estudo?" valor={tempo(valem)} menos="Menos tempo" mais="Mais tempo" noComeco={valem <= 5} noFim={valem >= teto} aoMudar={(s) => setValem((m) => Math.min(teto, Math.max(5, mudaEstudado(m, s))))} />
      </Cartao>
      <Botao onPress={() => void d.guardaTempo(valem)}>Pôr no cartão</Botao>
      <BotaoDeTexto onPress={d.jogaFora}>Esqueci ligado, não conta</BotaoDeTexto>
    </>
  );
}

const styles = StyleSheet.create({
  opcoes: { gap: 10 },
  nota: { color: cores.apagado, textAlign: 'center', paddingHorizontal: 12 },
});
