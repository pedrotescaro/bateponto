import { alternaFolga, escolheObjetivo, INICIAL, marcaTropeco, metasDaSemana, mudaHora, mudaMinutos, passosDe, type Respostas, RespostasEsquema, SEM_PROVA, valePasso, vizinho } from '../abertura';

const HOJE = '2026-12-27';
const com = (x: Partial<Respostas>): Respostas => ({ ...INICIAL, ...x });

test('o começo cabe no próprio esquema', () => {
  expect(RespostasEsquema.safeParse(INICIAL).success).toBe(true);
});

test('quem só quer se organizar pula a prova, na ida e na volta', () => {
  expect(passosDe('organizar')).not.toContain('prova');
  expect(vizinho(com({ passo: 'objetivo', objetivo: 'organizar' }), 1)).toBe('tempo');
  expect(vizinho(com({ passo: 'tempo', objetivo: 'organizar' }), -1)).toBe('objetivo');
  expect(vizinho(com({ passo: 'oi' }), -1)).toBeNull();
  expect(vizinho(com({ passo: 'ponto' }), 1)).toBeNull();
});

test('o plano vem depois de personalizar a semana e identificar a dificuldade', () => {
  expect(passosDe('enem')).toEqual(['oi', 'nome', 'objetivo', 'prova', 'tempo', 'atrapalha', 'plano', 'ponto']);
  expect(vizinho(com({ passo: 'plano' }), -1)).toBe('atrapalha');
});

test('trocar o objetivo limpa a prova, repetir não', () => {
  const r = com({ objetivo: 'concurso', prova: { ...SEM_PROVA, modelo: 'cetesb-2026', nome: 'CETESB 2026', cargo: 'X', data: '2027-03-07' } });
  expect(escolheObjetivo(r, 'concurso')).toBe(r);
  expect(escolheObjetivo(r, 'enem').prova).toEqual({ ...SEM_PROVA, modelo: 'enem', nome: 'Enem' });
  expect(escolheObjetivo(r, 'outra').prova.nome).toBe('');
});

test('o primeiro marcado pesa mais e "nada" fica sozinho', () => {
  expect(marcaTropeco(['tempo'], 'celular')).toEqual(['tempo', 'celular']);
  expect(marcaTropeco(['tempo', 'celular'], 'tempo')).toEqual(['celular']);
  expect(marcaTropeco(['tempo', 'celular'], 'nada')).toEqual(['nada']);
  expect(marcaTropeco(['nada'], 'tempo')).toEqual(['tempo']);
});

test('minutos param nas pontas e hora dá a volta', () => {
  expect(mudaMinutos(45, 1)).toBe(60);
  expect(mudaMinutos(45, -1)).toBe(30);
  expect(mudaMinutos(15, -1)).toBe(15);
  expect(mudaMinutos(240, 1)).toBe(240);
  expect(mudaHora('23:30', 1)).toBe('00:00');
  expect(mudaHora('00:00', -1)).toBe('23:30');
});

test('folga zera a meta do dia', () => {
  expect(metasDaSemana({ minutos: 30, folgas: [0, 6] })).toEqual([0, 30, 30, 30, 30, 30, 0]);
  expect(alternaFolga([0], 3)).toEqual([0, 3]);
  expect(alternaFolga([0, 3], 0)).toEqual([3]);
});

describe('o botão acende só quando a resposta vale', () => {
  const prova = (p: Partial<Respostas['prova']>) => ({ ...INICIAL.prova, ...p });
  test.each<[string, Partial<Respostas>, boolean]>([
    ['nome só com espaço', { passo: 'nome', nome: '  ' }, false],
    ['nome', { passo: 'nome', nome: 'Bia' }, true],
    ['sem objetivo', { passo: 'objetivo' }, false],
    ['Enem sem data', { passo: 'prova', objetivo: 'enem' }, true],
    ['concurso sem cargo', { passo: 'prova', objetivo: 'concurso', prova: prova({ modelo: 'cetesb-2026', nome: 'CETESB' }) }, false],
    ['concurso com cargo', { passo: 'prova', objetivo: 'concurso', prova: prova({ modelo: 'cetesb-2026', cargo: 'X', data: '2027-03-07' }) }, true],
    ['outro concurso sem nome', { passo: 'prova', objetivo: 'concurso', prova: prova({ modelo: 'outro' }) }, false],
    ['prova que já passou', { passo: 'prova', objetivo: 'enem', prova: prova({ data: '2026-11-08' }) }, false],
    ['prova hoje', { passo: 'prova', objetivo: 'enem', prova: prova({ data: HOJE }) }, true],
    ['nenhum tropeço', { passo: 'atrapalha' }, false],
    ['semana toda de folga', { passo: 'tempo', folgas: [0, 1, 2, 3, 4, 5, 6] }, false],
    ['ponto ainda não batido', { passo: 'ponto' }, false],
  ])('%s', (_, r, esperado) => {
    expect(valePasso(com(r), HOJE)).toBe(esperado);
  });
  test('data digitada pela metade trava', () => {
    expect(valePasso(com({ passo: 'prova', objetivo: 'enem' }), HOJE, true)).toBe(false);
    const semCargo = com({ passo: 'prova', objetivo: 'concurso', prova: { ...SEM_PROVA, modelo: 'trt8-2026', nome: 'TRT-8' } });
    expect(valePasso(semCargo, HOJE)).toBe(false);
    expect(valePasso(semCargo, HOJE, false, false)).toBe(true);
  });
});
