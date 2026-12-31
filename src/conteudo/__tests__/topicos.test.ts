import { CAIU } from '../caiu';
import { PROVAS } from '../provas';
import { TOPICOS, topicosDe } from '../topicos';

it('prova com as matérias lidas no edital tem tópicos em todo cargo', () => {
  const lidas = new Set(TOPICOS.map((t) => t.prova));
  expect([...lidas].sort()).toHaveLength(14);
  expect(topicosDe('sorocaba-2026', 'Arquiteto')).toEqual(topicosDe('sorocaba-2026', ''));
  expect(topicosDe('trt8-2026', '')).toBeNull();
  expect(topicosDe('cetesb-2026', 'Cargo que não existe')).toBeNull();
  for (const p of PROVAS.filter((x) => lidas.has(x.id))) for (const c of p.cargos) expect(topicosDe(p.id, c.nome)?.materias.length ?? `${p.id} ${c.nome}`).toEqual(expect.any(Number));
  expect(topicosDe('enem', '')?.materias.length).toBeGreaterThan(5);
});

it('os 18 cargos superiores da CETESB têm assuntos próprios e os seis afetados receberam a retificação',()=>{
  const cargos=PROVAS.find(p=>p.id==='cetesb-2026')!.cargos.filter(c=>c.quadro==='superior'&&!c.nome.startsWith('Outro'));
  expect(cargos).toHaveLength(18);
  const listas=cargos.map(c=>topicosDe('cetesb-2026',c.nome)!.materias.find(m=>m.nome==='Específicos')!.topicos);
  expect(listas.filter(l=>l.some(t=>t.includes('17076/2024')))).toHaveLength(6);
});

it('prova digitada pela pessoa não tem tópico inventado', () => expect(topicosDe('outro', '')).toBeNull());

it('nenhum tópico repete na mesma matéria', () => {
  for (const t of TOPICOS) for (const c of t.cargos) for (const m of c.materias) expect(new Set(m.topicos).size).toBe(m.topicos.length);
});

it('o que mais caiu tem base, fonte e soma até 100', () => {
  for (const c of CAIU) {
    expect(c.base.length).toBeGreaterThan(20);
    expect(c.fonte.tipo).toBe('levantamento');
    expect(c.assuntos.reduce((s, a) => s + a.parte, 0)).toBeLessThanOrEqual(100);
    expect([...c.assuntos].sort((a, b) => b.parte - a.parte)).toEqual(c.assuntos);
  }
});

it('todo tópico citado no levantamento existe em algum cargo da prova', () => {
  for (const c of CAIU) {
    const daProva = new Set(TOPICOS.filter((t) => t.prova === c.prova).flatMap((t) => t.cargos.flatMap((x) => x.materias.flatMap((m) => m.topicos))));
    for (const a of c.assuntos) for (const t of a.topicos) expect([...daProva]).toContain(t);
  }
});

it('nenhum texto do catálogo tem travessão', () => {
  expect(JSON.stringify([PROVAS, TOPICOS, CAIU])).not.toMatch(/[—–]/);
});
