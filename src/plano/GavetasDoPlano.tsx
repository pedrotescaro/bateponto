import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Rascunho } from '@/dados/caderno';
import { DIAS_CURTOS, diaDaSemana, diaNaTela, distancia, somaDias, tempo } from '@/dominio/datas';
import { sugestao } from '@/dominio/estudo';
import { type Bloco, type Passo, TIPOS } from '@/dominio/lista';
import { emHora, emMinutos, FIM_DO_DIA, GRADE, mudaDuracao, trecho } from '@/dominio/plano';
import { type Diario, NAO_GUARDOU } from '@/hoje/useDiario';
import { Botao, BotaoDeTexto } from '@/ui/Botao';
import { BotaoRedondo } from '@/ui/BotaoRedondo';
import { Campo } from '@/ui/Campo';
import { Cartao, Etiqueta } from '@/ui/Cartao';
import { FonteDosTopicos } from '@/ui/Fonte';
import { Caixa } from '@/ui/Linha';
import { Passador } from '@/ui/Passador';
import { Pilula } from '@/ui/Seletor';
import { cores, espaco, raio, texto } from '@/ui/tokens';
import { tomDe } from '@/ui/tons';
import { vibraLeve } from '@/ui/vibra';

import { NOME_DO_TIPO } from './nomes';
import { estudos, noDia, type Plano } from './usePlano';

/** Um estudo aberto: o que é, os passos dele e o que dá pra fazer. */
export function VerBloco({ d, p, b, aoEstudar }: { d: Diario; p: Plano; b: Bloco; aoEstudar: () => void }) {
  const tom = tomDe(b.materia, p.materias);
  const feito = !!b.feito_em;
  const quando = `${distancia(d.hoje, b.data)}, ${b.hora ? trecho(noDia(b).inicio, b.minutos) : `${tempo(b.minutos)}, sem hora`}`;
  const mudar = () => d.setGaveta({ tipo: 'editarBloco', bloco: b, rascunho: p.rascunhoDe(b) });
  const marca = () => {
    d.setGaveta(null);
    d.marcaBloco(b);
  };
  const estuda = !feito && b.data <= d.hoje && !d.cronometro;
  return (
    <>
      <View style={styles.etiquetas}>
        {!!b.materia && (
          <Etiqueta fundo={tom.fundo} cor={tom.letra}>
            {b.materia}
          </Etiqueta>
        )}
        {b.tipo && <Etiqueta tom="papel">{NOME_DO_TIPO[b.tipo]}</Etiqueta>}
        <Etiqueta tom="papel">{quando}</Etiqueta>
      </View>
      <Passos p={p} b={b} />
      {estuda ? (
        <Botao icone="tocar" onPress={aoEstudar}>
          Estudar agora
        </Botao>
      ) : feito ? (
        <Botao onPress={marca}>Ainda não fiz</Botao>
      ) : (
        <Botao icone="lapis" onPress={mudar}>
          Mudar
        </Botao>
      )}
      <View style={styles.saidas}>
        {!feito && <BotaoDeTexto onPress={marca}>Já fiz</BotaoDeTexto>}
        {(estuda || feito) && <BotaoDeTexto onPress={mudar}>Mudar</BotaoDeTexto>}
        <BotaoDeTexto onPress={() => d.tiraBloco(b)}>Tirar do plano</BotaoDeTexto>
      </View>
    </>
  );
}

function Passos({ p, b }: { p: Plano; b: Bloco }) {
  const [novo, setNovo] = useState('');
  const poe = () => {
    if (!novo.trim()) return;
    p.poePasso(b, novo.trim());
    setNovo('');
  };
  return (
    <Cartao titulo="Por partes" style={styles.passos}>
      {b.passos.map((x) => (
        <LinhaDoPasso key={x.id} x={x} p={p} />
      ))}
      <View style={styles.novo}>
        <View style={styles.cresce}>
          <Campo rotulo={b.passos.length ? 'Mais uma parte' : 'Primeira parte'} placeholder="Ler o resumo" value={novo} onChangeText={setNovo} maxLength={120} returnKeyType="done" submitBehavior="submit" onSubmitEditing={poe} claro />
        </View>
        <BotaoRedondo icone="mais" rotulo="Pôr esta parte" fundo={novo.trim() ? cores.tinta : cores.bege} cor={novo.trim() ? cores.papel : cores.apagado} onPress={poe} />
      </View>
    </Cartao>
  );
}

