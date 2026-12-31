import { type Estudo, filaDeAvisos, LIMITE, marcaDoAviso, mudancas, type Quer } from '../avisos';
import { type Lembrete, TODO_DIA, type VezResolvida } from '../lembretes';
import type { Bloco } from '../lista';

const HOJE = '2026-12-27';
const AGORA = new Date(2026, 11, 27, 15, 0).getTime();
const l = (o: Partial<Lembrete> = {}): Lembrete => ({ id: 'a', titulo: 'Remédio', nota: '', data: HOJE, hora: '20:00', repete: null, assunto: '', feito_em: null, ...o });
const b = (o: Partial<Bloco> = {}): Bloco => ({ id: 'b', titulo: 'Crase', data: HOJE, hora: '18:30', feito_em: null, materia: '', topico: null, minutos: 50, tipo: null, passos: [], ...o });
const semEstudo: Estudo = { hora: '19:00', metaDe: () => 0, bateuHoje: false, blocos: [] };
const fila = (lembretes: Lembrete[], quer: Quer | null = 'lembretes', estudo: Partial<Estudo> = {}, resolvidas: VezResolvida[] = []) => filaDeAvisos({ quer, lembretes, resolvidas, estudo: { ...semEstudo, ...estudo }, hoje: HOJE, agora: AGORA });
const quando = (ms: number) => new Date(ms).toString().slice(4, 21);

test('sem a pessoa pedir, nada é marcado', () => {
  expect(fila([l()], null)).toEqual([]);
  expect(fila([l()], 'nada')).toEqual([]);
});

test('só entra o que tem hora, não foi feito e ainda não passou', () => {
  const f = fila([l(), l({ id: 'semhora', hora: null }), l({ id: 'semdata', data: null }), l({ id: 'passou', hora: '14:00' }), l({ id: 'feito', feito_em: HOJE })]);
  expect(f.map((a) => a.alvo)).toEqual(['a']);
  expect(quando(f[0].quando)).toBe('Dec 27 2026 20:00');
});

test('o texto é o que a pessoa escreveu', () => {
  expect(fila([l()])[0]).toMatchObject({ titulo: 'Remédio', corpo: 'É agora, às 20:00.' });
  expect(fila([l({ nota: 'Com água\nDepois de comer' })])[0].corpo).toBe('Com água');
});

test('o que repete já deixa os próximos marcados, menos os resolvidos', () => {
  const f = fila([l({ hora: '08:00', repete: TODO_DIA })], 'lembretes', {}, [{ lembrete: 'a', data: '2026-12-29', feito_em: null }]);
  expect(f.slice(0, 3).map((a) => a.dia)).toEqual(['2026-12-28', '2026-12-30', '2026-12-31']);
  expect(new Set(f.map((a) => a.id)).size).toBe(f.length);
});

test('o anual entra mesmo faltando meses', () => {
  expect(fila([l({ data: '2025-11-10', repete: 'ano' })]).map((a) => a.dia)).toEqual(['2027-11-10']);
});

test('passou do limite, todo lembrete ainda garante o próximo', () => {
  const longe = l({ id: 'longe', data: '2027-08-01' });
  const f = fila([l({ id: '1', repete: TODO_DIA }), l({ id: '2', repete: TODO_DIA }), longe]);
  expect(f).toHaveLength(LIMITE);
  expect(f.some((a) => a.alvo === 'longe')).toBe(true);
  expect(f.map((a) => a.quando)).toEqual([...f.map((a) => a.quando)].sort((x, y) => x - y));
});

describe('hora de estudar', () => {
  const meta = { metaDe: (d: string) => (d === '2026-12-29' ? 0 : 45) };
  test('só com a pessoa pedindo', () => {
    expect(fila([], 'lembretes', meta)).toEqual([]);
    expect(fila([], 'tudo', meta).length).toBe(6);
  });
  test('um por dia, com o primeiro estudo do dia, e folga fica quieta', () => {
    const f = fila([], 'tudo', { ...meta, blocos: [b({ id: '2', hora: '21:00', titulo: 'Regência' }), b()] });
    expect(f[0]).toMatchObject({ titulo: 'Hora de estudar', corpo: 'Crase, 50 min. Bora?' });
    expect(quando(f[0].quando)).toBe('Dec 27 2026 18:30');
    expect(f[1]).toMatchObject({ dia: '2026-12-28', corpo: '45 min hoje. Bora?' });
    expect(f.some((a) => a.dia === '2026-12-29')).toBe(false);
  });
  test('dia batido não avisa mais', () => {
    expect(fila([], 'tudo', { ...meta, bateuHoje: true })[0].dia).toBe('2026-12-28');
  });
});

test('só mexe no que mudou', () => {
  const [a, c] = fila([l(), l({ id: 'c', hora: '21:00' })]);
  const marcados = [a, c].map((x) => ({ id: x.id, marca: marcaDoAviso(x) }));
  expect(mudancas(marcados, [a, c])).toEqual({ tira: [], poe: [] });
  expect(mudancas(marcados, [a])).toEqual({ tira: [c.id], poe: [] });
  const outro = { ...c, titulo: 'Outro' };
  expect(mudancas(marcados, [a, outro])).toEqual({ tira: [c.id], poe: [outro] });
  expect(mudancas([], [a])).toEqual({ tira: [], poe: [a] });
});
