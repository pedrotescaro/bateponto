import { type Lembrete, nomeDaRepeticao, proximaVez, proximosDias, type Repete, repeteDoTexto, repeteEmTexto, TODO_DIA, ultimaVez, valendo, type VezResolvida, vezesAFrente, vezesDe } from '../lembretes';
import { doDia } from '../lista';

// 2026-12-27 é domingo.
const HOJE = '2026-12-27';
const l = (o: Partial<Lembrete> = {}): Lembrete => ({ id: 'a', titulo: 'Remédio', nota: '', data: HOJE, hora: null, repete: null, assunto: '', feito_em: null, ...o });
const so = (...dias: string[]) => new Set(dias);

describe('quando repete', () => {
  test('todo dia cai em hoje e em amanhã', () => {
    const s = { data: '2026-12-01', repete: TODO_DIA };
    expect(proximaVez(s, HOJE)).toBe(HOJE);
    expect(vezesAFrente(s, so(), HOJE, '2026-12-29')).toEqual([HOJE, '2026-12-28', '2026-12-29']);
  });
  test('dias escolhidos pulam os outros, e a semana vira', () => {
    const s = { data: HOJE, repete: [1, 3, 5] };
    expect(vezesAFrente(s, so(), HOJE, '2027-01-04')).toEqual(['2026-12-28', '2026-12-30', '2027-01-01', '2027-01-04']);
    expect(ultimaVez({ data: '2026-12-01', repete: [1, 3, 5] }, HOJE)).toBe('2026-12-25');
  });
  test('dia 31 vira o último dia do mês curto e volta pro 31', () => {
    const s = { data: '2026-12-31', repete: 'mes' as Repete };
    expect(vezesAFrente(s, so(), HOJE, '2027-05-01')).toEqual(['2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
    expect(ultimaVez(s, '2027-03-15')).toBe('2027-02-28');
  });
  test('29 de fevereiro cai em 28 no ano comum', () => {
    const s = { data: '2028-02-29', repete: 'ano' as Repete };
    expect(proximaVez(s, '2028-03-01')).toBe('2029-02-28');
    expect(proximaVez(s, '2031-06-01')).toBe('2032-02-29');
    expect(ultimaVez(s, '2029-03-01')).toBe('2029-02-28');
  });
  test('não existe vez antes de começar', () => {
    expect(ultimaVez({ data: '2027-01-10', repete: TODO_DIA }, HOJE)).toBeNull();
    expect(proximaVez({ data: '2027-01-10', repete: TODO_DIA }, HOJE)).toBe('2027-01-10');
    // Começa num domingo, mas só vale às segundas.
    expect(ultimaVez({ data: HOJE, repete: [1] }, HOJE)).toBeNull();
  });
});

describe('o que está valendo', () => {
  test('sem repetir, fica no dia dele até ser feito', () => {
    expect(valendo(l({ data: '2026-12-20' }), so(), HOJE)).toBe('2026-12-20');
    expect(valendo(l({ feito_em: HOJE }), so(), HOJE)).toBeNull();
    expect(valendo(l({ data: null }), so(), HOJE)).toBeNull();
  });
  test('todo dia não acumula: quem sumiu dez dias vê um só', () => {
    const r = l({ data: '2026-12-10', repete: TODO_DIA });
    expect(valendo(r, so(), HOJE)).toBe(HOJE);
    expect(vezesDe([r], [], HOJE)).toHaveLength(1);
  });
  test('feito hoje, o próximo é amanhã', () => {
    expect(valendo(l({ repete: TODO_DIA }), so(HOJE), HOJE)).toBe('2026-12-28');
  });
  test('o de sexta continua valendo no domingo, sem virar outro', () => {
    expect(valendo(l({ data: '2026-12-04', repete: [5] }), so(), HOJE)).toBe('2026-12-25');
    expect(valendo(l({ data: '2026-12-04', repete: [5] }), so('2026-12-25'), HOJE)).toBe('2027-01-01');
  });
  test('adiantar o de amanhã passa pro seguinte', () => {
    expect(valendo(l({ repete: TODO_DIA }), so(HOJE, '2026-12-28'), HOJE)).toBe('2026-12-29');
  });
});

test('a lista tem o que está valendo e o que foi feito, e pular não conta como feito', () => {
  const diario = l({ id: 'd', repete: TODO_DIA, data: '2026-12-20' });
  const resolvidas: VezResolvida[] = [
    { lembrete: 'd', data: '2026-12-26', feito_em: null },
    { lembrete: 'd', data: HOJE, feito_em: HOJE },
    { lembrete: 'sumiu', data: HOJE, feito_em: HOJE },
  ];
  const v = vezesDe([diario, l({ id: 'n', data: null })], resolvidas, HOJE);
  expect(v.map((x) => [x.lembrete.id, x.data, x.feito_em])).toEqual([
    ['d', '2026-12-28', null],
    ['d', HOJE, HOJE],
  ]);
  // Hoje mostra a vez feita. Amanhã mostra a que vem.
  expect(doDia(v, HOJE).map((x) => x.data)).toEqual([HOJE]);
  expect(proximosDias(v, HOJE).map((x) => x.data)).toEqual(['2026-12-28']);
});

test('nos dias que vêm, a ordem é o dia e depois a hora, com o sem hora no fim', () => {
  const v = vezesDe([l({ id: '1', data: '2027-01-02' }), l({ id: '2', data: '2026-12-29' }), l({ id: '3', data: '2026-12-29', hora: '18:00' }), l({ id: '4', data: '2026-12-29', hora: '08:00' }), l({ id: '5' })], [], HOJE);
  expect(proximosDias(v, HOJE).map((d) => [d.data, d.vezes.map((x) => x.lembrete.id)])).toEqual([
    ['2026-12-29', ['4', '3', '2']],
    ['2027-01-02', ['1']],
  ]);
});

test('a repetição vai e volta do banco, e texto estranho vira nada', () => {
  for (const r of [null, 'mes', 'ano', [1, 3, 5], TODO_DIA] as (Repete | null)[]) expect(repeteDoTexto(repeteEmTexto(r))).toEqual(r);
  expect(repeteEmTexto([5, 1, 1])).toBe('15');
  expect(repeteDoTexto('789')).toBeNull();
  expect(repeteDoTexto('')).toBeNull();
});

test('o nome da repetição é como se fala', () => {
  const nome = (r: Repete) => nomeDaRepeticao(r, '2027-01-10');
  expect(nome(TODO_DIA)).toBe('todo dia');
  expect(nome([1, 2, 3, 4, 5])).toBe('de segunda a sexta');
  expect(nome([5])).toBe('toda sexta');
  expect(nome([6])).toBe('todo sábado');
  expect(nome([5, 1, 3])).toBe('seg, qua e sex');
  expect(nome('mes')).toBe('todo dia 10');
  expect(nome('ano')).toBe('todo ano');
});