function LinhaDoPasso({ x, p }: { x: Passo; p: Plano }) {
  return (
    <View style={styles.passo}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: x.feito }}
        aria-checked={x.feito}
        accessibilityLabel={x.titulo}
        onPress={() => {
          vibraLeve();
          p.fazPasso(x.id, !x.feito);
        }}
        style={styles.passoToque}>
        <Caixa feito={x.feito} />
        <Text style={[texto.corpo, styles.passoLetra, x.feito && { color: cores.apagado }]}>{x.titulo}</Text>
      </Pressable>
      <BotaoRedondo icone="fechar" rotulo={`Tirar ${x.titulo}`} fundo="transparent" cor={cores.apagado} onPress={() => p.tiraPasso(x.id)} />
    </View>
  );
}

/** Pôr um estudo novo ou mudar um que já existe. Aqui também dá pra trocar o horário sem arrastar. */
export function EditarBloco({ d, p, bloco, rascunho, falhou = false }: { d: Diario; p: Plano; bloco: Bloco | null; rascunho: Rascunho; falhou?: boolean }) {
  const [o, setO] = useState(rascunho);
  const muda = (x: Partial<Rascunho>) => setO((a) => ({ ...a, ...x }));
  const dura = o.minutos ?? 45;
  const l = o.hora ? p.encaixe(o.data, o.hora, dura, bloco?.id) : {};
  const eu = bloco?.id ?? 'novo';
  const empurra = l ? p.doDia(o.data).filter((b) => b.id !== eu && b.hora && b.id in l && l[b.id] !== noDia(b).inicio).length : 0;
  const pulou = !!l && !!o.hora && l[eu] !== emMinutos(o.hora);
  const aviso = !l
    ? 'Não cabe nesse horário sem passar da meia-noite.'
    : [pulou && `Fica das ${trecho(l[eu], dura)}, logo depois do outro.`, empurra > 0 && `${estudos(empurra)} ${empurra === 1 ? 'vai' : 'vão'} um pouco mais pra frente.`].filter(Boolean).join(' ');
  const passou = o.data < d.hoje;
  const andaHora = (s: -1 | 1) => {
    if (o.hora) muda({ hora: emHora(Math.max(0, Math.min(FIM_DO_DIA - dura, (s > 0 ? Math.floor(emMinutos(o.hora) / GRADE) + 1 : Math.ceil(emMinutos(o.hora) / GRADE) - 1) * GRADE))) });
    else muda({ hora: emHora(p.vaga(o.data, dura) ?? FIM_DO_DIA - dura) });
  };
  const vale = o.titulo.trim().length > 0 && !!l;
  const guarda = () => vale && void p.guarda(bloco, { ...o, titulo: o.titulo.trim(), materia: (o.materia ?? '').trim() });
  return (
    <>
      {!bloco && p.catalogo && <Ideias p={p} data={o.data} escolhido={o.topico ?? null} aoEscolher={(i) => muda({ titulo: i.titulo, materia: i.materia, topico: i.id, tipo: o.tipo ?? 'teoria' })} />}
      <Campo rotulo="O que é" placeholder="Lista de exercícios" value={o.titulo} onChangeText={(titulo) => muda({ titulo, topico: null })} maxLength={120} returnKeyType="done" />
      <Materia p={p} valor={o.materia ?? ''} aoMudar={(materia) => muda({ materia })} />
      <View accessibilityRole="radiogroup" accessibilityLabel="Tipo de estudo" style={styles.pilulas}>
        {TIPOS.map((t) => (
          <Pilula key={t} nome={NOME_DO_TIPO[t]} escolhida={o.tipo === t} onPress={() => muda({ tipo: o.tipo === t ? null : t })} />
        ))}
      </View>
      <Cartao>
        <Passador rotulo={distancia(d.hoje, o.data)} valor={`${DIAS_CURTOS[diaDaSemana(o.data)]}, ${diaNaTela(o.data).slice(0, 5)}`} menos="Um dia antes" mais="Um dia depois" noComeco={o.data <= d.hoje} aoMudar={(s) => muda({ data: passou ? d.hoje : somaDias(o.data, s) })} />
        <Passador rotulo="Começa às" valor={o.hora ?? 'Sem hora'} menos="Mais cedo" mais="Mais tarde" aoMudar={andaHora} />
        <Passador rotulo="Dura" valor={tempo(dura)} menos="Menos tempo" mais="Mais tempo" noComeco={dura <= 10} noFim={dura >= 240} aoMudar={(s) => muda({ minutos: mudaDuracao(dura, s) })} />
        {!!o.hora && <BotaoDeTexto onPress={() => muda({ hora: null })}>Deixar sem hora</BotaoDeTexto>}
      </Cartao>
      {!!(aviso || falhou) && (
        <Text accessibilityLiveRegion="polite" style={[texto.apoio, styles.nota]}>
          {falhou && !aviso ? NAO_GUARDOU : aviso}
        </Text>
      )}
      <Botao desligado={!vale} onPress={guarda}>
        {bloco ? 'Guardar' : 'Pôr no plano'}
      </Botao>
    </>
  );
}

