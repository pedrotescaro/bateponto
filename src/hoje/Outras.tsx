import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Conversa } from '@/agente/Conversa';
import type { Provas } from '@/provas/useProvas';
import type { Respostas } from '@/dominio/abertura';
import { semanaDe, tempo } from '@/dominio/datas';
import { falta } from '@/dominio/dia';
import { sugestao } from '@/dominio/estudo';
import type { Plano } from '@/plano/usePlano';
import type { Estado } from '@/tico/desenho';
import { Botao, BotaoDeTexto } from '@/ui/Botao';
import { Cabeca } from '@/ui/Cabeca';
import { Cartao, Etiqueta } from '@/ui/Cartao';
import { Cena } from '@/ui/Cena';
import { Entra, Troca } from '@/ui/Passagem';
import { cores, texto } from '@/ui/tokens';

import type { Diario } from './useDiario';

type Props = { v: Provas; perguntar: boolean; d: Diario; p: Plano; r: Respostas; reage: (e: Estado, ms?: number) => void; irPraHoje: () => void };

/** Usa o que já está no caderno, mesmo sem internet. */
export function ComTico({ v, perguntar, d, p, r, reage, irPraHoje }: Props) {
  const [pulos, setPulos] = useState(0);
  const semana = semanaDe(d.hoje).reduce((s, data) => s + (d.dias[data]?.minutos ?? 0), 0);
  const proximo = p.doDia(d.hoje).find((b) => !b.feito_em);
  const ideia = !proximo && p.catalogo ? sugestao(p.chave, p.catalogo.materias, p.fora, d.hoje, pulos) : null;
  const titulo = d.cronometro ? (d.cronometro.oque?.titulo ?? 'Estudo livre') : (proximo?.titulo ?? ideia?.titulo ?? (r.prova.nome || 'Estudo livre'));
  const resta = falta(d.dia);
  const fala = d.cronometro
    ? 'O relógio tá andando!'
    : !d.dia.meta
      ? 'Hoje é folga. Você decide.'
      : !resta
        ? 'Meta de hoje cumprida!'
        : `Que tal ${tempo(Math.min(resta, 15))} agora?`;
  const comeca = async () => {
    if (d.cronometro) d.setFoco(true);
    else if (ideia) {
      if (!(await p.estudaJa(ideia))) return;
    } else d.comeca(proximo ? { titulo, bloco: proximo.id } : null);
    irPraHoje();
  };
  return (
    <>
      <Cabeca titulo="Com o *Poc*" apoio={`${tempo(d.dia.minutos)} hoje • ${tempo(semana)} nesta semana`} />
      <Cena fala={fala} />
      <Conversa
        d={d}
        p={p}
        v={v}
        reage={reage}
        perguntaHorario={(titulo, hora) => {
          if (perguntar) d.setGaveta({ tipo: 'avisos', exemplo: { titulo, hora } });
          return perguntar;
        }}
      />
      <Entra ordem={2}>
        <Cartao>
          <Etiqueta>{d.cronometro ? 'Em andamento' : proximo ? 'No seu plano' : 'Sugestão de hoje'}</Etiqueta>
          <Troca chave={titulo}>
            <Text style={[texto.cartao, styles.titulo]}>{titulo}</Text>
          </Troca>
          {!!ideia && !d.cronometro && (
            <BotaoDeTexto
              onPress={() => {
                setPulos((n) => n + 1);
                reage('pensando', 900);
              }}
            >
              Ver outra sugestão
            </BotaoDeTexto>
          )}
          <Botao icone="tocar" onPress={() => void comeca()}>
            {d.cronometro ? 'Voltar ao relógio' : 'Estudar agora'}
          </Botao>
        </Cartao>
      </Entra>
      <Entra ordem={3}>
        <View style={styles.acoes}>
          <Botao
            tom="amarelo"
            icone="mais"
            onPress={() => {
              irPraHoje();
              d.setGaveta({ tipo: 'registro', data: d.hoje });
            }}
          >
            Adicionar tempo
          </Botao>
          <Botao tom="papel" onPress={() => p.novo(d.hoje)}>
            Planejar um estudo
          </Botao>
        </View>
      </Entra>
    </>
  );
}

const styles = StyleSheet.create({
  titulo: { color: cores.tinta },
  acoes: { gap: 10 },
});
