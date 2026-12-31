import { entende } from '../entende';

// 2026-12-27 é domingo. São 15:00.
const HOJE = '2026-12-27';
const le = (t: string) => entende(t, HOJE, 15 * 60);
const so = (titulo: string) => ({ titulo, data: null, hora: null, repete: null });

test.each([
  ['Dentista sexta às 14h', 'Dentista', '2027-01-01', '14:00'],
  ['levar o documento amanhã', 'Levar o documento', '2026-12-28', null],
  ['Pagar o boleto dia 10', 'Pagar o boleto', '2027-01-10', null],
  ['Pagar o boleto até sexta', 'Pagar o boleto', '2027-01-01', null],
  ['Prova 07/03 às 13:30', 'Prova', '2027-03-07', '13:30'],
  ['Reunião depois de amanhã 9h30', 'Reunião', '2026-12-29', '09:30'],
  ['Matrícula 5 de fevereiro', 'Matrícula', '2027-02-05', null],
  ['Ligar pro banco daqui a 3 dias', 'Ligar pro banco', '2026-12-30', null],
  ['Ligar pra mãe hoje às 8 da noite', 'Ligar pra mãe', HOJE, '20:00'],
  ['Academia segunda-feira de manhã', 'Academia de manhã', '2026-12-28', null],
  ['Almoço amanhã ao meio-dia', 'Almoço', '2026-12-28', '12:00'],
  ['Domingo, visitar a vó', 'Visitar a vó', '2027-01-03', null],
])('%s', (texto, titulo, data, hora) => expect(le(texto)).toEqual({ titulo, data, hora, repete: null }));

test.each([
  ['Tomar remédio todo dia às 8h', 'Tomar remédio', [0, 1, 2, 3, 4, 5, 6], '2026-12-28', '08:00'],
  ['Regar as plantas toda segunda e quinta', 'Regar as plantas', [1, 4], HOJE, null],
  ['Levar o lixo toda terça às 20h', 'Levar o lixo', [2], HOJE, '20:00'],
  ['Pagar o aluguel todo dia 5', 'Pagar o aluguel', 'mes', '2027-01-05', null],
  ['Acordar cedo de segunda a sexta às 6:30', 'Acordar cedo', [1, 2, 3, 4, 5], '2026-12-28', '06:30'],
  ['IPVA todo ano', 'IPVA', 'ano', HOJE, null],
])('%s', (texto, titulo, repete, data, hora) => expect(le(texto)).toEqual({ titulo, data, hora, repete }));

test('só a hora vale pra hoje, ou pra amanhã se já passou', () => {
  expect(le('Remédio às 16h')).toMatchObject({ data: HOJE, hora: '16:00' });
  expect(le('Remédio às 14h')).toMatchObject({ data: '2026-12-28', hora: '14:00' });
});

test('na dúvida, o texto fica como a pessoa escreveu', () => {
  for (const t of ['Pedir a segunda via do RG', 'Estudar 2h de português', 'Estudar 1h30', 'Comprar 1/2 kilo de café', 'Resolver as 3 provas', 'Revisar as 10 questões', 'Ler a quinta série de textos', 'Senha do wifi: gato123', 'Capítulos 1, 2 e 3', 'Dividir 10/3']) expect(le(t)).toEqual(so(t));
});

test('data e hora que não existem não são lidas', () => {
  expect(le('Festa 31/02')).toEqual(so('Festa 31/02'));
  expect(le('Festa às 25h')).toEqual(so('Festa às 25h'));
  expect(le('Festa dia 40')).toEqual(so('Festa dia 40'));
});

test('dia 31 pula o mês que não tem', () => {
  expect(entende('Fechar o mês dia 31', '2027-02-10', 0).data).toBe('2027-03-31');
});

test('só o dia, sem dizer o quê, não vira título', () => {
  expect(le('amanhã às 9h')).toEqual({ titulo: '', data: '2026-12-28', hora: '09:00', repete: null });
  expect(le('')).toEqual(so(''));
});
