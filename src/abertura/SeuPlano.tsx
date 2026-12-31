import { useEffect, useState } from 'react';
import { Linking, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { cliente } from '@/conta/cliente';
import type { Tropeco } from '@/dominio/abertura';
import { tempo } from '@/dominio/datas';
import { Barrinha } from '@/hoje/Painel';
import { BotaoCurto, BotaoDeTexto } from '@/ui/Botao';
import { Cabeca } from '@/ui/Cabeca';
import { Cartao, Etiqueta } from '@/ui/Cartao';
import { Cena } from '@/ui/Cena';
import { Entra } from '@/ui/Passagem';
import { cores, texto } from '@/ui/tokens';

import type { PropsDoPasso } from './passos';

const dicas: Record<Tropeco, string> = {
  comecar: 'Escolha só um assunto pra hoje. No Plano, dá pra dividir o resto entre os outros dias.',
  parar: 'Se precisar parar, guarde os minutos. Quando voltar, continue de onde parou.',
  tempo: 'Some os intervalos do dia, até os que você marcou em outro app.',
  celular: 'Abra o cronômetro e deixe o celular de lado. Ele conta até com a tela apagada.',
  esquecer: 'Crie cartas com o que estudou. Se a resposta escapar, o Poc traz a pergunta de volta amanhã.',
  ultima_hora: 'Reserve um horário por dia no Plano. Em Lembretes, dá pra ligar um aviso pra começar.',
  nada: 'O cartão mostra quanto você estudou em cada dia e quando é hora de descansar.',
};

/** Ensaio local. O único carimbo que vale é o da tela seguinte. */
export function SeuPlano({ r, reage }: PropsDoPasso) {
  const { height } = useWindowDimensions();
  const [completo, setCompleto] = useState(false);
  const [erro, setErro] = useState(false);
  const [contas,setContas]=useState(0);
  useEffect(()=>{
    if(!cliente)return;
    const req=new AbortController();
    void cliente.rpc('contas_com_estudo').abortSignal(req.signal).then(({data})=>{
      if(!req.signal.aborted && Number.isSafeInteger(data) && data>=10)setContas(data);
    },()=>{});
    return ()=>req.abort();
  },[]);
  const parte = Math.min(15, Math.floor(r.minutos / 2));
  const resto = r.minutos - parte;
  const dias = 7 - r.folgas.length;
  const nome = r.nome.trim().split(/\s+/)[0].replaceAll('*', '');
  return (
    <>
      <Cabeca titulo={`${nome}, seu *plano*`} apoio={dicas[r.atrapalha[0] ?? 'nada']} />
      <View style={styles.cena}>
        <Cena fala={completo ? 'Pronto! Os dois tempos contam.' : 'Vamos testar sem salvar?'} />
        <Entra ordem={2}>
          <Cartao style={height < 730 && { padding: 12, gap: 5 }}>
            <View style={height < 730 ? styles.resumo : styles.coluna}>
              <Etiqueta>{r.prova.nome.trim() || 'Minha rotina'}</Etiqueta>
              <Text style={[texto.cartao, styles.tinta, height < 730 && { fontSize: 18 }]}>{tempo(r.minutos)} às {r.hora}</Text>
            </View>
            <Text style={[texto.apoio, styles.tinta]}>{dias} {dias === 1 ? 'dia' : 'dias'} por semana • {tempo(r.minutos * dias)} no total</Text>
            <Barrinha quanto={completo ? 1 : parte / r.minutos} rotulo="Exemplo de progresso" />
            <Text accessibilityLiveRegion="polite" style={[texto.corpo, styles.tinta]}>
              {completo ? `${tempo(parte)} no cronômetro + ${tempo(resto)} de fora. Meta batida!` : `${tempo(parte)} no cronômetro. E os ${tempo(resto)} que você estudou fora?`}
            </Text>
            <BotaoCurto onPress={() => { setCompleto(!completo); reage(completo ? 'ouvindo' : 'feliz', 1400); }}>
              {completo ? 'Testar de novo' : `Somar ${tempo(resto)} de fora`}
            </BotaoCurto>
          </Cartao>
        </Entra>
      </View>
      <Entra ordem={4}>
        {contas>0&&<Text style={[texto.apoio,styles.fonte]}>Pelo menos {contas} contas já registraram tempo de estudo no Bate-Ponto.</Text>}
        <Text style={[texto.apoio, styles.fonte]}>Uma análise de 138 estudos mostrou que acompanhar o progresso ajuda a atingir metas.</Text>
        <BotaoDeTexto papel="link" onPress={() => void Linking.openURL('https://pubmed.ncbi.nlm.nih.gov/26479070/').catch(() => setErro(true))}>Ver pesquisa no PubMed</BotaoDeTexto>
        {erro && <Text style={[texto.apoio, styles.fonte]}>Não consegui abrir o estudo. Procure por 26479070 no PubMed.</Text>}
      </Entra>
    </>
  );
}

const styles = StyleSheet.create({
  tinta: { color: cores.tinta },
  fonte: { color: cores.apagado, textAlign: 'center' },
  cena: { gap: 18 },
  resumo: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  coluna: { gap: 12 },
});
