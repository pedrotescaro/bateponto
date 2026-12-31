// Fonte única do desenho do Tico. O app e os SVGs da skill saem daqui.
// Todo olho e toda boca tem os mesmos comandos (M C C C C Z), pra um virar o outro interpolando números.
// A ordem também é a mesma: borda de cima da esquerda pra direita, lado direito, borda de baixo, lado esquerdo.
// Forma que começa em outro canto se embola no meio da passagem.

export const CAIXA = { x: -30, y: -14, largura: 300, altura: 272 } as const;
export const APOIO = { x: 120, y: 244 } as const;
export const APOIO_CABO = { x: 120, y: 82 } as const;
/** Altura do Tico em unidades do desenho, sem folga. */
export const ALTURA = 234;

export const CORES = {
  corpo: '#FFE08C',
  sombra: '#F6BE58',
  haste: '#DD9738',
  luz: '#FFF8DF',
  borracha: '#B93A60',
  borrachaSombra: '#8F2748',
  traco: '#43142A',
  lingua: '#F08AA3',
  bochecha: '#F08C92',
  gota: '#8FC7FF',
} as const;

export const CORPO = {
  borracha: 'M30 200H210V229Q210 244 195 244H45Q30 244 30 229Z',
  borrachaSombra: 'M30 200H210V217Q120 223 30 217Z',
  haste: 'M98 66H142C142 80 147 87 160 92V120H80V92C93 87 98 80 98 66Z',
  bloco:
    'M150 86C190 86 218 98 220 134C222 160 223 178 223 190C223 203 216 208 206 208L34 208C24 208 17 203 17 190C17 178 18 160 20 134C22 98 50 86 90 86Z',
  blocoSombra:
    'M196.9 95.8C210.5 101.7 218.7 114.1 220 134C222 160 223 178 223 190C223 203 216 208 206 208L34 208C28.5 208 23.9 206.5 20.9 203.1C52 200 92 200 126 194C184 184 200 146 196.9 95.8Z',
  blocoLuz: 'M34 122C35 110 41 104 52 101',
  sombraDoCabo: 'M80 86H160C156 95 140 98 120 98C100 98 84 95 80 86Z',
  cabo: 'M120 10C152 10 173 23 173 44C173 62 158 70 143 79C136 83 104 83 97 79C82 70 67 62 67 44C67 23 88 10 120 10Z',
  caboSombra:
    'M157.4 18.1C167.3 23.7 173 32.7 173 44C173 62 158 70 143 79C136 83 104 83 97 79C90.7 75.2 84.4 71.6 79.1 67.3C112 74 164 66 157.4 18.1Z',
  caboLuz: 'M83 40C85 30 95 23 107 21',
} as const;

type Forma = readonly number[];

const OLHOS = {
  aberto: [-17, -10, -17, -39, 17, -39, 17, -10, 18, -3, 18, 3, 17, 10, 17, 38, -17, 38, -17, 10, -18, 3, -18, -3, -17, -10],
  arco: [-23, 12, -21, -32, 21, -32, 23, 12, 23, 20, 11, 20, 10, 12, 9, -9, -9, -9, -10, 12, -11, 20, -23, 20, -23, 12],
  fechado: [-11, -3, -9, 8, 9, 8, 11, -3, 12, -11, 24, -11, 23, -3, 20, 27, -20, 27, -23, -3, -24, -11, -12, -11, -11, -3],
  firme: [-13, -11, -6, -14, 6, -13, 14, -9, 20, -7, 18, 2, 17, 8, 16, 38, -16, 38, -17, 8, -18, -1, -20, -9, -13, -11],
  aflito: [-17, 4, -17, -14, 0, -30, 10, -27, 19, -24, 18, -4, 17, 10, 16, 38, -16, 38, -17, 10, -17, 8, -17, 6, -17, 4],
  meio: [-14, -7, -6, -8, 6, -8, 14, -7, 20, -6, 18, 3, 17, 10, 16, 38, -16, 38, -17, 10, -18, 3, -20, -6, -14, -7],
  aperto: [-20, -11, -44, -31, 0, -18, 17, -6, 23, -2, 23, 2, 17, 6, 0, 18, -44, 31, -20, 11, 5, 2, 5, -2, -20, -11],
  check: [-15, -5, -7, 13, -6, 12, 15, -22, 19, -28, 30, -21, 25, -14, -6, 34, -8, 32, -24, 2, -28, -5, -19, -12, -15, -5],
} as const satisfies Record<string, Forma>;

