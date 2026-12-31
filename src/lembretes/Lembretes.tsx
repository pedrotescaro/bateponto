import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { abreAjustes } from '@/dados/avisos';
import { diaNaTela } from '@/dominio/datas';
import { emHora } from '@/dominio/plano';
import type { Diario } from '@/hoje/useDiario';
import { useAgora } from '@/plano/useAgora';
import type { Estado } from '@/tico/desenho';
import { Acomoda } from '@/ui/Acomoda';
import { BotaoCurto, BotaoDeTexto } from '@/ui/Botao';
import { BotaoRedondo } from '@/ui/BotaoRedondo';
import { Cabeca } from '@/ui/Cabeca';
import { Cartao } from '@/ui/Cartao';
import { Icone } from '@/ui/Icone';
import { Caixa } from '@/ui/Linha';
import { Entra } from '@/ui/Passagem';
import { Pilula } from '@/ui/Seletor';
import { cores, espaco, raio, texto } from '@/ui/tokens';
import { vibraLeve } from '@/ui/vibra';

import { Bloquinho } from './Bloquinho';
import { cabeca } from './frases';
import { DiaDaLista } from './Linhas';
import { Mural } from './Mural';
import type { Avisos } from './useAvisos';
import type { Lembretes as Dados } from './useLembretes';

/** Quantos dias aparecem antes do "Ver mais". */
const DIAS_A_VISTA = 5;
const EXEMPLOS = ['Dentista sexta às 14h', 'Remédio todo dia às 8h', 'Comprar pilha'];

type Props = { escrevendo: boolean; d: Diario; l: Dados; a: Avisos; reage: (e: Estado | null, ms?: number) => void };

/** A aba Lembretes: anotar, o que é de hoje, o que vem e os bilhetes. */
export function Lembretes({ escrevendo, d, l, a, reage }: Props) {
  const [todos, setTodos] = useState(false);
  const { hoje } = d;
  const agora = emHora(useAgora());
  const t = cabeca({ abertos: l.deHoje.filter((v) => !v.feito_em), feitosHoje: l.deHoje.filter((v) => v.feito_em).length, proximo: l.proximo, bilhetes: l.bilhetes.length, hoje, agora });
  const vazio = !l.deHoje.length && !l.proximo && !l.bilhetes.length;
  const dias = todos ? l.proximos : l.proximos.slice(0, DIAS_A_VISTA);
  // Depois que a tela parou, o que entra cai do bloquinho em vez de vir do lado.
  const [assentou, setAssentou] = useState(false);
  useEffect(() => {
    const espera = setTimeout(() => setAssentou(true), 700);
    return () => clearTimeout(espera);
  }, []);
  const de = assentou ? 'cima' : 'lado';
  const lista = [l.assunto, l.assuntos.length, a.barrado, dias.length, ...l.hojeNoFiltro.map((v) => v.id), ...dias.flatMap((x) => x.vezes.map((v) => v.id)), ...l.bilhetesNoFiltro.map((b) => b.id)].join();
  const libera = async () => {
    if ((await a.escolhe(a.quer ?? 'lembretes')) === 'erro') d.avisa('Não consegui ligar agora. Tenta de novo?');
  };
  const faltam = l.proximos.length - dias.length;
  return (
    <>
      {!escrevendo && <Cabeca titulo={t.titulo} apoio={t.apoio} />}
      <Bloquinho compacto={escrevendo} l={l} hoje={hoje} assentou={assentou} reage={reage} />
      {a.barrado && (
        <View accessibilityRole="alert" style={styles.barrado}>
          <Text style={[texto.corpo, styles.letra]}>{a.soNosAjustes ? 'O celular está segurando os avisos do Bate-Ponto.' : 'Falta o celular deixar eu te chamar.'}</Text>
          <BotaoCurto onPress={() => void (a.soNosAjustes ? abreAjustes() : libera())}>Liberar</BotaoCurto>
        </View>
      )}
      {vazio && (
        <Entra ordem={2} style={styles.exemplos}>
          <Text style={[texto.apoio, styles.letra]}>Toca num exemplo:</Text>
          <View style={styles.pilulas}>
            {EXEMPLOS.map((x) => (
              <Pilula key={x} papel="button" nome={x} escolhida={false} onPress={() => l.escreve(x)} />
            ))}
          </View>
        </Entra>
      )}
      {l.assuntos.length > 1 && (
        <View accessibilityRole="radiogroup" accessibilityLabel="Assunto" style={styles.pilulas}>
          <Pilula nome="Tudo" escolhida={!l.assunto} onPress={() => l.setFiltro(null)} />
          {l.assuntos.map((x) => (
            <Pilula key={x} nome={x} escolhida={l.assunto === x} onPress={() => l.setFiltro(x)} />
          ))}
        </View>
      )}
      {l.hojeNoFiltro.length > 0 && (
        <Acomoda lista={lista}>
          <Entra ordem={assentou ? 0 : 2} de={de}>
            <Cartao titulo="Hoje" style={styles.lista}>
              <DiaDaLista dia={{ data: hoje, vezes: l.hojeNoFiltro }} l={l} hoje={hoje} />
            </Cartao>
          </Entra>
        </Acomoda>
      )}
      {dias.length > 0 && (
        <Acomoda lista={lista}>
          <Entra ordem={assentou ? 0 : 3} de={de}>
            <Cartao titulo="Depois" style={[styles.lista, styles.dias]}>
              {dias.map((x) => (
                <DiaDaLista key={x.data} dia={x} l={l} hoje={hoje} />
              ))}
              {faltam > 0 && <BotaoDeTexto onPress={() => setTodos(true)}>{faltam === 1 ? 'Ver mais 1 dia' : `Ver mais ${faltam} dias`}</BotaoDeTexto>}
            </Cartao>
          </Entra>
        </Acomoda>
      )}
      {l.bilhetesNoFiltro.length > 0 && (
        <Acomoda lista={lista}>
          <Entra ordem={assentou ? 0 : 4} de={de}>
            <Mural l={l} />
          </Entra>
        </Acomoda>
      )}
      <Acomoda lista={lista} style={styles.fim}>
        {l.feitos.length > 0 && <Feitos l={l} />}
        <LinhaDosAvisos d={d} l={l} a={a} />
      </Acomoda>
    </>
  );
}

