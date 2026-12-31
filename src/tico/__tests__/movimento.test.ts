import { ALTURA } from '../desenho';
import { carimbada, FIM_CARIMBADA, FIM_PULO, FIM_VOO, IMPACTO, NEUTRO, pulo, type Quadro, voo } from '../movimento';

const QUEDA = 150;
const QUADRO = 1000 / 60;
const linha = (f: (ms: number) => Quadro, fim: number) => Array.from({ length: Math.ceil(fim / QUADRO) + 1 }, (_, i) => f(i * QUADRO));

test.each([
  ['carimbada', (ms: number) => carimbada(ms, QUEDA), FIM_CARIMBADA],
  ['pulo', pulo, FIM_PULO],
] as const)('%s começa e termina parado no lugar', (_, f, fim) => {
  expect(f(0)).toEqual(NEUTRO);
  for (const [k, v] of Object.entries(f(fim))) expect(v).toBeCloseTo(NEUTRO[k as keyof Quadro], 5);
});

test('encosta no papel na hora marcada, nem antes nem depois', () => {
  expect(carimbada(IMPACTO, QUEDA).y).toBe(QUEDA);
  expect(carimbada(IMPACTO - QUADRO, QUEDA).y).toBeLessThan(QUEDA - 20);
  expect(Math.max(...linha((ms) => carimbada(ms, QUEDA), FIM_CARIMBADA).map((q) => q.y))).toBe(QUEDA);
});

test('a queda ganha velocidade até bater, em pelo menos 8 quadros', () => {
  const passos = [];
  for (let ms = IMPACTO; ms - QUADRO > 500; ms -= QUADRO) passos.unshift(carimbada(ms, QUEDA).y - carimbada(ms - QUADRO, QUEDA).y);
  expect(passos.length).toBeGreaterThanOrEqual(8);
  for (let i = 1; i < passos.length; i++) expect(passos[i]).toBeGreaterThan(passos[i - 1]);
});

test('fora da batida nada dá tranco: a velocidade muda aos poucos', () => {
  const q = linha((ms) => carimbada(ms, QUEDA), FIM_CARIMBADA);
  for (let i = 2; i < q.length; i++) {
    const ms = i * QUADRO;
    if (ms > IMPACTO - 5 && ms < IMPACTO + 40) continue;
    const muda = q[i].y - 2 * q[i - 1].y + q[i - 2].y;
    expect(Math.abs(muda)).toBeLessThan(ALTURA * 0.035);
  }
});

test('o cabo atrasa em relação ao corpo na batida', () => {
  const pico = (k: 'amassa' | 'cabo') => {
    const q = linha((ms) => carimbada(ms, QUEDA), FIM_CARIMBADA);
    return q.reduce((m, x, i) => (x[k] > q[m][k] ? i : m), 0) * QUADRO;
  };
  expect(pico('cabo')).toBeGreaterThan(pico('amassa'));
});

test('a sombra só troca de lugar quando está apagada', () => {
  const q = linha((ms) => carimbada(ms, QUEDA), FIM_CARIMBADA);
  for (let i = 1; i < q.length; i++) if (q[i].chaoY !== q[i - 1].chaoY) expect(Math.max(q[i].chao, q[i - 1].chao)).toBeLessThan(0.05);
});

test('o voo sai de um lugar e chega no outro', () => {
  expect(voo(0)).toMatchObject({ k: 0, alto: 0, inclina: 0, amassa: 0 });
  expect(voo(FIM_VOO)).toMatchObject({ k: 1, alto: 0 });
  expect(voo(FIM_VOO).amassa).toBeCloseTo(0);
});