const BOCAS = {
  sorriso: [-13, -5, -9, 7, 9, 7, 13, -5, 14, -10, 22, -8, 21, -2, 17, 19, -17, 19, -21, -2, -22, -8, -14, -10, -13, -5],
  aberta: [-22, -9, -12, -5, 12, -5, 22, -9, 28, -11, 30, -6, 28, 1, 21, 35, -21, 35, -28, 1, -30, -6, -28, -11, -22, -9],
  o: [-8, 0, -8, -13, 8, -13, 8, 0, 8, 0, 8, 0, 8, 0, 8, 13, -8, 13, -8, 0, -8, 0, -8, 0, -8, 0],
  torta: [-11, -1, -4, -7, 4, -1, 11, -7, 16, -10, 20, -4, 15, 0, 6, 8, -4, 2, -9, 7, -14, 10, -18, 4, -11, -1],
  aflita: [-17, 6, -13, -13, 13, -13, 17, 6, 17, 12, 9, 12, 8, 6, 5, -3, -5, -3, -8, 6, -9, 12, -17, 12, -17, 6],
  soninho: [-6, 0, -6, -9, 6, -9, 6, 0, 6, 0, 6, 0, 6, 0, 6, 9, -6, 9, -6, 0, -6, 0, -6, 0, -6, 0],
} as const satisfies Record<string, Forma>;

/** cx, cy, rx, ry do brilho de cada olho. Olho fechado não brilha. */
const BRILHOS: Partial<Record<keyof typeof OLHOS, readonly [number, number, number, number]>> = {
  aberto: [5.5, -17, 6, 8.2],
  aflito: [5, -4, 7, 8.5],
  firme: [5, 3, 4.6, 5.6],
  meio: [5, 2, 4.6, 5.4],
};

export type Extra = 'som' | 'pontos' | 'festa' | 'impacto' | 'gota' | 'zz';
/** `rumo` é pra onde o traço anda quando aparece. */
export type Traco = { d: string; cor: string; espessura?: number; rumo: readonly [number, number] };
export const EXTRAS: Record<Extra, readonly Traco[]> = {
  som: [
    { d: 'M18 74Q6 92 12 112', cor: CORES.borracha, espessura: 7, rumo: [-1, 0] },
    { d: 'M2 62Q-14 90 -6 120', cor: CORES.borracha, espessura: 7, rumo: [-1, 0] },
  ],
  pontos: [
    { d: 'M190.5 58a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0Z', cor: CORES.borracha, rumo: [0.6, -0.8] },
    { d: 'M206.5 40a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0Z', cor: CORES.borracha, rumo: [0.6, -0.8] },
    { d: 'M228 18a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z', cor: CORES.borracha, rumo: [0.6, -0.8] },
  ],
  festa: [
    { d: 'M44 42L30 28', cor: CORES.borracha, espessura: 7, rumo: [-0.7, -0.7] },
    { d: 'M28 66L10 62', cor: CORES.borracha, espessura: 7, rumo: [-1, -0.2] },
    { d: 'M196 42L210 28', cor: CORES.borracha, espessura: 7, rumo: [0.7, -0.7] },
    { d: 'M212 66L230 62', cor: CORES.borracha, espessura: 7, rumo: [1, -0.2] },
  ],
  impacto: [
    { d: 'M4 226L-10 221', cor: CORES.borracha, espessura: 7, rumo: [-1, -0.35] },
    { d: 'M10 206L0 194', cor: CORES.borracha, espessura: 7, rumo: [-0.65, -0.78] },
    { d: 'M236 226L250 221', cor: CORES.borracha, espessura: 7, rumo: [1, -0.35] },
    { d: 'M230 206L240 194', cor: CORES.borracha, espessura: 7, rumo: [0.65, -0.78] },
  ],
  gota: [
    { d: 'M214 62C222 74 227 80 227 88A13 13 0 0 1 201 88C201 80 206 74 214 62Z', cor: CORES.gota, rumo: [0, 1] },
    { d: 'M208 88A6 6 0 0 0 213 94', cor: '#FFFFFF', espessura: 3.5, rumo: [0, 1] },
  ],
  zz: [
    { d: 'M186 50H202L186 68H202', cor: 'texto', espessura: 6, rumo: [0.4, -0.9] },
    { d: 'M212 12H234L212 36H234', cor: 'texto', espessura: 8, rumo: [0.4, -0.9] },
  ],
};

