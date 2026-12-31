import { distancia, semanasDoMes, somaMeses } from '../datas';
import { emHora, emMinutos, encaixa, janela, montaSemana, mudaDuracao, type NoDia, partes, pausas, tomDaMateria, trecho, vagaLivre } from '../plano';

const b = (id: string, hora: string, dura = 45): NoDia => ({ id, inicio: emMinutos(hora), dura });
const horas = (l: Record<string, number> | null) => l && Object.fromEntries(Object.entries(l).map(([k, v]) => [k, emHora(v)]));

describe('horas', () => {
  it('vai e volta', () => {
    expect(emMinutos('19:30')).toBe(1170);
    expect(emHora(1170)).toBe('19:30');
    expect(trecho(1395, 45)).toBe('23:15 às 00:00');
  });
  it('diz a distância do dia', () => {
    expect(['2026-12-30', '2026-12-31', '2026-12-29', '2027-01-02', '2026-12-27'].map((d) => distancia('2026-12-30', d))).toEqual([
      'Hoje',
      'Amanhã',
      'Ontem',
      'Daqui a 3 dias',
      'Há 3 dias',
    ]);
  });
});

describe('mês', () => {
  it('traz semanas inteiras e vira o ano', () => {
    const dezembro = semanasDoMes('2026-12-30');
    expect(dezembro).toHaveLength(5);
    expect(dezembro[0][0]).toBe('2026-11-29');
    expect(dezembro[4][6]).toBe('2027-01-02');
    expect(somaMeses('2026-12-31', 1)).toBe('2027-01-01');
    expect(somaMeses('2027-03-31', -1)).toBe('2027-02-01');
  });
  it('fevereiro que cabe em quatro semanas mostra quatro', () => expect(semanasDoMes('2026-02-10')).toHaveLength(4));
});

describe('encaixar um bloco', () => {
  const dia = [b('a', '19:00'), b('b', '20:00'), b('c', '21:30')];
  it('em lugar livre, ninguém mais anda', () => {
    expect(horas(encaixa(dia, dia[0], emMinutos('10:00')))).toEqual({ a: '10:00', b: '20:00', c: '21:30' });
  });
  it('em cima do começo de outro, empurra com pausa. Quem só encosta fica', () => {
    expect(horas(encaixa(dia, dia[0], emMinutos('19:45')))).toEqual({ a: '19:45', b: '20:45', c: '21:30' });
    expect(horas(encaixa(dia, dia[0], emMinutos('20:00')))).toEqual({ a: '20:00', b: '21:00', c: '22:00' });
  });
  it('na metade de cima toma o lugar, na de baixo entra depois', () => {
    expect(horas(encaixa(dia, dia[2], emMinutos('20:15')))).toEqual({ c: '20:00', a: '19:00', b: '21:00' });
    expect(horas(encaixa(dia, dia[2], emMinutos('20:30')))).toEqual({ c: '20:45', a: '19:00', b: '20:00' });
  });
  it('não deixa passar da meia-noite', () => {
    expect(horas(encaixa([b('a', '19:00')], b('a', '19:00'), 1435))).toEqual({ a: '23:15' });
    expect(encaixa([b('a', '10:00'), b('z', '23:15')], b('a', '10:00'), emMinutos('23:00'))).toBeNull();
  });
  it('bloco novo também abre espaço', () => {
    expect(horas(encaixa(dia, b('novo', '19:00', 30), emMinutos('19:00')))).toEqual({ novo: '19:00', a: '19:45', b: '20:45', c: '21:30' });
  });
  it('nunca deixa dois no mesmo horário, em qualquer lugar do dia', () => {
    const cheio = [b('a', '08:00', 60), b('b', '09:00', 25), b('c', '09:40', 45), b('d', '12:00', 90), b('e', '14:10', 15)];
    for (const eu of cheio)
      for (let t = 0; t < 1440; t += 15) {
        const l = encaixa(cheio, eu, t);
        if (!l) continue;
        const fila = cheio.map((x) => ({ ...x, inicio: l[x.id] })).sort((x, y) => x.inicio - y.inicio);
        fila.forEach((x, i) => {
          expect(x.inicio).toBeGreaterThanOrEqual(i ? fila[i - 1].inicio + fila[i - 1].dura : 0);
          expect(x.inicio + x.dura).toBeLessThanOrEqual(1440);
        });
      }
  });
});

describe('vaga, pausa e janela', () => {
  it('acha o próximo horário livre, com pausa', () => {
    expect(vagaLivre([], emMinutos('19:00'), 45)).toBe(emMinutos('19:00'));
    expect(vagaLivre([b('a', '19:00')], emMinutos('19:00'), 45)).toBe(emMinutos('20:00'));
    expect(vagaLivre([b('a', '19:00'), b('b', '20:15')], emMinutos('19:00'), 45)).toBe(emMinutos('21:15'));
    expect(vagaLivre([], emMinutos('10:07'), 45)).toBe(emMinutos('10:15'));
    expect(vagaLivre([b('a', '23:00')], emMinutos('23:00'), 45)).toBeNull();
  });
  it('respiro curto é pausa, vão grande não', () => {
    expect(pausas([b('b', '20:00'), b('a', '19:00'), b('c', '22:00')])).toEqual([{ inicio: emMinutos('19:45'), dura: 15 }]);
    expect(pausas([b('a', '19:00'), b('b', '19:45')])).toEqual([]);
  });
  it('mostra pelo menos cinco horas e não sai do dia', () => {
    expect(janela([b('a', '19:00')])).toEqual({ de: 18 * 60, ate: 23 * 60 });
    expect(janela([b('a', '23:00')])).toEqual({ de: 19 * 60, ate: 1440 });
    expect(janela([b('a', '00:00')])).toEqual({ de: 0, ate: 300 });
    expect(janela([b('a', '08:00'), b('b', '20:00')])).toEqual({ de: 7 * 60, ate: 22 * 60 });
  });
});