/** Fica fechado: o que já passou não disputa espaço com o que falta. */
function Feitos({ l }: { l: Dados }) {
  const [aberto, setAberto] = useState(false);
  return (
    <Cartao style={styles.lista}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: aberto }} aria-expanded={aberto} onPress={() => setAberto(!aberto)} style={styles.abre}>
        <Text style={[texto.cartao, styles.cresce, styles.letra]}>Já feitos</Text>
        <Text style={[texto.corpo, styles.apagada]}>{l.feitos.length}</Text>
        <Icone nome={aberto ? 'subir' : 'descer'} />
      </Pressable>
      {aberto &&
        l.feitos.map((f) => (
          <Pressable
            key={f.id}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: true }}
            aria-checked
            accessibilityLabel={f.titulo}
            onPress={() => {
              vibraLeve();
              f.desfaz();
            }}
            style={styles.feito}>
            <Caixa feito />
            <View style={styles.cresce}>
              <Text style={[texto.corpo, styles.apagada]}>{f.titulo}</Text>
              <Text style={[texto.apoio, styles.apagada]}>{diaNaTela(f.feito_em).slice(0, 5)}</Text>
            </View>
          </Pressable>
        ))}
    </Cartao>
  );
}

const COMO = { lembretes: 'Só nos lembretes com hora', tudo: 'Nos lembretes e na hora de estudar', nada: 'Desligados' } as const;

function LinhaDosAvisos({ d, l, a }: { d: Diario; l: Dados; a: Avisos }) {
  if (!a.tem)
    return l.temHora ? (
      <View style={styles.semAviso}>
        <Icone nome="sino" />
        <Text style={[texto.apoio, styles.cresce, styles.letra]}>No navegador eu não consigo avisar. No celular, te chamo na hora.</Text>
      </View>
    ) : null;
  if (!l.temHora && !a.ligado) return null;
  return (
    <View style={styles.avisos}>
      <View style={styles.sino}>
        <Icone nome="sino" />
      </View>
      <View style={styles.cresce}>
        <Text style={[texto.corpo, styles.forte]}>Avisos no celular</Text>
        <Text accessibilityLiveRegion="polite" style={[texto.apoio, styles.apagada]}>
          {a.falhou ? 'Não consegui marcar os últimos.' : a.barrado ? 'O celular não deixou' : COMO[a.quer ?? 'nada']}
        </Text>
      </View>
      <BotaoRedondo icone={a.falhou ? 'outra' : 'lapis'} rotulo={a.falhou ? 'Tentar marcar os avisos de novo' : 'Mudar os avisos'} fundo={cores.palha} onPress={() => (a.falhou ? a.tentaDeNovo() : d.setGaveta({ tipo: 'avisos' }))} />
    </View>
  );
}

const styles = StyleSheet.create({
  letra: { color: cores.tinta },
  apagada: { color: cores.apagado },
  forte: { color: cores.tinta, fontFamily: 'Outfit_600SemiBold', lineHeight: 21 },
  cresce: { flex: 1 },
  lista: { paddingHorizontal: 14, paddingTop: 18, paddingBottom: 12, gap: 8 },
  dias: { gap: 14 },
  fim: { gap: 18 },
  exemplos: { gap: 10 },
  pilulas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  abre: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: espaco.toque, marginTop: -8, marginBottom: -2, paddingHorizontal: 6 },
  feito: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 60 },
  barrado: { backgroundColor: cores.amarelo, borderRadius: raio.cartao, padding: 16, gap: 10, alignItems: 'flex-start' },
  avisos: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: raio.cartao, backgroundColor: cores.papel, padding: 14 },
  semAviso: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 6 },
  sino: { width: 44, height: 44, borderRadius: 14, backgroundColor: cores.amarelo, alignItems: 'center', justifyContent: 'center' },
});
