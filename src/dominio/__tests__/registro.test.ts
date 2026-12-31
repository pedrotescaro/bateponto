import { calculaRegistro, type Entrada } from '../registro';

const agora = new Date(2026, 11, 28, 15, 30);
const le = (modo: Entrada['modo'], primeiro: string, segundo: string, minutos = 0, dia = '2026-12-28') =>
  calculaRegistro({ modo, primeiro, segundo }, dia, minutos, agora);

test('soma minutos exatos sem inventar horário', () => {
  expect(le('duracao', '1', '07', 14)).toEqual({ inicio: null, minutos: 67 });
  expect(le('duracao', '', '1')).toEqual({ inicio: null, minutos: 1 });
  expect(le('duracao', '2', '')).toEqual({ inicio: null, minutos: 120 });
});

test('horário usa o fuso local e aceita dia anterior', () => {
  expect(le('horario', '14:05', '15:30')).toEqual({ inicio: new Date(2026, 11, 28, 14, 5).getTime(), minutos: 85 });
  expect(le('horario', '21:30', '22:00', 0, '2026-12-27')).toMatchObject({ minutos: 30 });
});

test('recusa duração vazia, total impossível, relógio inválido e futuro', () => {
  for (const r of [le('duracao', '', ''), le('duracao', '0', '60'), le('duracao', '24', '', 1),
    le('duracao', '1', '2', 0, '2026-12-29'), le('horario', '09:30', '08:00'), le('horario', '14:00', '14:00'),
    le('horario', '13:60', '15:20'), le('horario', '08:30', '15:31')]) expect(typeof r).toBe('string');
});