/** Sombra de contato: fina e mais estreita que a borracha, então só aparece um fio embaixo dela. */
export const CHAO = { cy: 243.5, rx: 84, ry: 5.5, opacidade: 0.2 } as const;

export const ESTADOS = [
  'parado',
  'ouvindo',
  'pensando',
  'foco',
  'feliz',
  'carimbando',
  'piscadela',
  'preocupado',
  'dormindo',
] as const;
export type Estado = (typeof ESTADOS)[number];

type Receita = {
  olhos: readonly [keyof typeof OLHOS, keyof typeof OLHOS];
  boca: keyof typeof BOCAS;
  /** Pra onde olha, de -1 a 1. */
  olhar: readonly [number, number];
  olhosY?: number;
  bocaY?: number;
  bocaEsc?: number;
  abre?: number;
  /** y, giro, escala x, escala y */
  tudo?: readonly [number, number, number, number];
  cabo?: readonly [number, number, number, number];
  extra?: Extra;
};

const RECEITAS: Record<Estado, Receita> = {
  parado: { olhos: ['aberto', 'aberto'], boca: 'sorriso', olhar: [0.1, 0] },
  ouvindo: {
    olhos: ['aberto', 'aberto'],
    boca: 'o',
    olhar: [-0.7, -0.35],
    abre: 1.06,
    tudo: [0, -7, 1, 1],
    cabo: [-4, -10, 1, 1],
    extra: 'som',
  },
  pensando: {
    olhos: ['aberto', 'meio'],
    boca: 'torta',
    olhar: [0.75, -0.7],
    tudo: [0, 3, 1, 1],
    cabo: [-6, 9, 1, 1],
    extra: 'pontos',
  },
  foco: {
    olhos: ['firme', 'firme'],
    boca: 'sorriso',
    bocaEsc: 0.62,
    bocaY: 3,
    olhar: [0, 0.2],
    tudo: [0, 0, 1.02, 0.98],
    cabo: [5, 0, 1, 1],
  },
  feliz: {
    olhos: ['arco', 'arco'],
    boca: 'aberta',
    bocaEsc: 0.84,
    olhosY: -5,
    bocaY: 5,
    olhar: [0, -0.2],
    tudo: [-18, 0, 0.96, 1.05],
    cabo: [-9, 0, 1, 1],
    extra: 'festa',
  },
  carimbando: {
    olhos: ['aperto', 'aperto'],
    boca: 'aberta',
    bocaEsc: 0.92,
    olhosY: -3,
    bocaY: 4,
    olhar: [0, 0.2],
    tudo: [0, 0, 1.1, 0.86],
    cabo: [20, 0, 1.08, 0.86],
    extra: 'impacto',
  },
  piscadela: {
    olhos: ['aberto', 'check'],
    boca: 'aberta',
    bocaEsc: 0.7,
    bocaY: 7,
    olhosY: -3,
    olhar: [0, -0.1],
    tudo: [0, 4, 1, 1],
    cabo: [-4, 8, 1, 1],
  },
  preocupado: {
    olhos: ['aflito', 'aflito'],
    boca: 'aflita',
    olhar: [0, 0.15],
    tudo: [0, 0, 0.98, 0.97],
    cabo: [3, -13, 1, 1],
    extra: 'gota',
  },
  dormindo: {
    olhos: ['fechado', 'fechado'],
    boca: 'soninho',
    olhar: [-0.2, 0.45],
    tudo: [0, -2, 1.05, 0.94],
    cabo: [6, -15, 1, 1],
    extra: 'zz',
  },
};

export const ANDA = { x: 13, y: 9 } as const;
const OLHO_X = 41;
const OLHO_Y = 143;
const ESPELHAR: ReadonlySet<string> = new Set(['firme', 'aflito', 'aperto']);

