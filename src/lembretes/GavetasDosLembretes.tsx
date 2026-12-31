import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { abreAjustes } from '@/dados/avisos';
import type { RascunhoDeLembrete } from '@/dados/caderno';
import type { Respostas } from '@/dominio/abertura';
import type { Quer } from '@/dominio/avisos';
import { DIAS, DIAS_CURTOS, diaDaSemana, HORA, mascaraDeHora, somaDias } from '@/dominio/datas';
import { type Repete, TODO_DIA } from '@/dominio/lembretes';
import { type Diario, type Gavetas, NAO_GUARDOU } from '@/hoje/useDiario';
import { TicoParado } from '@/tico/TicoParado';
import { Botao, BotaoDeTexto } from '@/ui/Botao';
import { Campo } from '@/ui/Campo';
import { EscolheDia } from '@/ui/EscolheDia';
import { PeDaGaveta } from '@/ui/Gaveta';
import { Opcao } from '@/ui/Opcao';
import { Pilula } from '@/ui/Seletor';
import { cores, raio, texto } from '@/ui/tokens';
import { vibraLeve } from '@/ui/vibra';

import { noDia, quando } from './frases';
import type { Avisos } from './useAvisos';
import type { Lembretes } from './useLembretes';

type Modo = 'nao' | 'dia' | 'semana' | 'mes' | 'ano';
const MODOS: readonly { valor: Modo; nome: string }[] = [
  { valor: 'nao', nome: 'Não repete' },
  { valor: 'dia', nome: 'Todo dia' },
  { valor: 'semana', nome: 'Toda semana' },
  { valor: 'mes', nome: 'Todo mês' },
  { valor: 'ano', nome: 'Todo ano' },
];
const modoDe = (r: Repete | null): Modo => (r === null ? 'nao' : typeof r === 'string' ? r : r.length === 7 ? 'dia' : 'semana');
const maiuscula = (t: string) => t.replace(/^./, (c) => c.toUpperCase());

type PropsDoLembrete = { d: Diario; l: Lembretes; a: Avisos; g: Extract<Gavetas, { tipo: 'lembrete' }> };

