import { mostrador, minutosDe, porExtenso } from '../cronometro';
import { mascaraDeHora, semanaDe, somaDias } from '../datas';
import { type Dia, type Dias, diaOuNovo, falta, jaPassou, metaDeAmanha, metaTrocada, mudaEstudado, sequencia, situacao } from '../dia';
import { sugestao } from '../estudo';
import { deQuando, doDia, type Item } from '../lista';

const METAS = [0, 45, 45, 45, 45, 45, 45];
const dia = (data: string, o: Partial<Dia> = {}): Dia => ({ data, meta: 45, minutos: 0, resultado: null, ...o });
const junta = (...l: Dia[]): Dias => Object.fromEntries(l.map((d) => [d.data, d]));

describe('datas da semana', () => {
  it('vai de domingo a sábado e vira o ano', () => {
    expect(semanaDe('2026-12-30')).toEqual(['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(semanaDe('2026-12-27')[0]).toBe('2026-12-27');
    expect(somaDias('2027-03-01', -1)).toBe('2027-02-28');
  });
  it('põe os dois pontos na hora', () => {
    expect(['7', '19', '193', '1930', '19:305'].map(mascaraDeHora)).toEqual(['7', '19', '19:3', '19:30', '19:30']);
  });
});

describe('situação do dia', () => {
  it('bate quando os minutos chegam na meta', () => {
    expect(situacao(dia('2026-12-28', { minutos: 44 }))).toBe('aberto');
    expect(situacao(dia('2026-12-28', { minutos: 45 }))).toBe('batido');
  });
  it('a marca feita à mão manda', () => {
    expect(situacao(dia('2026-12-28', { minutos: 90, resultado: 'nao_batido' }))).toBe('nao');
    expect(situacao(dia('2026-12-28', { resultado: 'batido' }))).toBe('batido');
  });
  it('folga é folga, e estudar nela conta', () => {
    expect(situacao(dia('2026-12-27', { meta: 0 }))).toBe('folga');
    expect(situacao(dia('2026-12-27', { meta: 0, minutos: 1 }))).toBe('batido');
  });
  it('dia sem registro usa a meta da semana', () => {
    expect(diaOuNovo({}, '2026-12-27', METAS).meta).toBe(0);
    expect(diaOuNovo({}, '2026-12-28', METAS).meta).toBe(45);
  });
});

describe('sequência', () => {
  const b = (d: string) => dia(d, { resultado: 'batido' });
  it('conta os batidos, e hoje em aberto não quebra', () => {
    expect(sequencia(junta(b('2026-12-28'), b('2026-12-29'), dia('2026-12-30')), '2026-12-30')).toBe(2);
    expect(sequencia(junta(b('2026-12-28'), b('2026-12-29'), b('2026-12-30')), '2026-12-30')).toBe(3);
  });
  it('folga no meio não quebra nem soma', () => {
    expect(sequencia(junta(b('2026-12-26'), dia('2026-12-27', { meta: 0 }), b('2026-12-28')), '2026-12-28')).toBe(2);
  });
  it('para num dia que passou em aberto ou não batido', () => {
    expect(sequencia(junta(b('2026-12-28'), dia('2026-12-29'), b('2026-12-30')), '2026-12-30')).toBe(1);
    expect(sequencia(junta(b('2026-12-28'), dia('2026-12-29', { resultado: 'nao_batido' })), '2026-12-29')).toBe(0);
  });
  it('sem registro nenhum é zero', () => expect(sequencia({}, '2026-12-30')).toBe(0));
});

describe('jogar pra amanhã', () => {
  it('soma o que faltou, sem contar o que já foi feito', () => {
    const dias = junta(dia('2026-12-28', { minutos: 15, resultado: 'nao_batido' }));
    expect(falta(dias['2026-12-28'])).toBe(30);
    expect(metaDeAmanha(dias, '2026-12-28', METAS)).toEqual({ data: '2026-12-29', meta: 75 });
    expect(jaPassou(dias, '2026-12-28', METAS)).toBe(false);
    expect(jaPassou({ ...dias, '2026-12-29': dia('2026-12-29', { meta: 75 }) }, '2026-12-28', METAS)).toBe(true);
  });
});

it('trocar a meta da semana não perde o que foi jogado pra frente', () => {
  expect(metaTrocada(75, 45, 45)).toBe(75);
  expect(metaTrocada(75, 45, 60)).toBe(90);
  expect(metaTrocada(75, 45, 0)).toBe(30);
  expect(metaTrocada(45, 45, 30)).toBe(30);
});

describe('corrigir o tempo', () => {
  it('anda em passos redondos e não passa dos limites', () => {
    expect([mudaEstudado(0, 1), mudaEstudado(12, 1), mudaEstudado(12, -1), mudaEstudado(60, 1), mudaEstudado(60, -1), mudaEstudado(75, -1)]).toEqual([5, 15, 10, 75, 55, 60]);
    expect(mudaEstudado(735, -1)).toBe(720);
    expect([mudaEstudado(0, -1), mudaEstudado(600, 1)]).toEqual([0, 600]);
  });
});

describe('cronômetro', () => {
  it('conta a partir da hora que começou', () => {
    expect([mostrador(0), mostrador(754), mostrador(3723)]).toEqual(['00:00', '12:34', '1:02:03']);
    expect(minutosDe(0, 59_999)).toBe(0);
    expect(minutosDe(0, 60_000)).toBe(1);
    // Relógio do aparelho atrasado no meio não dá tempo negativo.
    expect(minutosDe(1000, 0)).toBe(0);
    expect([porExtenso(20), porExtenso(60), porExtenso(754)]).toEqual(['Menos de um minuto', 'Um minuto', '12 minutos']);
  });
});

describe('lista do dia', () => {
  const i = (id: string, o: Partial<Item> = {}): Item => ({ id, titulo: id, data: '2026-12-28', hora: null, feito_em: null, ...o });
  it('traz o que ficou pra trás, deixa o futuro de fora e põe o feito no fim', () => {
    const lista = [i('feito', { feito_em: '2026-12-28' }), i('antigo feito', { feito_em: '2026-12-20' }), i('sem hora'), i('às 9', { hora: '09:00' }), i('ontem', { data: '2026-12-27' }), i('amanhã', { data: '2026-12-29' })];
    expect(doDia(lista, '2026-12-28').map((x) => x.id)).toEqual(['ontem', 'às 9', 'sem hora', 'feito']);
  });
  it('diz de quando é', () => {
    expect([i('a'), i('b', { data: '2026-12-27' }), i('c', { data: '2026-12-20' })].map((x) => deQuando(x, '2026-12-28'))).toEqual(['', 'De ontem', 'De 20/12']);
  });
});

describe('sugestão do dia', () => {
  const M = [{ nome: 'Português', topicos: ['Crase', 'Pontuação'] }, { nome: 'Informática', topicos: ['LGPD'] }];
  it('troca de matéria de um dia pro outro', () => {
    const a = sugestao('x', M, new Set(), '2026-12-28');
    const b = sugestao('x', M, new Set(), '2026-12-29');
    expect(a?.materia).not.toBe(b?.materia);
  });
  it('pedindo outra, passa por todas antes de repetir', () => {
    const vistas = [0, 1, 2, 3].map((n) => sugestao('x', M, new Set(), '2026-12-28', n)?.titulo);
    expect(new Set(vistas)).toEqual(new Set(['Crase', 'Pontuação', 'LGPD']));
  });
  it('pula o que já foi visto e acaba quando não sobra nada', () => {
    expect(sugestao('x', M, new Set(['x|Português|Crase', 'x|Informática|LGPD']), '2026-12-28')?.titulo).toBe('Pontuação');
    expect(sugestao('x', M, new Set(['x|Português|Crase', 'x|Português|Pontuação', 'x|Informática|LGPD']), '2026-12-28')).toBeNull();
  });
});
