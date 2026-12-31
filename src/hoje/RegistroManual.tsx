import { useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';

import type { Plano } from '@/plano/usePlano';
import { diaNaTela, mascaraDeHora, somaDias, tempo } from '@/dominio/datas';
import { diaOuNovo } from '@/dominio/dia';
import { calculaRegistro, type Entrada } from '@/dominio/registro';
import { Botao, BotaoDeTexto } from '@/ui/Botao';
import { Campo } from '@/ui/Campo';
import { EscolheDia } from '@/ui/EscolheDia';
import { PeDaGaveta } from '@/ui/Gaveta';
import { Pilula, Seletor } from '@/ui/Seletor';
import { cores, texto } from '@/ui/tokens';

import { type Diario, NAO_GUARDOU } from './useDiario';

const modos = [
  { valor: 'duracao', nome: 'Duração' },
  { valor: 'horario', nome: 'Horário' },
] as const;

export function RegistroManual({ d, inicial, p }: { d: Diario; inicial: string; p: Plano }) {
  const [data, setData] = useState(inicial);
  const [calendario, setCalendario] = useState(false);
  const [modo, setModo] = useState<Entrada['modo']>('duracao');
  const [campos, setCampos] = useState({ duracao: ['', ''], horario: ['', ''] });
  const [bloco, setBloco] = useState<string | null>(null);
  const [lista, abreLista] = useState(false);
  const [materia, setMateria] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [primeiro, segundo] = campos[modo];
  const horario = modo === 'horario';
  const ontem = somaDias(d.hoje, -1);
  const dia = diaOuNovo(d.dias, data, d.metas);
  const blocos = d.caderno?.blocos.filter((b) => b.data === data) ?? [];
  const registro = calculaRegistro({ modo, primeiro, segundo }, data, dia.minutos, new Date());
  const escolhe = (dia: string) => {
    setFalhou(false);
    setData(dia);
    setCalendario(false);
    setBloco(null);
  };
  const salva = async () => {
    if (typeof registro === 'string' || salvando) return;
    Keyboard.dismiss();
    setSalvando(true);
    setFalhou(!(await d.registra(data, registro, bloco, !bloco && materia ? { prova: p.chave, materia } : undefined)));
    setSalvando(false);
  };
  return (
    <>
      <Text style={[texto.corpo, styles.tinta]}>Estudou em outro app ou no papel? Some esse tempo ao seu cartão.</Text>
      <View style={styles.opcoes}>
        <Pilula nome="Hoje" escolhida={!calendario && data === d.hoje} onPress={() => escolhe(d.hoje)} />
        <Pilula nome="Ontem" escolhida={!calendario && data === ontem} onPress={() => escolhe(ontem)} />
        <Pilula
          nome={data < ontem ? diaNaTela(data) : 'Outra data'}
          papel="button"
          escolhida={calendario || data < ontem}
          onPress={() => {
            Keyboard.dismiss();
            setCalendario(!calendario);
          }}
        />
      </View>
      {calendario && <EscolheDia passado hoje={d.hoje} escolhido={data} aoEscolher={escolhe} />}
      <Seletor
        rotulo="Como registrar"
        opcoes={modos}
        escolhida={modo}
        aoMudar={(v) => {
          setModo(v);
          setFalhou(false);
        }}
      />
      <View style={styles.linha}>
        {(horario ? ['Início', 'Fim'] : ['Horas', 'Minutos']).map((nome, i) => (
          <View key={nome} style={styles.campo}>
            <Campo
              rotulo={nome}
              placeholder={horario ? (i ? '15:25' : '14:00') : '00'}
              inputMode="numeric"
              maxLength={horario ? 5 : 2}
              value={campos[modo][i]}
              onChangeText={(t) => {
                const v = horario ? mascaraDeHora(t) : t.replace(/\D/g, '');
                setCampos((c) => ({ ...c, [modo]: c[modo].map((x, j) => (i === j ? v : x)) }));
                setFalhou(false);
              }}
            />
          </View>
        ))}
      </View>
      {!horario && (
        <View style={styles.opcoes}>
          {[15, 25, 45, 60].map((m) => (
            <Pilula
              key={m}
              papel="button"
              nome={tempo(m)}
              escolhida={typeof registro !== 'string' && registro.minutos === m}
              onPress={() => {
                Keyboard.dismiss();
                setCampos({ ...campos, duracao: [String(Math.floor(m / 60)), String(m % 60)] });
                setFalhou(false);
              }}
            />
          ))}
        </View>
      )}
      {!!blocos.length && (
        <>
          <Text style={[texto.apoio, styles.tinta]}>Qual estudo foi? (opcional)</Text>
          <View accessibilityRole="radiogroup" style={styles.opcoes}>
            <Pilula nome="Avulso" escolhida={!bloco} onPress={() => setBloco(null)} />
            {blocos.map((b) => (
              <Pilula key={b.id} nome={b.titulo} escolhida={bloco === b.id} onPress={() => setBloco(b.id)} />
            ))}
          </View>
        </>
      )}
      {!bloco && !!p.materias.length && (
        <>
          <BotaoDeTexto
            onPress={() => {
              Keyboard.dismiss();
              abreLista(!lista);
            }}
          >
            {materia ? 'Matéria • ' + materia : 'Escolher matéria da prova atual'}
          </BotaoDeTexto>
          {lista && (
            <View accessibilityRole="radiogroup" accessibilityLabel="Matéria da prova atual" style={styles.opcoes}>
              {['', ...p.materias].map((m) => (
                <Pilula
                  key={m}
                  nome={m || 'Sem matéria'}
                  escolhida={m === materia}
                  onPress={() => {
                    setMateria(m);
                    abreLista(false);
                  }}
                />
              ))}
            </View>
          )}
        </>
      )}
      <PeDaGaveta>
        <View style={styles.pe}>
          <Text accessibilityLiveRegion="polite" style={[texto.apoio, styles.tinta]}>
            {falhou ? NAO_GUARDOU : typeof registro === 'string' ? registro : `Total de ${diaNaTela(data).slice(0, 5)} • ${tempo(dia.minutos + registro.minutos)}`}
          </Text>
          <Botao desligado={salvando || typeof registro === 'string'} onPress={() => void salva()}>
            {salvando ? 'Guardando…' : typeof registro === 'string' ? 'Adicionar ao cartão' : `Adicionar ${tempo(registro.minutos)}`}
          </Botao>
        </View>
      </PeDaGaveta>
    </>
  );
}

const styles = StyleSheet.create({
  tinta: { color: cores.tinta },
  opcoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  linha: { flexDirection: 'row', gap: 12 },
  campo: { flex: 1 },
  pe: { gap: 8 },
});
