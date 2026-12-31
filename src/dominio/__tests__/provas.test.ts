import { CAIU } from '@/conteudo/caiu';
import { PROVAS, quadroDe } from '@/conteudo/provas';
import { topicosDe } from '@/conteudo/topicos';

import { INICIAL, RespostasEsquema, SEM_PROVA } from '../abertura';
import { avisoDeData, chaveDaProva, contagem, doEdital, listaDaProva, mesmaProva, poeNaFrente, porcento, porOndeIr, proximoMarco, type Prova, quantoVale, type TopicoMexido, vistosDe } from '../provas';

const HOJE = '2026-12-27';
const prova = (x: Partial<Prova>): Prova => ({ ...SEM_PROVA, ...x });
const mexido = (x: Partial<TopicoMexido> & { materia: string; titulo: string }): TopicoMexido => ({ prova: 'p', id: `p|${x.materia}|${x.titulo}`, meu: false, visto: null, escondido: false, ...x });
const CATALOGO = [
  { nome: 'Português', topicos: ['Crase', 'Regência'], questoes: 12 },
  { nome: 'Lógica', topicos: ['Sequências'], questoes: 6 },
];

test('quem usava a versão antiga abre com a prova que tinha', () => {
  const { outras: _, ...antiga } = { ...INICIAL, prova: { modelo: 'cetesb-2026', nome: 'CETESB 2026', cargo: 'X', data: '2027-03-07' } };
  expect(RespostasEsquema.parse(antiga)).toMatchObject({ outras: [], prova: { cargo: 'X', id: '', viu: '' } });
});

test('visto é o que marcou ou estudou, e desmarcar à mão ganha do estudo antigo', () => {
  const blocos = [
    { topico: 'p|Português|Crase', feito_em: HOJE },
    { topico: 'p|Português|Regência', feito_em: null },
  ];
  expect(vistosDe(blocos, [])).toEqual(['p|Português|Crase']);
  expect(vistosDe(blocos, [mexido({ materia: 'Português', titulo: 'Crase', visto: false }), mexido({ materia: 'Lógica', titulo: 'Sequências', visto: true })])).toEqual(['p|Lógica|Sequências']);
});

test('o que a pessoa pôs, tirou e marcou fica por cima do catálogo, mesmo quando ele muda', () => {
  const mexidos = [
    mexido({ materia: 'Português', titulo: 'Crase', escondido: true }),
    mexido({ materia: 'Português', titulo: 'Provas antigas', meu: true }),
    mexido({ materia: 'Inglês', titulo: 'Leitura', meu: true }),
    mexido({ materia: 'Lógica', titulo: 'Meu e tirado', meu: true, escondido: true }),
    mexido({ materia: 'Português', titulo: 'De outra prova', meu: true, prova: 'q' }),
  ];
  const lista = listaDaProva('p', CATALOGO, mexidos, new Set(['p|Lógica|Sequências']));
  expect(lista.map((m) => [m.nome, m.topicos.map((t) => t.titulo), m.escondidos.length])).toEqual([
    ['Português', ['Regência', 'Provas antigas'], 1],
    ['Lógica', ['Sequências'], 0],
    ['Inglês', ['Leitura'], 0],
  ]);
  expect(lista[1].topicos[0].visto).toBe(true);
  // O catálogo passou a ter o que era dela: aparece uma vez só.
  const novo = listaDaProva('p', [{ nome: 'Português', topicos: ['Regência', 'Provas antigas'] }], mexidos, new Set());
  expect(novo[0].topicos.map((t) => t.titulo)).toEqual(['Regência', 'Provas antigas']);
});

test('quanto vale sai das questões e dos pesos do edital', () => {
  const vale = (id: string, cargo: string) => Object.fromEntries(quantoVale(quadroDe(id, cargo)!.objetiva, topicosDe(id, cargo)!.materias).map((f) => [f.nome, porcento(f.fatia)]));
  expect(vale('cetesb-2026', 'Analista de TI, Sistemas')).toEqual({ Específicos: '66,7%', 'Língua Portuguesa': '13,3%', 'Raciocínio Lógico': '6,7%', Informática: '6,7%', 'Administração Pública': '6,7%' });
  expect(vale('cetesb-2026', 'Técnico Administrativo')).toEqual({ Específicos: '66,7%', 'Língua Portuguesa': '11,1%', 'Matemática e Raciocínio Lógico': '11,1%', Informática: '5,6%', 'Administração Pública': '5,6%' });
  // O edital da SP Águas não diz quantas questões são de cada matéria geral.
  expect(vale('sp-aguas-2026', 'Analista, Direito')).toEqual({ Específicos: '71,4%', 'Conhecimentos gerais': '28,6%' });
  for (const p of PROVAS) for (const c of p.cargos) if (quadroDe(p.id, c.nome)!.objetiva.length) expect(quantoVale(quadroDe(p.id, c.nome)!.objetiva, topicosDe(p.id, c.nome)!.materias).reduce((s, f) => s + f.fatia, 0)).toBeCloseTo(100);
});

