import { diaDaSemana, diaDigitado, diaNaTela, diasEntre, mascaraDeDia, paraDia, tempo } from '../datas';

test('dia vai e volta sem passar por UTC', () => {
  expect(paraDia(new Date(2027, 2, 7, 23, 59))).toBe('2027-03-07');
  expect(diaNaTela('2027-03-07')).toBe('07/03/2027');
  expect(diaDigitado('07/03/2027')).toBe('2027-03-07');
});

test.each(['31/02/2027', '00/01/2027', '10/13/2027', '7/3/2027', ''])('%s não é data', (t) => {
  expect(diaDigitado(t)).toBeNull();
});

test('conta dias entre anos e no ano bissexto', () => {
  expect(diasEntre('2026-12-27', '2027-01-31')).toBe(35);
  expect(diasEntre('2028-02-28', '2028-03-01')).toBe(2);
  expect(diasEntre('2027-03-07', '2027-03-06')).toBe(-1);
});

test('barras entram sozinhas', () => {
  expect(mascaraDeDia('0703')).toBe('07/03');
  expect(mascaraDeDia('07/03/20279')).toBe('07/03/2027');
  expect(mascaraDeDia('a')).toBe('');
});

test('as provas do catálogo caem no domingo', () => {
  expect(diaDaSemana('2027-01-31')).toBe(0);
  expect(diaDaSemana('2027-03-07')).toBe(0);
});

test('tempo como se fala', () => {
  expect([45, 60, 90, 270].map(tempo)).toEqual(['45 min', '1h', '1h30', '4h30']);
});
