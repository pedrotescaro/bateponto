import { PROVAS, provasAbertas, quadroDe } from '../provas';
import { achou } from '@/ui/busca';
import { topicosDe } from '../topicos';

test('toda prova tem cargo, quadro e fonte conferida', () => {
  expect(PROVAS.length).toBeGreaterThan(0);
  for (const p of PROVAS) for (const c of p.cargos) expect(quadroDe(p.id, c.nome)?.fonte.conferido_em).toBeTruthy();
});

test('a data da CETESB é a da retificação', () => {
  expect(PROVAS.find((p) => p.id === 'cetesb-2026')).toMatchObject({ data: '2027-03-07', data_antiga: '2027-02-21' });
});

test('a mais perto vem primeiro, a que passou some e a sem data não entra', () => {
  const abertas = provasAbertas('2026-12-29');
  expect(abertas.length).toBeGreaterThan(30);
  expect(abertas.map((p) => p.data)).toEqual(abertas.map((p) => p.data).sort());
  expect(abertas.map((p) => p.id)).not.toContain('enem');
  expect(provasAbertas('2027-02-01').map((p) => p.id)).not.toContain('sp-aguas-2026');
  expect(provasAbertas('2027-06-01')).toEqual([]);
});

test('as questões por matéria somam as da parte, e a prova está no calendário', () => {
  for (const p of PROVAS)
    for (const c of p.cargos) {
      const q = quadroDe(p.id, c.nome)!;
      const materias = topicosDe(p.id, c.nome)?.materias ?? [];
      for (const parte of q.objetiva) {
        const cada = parte.materias.map((m) => materias.find((x) => x.nome === m)?.questoes ?? 0);
        if (parte.materias.length > 1 && !cada.includes(0)) expect(cada.reduce((a, b) => a + b)).toBe(parte.questoes);
      }
      expect([...q.calendario].sort((a, b) => a.data.localeCompare(b.data))).toEqual(q.calendario);
      if (q.calendario.length) expect(q.calendario).toContainEqual({ nome: 'Prova', data: p.data });
    }
});

it('a prova sem lista de cargos deixa a pessoa escrever o dela', () => {
  for (const p of PROVAS) if (p.cargo_livre) expect(p.cargos.map((c) => c.nome)).toEqual(['']);
  expect(quadroDe('trt8-2026', 'Técnico Judiciário')?.regras.length).toBeGreaterThan(0);
  expect(quadroDe('cetesb-2026', 'Cargo que não existe')).toBeUndefined();
});

it('toda prova se acha pela busca, sem acento e fora de ordem', () => {
  const acha = (q: string) => PROVAS.filter((p) => achou(q, `${p.nome} ${p.banca} ${p.busca ?? ''}`)).map((p) => p.id);
  for (const p of PROVAS) expect(p.busca).toBeTruthy();
  expect(acha('trabalho tribunal para')).toEqual(['trt8-2026']);
  expect(acha('policia').length).toBeGreaterThan(5);
  expect(acha('VESTIBULAR').sort()).toEqual(['enem', 'fuvest']);
  expect(acha('xyz')).toEqual([]);
});
