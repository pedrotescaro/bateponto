import { margemDeBaixo } from '../teclado';

jest.mock('react-native-safe-area-context', () => ({ initialWindowMetrics: null, useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));

test('a margem de baixo é só a barra do sistema', () => {
  expect(margemDeBaixo(24, false, 24)).toBe(24);
  // O Expo Go soma o teclado na margem.
  expect(margemDeBaixo(336, false, 24)).toBe(24);
  expect(margemDeBaixo(336, true, 24)).toBe(0);
  // iPhone e web não têm a medida de partida.
  expect(margemDeBaixo(34, false)).toBe(34);
});
