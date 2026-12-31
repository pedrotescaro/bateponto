import { caminho, ESTADOS, POSES } from '../desenho';

const COMANDOS = /^M[-\d. ]+(C[-\d. ]+){4}Z$/;

describe('desenho do Poc', () => {
  test.each(ESTADOS)('%s: olhos e boca têm a mesma estrutura, pra um virar o outro', (e) => {
    for (const f of [POSES[e].olhoE, POSES[e].olhoD, POSES[e].boca]) {
      expect(f).toHaveLength(26);
      expect(f.every(Number.isFinite)).toBe(true);
      expect(caminho(f)).toMatch(COMANDOS);
    }
  });

  test.each(ESTADOS)('%s: a boca não encosta nos olhos', (e) => {
    const { boca, olhoE, olhoD } = POSES[e];
    const caixa = (f: number[]) => {
      const p = curva(f);
      return { x0: Math.min(...p.map((q) => q[0])), x1: Math.max(...p.map((q) => q[0])), y0: Math.min(...p.map((q) => q[1])), y1: Math.max(...p.map((q) => q[1])) };
    };
    const b = caixa(boca);
    for (const o of [caixa(olhoE), caixa(olhoD)]) {
      const separados = b.x1 < o.x0 || b.x0 > o.x1 || b.y0 > o.y1;
      expect(separados).toBe(true);
    }
  });

  test.each(ESTADOS)('%s: olhos começam pela esquerda e vão por cima, pra não se embolar na passagem', (e) => {
    for (const f of [POSES[e].olhoE, POSES[e].olhoD]) {
      expect(f[6] - f[0]).toBeGreaterThan(20);
      // a borda de baixo volta por baixo da de cima
      const p = curva(f);
      const meio = (a: number, b: number) => p.slice(a, b).reduce((s, q) => s + q[1], 0) / (b - a);
      expect(meio(0, 21)).toBeLessThan(meio(42, 63));
    }
  });

  test('piscar fecha o olho sem tirar do lugar', () => {
    const f = POSES.parado.olhoE;
    const numeros = caminho(f, POSES.parado.centroOlhos, 0.08).match(/-?[\d.]+/g)!.map(Number);
    const ys = numeros.filter((_, i) => i % 2 === 1);
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(8);
    expect((Math.max(...ys) + Math.min(...ys)) / 2).toBeCloseTo(POSES.parado.centroOlhos, 0);
    expect(caminho(f, POSES.parado.centroOlhos, 1)).toBe(caminho(f));
  });
});

/** Pontos de verdade sobre as curvas. Os pontos de controle passam da forma. */
function curva(f: number[]): [number, number][] {
  const p: [number, number][] = [];
  for (let s = 0; s < 4; s++) {
    const c = f.slice(s * 6, s * 6 + 8);
    for (let t = 0; t <= 1; t += 0.05) {
      const u = 1 - t;
      const v = (i: number) => u ** 3 * c[i] + 3 * u * u * t * c[i + 2] + 3 * u * t * t * c[i + 4] + t ** 3 * c[i + 6];
      p.push([v(0), v(1)]);
    }
  }
  return p;
}
