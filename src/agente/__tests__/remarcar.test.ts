import { redistribui } from '../remarcar';
const b = (id: string, data = '2026-12-27', hora: string | null = null) => ({
  id,
  data,
  hora,
  titulo: id,
  feito_em: null,
  minutos: 45,
  materia: '',
  tipo: null,
  topico: null,
  passos: [],
});
test('mantém os horários, pula folga e não ressuscita estudo feito', () => {
  const s = redistribui({
    hoje: '2026-12-28',
    inicio: '2026-12-28',
    agora: 540,
    hora: '19:00',
    ontem: false,
    umDia: false,
    meta: (d) => (d === '2026-12-29' ? 0 : 90),
    blocos: [b('1'), b('2'), { ...b('3'), feito_em: '2026-12-27' }, b('4', '2026-12-28', '19:00')],
  });
  expect(s.mudancas.map((m) => m.para)).toEqual([
    { data: '2026-12-28', hora: '20:00' },
    { data: '2026-12-30', hora: '19:00' },
  ]);
  expect(s.restam).toBe(0);
});
