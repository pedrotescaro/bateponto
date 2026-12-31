import { Cargos } from '@/ui/Cargos';
import { useRef, useState } from 'react';
import { Keyboard, Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { type SharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { provasAbertas, SEM_DATA } from '@/conteudo/provas';
import {
  alternaFolga,
  escolheObjetivo,
  marcaTropeco,
  metasDaSemana,
  MINUTOS,
  mudaHora,
  mudaMinutos,
  type Objetivo,
  type Respostas,
  SEM_PROVA,
  type Tropeco,
} from '@/dominio/abertura';
import { DIAS, diaDaSemana, diaDigitado, diaNaTela, diasEntre, mascaraDeDia, tempo } from '@/dominio/datas';
import type { Estado } from '@/tico/desenho';
import { usePouso } from '@/tico/Palco';
import { EscolheProva } from '@/provas/EscolheProva';
import { Balao } from '@/ui/Balao';
import { BotaoDeTexto } from '@/ui/Botao';
import { Campo } from '@/ui/Campo';
import { Cartao } from '@/ui/Cartao';
import { CartaoDeHoje } from '@/ui/CartaoDeHoje';
import { CartaoSemana } from '@/ui/CartaoSemana';
import { Almofada, CartaoMini, Cracha, Folhinha, Tocavel } from '@/ui/Objetos';
import { Opcao } from '@/ui/Opcao';
import { Entra } from '@/ui/Passagem';
import { Passador } from '@/ui/Passador';
import { CURVA, MACIA } from '@/ui/ritmo';
import { cores, texto } from '@/ui/tokens';
import { vibraLeve } from '@/ui/vibra';

import { Cabeca } from '@/ui/Cabeca';

export type PropsDoPasso = {
  r: Respostas;
  hoje: string;
  muda: (f: (antes: Respostas) => Respostas) => void;
  /** Muda a cara do Tico por um tempo. */
  reage: (e: Estado, ms?: number) => void;
  segue: () => void;
  olhar: SharedValue<{ x: number; y: number } | null>;
  pressao: SharedValue<number>;
  /** O campo de data tem algo que não dá pra usar. */
  setDataErrada: (sim: boolean) => void;
  batido: boolean;
  carimbando: boolean;
  carimba: () => void;
};

const limita = (min: number, v: number, max: number) => Math.round(Math.max(min, Math.min(max, v)));

export function Oi({ reage }: PropsDoPasso) {
  const { height } = useWindowDimensions();
  const tico = limita(140, height - 580, 264);
  const { ref, onLayout } = usePouso({ tamanho: tico });
  return (
    <>
      <Cabeca titulo="Oi, eu sou o *Poc*" apoio="É o som do meu carimbo. Vamos montar sua semana de estudos? Depois é só entrar na sua conta." />
      <View style={[styles.cenaOi, { minHeight: tico * 1.6 }]}>
        <Entra ordem={3} style={[styles.miniA, { bottom: tico * 0.98 }]}>
          <Tocavel>
            <CartaoMini dia="seg" giro={-12} largura={tico * 0.44} />
          </Tocavel>
        </Entra>
        <Entra ordem={5} style={[styles.miniB, { bottom: tico * 1.06 }]}>
          <Tocavel giro={-6}>
            <CartaoMini dia="ter" giro={10} largura={tico * 0.4} />
          </Tocavel>
        </Entra>
        <Pressable ref={ref} onLayout={onLayout} accessibilityRole="button" accessibilityLabel="Tocar no Poc" onPress={() => reage('feliz', 900)} style={{ width: tico * 0.9, height: tico }} />
        <Entra ordem={4} style={styles.almofada}>
          <Tocavel giro={4}>
            <Almofada largura={tico * 0.42} />
          </Tocavel>
        </Entra>
      </View>
    </>
  );
}

export function Nome({ r, muda, reage, segue, olhar }: PropsDoPasso) {
  const { width } = useWindowDimensions();
  const largura = Math.min(width, 430) - 40;
  const { ref, onLayout } = usePouso({ tamanho: largura * 0.44 });
  const olha = (n: number) => olhar.set({ x: Math.min(1, -0.9 + n * 0.12), y: -0.9 });
  return (
    <>
      <Cabeca titulo="Como eu te *chamo?*" apoio="É assim que eu vou falar com você." />
      <Entra ordem={2}>
        <Campo
          rotulo="Seu nome"
          placeholder="Nome ou apelido"
          value={r.nome}
          maxLength={40}
          autoCapitalize="words"
          autoComplete="given-name"
          textContentType="givenName"
          returnKeyType="done"
          onFocus={() => {
            olha(r.nome.length);
            reage('ouvindo');
          }}
          onBlur={() => {
            olhar.set(null);
            reage('parado');
          }}
          onChangeText={(nome) => {
            olha(nome.length);
            muda((a) => ({ ...a, nome }));
          }}
          onSubmitEditing={() => {
            Keyboard.dismiss();
            if (r.nome.trim()) segue();
          }}
        />
      </Entra>
      <View style={styles.cenaNome}>
        <Entra ordem={3}>
          <Tocavel giro={5} pendurado>
            <Cracha nome={r.nome.trim()} largura={largura * 0.6} />
          </Tocavel>
        </Entra>
        <View ref={ref} onLayout={onLayout} collapsable={false} style={[styles.ticoNome, { width: largura * 0.4, height: largura * 0.44 }]} />
      </View>
    </>
  );
}

const OBJETIVOS: { id: Objetivo; titulo: string; apoio: string }[] = [
  { id: 'enem', titulo: 'Enem', apoio: 'Matérias e redação' },
  { id: 'concurso', titulo: 'Concurso', apoio: 'Vestibular também' },
  { id: 'outra', titulo: 'Outra coisa', apoio: 'Faculdade, escola, idioma' },
  { id: 'organizar', titulo: 'Só me organizar', apoio: 'Tarefas e lembretes' },
];

export function ObjetivoPasso({ r, muda, reage }: PropsDoPasso) {
  const { ref, onLayout } = usePouso({ ativo: r.objetivo === null, tamanho: 150 });
  return (
    <>
      <Cabeca titulo="O que vamos *estudar?*" apoio="Dá pra mudar depois." />
      <View style={styles.lista} accessibilityRole="radiogroup">
        {OBJETIVOS.map((o, i) => (
          <Opcao
            key={o.id}
            ordem={i}
            titulo={o.titulo}
            apoio={o.apoio}
            escolhida={r.objetivo === o.id}
            tico
            onPress={() => {
              muda((a) => escolheObjetivo(a, o.id));
              reage('piscadela', 1100);
            }}
          />
        ))}
      </View>
      <View ref={ref} onLayout={onLayout} collapsable={false} style={styles.ticoEmbaixo} />
    </>
  );
}

function CampoDeData({ r, muda, hoje, setDataErrada, rotulo }: PropsDoPasso & { rotulo: string }) {
  const [t, setT] = useState(r.prova.data ? diaNaTela(r.prova.data) : '');
  const lida = diaDigitado(t);
  const passou = lida !== null && diasEntre(hoje, lida) < 0;
  const erro = t.length === 10 && !lida ? 'Essa data não existe. Confere o dia e o mês.' : passou ? 'Essa data já passou. Confere o ano.' : undefined;
  return (
    <Campo
      rotulo={rotulo}
      placeholder="dia/mês/ano"
      inputMode="numeric"
      maxLength={10}
      value={t}
      erro={erro}
      onChangeText={(novo) => {
        const m = mascaraDeDia(novo);
        const d = diaDigitado(m);
        setT(m);
        const boa = d !== null && diasEntre(hoje, d) >= 0;
        setDataErrada(m !== '' && !boa);
        muda((a) => ({ ...a, prova: { ...a.prova, data: boa ? d : '' } }));
      }}
    />
  );
}

function Quando({ data, hoje, linha }: { data: string; hoje: string; linha: string }) {
  const faltam = data ? diasEntre(hoje, data) : 0;
  return (
    <View style={styles.quando}>
      <Tocavel giro={5}>
        <Folhinha data={data} />
      </Tocavel>
      <View style={styles.quandoTextos}>
        <Text style={[texto.cartao, { color: cores.tinta }]}>{!data ? 'Ainda sem data' : faltam === 0 ? 'É hoje' : faltam === 1 ? 'É amanhã' : `Faltam ${faltam} dias`}</Text>
        <Text style={[texto.apoio, { color: cores.tinta }]}>{linha}</Text>
      </View>
    </View>
  );
}

export function ProvaPasso(p: PropsDoPasso) {
  const { r, muda, hoje, reage, setDataErrada } = p;
  const [mudandoData, setMudandoData] = useState(false);
  // O Enem tem o caminho dele no passo anterior.
  const lista = [...provasAbertas(hoje), ...SEM_DATA.filter((x) => x.id !== 'enem')];
  const escolhida = lista.find((x) => x.id === r.prova.modelo);
  const semOpcao = r.objetivo !== 'concurso' || r.prova.modelo === '';
  const { ref, onLayout } = usePouso({ ativo: semOpcao, tamanho: 132 });
  const ticoEmbaixo = <View ref={ref} onLayout={onLayout} collapsable={false} style={styles.ticoEmbaixo} />;

  if (r.objetivo === 'enem') {
    return (
      <>
        <Cabeca titulo="Quando é o *Enem?*" apoio="Se ainda não souber o dia, pode deixar em branco." />
        <Entra ordem={2}>
          <Quando data={r.prova.data} hoje={hoje} linha={r.prova.data ? DIAS[diaDaSemana(r.prova.data)] : 'Dá pra seguir assim e pôr depois.'} />
        </Entra>
        <Entra ordem={3}>
          <CampoDeData {...p} rotulo="Primeiro dia de prova" />
        </Entra>
        {ticoEmbaixo}
      </>
    );
  }

  if (r.objetivo === 'outra') {
    return (
      <>
        <Cabeca titulo="Qual é a *matéria?*" apoio="Pode ser um curso, um livro ou uma prova da escola." />
        <Entra ordem={2}>
          <Campo
            rotulo="O que você vai estudar"
            placeholder="Cálculo, inglês, violão…"
            value={r.prova.nome}
            maxLength={80}
            onChangeText={(nome) => muda((a) => ({ ...a, prova: { ...a.prova, modelo: 'outro', nome } }))}
          />
        </Entra>
        <Entra ordem={3}>
          <CampoDeData {...p} rotulo="Tem data? Se não tiver, deixa em branco" />
        </Entra>
        {ticoEmbaixo}
      </>
    );
  }

  const escolhe = (modelo: string, nome: string, data: string) => {
    Keyboard.dismiss();
    setMudandoData(false);
    setDataErrada(false);
    muda((a) => ({ ...a, prova: a.prova.modelo === modelo ? SEM_PROVA : { ...SEM_PROVA, modelo, nome, data } }));
    reage('piscadela', 1100);
  };
  const aberta = r.prova.modelo !== '';
  return (
    <>
      <Cabeca titulo="Qual é a *prova?*" apoio={aberta ? 'Toca nela pra trocar.' : 'Procura a sua. A data vem do edital.'} />
      <EscolheProva
        lista={lista}
        escolhida={r.prova.modelo}
        tico
        escolhe={(x) => escolhe(x.id, x.nome, x.data ?? '')}
        outra={{ titulo: 'Outra prova', apoio: 'Você me conta o nome e a data', onPress: () => escolhe('outro', '', '') }}
      />

      {r.prova.modelo === 'outro' && (
        <Entra ordem={1} style={styles.lista}>
          <Campo rotulo="Nome do concurso" placeholder="Prefeitura, tribunal, banco…" value={r.prova.nome} maxLength={80} onChangeText={(nome) => muda((a) => ({ ...a, prova: { ...a.prova, nome } }))} />
          <CampoDeData {...p} rotulo="Data da prova, se já saiu" />
        </Entra>
      )}

      {escolhida && (
        <Entra ordem={1} style={styles.lista}>
          <Quando
            data={r.prova.data}
            hoje={hoje}
            linha={r.prova.data ? `${DIAS[diaDaSemana(r.prova.data)]}${r.prova.cargo && r.prova.data === escolhida.data ? `, ${escolhida.cargos.find((c) => c.nome === r.prova.cargo)?.turno ?? ''}` : ''}` : mudandoData ? 'Preenche a data embaixo.' : 'A banca ainda não marcou.'}
          />
          {mudandoData ? (
            <CampoDeData {...p} rotulo="Data da prova" />
          ) : (
            <>
              <Text style={[texto.apoio, styles.tinta]}>
                {!escolhida.data && escolhida.ultima ? `A última foi em ${diaNaTela(escolhida.ultima.data)}. ` : ''}
                {escolhida.data_antiga ? `A data mudou: era ${diaNaTela(escolhida.data_antiga)}. ` : ''}
                Fonte: {escolhida.fontes[0].titulo}. Conferi em {diaNaTela(escolhida.fontes[0].conferido_em)}.
              </Text>
              <View style={styles.acoes}>
                <BotaoDeTexto onPress={() => setMudandoData(true)}>{r.prova.data ? 'Mudar a data' : 'Pôr a data'}</BotaoDeTexto>
                <BotaoDeTexto papel="link" onPress={() => Linking.openURL(escolhida.fontes[0].url).catch(() => {})}>
                  Ver na banca
                </BotaoDeTexto>
              </View>
            </>
          )}
          {escolhida.cargo_livre && <Campo rotulo="Seu cargo, se quiser anotar" placeholder="Técnico, analista, professor…" value={r.prova.cargo} maxLength={80} onChangeText={(cargo) => muda((a) => ({ ...a, prova: { ...a.prova, cargo } }))} />}
          {escolhida.cargos.some((c) => c.nome) && <>
          <Text accessibilityRole="header" style={[texto.cartao, styles.tinta]}>
            E o cargo?
          </Text>
          <Cargos key={escolhida.id} cargos={escolhida.cargos} escolhido={r.prova.cargo} escolhe={cargo=>muda(a=>({...a,prova:{...a.prova,cargo}}))}/>
          </>}
        </Entra>
      )}
      {!aberta && ticoEmbaixo}
    </>
  );
}

const TROPECOS_NA_TELA: { id: Tropeco; titulo: string; fala: string; cara: Estado }[] = [
  { id: 'comecar', titulo: 'Não sei por onde começar', fala: 'Escolher a matéria já toma tempo, né?', cara: 'pensando' },
  { id: 'parar', titulo: 'Começo e depois paro', fala: 'Retomar também conta.', cara: 'feliz' },
  { id: 'tempo', titulo: 'Falta tempo', fala: 'Dá pra juntar os intervalos do dia.', cara: 'foco' },
  { id: 'celular', titulo: 'O celular me distrai', fala: 'Com o cronômetro rodando eu fico quietinho.', cara: 'foco' },
  { id: 'esquecer', titulo: 'Esqueço o que estudei', fala: 'Vamos deixar a revisão marcada?', cara: 'pensando' },
  { id: 'ultima_hora', titulo: 'Deixo pra última hora', fala: 'A gente espalha pela semana, sem aperto.', cara: 'piscadela' },
];

export function Atrapalha({ r, muda, reage }: PropsDoPasso) {
  const [ultimo, setUltimo] = useState<Tropeco | null>(r.atrapalha.at(-1) ?? null);
  const { width } = useWindowDimensions();
  const tamanho = width < 360 ? 80 : 104;
  const { ref, onLayout } = usePouso({ tamanho });
  const fala = ultimo === 'nada' ? 'Boa! Então é só bater o ponto.' : (TROPECOS_NA_TELA.find((t) => t.id === ultimo)?.fala ?? 'Pode falar. Eu não conto pra ninguém.');
  const toca = (id: Tropeco, cara: Estado) => {
    const nova = marcaTropeco(r.atrapalha, id);
    muda((a) => ({ ...a, atrapalha: marcaTropeco(a.atrapalha, id) }));
    setUltimo(nova.includes(id) ? id : (nova.at(-1) ?? null));
    reage(nova.includes(id) ? cara : 'parado', 2600);
  };
  return (
    <>
      <Cabeca titulo="O que *pesa?*" apoio={r.objetivo === 'organizar' ? 'Pensa na última semana. Marca primeiro o que mais pesou.' : 'Na hora de estudar, o que atrapalha? Marca o principal primeiro.'} />
      <View style={styles.grade}>
        {TROPECOS_NA_TELA.map((t, i) => (
          <View key={t.id} style={styles.metade}>
            <Opcao baixa tipo="varias" ordem={i} titulo={t.titulo} escolhida={r.atrapalha.includes(t.id)} selo={r.atrapalha[0] === t.id ? 'pesa mais' : undefined} onPress={() => toca(t.id, t.cara)} />
          </View>
        ))}
        <View style={styles.inteira}>
          <Opcao baixa tipo="varias" ordem={6} titulo="Nada, tô tranquilo" escolhida={r.atrapalha.includes('nada')} onPress={() => toca('nada', 'feliz')} />
        </View>
      </View>
      <View style={styles.conversa}>
        <View ref={ref} onLayout={onLayout} collapsable={false} style={{ width: tamanho * 0.92, height: tamanho }} />
        <Balao bico="esquerda">{fala}</Balao>
      </View>
    </>
  );
}

export function Tempo({ r, muda }: PropsDoPasso) {
  const { height } = useWindowDimensions();
  const baixa = height < 730;
  const { ref, onLayout } = usePouso({ tamanho: baixa ? 60 : 84, x: 0.86, y: 0.02 });
  const metas = metasDaSemana(r);
  const total = metas.reduce((a, b) => a + b, 0);
  return (
    <>
      <Cabeca escura titulo="Quanto dá por *dia?*" apoio="Começa com pouco. Aumentar depois é fácil." />
      <Entra ordem={2}>
      <Cartao style={baixa && { padding: 12, gap: 8 }}>
        <Passador
          rotulo="Por dia"
          valor={tempo(r.minutos)}
          menos="Menos tempo"
          mais="Mais tempo"
          noComeco={r.minutos <= MINUTOS[0]}
          noFim={r.minutos >= MINUTOS[MINUTOS.length - 1]}
          aoMudar={(s) => muda((a) => ({ ...a, minutos: mudaMinutos(a.minutos, s) }))}
        />
        <Passador rotulo="A que horas" valor={r.hora} menos="Mais cedo" mais="Mais tarde" aoMudar={(s) => muda((a) => ({ ...a, hora: mudaHora(a.hora, s) }))} />
      </Cartao>
      </Entra>
      <View ref={ref} onLayout={onLayout} collapsable={false} style={[styles.semana, baixa && { marginTop: 40 }]}>
        <Entra ordem={4}>
        <CartaoSemana
          metas={metas}
          titulo={total ? `${tempo(total)} na semana` : 'Só folga?'}
          resumo={total ? 'Toque num dia pra virar folga' : 'Escolhe pelo menos um dia'}
          aoTocar={(d) => muda((a) => ({ ...a, folgas: alternaFolga(a.folgas, d) }))}
        />
        </Entra>
      </View>
    </>
  );
}

const SEGURAR = 400;

/** Em tela baixa o Tico encolhe, pro cartão inteiro caber. */
export const tamanhoDoPonto = (altura: number) => limita(100, altura - 630, 210);

export function Ponto({ r, hoje, batido, carimbando, carimba, pressao, reage }: PropsDoPasso) {
  const { height } = useWindowDimensions();
  const tico = tamanhoDoPonto(height);
  // Sem altura pro balão, a fala dele vai pra linha de apoio.
  const baixa = height < 720;
  const { ref, onLayout } = usePouso({ tamanho: tico });
  const [curto, setCurto] = useState(false);
  const desde = useRef(0);
  const degraus = useRef<ReturnType<typeof setTimeout>[]>([]);
  const limpa = () => degraus.current.forEach(clearTimeout);
  const nome = r.nome.trim();

  const aperta = () => {
    desde.current = Date.now();
    setCurto(false);
    reage('foco');
    pressao.set(withTiming(1, { duration: 700, easing: CURVA.chega }));
    degraus.current = [140, 270, SEGURAR].map((ms) => setTimeout(vibraLeve, ms));
  };
  const solta = () => {
    limpa();
    const segurou = desde.current ? Date.now() - desde.current : 0;
    pressao.set(withSpring(0, MACIA));
    if (segurou >= SEGURAR) carimba();
    else {
      setCurto(true);
      reage('ouvindo', 900);
    }
    // O toque do leitor de tela chega sem apertar antes. Aí `desde` está zerado e vale na hora.
    setTimeout(() => (desde.current = 0), 0);
  };

  return (
    <>
      <Cabeca
        titulo={batido ? 'Primeiro ponto *batido*' : 'Bate o primeiro *ponto*'}
        apoio={batido ? nome ? `${nome}, agora é um dia por vez.` : 'Agora é um dia por vez.' : baixa && curto ? 'Segura mais um tiquinho.' : baixa ? 'Segura o Poc e solta.' : 'Esse é por montar o plano. Segura o Poc e solta.'}
      />
      <View style={styles.cenaPonto}>
        {!baixa && (
          <View style={styles.falaPonto}>
            <Balao espera={curto ? 90 : 520}>{batido || carimbando ? '' : curto ? 'Segura mais um tiquinho.' : 'Aperta que eu carimbo!'}</Balao>
          </View>
        )}
        <Pressable
          ref={ref}
          onLayout={onLayout}
          accessibilityRole="button"
          accessibilityLabel={batido ? 'Tocar no Poc' : 'Carimbar o primeiro ponto'}
          onPressIn={batido ? undefined : aperta}
          onPressOut={batido ? undefined : solta}
          onPress={() => {
            if (batido) reage('feliz', 1100);
            else if (!desde.current) carimba();
          }}
          style={[styles.ticoPonto, { width: tico * 0.92, height: tico }]}
        />
        <Entra ordem={2} style={styles.cartaoPonto}>
          <CartaoDeHoje dia={hoje} batido={batido} baixo={baixa} />
        </Entra>
      </View>
    </>
  );
}

/** O quanto a curva da mesa sobe no meio da tela. Com isso o Tico pisa nela em vez de afundar. */
const NA_MESA = 26;

const styles = StyleSheet.create({
  tinta: { color: cores.tinta },
  lista: { gap: 12 },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', marginLeft: -16, marginVertical: -10 },
  cenaOi: { flexGrow: 1, marginHorizontal: -20, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: NA_MESA },
  miniA: { position: 'absolute', left: 14 },
  miniB: { position: 'absolute', right: 16 },
  almofada: { position: 'absolute', right: 4, bottom: 6 },
  cenaNome: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexGrow: 1, paddingBottom: NA_MESA },
  ticoNome: { alignSelf: 'flex-end' },
  ticoEmbaixo: { flexGrow: 1, minHeight: 150, marginBottom: NA_MESA },
  quando: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingTop: 6 },
  quandoTextos: { flex: 1, gap: 2 },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metade: { flexBasis: '47%', flexGrow: 1 },
  inteira: { flexBasis: '100%' },
  conversa: { flexDirection: 'row', alignItems: 'center', gap: 14, flexGrow: 1, minHeight: 140, paddingBottom: NA_MESA - 8 },
  semana: { marginTop: 64 },
  cenaPonto: { flexGrow: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: NA_MESA },
  falaPonto: { alignSelf: 'stretch', minHeight: 42, marginBottom: 24 },
  cartaoPonto: { alignSelf: 'stretch', alignItems: 'center' },
  ticoPonto: { zIndex: 1, marginBottom: -8 },
});