describe('montar a semana', () => {
  const materias = [
    { nome: 'A', topicos: ['a1', 'a2', 'a3'] },
    { nome: 'B', topicos: ['b1'] },
    { nome: 'C', topicos: ['c1', 'c2'] },
  ];
  const base = { hora: emMinutos('19:00'), prova: 'p', materias, fora: new Set<string>() };
  const dia = (data: string, falta = 45, desde = 0) => ({ data, falta, desde });

  it('divide o tempo em estudos de até 50 minutos, sem perder minuto', () => {
    expect([15, 45, 60, 90, 120, 150, 240, 78].map(partes)).toEqual([
      [15],
      [45],
      [30, 30],
      [45, 45],
      [45, 45, 30],
      [45, 45, 30, 30],
      [45, 45, 45, 45, 30, 30],
      [45, 33],
    ]);
    for (let m = 5; m <= 600; m++) {
      expect(partes(m).reduce((x, y) => x + y, 0)).toBe(m);
      expect(Math.max(...partes(m))).toBeLessThanOrEqual(50);
    }
  });
  it('prioriza prazo e peso, revisa e alivia a véspera', () => {
    const materias = ['A', 'B'].map((nome) => ({ nome, topicos: Array.from({ length: 40 }, (_, i) => String(i)) }));
    const s = montaSemana({
      ...base,
      materias,
      vistos: new Set(),
      pesos: { A: 4, B: 1 },
      data: '2027-01-08',
      outras: [{ prova: 'q', materias, data: '2027-02-01' }],
      dias: Array.from({ length: 8 }, (_, i) => dia('2027-01-0' + (i + 1), 180)),
    });
    const perto = s.filter((x) => x.topico.startsWith('p|'));
    expect(perto.length).toBeGreaterThan(s.length / 2);
    expect(perto.length).toBeLessThan(s.length);
    expect(perto.filter((x) => x.materia === 'A').length).toBeGreaterThan(perto.length / 2);
    expect(s.filter((x) => x.tipo === 'revisao').length).toBeGreaterThanOrEqual(4);
    expect(s.filter((x) => x.data === '2027-01-07')).toHaveLength(1);
    expect(perto.every((x) => x.data < '2027-01-08')).toBe(true);
  });
  it('troca de matéria, segue a ordem dos tópicos e não repete', () => {
    const s = montaSemana({ ...base, dias: ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'].map((d) => dia(d)) });
    expect(s).toHaveLength(6);
    expect(new Set(s.map((x) => x.topico)).size).toBe(6);
    expect(s[0].materia).not.toBe(s[1].materia);
    expect(s.filter((x) => x.materia === 'A').map((x) => x.titulo)).toEqual(['a1', 'a2', 'a3']);
  });
  it('pula o que já foi visto e dia sem nada pra fazer', () => {
    const s = montaSemana({ ...base, fora: new Set(['p|A|a1', 'p|B|b1']), dias: [dia('2026-12-28', 0), dia('2026-12-29'), dia('2026-12-30')] });
    expect(s.map((x) => x.data)).toEqual(['2026-12-29', '2026-12-30']);
    expect(s.map((x) => x.titulo).sort()).toEqual(['a2', 'c1']);
  });
  it('põe pausa entre os estudos do mesmo dia', () => {
    const s = montaSemana({ ...base, dias: [dia('2026-12-28', 90)] });
    expect(s.map((x) => trecho(x.inicio, x.dura))).toEqual(['19:00 às 19:45', '20:00 às 20:45']);
  });
  it('hoje começa de agora em diante, e hora tarde demais vem pra trás', () => {
    expect(emHora(montaSemana({ ...base, dias: [dia('2026-12-28', 45, emMinutos('20:20'))] })[0].inicio)).toBe('20:30');
    expect(emHora(montaSemana({ ...base, hora: emMinutos('23:30'), dias: [dia('2026-12-28', 90)] })[0].inicio)).toBe('22:15');
    expect(montaSemana({ ...base, dias: [dia('2026-12-28', 45, emMinutos('23:40'))] })).toEqual([]);
  });
  it('sem tópico, não inventa', () => expect(montaSemana({ ...base, materias: [], dias: [dia('2026-12-28')] })).toEqual([]));
});

describe('tom da matéria e duração', () => {
  it('segue o catálogo, e nome digitado cai sempre no mesmo tom', () => {
    expect(tomDaMateria('língua portuguesa ', ['Específicos', 'Língua Portuguesa'])).toBe(1);
    expect(tomDaMateria('', [])).toBeNull();
    expect(tomDaMateria('Violão', [])).toBe(tomDaMateria('violão', ['Outra']));
  });
  it('anda de 5 em 5 até meia hora e depois de 15 em 15', () => {
    expect([10, 25, 30, 45].map((m) => mudaDuracao(m, 1))).toEqual([15, 30, 45, 60]);
    expect([45, 30, 10].map((m) => mudaDuracao(m, -1))).toEqual([30, 25, 10]);
    expect(mudaDuracao(240, 1)).toBe(240);
  });
});