test('a sugestão vai pra onde o que falta vale mais, e sem peso vai pra mais parada', () => {
  const fatias = [
    { nome: 'Português', materias: ['Português'], questoes: 12, fatia: 60 },
    { nome: 'Lógica', materias: ['Lógica'], questoes: 6, fatia: 40 },
  ];
  const lista = (...vistos: string[]) => listaDaProva('p', CATALOGO, [], new Set(vistos));
  expect(porOndeIr(lista(), fatias)).toEqual({ materia: 'Português', fatia: 60 });
  expect(porOndeIr(lista('p|Português|Crase'), fatias)).toEqual({ materia: 'Lógica', fatia: 40 });
  expect(porOndeIr(lista('p|Português|Crase'), [])).toEqual({ materia: 'Lógica', fatia: null });
  expect(porOndeIr(lista('p|Português|Crase', 'p|Português|Regência', 'p|Lógica|Sequências'), fatias)).toBeNull();
});

test('o aviso de data aparece até a pessoa ver, e separa mudança da banca de data diferente', () => {
  const cat = { data: '2027-03-07', data_antiga: '2027-02-21' };
  expect(avisoDeData(prova({ data: '2027-03-07' }), cat, HOJE)).toEqual({ tipo: 'mudou', antes: '2027-02-21', agora: '2027-03-07' });
  expect(avisoDeData(prova({ data: '2027-02-21' }), cat, HOJE)).toEqual({ tipo: 'difere', antes: '2027-02-21', agora: '2027-03-07' });
  expect(avisoDeData(prova({ data: '2027-02-21', viu: '2027-03-07' }), cat, HOJE)).toBeNull();
  // Mudou outra vez: avisa de novo.
  expect(avisoDeData(prova({ data: '2027-03-07', viu: '2027-02-21' }), cat, HOJE)?.tipo).toBe('mudou');
  expect(avisoDeData(prova({ data: '2027-03-07' }), cat, '2027-03-08')).toBeNull();
  expect(avisoDeData(prova({ data: '2027-11-07' }), { data: null }, HOJE)).toBeNull();
  expect(avisoDeData(prova({ data: '2027-11-07' }), undefined, HOJE)).toBeNull();
});

test('a contagem fala como gente', () => {
  expect(['2027-01-31', '2026-12-28', '2026-12-27', '2026-12-01', ''].map((data) => contagem(prova({ data }), HOJE))).toEqual(['Faltam *35 dias*', 'É *amanhã*', 'É *hoje*', 'Essa já *foi*', 'Sem *data* ainda']);
});

test('trocar a prova da frente não perde nenhuma', () => {
  const [a, b, c] = ['a', 'b', 'c'].map((modelo) => prova({ modelo }));
  expect(poeNaFrente({ prova: a, outras: [b, c] }, 1)).toEqual({ prova: c, outras: [a, b] });
  expect(poeNaFrente({ prova: SEM_PROVA, outras: [b] }, 0)).toEqual({ prova: b, outras: [] });
  expect(chaveDaProva(prova({ modelo: 'outro', id: 'x1' }))).toBe('outro-x1');
  expect(mesmaProva(prova({ modelo: 'a', cargo: 'X' }), prova({ modelo: 'a', cargo: 'Y' }))).toBe(false);
});

test('o levantamento da SP Águas só fala do que está em algum edital dela', () => {
  const [adm] = doEdital(CAIU.filter((c) => c.prova === 'sp-aguas-2026'), topicosDe('sp-aguas-2026', 'Especialista, Monitoramento Hidrológico')!.materias);
  expect(adm.assuntos.map((a) => a.nome)).toEqual(['Organização administrativa', 'Princípios da Administração Pública']);
  expect(adm.fora).toBe(5);
});

test('cada nível da CETESB vê o levantamento da lógica que é dele', () => {
  const nomes = (cargo: string) => doEdital(CAIU.filter((c) => c.prova === 'cetesb-2026'), topicosDe('cetesb-2026', cargo)!.materias).map((c) => c.materia);
  expect(nomes('Analista de TI, Sistemas')).toEqual(['Língua Portuguesa', 'Raciocínio Lógico', 'Informática']);
  expect(nomes('Técnico Administrativo')).toEqual(['Língua Portuguesa', 'Matemática e Raciocínio Lógico', 'Informática']);
  expect(doEdital(CAIU.filter((c) => c.prova === 'enem'), topicosDe('enem', '')!.materias).flatMap((c) => c.assuntos.filter((a) => !a.topicos.length))).toEqual([]);
});

test('a próxima data é a primeira que ainda não passou', () => {
  const { calendario } = quadroDe('cetesb-2026', 'Técnico Administrativo')!;
  expect(proximoMarco(calendario, HOJE)?.nome).toBe('Fim das inscrições');
  expect(proximoMarco(calendario, '2027-01-12')?.data).toBe('2027-01-12');
  expect(proximoMarco(calendario, '2027-12-01')).toBeNull();
});
