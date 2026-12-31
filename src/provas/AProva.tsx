import { StyleSheet, Text, View } from 'react-native';

import { DIAS, diaDaSemana, diaNaTela, distancia } from '@/dominio/datas';
import { type Prova, proximoMarco } from '@/dominio/provas';
import type { Diario } from '@/hoje/useDiario';
import { BotaoDeTexto } from '@/ui/Botao';
import { BotaoRedondo } from '@/ui/BotaoRedondo';
import { Cartao } from '@/ui/Cartao';
import { Cena } from '@/ui/Cena';
import { Fonte } from '@/ui/Fonte';
import { Lugar } from '@/ui/Lugar';
import { Folhinha } from '@/ui/Objetos';
import { Papel } from '@/ui/Papel';
import { Entra } from '@/ui/Passagem';
import { cores, espaco, raio, texto } from '@/ui/tokens';

import type { Provas } from './useProvas';

const curta = (dia: string) => diaNaTela(dia).slice(0, 5);

/** A ficha da prova: quando é, como é e as próximas datas, tudo com a fonte. */
export function AProva({ d, v }: { d: Diario; v: Provas }) {
  const { prova, quadro, doCatalogo } = v;
  const { hoje } = d;
  const turno = doCatalogo?.cargos.find((c) => c.nome === prova.cargo)?.turno;
  // A data que a pessoa pôs pode não ser a do edital. Aí o turno e o calendário não valem pra ela.
  const daBanca = !!doCatalogo?.data && doCatalogo.data === prova.data;
  const marco = quadro && proximoMarco(quadro.calendario, hoje);
  const mudar = () => d.setGaveta({ tipo: 'prova', onde: 'frente' });
  const fala = !prova.data ? 'Quando sair a data, me conta.' : marco && marco.data !== prova.data ? `${distancia(hoje, marco.data)}: ${marco.nome.replace(/^./, (c) => c.toLowerCase())}.` : prova.data < hoje ? 'Essa ficou pra trás.' : 'Tá tudo anotado aqui.';
  return (
    <>
      <Cena fala={fala} alta={!prova.data} acao={prova.data ? undefined : { nome: 'Pôr a data', onPress: mudar }} />
      <Entra logo>
        <Papel style={styles.papel}>
          <View style={styles.ficha}>
            <Folhinha data={prova.data} />
            <View style={styles.textos}>
              <Text accessibilityRole="header" style={[texto.cartao, styles.letra]}>
                {prova.nome}
              </Text>
              {!!prova.cargo && <Text style={[texto.apoio, styles.letra]}>{prova.cargo}</Text>}
              <Text style={[texto.apoio, styles.apagada]}>{prova.data ? [DIAS[diaDaSemana(prova.data)], daBanca && turno].filter(Boolean).join(', ') : 'Sem data marcada'}</Text>
              {doCatalogo && <Text style={[texto.apoio, styles.apagada]}>Banca: {doCatalogo.banca}</Text>}
            </View>
          </View>
          <BotaoDeTexto onPress={mudar}>{doCatalogo && doCatalogo.cargos.length > 1 ? 'Mudar o cargo ou a data' : 'Mudar'}</BotaoDeTexto>
        </Papel>
      </Entra>

      {quadro && doCatalogo && (
        <>
          {quadro.calendario.length > 0 && (
            <Entra ordem={1}>
              <Cartao titulo="Datas do edital" style={styles.datas}>
                {quadro.calendario.map((m) => {
                  const foi = m.data < hoje;
                  const agora = m === marco;
                  return (
                    <View key={m.nome} style={[styles.data, agora && styles.proxima]}>
                      <Text style={[styles.dia, foi && styles.apagada]}>{curta(m.data)}</Text>
                      <Text style={[texto.corpo, styles.marco, foi && styles.apagada]}>{m.nome}</Text>
                      {(foi || agora) && <Text style={[texto.apoio, foi ? styles.apagada : styles.forte]}>{foi ? 'já foi' : distancia(hoje, m.data).toLowerCase()}</Text>}
                    </View>
                  );
                })}
              </Cartao>
            </Entra>
          )}
          <Entra ordem={2}>
            <Cartao titulo="Como é a prova">
              {quadro.regras.map((x) => (
                <View key={x.titulo}>
                  <Text style={[texto.apoio, styles.forte]}>{x.titulo}</Text>
                  <Text style={[texto.corpo, styles.letra]}>{x.texto}</Text>
                </View>
              ))}
              <View>
                <Fonte url={quadro.fonte.url}>{`${quadro.fonte.titulo}. Conferido em ${curta(quadro.fonte.conferido_em)}`}</Fonte>
                <Text style={[texto.apoio, styles.apagada]}>O Bate-Ponto não tem vínculo com a banca. Data muda: antes de sair de casa, confere no site dela.</Text>
                {doCatalogo.fontes.slice(1).map(f=><Fonte key={f.url} url={f.url}>{f.titulo}</Fonte>)}
                <Fonte url={doCatalogo.fontes[0].url}>{`Página da prova (${doCatalogo.banca})`}</Fonte>
              </View>
            </Cartao>
          </Entra>
        </>
      )}

      <Entra ordem={3}>
        <Cartao titulo="Outras provas" style={styles.outras}>
          {v.outras.map((o, i) => (
            <OutraProva key={`${o.modelo}${o.id}${o.cargo}`} o={o} aoPor={() => v.naFrente(i)} aoTirar={() => v.tiraProva(i)} />
          ))}
          <Lugar onPress={() => d.setGaveta({ tipo: 'prova', onde: 'nova' })}>{v.outras.length ? 'Pôr mais uma' : 'Vai fazer mais de uma?'}</Lugar>
        </Cartao>
      </Entra>
    </>
  );
}

function OutraProva({ o, aoPor, aoTirar }: { o: Prova; aoPor: () => void; aoTirar: () => void }) {
  return (
    <View style={styles.outra}>
      <View style={styles.textos}>
        <Text style={[texto.corpo, styles.forte]}>{o.nome}</Text>
        <Text style={[texto.apoio, styles.apagada]}>{[o.cargo, o.data ? diaNaTela(o.data) : 'sem data'].filter(Boolean).join(', ')}</Text>
      </View>
      <BotaoRedondo icone="subir" rotulo={`Pôr ${o.nome} na frente`} fundo={cores.palha} onPress={aoPor} />
      <BotaoRedondo icone="fechar" rotulo={`Tirar ${o.nome}`} fundo="transparent" cor={cores.apagado} onPress={aoTirar} />
    </View>
  );
}

const styles = StyleSheet.create({
  papel: { paddingTop: 48, paddingHorizontal: 20, paddingBottom: 18, gap: 6 },
  ficha: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 18 },
  textos: { flexGrow: 1, flexShrink: 1, flexBasis: 130, gap: 2 },
  letra: { color: cores.tinta },
  apagada: { color: cores.apagado },
  forte: { color: cores.tinta, fontFamily: 'Outfit_600SemiBold' },
  datas: { gap: 2 },
  data: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 8, marginHorizontal: -8, paddingVertical: 8, borderRadius: raio.marca },
  proxima: { backgroundColor: cores.marca },
  dia: { width: 54, fontFamily: 'Fredoka_600SemiBold', fontSize: 17, lineHeight: 22, color: cores.tinta, fontVariant: ['tabular-nums'] },
  marco: { flex: 1, color: cores.tinta, fontFamily: 'Outfit_500Medium', lineHeight: 21 },
  outras: { gap: 10 },
  outra: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: espaco.toque },
});
