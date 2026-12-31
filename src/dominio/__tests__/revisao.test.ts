import { cartaNova, CartaEsquema, revisa, paraRever, quandoVolta, resumoDaRevisao, type Carta } from '../revisao';
const c: Carta = { id: '1', materia: 'Física', prova: 'enem', topico: null, frente: 'F?', verso: 'ma', intervalo: 0, proxima_em: '2026-12-31' };
it('começa com um dia, dobra e recomeça no erro', () => {
  const a = revisa(c, true, '2026-12-31');
  expect(a.proxima_em).toBe('2027-01-01');
  const b = revisa(a, true, a.proxima_em);
  const d = revisa(b, true, b.proxima_em);
  expect([a.intervalo, b.intervalo, d.intervalo]).toEqual([1, 2, 4]);
  expect(revisa(d, false, '2027-02-28').proxima_em).toBe('2027-03-01');
});
it('mostra vencidas antes das de hoje e esconde futuras', () => {
  expect(paraRever([c, { ...c, id: '2', proxima_em: '2026-12-25' }, revisa(c, true, c.proxima_em)], c.proxima_em).map((x) => x.id)).toEqual(['2', '1']);
});
it('conta o fim sem nota e sem zero sobrando', () => {
  expect(resumoDaRevisao([true, false, true])).toBe('2 lembradas, 1 pra rever.');
  expect(resumoDaRevisao([true])).toBe('1 lembrada.');
  expect(resumoDaRevisao([false, false])).toBe('2 pra rever.');
  expect([quandoVolta(1), quandoVolta(4)]).toEqual(['amanhã', 'em 4 dias']);
});
it('carta em branco já nasce pra hoje e só vale preenchida', () => {
  const nova = cartaNova('9', 'enem', '2026-12-31');
  expect(paraRever([nova], '2026-12-31')).toHaveLength(1);
  expect(CartaEsquema.safeParse(nova).success).toBe(false);
  expect(CartaEsquema.safeParse({ ...nova, frente: 'a', verso: 'b' }).success).toBe(true);
});
