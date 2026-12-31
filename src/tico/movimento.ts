// O movimento do Tico em funções puras: entra o tempo em ms, sai a pose.
// Cada parte tem a própria trilha. O cabo sempre chega um pouco depois do corpo: é isso que tira a cara de robô.
// Trocar de direção é sempre com velocidade zero, menos na batida, que é um choque de verdade.

import { ALTURA } from './desenho';

type Jeito = 'suave' | 'freia' | 'acelera';
/** ms, valor e o jeito de chegar nele. */
type Marca = readonly [number, number, Jeito?];

export function trilha(ms: number, marcas: readonly Marca[]): number {
  'worklet';
  if (ms <= marcas[0][0]) return marcas[0][1];
  for (let i = 1; i < marcas.length; i++) {
    const [fim, para, jeito] = marcas[i];
    if (ms >= fim) continue;
    const [inicio, de] = marcas[i - 1];
    const t = (ms - inicio) / (fim - inicio);
    const k = jeito === 'acelera' ? t * t : jeito === 'freia' ? 1 - (1 - t) * (1 - t) : 0.5 - 0.5 * Math.cos(Math.PI * t);
    return de + (para - de) * k;
  }
  return marcas[marcas.length - 1][1];
}

export type Quadro = {
  /** Unidades do desenho, pra baixo é positivo. */
  y: number;
  giro: number;
  /** Positivo amassa, negativo estica. O volume se mantém. */
  amassa: number;
  cabo: number;
  caboGiro: number;
  /** De 0 a 1: o quanto ele está perto do chão. */
  chao: number;
  /** Onde a sombra cai. */
  chaoY: number;
};

export const NEUTRO: Quadro = { y: 0, giro: 0, amassa: 0, cabo: 0, caboGiro: 0, chao: 1, chaoY: 0 };

/** Quando a borracha encosta no papel. */
export const IMPACTO = 660;
export const FIM_CARIMBADA = 1580;
const SOLTA = 860;
/** Quando já dá pra trocar de cara. O resto da volta se mistura com a próxima pose. */
export const LIVRE = 1300;
const ALTO = -0.36 * ALTURA;

/** Toma fôlego, sobe, cai com peso, segura a tinta, descola por um lado e volta. `queda` é a distância até o papel. */
export function carimbada(ms: number, queda: number): Quadro {
  'worklet';
  return {
    y: trilha(ms, [[130, 0], [450, ALTO, 'suave'], [500, ALTO], [IMPACTO, queda, 'acelera'], [SOLTA, queda], [1230, -9, 'suave'], [1420, 0, 'suave']]),
    giro: trilha(ms, [[130, 0], [450, -7, 'suave'], [IMPACTO, 0, 'suave'], [SOLTA, 0], [1020, 5, 'suave'], [1330, -1.5, 'suave'], [1500, 0, 'suave']]),
    amassa: trilha(ms, [
      [0, 0],
      [150, 0.07, 'suave'],
      [320, -0.05, 'suave'],
      [480, 0, 'suave'],
      [IMPACTO - 10, -0.07, 'suave'],
      [IMPACTO + 60, 0.14, 'freia'],
      [SOLTA, 0.1, 'suave'],
      [1010, -0.05, 'suave'],
      [1240, 0, 'suave'],
      [1400, 0],
      [1470, 0.035, 'suave'],
      [FIM_CARIMBADA, 0, 'suave'],
    ]),
    cabo: trilha(ms, [
      [0, 0],
      [190, 7, 'suave'],
      [390, -8, 'suave'],
      [540, -4, 'suave'],
      [IMPACTO + 10, -10, 'suave'],
      [IMPACTO + 100, 21, 'freia'],
      [SOLTA + 40, 15, 'suave'],
      [1090, -9, 'suave'],
      [1300, 2, 'suave'],
      [1510, 3, 'suave'],
      [FIM_CARIMBADA, 0, 'suave'],
    ]),
    caboGiro: trilha(ms, [[150, 0], [260, 3, 'suave'], [520, -8, 'suave'], [IMPACTO + 60, 3, 'suave'], [SOLTA, 0, 'suave'], [990, -7, 'suave'], [1210, 6, 'suave'], [1420, -2, 'suave'], [FIM_CARIMBADA, 0, 'suave']]),
    chao: trilha(ms, [[130, 1], [380, 0, 'suave'], [500, 0], [IMPACTO, 1, 'acelera'], [SOLTA + 40, 1], [1010, 0, 'suave'], [1120, 0], [LIVRE, 1, 'suave']]),
    chaoY: ms > 440 && ms < 1060 ? queda : 0,
  };
}

export const FIM_PULO = 800;

/** Um pulinho de alegria, com subida e queda de verdade. */
export function pulo(ms: number): Quadro {
  'worklet';
  return {
    y: trilha(ms, [[110, 0], [290, -0.13 * ALTURA, 'freia'], [470, 0, 'acelera']]),
    giro: 0,
    amassa: trilha(ms, [[0, 0], [120, 0.075, 'suave'], [210, -0.05, 'suave'], [330, 0, 'suave'], [460, -0.04, 'suave'], [540, 0.075, 'freia'], [670, -0.015, 'suave'], [FIM_PULO, 0, 'suave']]),
    cabo: trilha(ms, [[0, 0], [150, 7, 'suave'], [280, -9, 'suave'], [400, -4, 'suave'], [490, -8, 'suave'], [590, 9, 'freia'], [720, -2, 'suave'], [FIM_PULO, 0, 'suave']]),
    caboGiro: 0,
    chao: trilha(ms, [[110, 1], [290, 0.35, 'freia'], [470, 1, 'acelera']]),
    chaoY: 0,
  };
}

export const FIM_VOO = 760;
const SAI = 90;
const POUSA = 470;

/** De um lugar pro outro da tela: `k` é quanto do caminho já foi e `alto` a altura do arco, os dois de 0 a 1. */
export function voo(ms: number) {
  'worklet';
  const t = Math.max(0, Math.min(1, (ms - SAI) / (POUSA - SAI)));
  return {
    k: t * t * (3 - 2 * t),
    alto: 4 * t * (1 - t),
    /** Inclina pro lado que vai, de -1 a 1. */
    inclina: trilha(ms, [[0, 0], [SAI, -0.3, 'suave'], [260, 1, 'suave'], [POUSA, 0, 'suave']]),
    /** O cabo fica pra trás e depois passa um pouco. */
    arrasta: trilha(ms, [[SAI, 0], [250, -1, 'suave'], [POUSA + 40, 0.7, 'suave'], [630, -0.2, 'suave'], [FIM_VOO, 0, 'suave']]),
    amassa: trilha(ms, [[0, 0], [SAI, 0.06, 'suave'], [190, -0.05, 'suave'], [POUSA - 40, -0.02, 'suave'], [POUSA + 60, 0.08, 'freia'], [650, -0.015, 'suave'], [FIM_VOO, 0, 'suave']]),
  };
}
