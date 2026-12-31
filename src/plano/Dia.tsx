import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DIAS, DIAS_CURTOS, diaDaSemana, diaNaTela } from '@/dominio/datas';
import { diaOuNovo, situacao } from '@/dominio/dia';
import { deQuando, type Bloco } from '@/dominio/lista';
import type { Diario } from '@/hoje/useDiario';
import { usePouso } from '@/tico/Palco';
import { Marquinha } from '@/ui/Batido';
import { BotaoRedondo } from '@/ui/BotaoRedondo';
import { Cartao } from '@/ui/Cartao';
import { Linha } from '@/ui/Linha';
import { Papel } from '@/ui/Papel';
import { Entra } from '@/ui/Passagem';
import { cores, raio, texto } from '@/ui/tokens';
import { tomDe } from '@/ui/tons';
import { vibraLeve } from '@/ui/vibra';

import { LinhaDoDia, type Rolagem } from './LinhaDoDia';
import { estudos, type Plano } from './usePlano';

/** Os sete dias da semana, pra pular de um pro outro. */
export function Faixa({ d, p }: { d: Diario; p: Plano }) {
  return (
    <View style={styles.faixa} accessibilityRole="radiogroup" accessibilityLabel="Dia da semana">
      {p.semana.map((data) => {
        const aberto = data === p.dia;
        const n = p.doDia(data).length;
        const bateu = !!d.dias[data] && data <= d.hoje && situacao(d.dias[data]) === 'batido';
        const semana = diaDaSemana(data);
        return (
          <Pressable
            key={data}
            accessibilityRole="radio"
            accessibilityState={{ checked: aberto }}
            aria-checked={aberto}
            accessibilityLabel={`${data === d.hoje ? 'Hoje, ' : ''}${DIAS[semana]}, ${diaNaTela(data).slice(0, 5)}, ${n ? estudos(n) : 'nada marcado'}${bateu ? ', batido' : ''}`}
            onPress={() => {
              if (aberto) return;
              vibraLeve();
              p.vai(data);
            }}
            style={({ pressed }) => [styles.dia, pressed && styles.apertado]}>
            <Text maxFontSizeMultiplier={1.15} style={[styles.nome, data === d.hoje && styles.nomeHoje]}>
              {DIAS_CURTOS[semana]}
            </Text>
            <View style={[styles.numero, data === d.hoje && styles.numeroHoje, aberto && styles.numeroAberto]}>
              <Text maxFontSizeMultiplier={1.15} style={[styles.numeroLetra, aberto && { color: cores.papel }]}>
                {Number(data.slice(8))}
              </Text>
            </View>
            <View style={styles.sinais}>
              {bateu ? (
                <Marquinha largura={22} />
              ) : (
                p
                  .doDia(data)
                  .slice(0, 3)
                  .map((b) => <View key={b.id} style={[styles.sinal, { backgroundColor: b.materia ? tomDe(b.materia, p.materias).fundo : cores.palha }]} />)
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

type Props = { d: Diario; p: Plano; rolagem: Rolagem; aoPegar: () => void; aoAbrir: (b: Bloco) => void };

export function Dia({ d, p, rolagem, aoPegar, aoAbrir }: Props) {
  const passouVazio = p.dia < d.hoje && !p.doDia(p.dia).some((b) => b.hora);
  return (
    <>
      {passouVazio ? (
        <DiaVazio minutos={diaOuNovo(d.dias, p.dia, d.metas).minutos} />
      ) : (
        <Entra logo>
          <LinhaDoDia p={p} data={p.dia} hoje={d.hoje} rolagem={rolagem} aoPegar={aoPegar} aoAbrir={aoAbrir} />
        </Entra>
      )}
      {p.soltos.length > 0 && (
        <Entra ordem={2}>
          <Cartao titulo="Falta pôr no dia" style={styles.soltos}>
            {p.soltos.map((b) => (
              <Linha key={b.id} titulo={b.titulo} detalhe={[p.dia === d.hoje && deQuando(b, d.hoje), b.materia].filter(Boolean).join(', ')} feito={false} aoMarcar={() => d.marcaBloco(b)} aoAbrir={() => aoAbrir(b)}>
                {p.dia >= d.hoje && <BotaoRedondo icone="subir" rotulo={`Pôr ${b.titulo} no próximo horário livre`} fundo={cores.palha} onPress={() => p.poeNoLugar(b)} />}
              </Linha>
            ))}
          </Cartao>
        </Entra>
      )}
    </>
  );
}

function DiaVazio({ minutos }: { minutos: number }) {
  const { ref, onLayout } = usePouso({ tamanho: 132 });
  return (
    <Entra logo>
      <Papel style={styles.vazio}>
        <View ref={ref} onLayout={onLayout} collapsable={false} style={styles.tico} />
        <Text style={[texto.corpo, styles.vazioLetra]}>{minutos ? 'Você estudou sem marcar aqui. Vale igual.' : 'Nada foi marcado neste dia.'}</Text>
      </Papel>
    </Entra>
  );
}

const styles = StyleSheet.create({
  faixa: { flexDirection: 'row', backgroundColor: cores.papel, borderRadius: raio.cartao, paddingHorizontal: 5, paddingVertical: 8 },
  dia: { flex: 1, alignItems: 'center', gap: 3 },
  apertado: { transform: [{ scale: 0.95 }] },
  nome: { fontFamily: 'Outfit_500Medium', fontSize: 13, lineHeight: 17, color: cores.apagado },
  nomeHoje: { fontFamily: 'Outfit_600SemiBold', color: cores.tinta },
  numero: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', transitionProperty: 'backgroundColor', transitionDuration: 180 },
  numeroHoje: { borderWidth: 2, borderColor: cores.tinta },
  numeroAberto: { backgroundColor: cores.tinta },
  numeroLetra: { fontFamily: 'Fredoka_600SemiBold', fontSize: 18, lineHeight: 22, color: cores.tinta },
  sinais: { height: 14, flexDirection: 'row', alignItems: 'center', gap: 3 },
  sinal: { width: 9, height: 9, borderRadius: 5 },
  soltos: { paddingHorizontal: 14, paddingVertical: 18, gap: 8 },
  vazio: { alignItems: 'center', paddingTop: 34, paddingHorizontal: 40, gap: 18 },
  tico: { width: 120, height: 132 },
  vazioLetra: { color: cores.tinta, textAlign: 'center' },
});
