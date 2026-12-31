import { pedidos } from '@/agente/pedidos';
import { quadroDe } from '@/conteudo/provas';
import { topicosDe } from '@/conteudo/topicos';
import { ateProva } from '../ateProva';
import { diaDaSemana } from '../datas';
import { emHora } from '../plano';
import { listaDaProva, quantoVale } from '../provas';

const id = 'cetesb-2026';
const cargo = 'Analista de TI, Sistemas';
const materias = topicosDe(id, cargo)!.materias;
const entrada = {
  hoje: '2026-12-28', prova: '2027-03-07', hora: 1140, agora: 660,
  metas: [0,45,45,45,45,45,45], dias: {}, blocos: [],
  lista: listaDaProva(id, materias, [], new Set()),
  fatias: quantoVale(quadroDe(id, cargo)!.objetiva, materias),
};

it.each([30,45,90])('cobre os 61 tópicos com revisão posterior, %i minutos sem domingos', (minutos) => {
  const e = { ...entrada, metas: entrada.metas.map(m => m && minutos) };
  const { novos, total, faltam, semRevisao } = ateProva(e);
  expect([total, faltam, semRevisao, novos.length]).toEqual([61,0,0,122]);
  const estudos = new Map<string,string>();
  const dias = new Map<string, number>();
  let fim = 0;
  for (const b of novos) {
    if (!dias.has(b.data)) fim = b.data === e.hoje ? e.agora : 0;
    expect(b.data < e.prova && b.data >= e.hoje).toBe(true);
    expect(b.inicio).toBeGreaterThanOrEqual(fim);
    fim = b.inicio + b.dura;
    expect(fim).toBeLessThanOrEqual(1440);
    dias.set(b.data, (dias.get(b.data) ?? 0) + b.dura);
    expect(dias.get(b.data)).toBeLessThanOrEqual(e.metas[diaDaSemana(b.data)]);
    if (b.tipo === 'teoria') estudos.set(b.topico,b.data);
    else expect(estudos.get(b.topico)! < b.data).toBe(true);
  }
  expect(estudos.size).toBe(61);
  const blocos = novos.map((b,i) => ({ ...b, hora: emHora(b.inicio), minutos: b.dura, id: String(i), feito_em: null, passos: [] }));
  expect(ateProva({ ...e, blocos }).novos).toEqual([]);
});

it('desconta tempo registrado e blocos existentes e sinaliza o que não coube', () => {
  const data = entrada.hoje;
  const dias = { [data]: { data, meta: 45, minutos: 15, resultado: null } };
  const blocos = [{ id: 'b', titulo: 'Outro', topico: null, data, materia: '', minutos: 15, hora: '19:00', feito_em: null, passos: [], tipo: null }];
  const plano = ateProva({...entrada, dias, blocos, prova: '2026-12-29'});
  expect(plano.faltam).toBe(60);
  expect(plano.semRevisao).toBe(61);
  expect(plano.novos[0].inicio).toBeGreaterThanOrEqual(1155);
  expect(plano.novos[0].dura).toBeLessThanOrEqual(15);
  expect(ateProva({...entrada, metas: Array(7).fill(0)}).novos).toEqual([]);
});

it.each(['Plano até a prova', 'Monte um plano completo com revisões', 'Distribua os 61 tópicos da CETESB'])('reconhece %s', (frase) => {
  expect(pedidos(frase)[0].tipo).toBe('ate_prova');
});
