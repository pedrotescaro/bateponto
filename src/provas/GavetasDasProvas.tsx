import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CAIU } from '@/conteudo/caiu';
import { PROVAS, provasAbertas, SEM_DATA } from '@/conteudo/provas';
import { novoId } from '@/dados/banco';
import { SEM_PROVA } from '@/dominio/abertura';
import { diaDigitado, diaNaTela, distancia, mascaraDeDia } from '@/dominio/datas';
import { porcento, type Prova } from '@/dominio/provas';
import type { Diario } from '@/hoje/useDiario';
import type { Plano } from '@/plano/usePlano';
import { Botao, BotaoDeTexto } from '@/ui/Botao';
import { Cargos } from '@/ui/Cargos';
import { Campo } from '@/ui/Campo';
import { Cartao, Etiqueta } from '@/ui/Cartao';
import { Fonte } from '@/ui/Fonte';
import { Linha } from '@/ui/Linha';
import { Opcao } from '@/ui/Opcao';
import { cores, texto } from '@/ui/tokens';
import { tomDe } from '@/ui/tons';

import { EscolheProva } from './EscolheProva';
import type { Provas } from './useProvas';

type Achado = NonNullable<ReturnType<Provas['acha']>>;

/** Um tópico: estudar já, marcar na semana ou dizer que já viu. */
export function VerTopico({ d, v, p, x, aoEstudar }: { d: Diario; v: Provas; p: Plano; x: Achado; aoEstudar: () => void }) {
  const { materia, topico } = x;
  const tom = tomDe(materia, v.materias);
  const bloco = p.blocos.find((b) => b.topico === topico.id && !b.feito_em);
  const ideia = { id: topico.id, titulo: topico.titulo, materia };
  const caiu = CAIU.filter((c) => c.prova === v.prova.modelo && (c.materia === materia || !v.materias.includes(c.materia))).flatMap((c) => c.assuntos.filter((a) => a.topicos.includes(topico.titulo)).map((a) => ({ c, a })))[0];
  const marca = () => {
    d.setGaveta(null);
    v.marca(materia, topico);
  };
  return (
    <>
      <View style={styles.etiquetas}>
        <Etiqueta fundo={tom.fundo} cor={tom.letra}>
          {materia}
        </Etiqueta>
        {topico.visto && <Etiqueta tom="papel">Já visto</Etiqueta>}
        {bloco && <Etiqueta tom="papel">{`No plano: ${distancia(d.hoje, bloco.data).toLowerCase()}`}</Etiqueta>}
      </View>
      {caiu && (
        <Cartao style={styles.caiu}>
          <Text style={[texto.corpo, styles.letra]}>
            {caiu.a.nome} já foi {porcento(caiu.a.parte)} das questões de {caiu.c.nome ?? caiu.c.materia}.
          </Text>
          <Text style={[texto.apoio, styles.apagada]}>{caiu.c.base}</Text>
          <Fonte url={caiu.c.fonte.url}>{`${caiu.c.fonte.titulo}. Conferido em ${diaNaTela(caiu.c.fonte.conferido_em).slice(0, 5)}`}</Fonte>
        </Cartao>
      )}
      {d.cronometro ? (
        <Botao onPress={marca}>{topico.visto ? 'Ainda não vi' : 'Já vi'}</Botao>
      ) : (
        <Botao icone="tocar" onPress={() => void p.estudaJa(ideia).then((deu) => deu && aoEstudar())}>
          Estudar agora
        </Botao>
      )}
      <BotaoDeTexto onPress={()=>d.setGaveta({ tipo: 'cartaDoTopico', materia, topico: topico.id, titulo: topico.titulo })}>Criar carta de revisão</BotaoDeTexto>
      <View style={styles.saidas}>
        {!d.cronometro && <BotaoDeTexto onPress={marca}>{topico.visto ? 'Ainda não vi' : 'Já vi'}</BotaoDeTexto>}
        {bloco ? <BotaoDeTexto onPress={() => d.setGaveta({ tipo: 'bloco', id: bloco.id })}>Ver no plano</BotaoDeTexto> : <BotaoDeTexto onPress={() => p.novo(d.hoje, undefined, ideia)}>Pôr no plano</BotaoDeTexto>}
        <BotaoDeTexto onPress={() => v.tira(materia, topico)}>Tirar da lista</BotaoDeTexto>
      </View>
    </>
  );
}

/** Um assunto do levantamento que na lista da prova são dois ou mais tópicos. */
export function VerAssunto({ d, v, ids }: { d: Diario; v: Provas; ids: readonly string[] }) {
  return (
    <Cartao style={styles.lista}>
      {ids.map((id) => {
        const x = v.acha(id);
        return x && <Linha key={id} titulo={x.topico.titulo} detalhe={x.materia} feito={x.topico.visto} verbo="Abrir" aoMarcar={() => v.marca(x.materia, x.topico)} aoAbrir={() => d.setGaveta({ tipo: 'topico', id })} />;
      })}
    </Cartao>
  );
}