const posiciona = (f: Forma, x: number, y: number, ex: number, ey: number) =>
  f.map((v, i) => (i % 2 === 0 ? x + v * ex : y + v * ey));

/** Espelha na horizontal e reordena, pra forma continuar começando pela esquerda e indo por cima. */
const espelha = (f: Forma): Forma => [3, 2, 1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3].flatMap((i) => [-f[i * 2], f[i * 2 + 1]]);

export type Pose = {
  tudo: number[];
  cabo: number[];
  rosto: number[];
  olhoE: number[];
  olhoD: number[];
  /** cx, cy, rx, ry, opacidade, cx2, cy2 */
  brilhoE: number[];
  brilhoD: number[];
  boca: number[];
  /** Quanto da língua aparece, de 0 a 1, e onde ela fica. */
  lingua: number[];
  centroOlhos: number;
  pisca: boolean;
  extra?: Extra;
};

function montaOlho(r: Receita, lado: -1 | 1) {
  const tipo = r.olhos[lado < 0 ? 0 : 1];
  const estreita = 1 - Math.max(0, lado * r.olhar[0]) * 0.16;
  const abre = r.abre ?? 1;
  const x = APOIO.x + lado * OLHO_X;
  const y = OLHO_Y + (r.olhosY ?? 0);
  const forma = ESPELHAR.has(tipo) && lado > 0 ? espelha(OLHOS[tipo]) : OLHOS[tipo];
  const b = BRILHOS[tipo] ?? BRILHOS.aberto!;
  return {
    forma: posiciona(forma, x, y, estreita * abre, abre),
    brilho: [x + b[0] * estreita, y + b[1], b[2] * estreita, b[3], BRILHOS[tipo] ? 1 : 0, x - 6 * estreita, y + 17],
  };
}

function montaPose(r: Receita): Pose {
  const e = montaOlho(r, -1);
  const d = montaOlho(r, 1);
  const esc = r.bocaEsc ?? 1;
  const aberta = r.boca === 'aberta';
  const by = (aberta ? 170 : 174) + (r.bocaY ?? 0);
  return {
    tudo: [...(r.tudo ?? [0, 0, 1, 1])],
    cabo: [...(r.cabo ?? [0, 0, 1, 1])],
    rosto: [r.olhar[0] * ANDA.x, r.olhar[1] * ANDA.y],
    olhoE: e.forma,
    olhoD: d.forma,
    brilhoE: e.brilho,
    brilhoD: d.brilho,
    boca: posiciona(BOCAS[r.boca], APOIO.x, by, esc, esc),
    lingua: [aberta ? 1 : 0, by, esc],
    centroOlhos: OLHO_Y + (r.olhosY ?? 0),
    pisca: r.olhos.includes('aberto') || r.olhos.includes('firme') || r.olhos.includes('aflito'),
    extra: r.extra,
  };
}

export const POSES = Object.fromEntries(ESTADOS.map((e) => [e, montaPose(RECEITAS[e])])) as Record<Estado, Pose>;

/** Transforma 26 números num caminho. `achata` fecha o olho em torno de `cy`, pra piscar. */
export function caminho(f: readonly number[], cy = 0, achata = 1): string {
  'worklet';
  let d = '';
  for (let i = 0; i < 26; i += 2) {
    const letra = i === 0 ? 'M' : i % 6 === 2 ? 'C' : ' ';
    const y = achata === 1 ? f[i + 1] : cy + (f[i + 1] - cy) * achata;
    d += letra + Math.round(f[i] * 10) / 10 + ' ' + Math.round(y * 10) / 10;
  }
  return d + 'Z';
}

export function caminhoLingua(y: number, e: number): string {
  'worklet';
  const x = 120;
  return `M${x - 15 * e} ${y + 14 * e}C${x - 8 * e} ${y + 5 * e} ${x + 8 * e} ${y + 5 * e} ${x + 15 * e} ${y + 14 * e}C${x + 9 * e} ${y + 25 * e} ${x - 9 * e} ${y + 25 * e} ${x - 15 * e} ${y + 14 * e}Z`;
}