/** Três tópicos da prova, um de cada matéria. Tocar preenche o formulário. */
function Ideias({ p, data, escolhido, aoEscolher }: { p: Plano; data: string; escolhido: string | null; aoEscolher: (i: { id: string; titulo: string; materia: string }) => void }) {
  const [pulos, setPulos] = useState(0);
  if (!p.catalogo) return null;
  const { materias, fonte } = p.catalogo;
  const ideias = [0, 1, 2].flatMap((i) => sugestao(p.chave, materias, p.fora, data, pulos + i) ?? []);
  const unicas = ideias.filter((x, i) => ideias.findIndex((y) => y.id === x.id) === i);
  if (!unicas.length) return null;
  return (
    <View style={styles.ideias}>
      <View style={styles.ideiasTopo}>
        <Text style={[texto.apoio, styles.cresce, { color: cores.tinta }]}>Da lista da sua prova</Text>
        <BotaoRedondo icone="outra" rotulo="Ver outros tópicos" onPress={() => setPulos((n) => n + 3)} />
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Da lista da sua prova" style={styles.pilulas}>
        {unicas.map((i) => {
          const tom = tomDe(i.materia, p.materias);
          return <Pilula key={i.id} nome={i.titulo} escolhida={escolhido === i.id} fundo={tom.fundo} cor={tom.letra} onPress={() => aoEscolher(i)} />;
        })}
      </View>
      <FonteDosTopicos fonte={fonte} />
    </View>
  );
}

/** Texto livre, com as matérias que o app já conhece logo embaixo. */
function Materia({ p, valor, aoMudar }: { p: Plano; valor: string; aoMudar: (m: string) => void }) {
  const busca = valor.trim().toLowerCase();
  const usadas = p.blocos.map((b) => b.materia).filter(Boolean);
  const conhecidas = [...new Set([...p.materias, ...usadas])];
  const certa = conhecidas.some((m) => m.toLowerCase() === busca);
  const lista = conhecidas.filter((m) => !busca || m.toLowerCase().includes(busca)).slice(0, 6);
  return (
    <View style={styles.materia}>
      <Campo rotulo="Matéria (se tiver)" placeholder="Matemática" value={valor} onChangeText={aoMudar} maxLength={60} returnKeyType="done" />
      {!certa && lista.length > 0 && (
        <View style={styles.pilulas}>
          {lista.map((m) => {
            const tom = tomDe(m, p.materias);
            return <Pilula key={m} papel="button" nome={m} escolhida={false} fundo={tom.fundo} cor={tom.letra} onPress={() => aoMudar(m)} />;
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  saidas: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  passos: { padding: 16, gap: 4 },
  passo: { flexDirection: 'row', alignItems: 'center' },
  passoToque: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: espaco.toque, borderRadius: raio.marca },
  passoLetra: { flex: 1, color: cores.tinta, fontFamily: 'Outfit_500Medium', lineHeight: 21, paddingVertical: 8 },
  novo: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 6 },
  cresce: { flex: 1 },
  pilulas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ideias: { gap: 4 },
  ideiasTopo: { flexDirection: 'row', alignItems: 'center' },
  materia: { gap: 10 },
  nota: { color: cores.tinta, textAlign: 'center', paddingHorizontal: 12 },
});