/** Anotar com calma, ou mudar um que já existe. */
export function EditarLembrete({ d, l, a, g: { lembrete, vez, rascunho, falhou, doBloco } }: PropsDoLembrete) {
  const { hoje } = d;
  const [o, setO] = useState(rascunho);
  const [hora, setHora] = useState(rascunho.hora ?? '');
  const [saiu, setSaiu] = useState(false);
  const [calendario, setCalendario] = useState(false);
  // Marcar os sete dias não pode fechar a fileira de dias na cara da pessoa.
  const [modo, setModo] = useState<Modo>(() => modoDe(rascunho.repete));
  const muda = (x: Partial<RascunhoDeLembrete>) => setO((v) => ({ ...v, ...x }));

  const poeDia = (data: string | null) => {
    setCalendario(false);
    if (data) return muda({ data });
    setHora('');
    setModo('nao');
    muda({ data: null, repete: null });
  };
  const poeModo = (m: Modo) => {
    const data = o.data ?? hoje;
    setModo(m);
    muda(m === 'nao' ? { repete: null } : { data, repete: m === 'dia' ? TODO_DIA : m === 'semana' ? [diaDaSemana(data)] : m });
  };
  const dias = Array.isArray(o.repete) ? (o.repete as readonly number[]) : [];
  const trocaDia = (x: number) => {
    const novos = dias.includes(x) ? dias.filter((y) => y !== x) : [...dias, x].sort();
    if (novos.length) muda({ repete: novos });
  };

  const horaBoa = !hora || HORA.test(hora);
  const vale = o.titulo.trim().length > 0 && horaBoa;
  const guarda = () => vale && void l.guarda({ lembrete, vez, doBloco }, { ...o, titulo: o.titulo.trim(), nota: o.nota.trim(), assunto: o.assunto.trim(), hora: hora || null });
  const amanha = somaDias(hoje, 1);
  const outro = o.data && o.data !== hoje && o.data !== amanha ? o.data : null;
  const agora = new Date();
  const passou = o.data === hoje && !o.repete && HORA.test(hora) && (Number(hora.slice(0, 2)) - agora.getHours()) * 60 + Number(hora.slice(3)) - agora.getMinutes() <= 0;
  const aviso = !hora || !horaBoa ? '' : passou ? 'Essa hora já passou, então não vai ter aviso.' : !a.tem ? 'No navegador eu não consigo avisar. No celular, te chamo na hora.' : a.quer === 'nada' ? 'Os avisos estão desligados. Dá pra ligar na aba Lembretes.' : '';

  return (
    <>
      <Campo rotulo="O que é" placeholder="Levar o documento" value={o.titulo} onChangeText={(titulo) => muda({ titulo })} maxLength={200} autoFocus={!lembrete && !o.titulo} returnKeyType="done" onSubmitEditing={guarda} />
      <View style={styles.grupo}>
        <Text style={[texto.apoio, styles.letra]}>Que dia</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Que dia" style={styles.pilulas}>
          <Pilula nome="Sem dia" escolhida={!o.data && !calendario} onPress={() => poeDia(null)} />
          <Pilula nome="Hoje" escolhida={o.data === hoje && !calendario} onPress={() => poeDia(hoje)} />
          <Pilula nome="Amanhã" escolhida={o.data === amanha && !calendario} onPress={() => poeDia(amanha)} />
          <Pilula nome={outro ? maiuscula(noDia(outro, hoje)) : 'Outro dia'} escolhida={calendario || !!outro} onPress={() => setCalendario(!calendario)} />
        </View>
        {calendario && <EscolheDia hoje={hoje} escolhido={o.data} aoEscolher={poeDia} />}
      </View>
      <Campo
        rotulo="Que horas (se tiver)"
        placeholder="19:00"
        value={hora}
        onChangeText={(t) => {
          setHora(mascaraDeHora(t));
          setSaiu(false);
          // Hora sem dia é hoje.
          if (t && !o.data) muda({ data: hoje });
        }}
        onBlur={() => setSaiu(true)}
        inputMode="numeric"
        returnKeyType="done"
        onSubmitEditing={guarda}
        erro={!horaBoa && (saiu || hora.length === 5) ? 'Esse horário não existe. Vai de 00:00 a 23:59.' : undefined}
      />
      <View style={styles.grupo}>
        <Text style={[texto.apoio, styles.letra]}>Repete</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Repete" style={styles.pilulas}>
          {MODOS.map((m) => (
            <Pilula key={m.valor} nome={m.nome} escolhida={modo === m.valor} onPress={() => poeModo(m.valor)} />
          ))}
        </View>
        {modo === 'semana' && (
          <View style={styles.semana}>
            {DIAS_CURTOS.map((n, i) => {
              const este = dias.includes(i);
              return (
                <Pressable
                  key={n}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: este }}
                  aria-checked={este}
                  accessibilityLabel={DIAS[i]}
                  onPress={() => {
                    vibraLeve();
                    trocaDia(i);
                  }}
                  style={[styles.dia, este && { backgroundColor: cores.tinta }]}>
                  <Text maxFontSizeMultiplier={1.15} style={[styles.diaLetra, este && { color: cores.papel }]}>
                    {n}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
      <Assunto l={l} valor={o.assunto} aoMudar={(assunto) => muda({ assunto })} />
      <Campo rotulo="Detalhe (se tiver)" placeholder="Rua, link, o que levar" value={o.nota} onChangeText={(nota) => muda({ nota })} maxLength={4000} multiline textAlignVertical="top" />
      {lembrete && (
        <View style={styles.saidas}>
          {!lembrete.data && <BotaoDeTexto onPress={() => l.marcaBilhete(lembrete)}>Já fiz</BotaoDeTexto>}
          {vez && lembrete.repete && !vez.feito_em && <BotaoDeTexto onPress={() => l.pula(vez)}>Pular esta vez</BotaoDeTexto>}
          <BotaoDeTexto onPress={() => l.tira(lembrete)}>{lembrete.repete ? 'Tirar todos' : 'Tirar da lista'}</BotaoDeTexto>
        </View>
      )}
      <PeDaGaveta>
        <View style={styles.pe}>
          {!!(o.data && horaBoa && (o.repete || hora)) && <Text style={[texto.corpo, styles.resumo]}>{quando({ data: o.data, repete: o.repete, hora: hora || null }, hoje)}</Text>}
          {(falhou || !!aviso) && (
            <Text accessibilityLiveRegion="polite" style={[texto.apoio, styles.nota]}>
              {falhou ? NAO_GUARDOU : aviso}
            </Text>
          )}
          <Botao desligado={!vale} onPress={guarda}>
            {lembrete ? 'Guardar' : 'Anotar'}
          </Botao>
        </View>
      </PeDaGaveta>
    </>
  );
}

/** Texto livre, com os de sempre logo embaixo. */
function Assunto({ l, valor, aoMudar }: { l: Lembretes; valor: string; aoMudar: (t: string) => void }) {
  const busca = valor.trim().toLowerCase();
  const certo = l.ideiasDeAssunto.some((x) => x.toLowerCase() === busca);
  const lista = l.ideiasDeAssunto.filter((x) => !busca || x.toLowerCase().includes(busca)).slice(0, 6);
  return (
    <View style={styles.grupo}>
      <Campo rotulo="Assunto (se tiver)" placeholder="Casa" value={valor} onChangeText={aoMudar} maxLength={40} returnKeyType="done" />
      {!certo && lista.length > 0 && (
        <View style={styles.pilulas}>
          {lista.map((x) => (
            <Pilula key={x} papel="button" nome={x} escolhida={false} onPress={() => aoMudar(x)} />
          ))}
        </View>
      )}
    </View>
  );
}

/** Explica antes de o celular perguntar. A pergunta do sistema só vem depois da escolha. */
export function EscolherAvisos({ d, r, a, exemplo }: { d: Diario; r: Respostas; a: Avisos; exemplo?: { titulo: string; hora: string } }) {
  const [quer, setQuer] = useState<Quer>(a.quer && a.quer !== 'nada' ? a.quer : exemplo ? 'lembretes' : (a.quer ?? 'lembretes'));
  const [recado, setRecado] = useState<string | null>(null);
  const guarda = async () => {
    const p = await a.escolhe(quer);
    if (quer !== 'nada' && p !== 'sim') return setRecado(p === 'erro' ? 'Não consegui ligar agora. Tenta de novo?' : 'O celular ainda não liberou. Toca de novo que ele te pergunta.');
    d.setGaveta(null);
    if (quer !== 'nada') d.avisa('Avisos ligados.');
  };
  if (a.barrado && a.soNosAjustes)
    return (
      <>
        <Text style={[texto.corpo, styles.letra]}>O celular está segurando os avisos do Bate-Ponto. Dá pra liberar nos ajustes, em Notificações.</Text>
        <Botao onPress={() => void abreAjustes()}>Abrir os ajustes</Botao>
        <BotaoDeTexto
          onPress={() => {
            void a.escolhe('nada');
            d.setGaveta(null);
          }}>
          Deixar sem aviso
        </BotaoDeTexto>
      </>
    );
  return (
    <>
      <View style={styles.tela}>
        <Text style={[texto.apoio, styles.telaLetra]}>Chega assim:</Text>
        <View style={styles.aviso}>
          <TicoParado tamanho={38} />
          <View style={styles.avisoTextos}>
            <Text numberOfLines={2} style={styles.avisoTitulo}>
              {exemplo?.titulo ?? 'Levar o documento'}
            </Text>
            <Text style={[texto.apoio, styles.letra]}>É agora, às {exemplo?.hora ?? '14:00'}.</Text>
          </View>
        </View>
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Quando avisar" style={styles.opcoes}>
        <Opcao titulo="Só nos lembretes" apoio="Na hora que você marcou" escolhida={quer === 'lembretes'} onPress={() => setQuer('lembretes')} />
        <Opcao ordem={1} titulo="Nos lembretes e no estudo" apoio={`Um por dia, no primeiro estudo ou às ${r.hora}`} escolhida={quer === 'tudo'} onPress={() => setQuer('tudo')} />
        <Opcao ordem={2} titulo="Sem aviso" apoio="Fica só aqui no app" escolhida={quer === 'nada'} onPress={() => setQuer('nada')} />
      </View>
      {quer !== 'nada' && Platform.OS === 'android' && !a.exato && (
        <View>
          <Text style={[texto.apoio, styles.nota]}>O Android pode atrasar os avisos. Se quiser mais precisão, permita alarmes e lembretes.</Text>
          <BotaoDeTexto onPress={() => void a.permiteExato().catch(() => setRecado('Não consegui abrir os ajustes de alarmes. Os avisos continuam disponíveis.'))}>Permitir alarmes exatos</BotaoDeTexto>
        </View>
      )}
      <PeDaGaveta>
        <View style={styles.pe}>
          {quer !== 'nada' && !!recado && (
            <Text accessibilityLiveRegion="polite" style={[texto.apoio, styles.nota]}>
              {recado}
            </Text>
          )}
          <Botao onPress={() => void guarda()}>{quer === 'nada' ? 'Deixar sem aviso' : a.permissao === 'sim' ? 'Guardar' : 'Ligar os avisos'}</Botao>
        </View>
      </PeDaGaveta>
    </>
  );
}

const styles = StyleSheet.create({
  letra: { color: cores.tinta },
  nota: { color: cores.tinta, textAlign: 'center', paddingHorizontal: 12 },
  resumo: { color: cores.tinta, textAlign: 'center', fontFamily: 'Outfit_600SemiBold' },
  pe: { gap: 8 },
  grupo: { gap: 8 },
  pilulas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  semana: { flexDirection: 'row', gap: 4 },
  dia: { flex: 1, height: 48, borderRadius: 14, backgroundColor: cores.papel, alignItems: 'center', justifyContent: 'center' },
  diaLetra: { fontFamily: 'Outfit_600SemiBold', fontSize: 14, lineHeight: 18, color: cores.tinta },
  saidas: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  opcoes: { gap: 10 },
  tela: { backgroundColor: cores.vinho, borderRadius: raio.cartao, padding: 16, gap: 10 },
  telaLetra: { color: cores.claro },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: cores.papel, borderRadius: raio.campo, padding: 12 },
  avisoTextos: { flex: 1 },
  avisoTitulo: { fontFamily: 'Outfit_600SemiBold', fontSize: 16, lineHeight: 21, color: cores.tinta },
});