export function NovaMateria({ d, v }: { d: Diario; v: Provas }) {
  const [materia, setMateria] = useState('');
  const [topico, setTopico] = useState('');
  const vale = !!materia.trim() && !!topico.trim();
  const guarda = async () => {
    if (!vale || !(await v.poe(materia, topico))) return;
    d.setGaveta(null);
    v.abrePasta(v.materias.find((m) => m.toLowerCase() === materia.trim().toLowerCase()) ?? materia.trim());
  };
  return (
    <>
      <Campo rotulo="Matéria" placeholder="Inglês" value={materia} onChangeText={setMateria} maxLength={60} returnKeyType="next" />
      <Campo rotulo="Primeiro tópico" placeholder="Interpretação de texto" value={topico} onChangeText={setTopico} maxLength={120} returnKeyType="done" onSubmitEditing={() => void guarda()} />
      <Botao desligado={!vale} onPress={() => void guarda()}>
        Pôr na gaveta
      </Botao>
    </>
  );
}

/** Pôr outra prova, ou mudar cargo, nome e data da que está na frente. */
export function EditarProva({ d, v, onde }: { d: Diario; v: Provas; onde: 'frente' | 'nova' }) {
  const [o, setO] = useState<Prova>(onde === 'frente' ? v.prova : SEM_PROVA);
  const [data, setData] = useState(o.data ? diaNaTela(o.data) : '');
  const doCatalogo = PROVAS.find((x) => x.id === o.modelo);
  const cargos = doCatalogo?.cargos.filter((c) => c.nome) ?? [];
  const escolhe = (nova: Partial<Prova>) => {
    setO({ ...SEM_PROVA, ...nova });
    setData(nova.data ? diaNaTela(nova.data) : '');
  };
  const lida = diaDigitado(data);
  const mudouData = lida !== (o.data || null) || data !== (o.data ? diaNaTela(o.data) : '');
  const erro = data.length === 10 && !lida ? 'Essa data não existe. Confere o dia e o mês.' : lida && lida < d.hoje && mudouData ? 'Essa data já passou. Confere o ano.' : undefined;
  const vale = !!o.modelo && !!o.nome.trim() && (!cargos.length || cargos.some((c) => c.nome === o.cargo)) && (data === '' || (!!lida && !erro));

  if (!o.modelo)
    return (
      <EscolheProva
        lista={[...SEM_DATA, ...provasAbertas(d.hoje)]}
        escolhida=""
        escolhe={(x) => escolhe({ modelo: x.id, nome: x.nome, data: x.data ?? '' })}
        outra={{ titulo: 'Outra', apoio: 'Concurso, vestibular, prova da escola', onPress: () => escolhe({ modelo: 'outro', id: novoId() }) }}
      />
    );
  return (
    <>
      {o.modelo === 'outro' ? (
        <Campo rotulo="Nome da prova" placeholder="Prefeitura, tribunal, escola…" value={o.nome} maxLength={80} onChangeText={(nome) => setO((a) => ({ ...a, nome }))} />
      ) : (
        onde === 'nova' && <Opcao titulo={o.nome} apoio="Toca pra trocar" escolhida onPress={() => escolhe({})} />
      )}
      <Campo rotulo={o.modelo === 'enem' ? 'Primeiro dia de prova, se já souber' : doCatalogo ? 'Data da prova' : 'Data, se já saiu'} placeholder="dia/mês/ano" inputMode="numeric" maxLength={10} value={data} erro={erro} onChangeText={(t) => setData(mascaraDeDia(t))} />
      {doCatalogo?.cargo_livre && <Campo rotulo="Seu cargo, se quiser anotar" placeholder="Técnico, analista, professor…" value={o.cargo} maxLength={80} onChangeText={(cargo) => setO((a) => ({ ...a, cargo }))} />}
      {cargos.length > 0 && (
        <>
          <Text accessibilityRole="header" style={[texto.cartao, styles.letra]}>
            Cargo
          </Text>
          <Cargos key={o.modelo} cargos={cargos} escolhido={o.cargo} escolhe={cargo=>setO(a=>({...a,cargo}))}/>
        </>
      )}
      <Botao desligado={!vale} onPress={() => v.guardaProva({ ...o, nome: o.nome.trim(), cargo: o.cargo.trim(), data: lida ?? '' }, onde)}>
        {onde === 'nova' ? 'Pôr na frente' : 'Guardar'}
      </Botao>
      {onde === 'nova' && v.tem && <Text style={[texto.apoio, styles.apagada, styles.centro]}>As sugestões passam a sair dela. A de agora vai pra lista.</Text>}
    </>
  );
}

const styles = StyleSheet.create({
  etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  saidas: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  caiu: { padding: 16, gap: 4 },
  lista: { paddingVertical: 8, paddingHorizontal: 10, gap: 0 },
  letra: { color: cores.tinta },
  apagada: { color: cores.apagado },
  centro: { textAlign: 'center' },
});
