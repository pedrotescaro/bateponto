// Os desenhos das matérias e dos lembretes. Só números e cores: o app e o site leem daqui.
// Mesmo jeito do Tico: duas ou três cores chapadas da paleta, sombra do lado direito, um brilho e nenhum contorno.
// Cada um cabe numa caixa de 64 por 64 e fica em cima de uma figurinha da cor `fundo`.

import { cores } from '@/ui/tokens';

const { tinta: T, vinho: V, blush: B, chiclete: C, rosa: R, amarelo: A, mel: M, papel: P, creme: K, palha: Y } = cores;
/** As duas cores que só o Tico tinha: a madeira do pescoço e a borracha. */
const H = '#DD9738';
const E = '#B93A60';

export type Forma = {
  d: string;
  cor: string;
  /** Com espessura é traço. Sem, é área cheia. */
  traco?: number;
  /** Graus, em volta do meio da caixa ou de `eixo`. */
  gira?: number;
  eixo?: readonly [number, number];
};
export type Desenho = { fundo: string; formas: readonly Forma[] };

const n = (v: number) => Math.round(v * 100) / 100;
const caixa = (x: number, y: number, l: number, a: number, r = 0) =>
  r ? `M${n(x + r)} ${y}H${n(x + l - r)}Q${n(x + l)} ${y} ${n(x + l)} ${n(y + r)}V${n(y + a - r)}Q${n(x + l)} ${n(y + a)} ${n(x + l - r)} ${n(y + a)}H${n(x + r)}Q${x} ${n(y + a)} ${x} ${n(y + a - r)}V${n(y + r)}Q${x} ${y} ${n(x + r)} ${y}Z` : `M${x} ${y}H${n(x + l)}V${n(y + a)}H${x}Z`;
const bola = (x: number, y: number, r: number, ry = r) => `M${n(x - r)} ${y}A${r} ${ry} 0 1 0 ${n(x + r)} ${y}A${r} ${ry} 0 1 0 ${n(x - r)} ${y}Z`;
const f = (cor: string, d: string, resto: Omit<Forma, 'd' | 'cor'> = {}): Forma => ({ d, cor, ...resto });
const linha = (cor: string, traco: number, d: string, gira?: number): Forma => ({ d, cor, traco, ...(gira ? { gira } : {}) });

export const DESENHOS = {
  livro: {
    fundo: Y,
    formas: [f(E, caixa(12, 8, 40, 49, 7)), f(P, caixa(18, 44, 34, 9, 3)), f(B, 'M19 8H45Q52 8 52 15V45H21Q15 45 12 50V15Q12 8 19 8Z'), f(E, 'M12 15Q12 8 19 8H21V45Q15 45 12 50Z'), f(K, caixa(28, 17, 17, 10, 3)), linha(C, 3, 'M27 36H45')],
  },
  lupa: {
    fundo: R,
    formas: [linha(T, 9, 'M40 41L52 53'), linha(B, 5, 'M43 44L52 53'), f(P, bola(27, 27, 17)), f(A, 'M16 27H38Q37 35 31 38Q19 40 16 27Z'), linha(T, 6, bola(27, 27, 17)), linha(P, 3.5, 'M18 24Q20 18 26 17')],
  },
  calculadora: {
    fundo: R,
    formas: [f(A, caixa(14, 6, 36, 52, 9)), f(M, 'M44 6.3Q50 8 50 15V49Q50 58 41 58H23Q17 58 15 53Q40 54 43 44Q45 36 44 6.3Z'), f(T, caixa(20, 12, 24, 12, 4)), linha(C, 3, 'M34 18H39'), ...[31, 40, 49].flatMap((y) => [22, 32, 42].map((x) => f(x === 42 ? E : V, bola(x, y, 3.1))))],
  },
  redacao: {
    fundo: Y,
    formas: [f(P, caixa(9, 8, 36, 48, 6)), f(R, 'M39 8Q45 8 45 14V50Q45 56 39 56H15Q11 56 9.6 53Q34 54 38 44Q39 38 39 8Z'), linha(C, 3, 'M16 18H34M16 26H30M16 34H26'), f(B, caixa(34, 6, 11, 8, 4), { gira: 34, eixo: [40, 30] }), f(T, caixa(34, 13, 11, 4), { gira: 34, eixo: [40, 30] }), f(A, caixa(34, 17, 11, 25), { gira: 34, eixo: [40, 30] }), f(M, caixa(41, 17, 4, 25), { gira: 34, eixo: [40, 30] }), f(K, 'M34 42H45L39.5 54Z', { gira: 34, eixo: [40, 30] }), f(T, 'M37.4 49.4H41.6L39.5 54Z', { gira: 34, eixo: [40, 30] })],
  },
  microscopio: {
    fundo: R,
    formas: [linha(V, 7, 'M37 17C53 22 53 45 36 51'), f(T, caixa(13, 51, 38, 7, 3.5)), f(M, caixa(13, 42, 25, 6, 3)), f(B, caixa(20, 11, 13, 25, 5), { gira: -20, eixo: [26, 24] }), f(E, caixa(29, 13, 4, 22, 2), { gira: -20, eixo: [26, 24] }), f(T, caixa(21.5, 4, 10, 8, 3), { gira: -20, eixo: [26, 24] }), f(A, caixa(22.5, 35, 8, 6, 2), { gira: -20, eixo: [26, 24] })],
  },
  frasco: {
    fundo: Y,
    formas: [f(P, 'M26 9H38V24L51 49Q55 58 46 58H18Q9 58 13 49L26 24Z'), f(B, 'M20 36H44.2L51 49Q55 58 46 58H18Q9 58 13 49Z'), f(E, 'M39 36H44.2L51 49Q55 58 46 58H27Q46 56 39 36Z'), f(T, caixa(22, 6, 20, 6, 3)), f(R, bola(24, 48, 3.4)), f(R, bola(33, 43, 2.2)), linha(R, 3, 'M30 17V25')],
  },
  ima: {
    fundo: Y,
    formas: [linha(B, 14, 'M18 14V33A14 14 0 0 0 46 33V14'), linha(E, 5, 'M50.5 18V33A18.5 18.5 0 0 1 34 51.2'), f(T, caixa(11, 6, 14, 12, 3)), f(T, caixa(39, 6, 14, 12, 3)), linha(C, 3.5, 'M15 25V33Q15.5 39 19 43')],
  },
  ampulheta: {
    fundo: R,
    formas: [f(P, 'M18 11H46C46 26 37 27 37 32C37 37 46 38 46 53H18C18 38 27 37 27 32C27 27 18 26 18 11Z'), f(M, 'M21 20H43C41 27 34 28 32 32C30 28 23 27 21 20Z'), f(M, 'M20 53C21 45 29 44 32 39C35 44 43 45 44 53Z'), f(V, caixa(12, 6, 40, 8, 4)), f(V, caixa(12, 50, 40, 8, 4)), linha(B, 3, 'M18 10H30M18 54H30')],
  },
  globo: {
    fundo: R,
    formas: [linha(V, 5, 'M45 8A25 25 0 1 1 13 43'), f(T, caixa(19, 53, 26, 6, 3)), f(A, bola(31, 27, 18)), f(M, 'M41 12Q50 19 49 29Q46 44 31 45Q21 45 16 38Q34 42 40 29Q43 21 41 12Z'), f(B, 'M20 17Q26 11 32 13Q34 18 29 21Q27 27 22 26Q15 25 20 17Z'), f(B, 'M32 27Q39 25 41 30Q40 38 34 39Q29 36 32 27Z')],
  },
  lampada: {
    fundo: R,
    formas: [f(A, 'M32 6C44 6 50 15 49 24C48 32 41 35 40 43H24C23 35 16 32 15 24C14 15 20 6 32 6Z'), f(M, 'M41 9C49 14 50 20 49 24C48 32 41 35 40 43H30C42 34 45 24 41 9Z'), linha(P, 3.6, 'M22 24Q22 16 29 13'), f(V, caixa(23, 44, 18, 6, 3)), f(T, caixa(25.5, 51, 13, 6, 3))],
  },
  computador: {
    fundo: Y,
    formas: [f(T, 'M27 42H37L39 54H25Z'), f(T, caixa(18, 52, 28, 6, 3)), f(V, caixa(7, 8, 50, 37, 7)), f(R, caixa(12, 13, 40, 27, 4)), linha(B, 3.4, 'M19 21L24 26L19 31'), linha(V, 3.4, 'M29 31H41'), linha(P, 3, 'M42 18H46')],
  },
  martelo: {
    fundo: R,
    formas: [f(H, caixa(28, 25, 7, 33, 3.5), { gira: -45, eixo: [30, 24] }), f(V, caixa(13, 13, 34, 18, 5), { gira: -45, eixo: [30, 24] }), f(M, caixa(17, 11, 5, 22, 2.5), { gira: -45, eixo: [30, 24] }), f(M, caixa(38, 11, 5, 22, 2.5), { gira: -45, eixo: [30, 24] }), linha(B, 3, 'M25 18H34', -45), f(T, caixa(8, 51, 26, 7, 3.5))],
  },
  predio: {
    fundo: Y,
    formas: [...[13, 24, 35, 46].flatMap((x) => [f(P, caixa(x, 25, 6, 23, 1)), f(C, caixa(x + 4, 25, 2, 23))]), f(B, 'M30 7.4Q32 6.2 34 7.4L55 18.5Q57 21 54 22H10Q7 21 9 18.5Z'), f(E, 'M34 7.4L55 18.5Q57 21 54 22H36Q42 16 34 7.4Z'), f(A, bola(32, 16, 3)), f(T, caixa(8, 47, 48, 5, 2)), f(V, caixa(6, 52, 52, 6, 3))],
  },
  quebracabeca: {
    fundo: R,
    formas: [f(A, 'M14 20H23C19 11 24 6 29 6C34 6 39 11 35 20H44Q48 20 48 24V31C57 27 62 32 62 37C62 42 57 47 48 43V52Q48 56 44 56H14Q10 56 10 52V24Q10 20 14 20Z'), f(M, 'M42 20H44Q48 20 48 24V31C57 27 62 32 62 37C62 42 57 47 48 43V52Q48 56 44 56H14Q10 56 10 52V50Q34 54 40 42Q43 34 42 20Z'), linha(P, 3.6, 'M17 34V29Q17 27 20 27')],
  },
  grafico: {
    fundo: Y,
    formas: [f(P, caixa(8, 7, 48, 50, 8)), f(M, caixa(15, 34, 9, 15, 2.5)), f(B, caixa(27.5, 16, 9, 33, 2.5)), f(V, caixa(40, 25, 9, 24, 2.5)), linha(T, 3, 'M14 51H50')],
  },
  copo: {
    fundo: Y,
    formas: [linha(E, 4, 'M35 30L41 6H48'), f(P, 'M14 14H50L46 53Q45.4 58 40 58H24Q18.6 58 18 53Z'), f(C, 'M16 27H48.6L46 53Q45.4 58 40 58H24Q18.6 58 18 53Z'), f(B, 'M42 27H48.6L46 53Q45.4 58 40 58H31Q41 55 42 27Z'), linha(P, 3.4, 'M23 34L24.5 47')],
  },
  gota: {
    fundo: Y,
    formas: [f(B, 'M32 5C42 19 51 28 51 40A19 19 0 0 1 13 40C13 28 22 19 32 5Z'), f(E, 'M38 13.5C45 23 51 30 51 40A19 19 0 0 1 24 57.3C44 55 46 34 38 13.5Z'), linha(R, 4, 'M21 40Q21 47 27 50')],
  },
  engrenagem: {
    fundo: R,
    formas: [...[0, 45, 90, 135].map((g) => f(g < 90 ? M : H, caixa(27, 5, 10, 54, 4), { gira: g })), f(M, bola(32, 32, 20)), f(H, 'M43 15.4A20 20 0 0 1 21 48.7Q44 46 43 15.4Z'), f(V, bola(32, 32, 9)), linha(A, 3.6, 'M18 31Q18 24 24 20')],
  },
  remedio: {
    fundo: Y,
    formas: [f(B, caixa(12, 18, 32, 40, 8)), f(E, 'M38 18Q44 19 44 26V50Q44 58 36 58H20Q14 58 12.4 53Q36 56 38 18Z'), f(P, caixa(12, 28, 32, 18)), f(E, 'M25.5 31H30.5V34.5H34V39.5H30.5V43H25.5V39.5H22V34.5H25.5Z'), f(T, caixa(10, 8, 36, 12, 4)), linha(V, 3, 'M17 14H27'), f(A, 'M40 45H50A7.5 7.5 0 0 1 50 60H40Z', { gira: -28, eixo: [45, 52] }), f(V, 'M42 45H40A7.5 7.5 0 0 0 40 60H45V45Z', { gira: -28, eixo: [45, 52] })],
  },
  dente: {
    fundo: C,
    formas: [f(P, 'M18 11C24 6 28 11 32 11C36 11 40 6 46 11C54 17 52 29 48 37C45.5 43 46 57 40 57C34.6 57 36 42 32 42C28 42 29.4 57 24 57C18 57 18.5 43 16 37C12 29 10 17 18 11Z'), f(R, 'M46 11C54 17 52 29 48 37C45.5 43 46 57 40 57C38 57 37 55 36.4 52C42 44 48 28 42 9.4Q44 9.5 46 11Z'), linha(R, 3.6, 'M19 24Q17 19 21 16')],
  },
  conta: {
    fundo: R,
    formas: [f(P, 'M12 6H46V55L40.3 50L34.7 55L29 50L23.3 55L17.7 50L12 55Z'), f(Y, 'M41 6H46V55L40.3 50L36 53.8Q42 40 41 6Z'), linha(C, 3, 'M18 14H32M18 21H27'), linha(T, 2.4, 'M18.5 30V40M22.5 30V40M31.5 30V40M35.5 30V40'), linha(T, 3.6, 'M27 30.6V39.4'), f(M, bola(46, 46, 12)), f(A, bola(45, 45, 9)), linha(H, 3.4, 'M45 40V50')],
  },
  cesta: {
    fundo: R,
    formas: [f(B, bola(23, 24, 10)), f(E, 'M29 16.2A10 10 0 0 1 30 31H25Q32 26 29 16.2Z'), linha(V, 3, 'M23 15Q24 12 27 11'), f(P, caixa(34, 10, 14, 24, 4)), f(C, caixa(34, 19, 14, 6)), f(M, 'M8 30H56L51 53Q50 58 45 58H19Q14 58 13 53Z'), f(H, 'M50 30H56L51 53Q50 58 45 58H26Q48 56 50 30Z'), linha(A, 3.4, 'M17 38L19 49M27 38V49M37 38V49'), f(V, caixa(5, 27, 54, 7, 3.5))],
  },
  bolo: {
    fundo: Y,
    formas: [f(M, 'M32 5Q37 11 34.6 14.6Q32 17 29.4 14.6Q27 11 32 5Z'), f(A, caixa(29.5, 16, 5, 13, 1.5)), f(B, caixa(12, 28, 40, 26, 6)), f(E, 'M46 28Q52 28 52 34V48Q52 54 46 54H22Q46 52 46 28Z'), f(P, 'M12 33Q12 27 18 27H46Q52 27 52 33V37Q52 42 47 42Q42 42 42 38Q42 46 36.5 46Q32 46 32 40Q32 44 27.5 44Q23 44 23 39Q22 42 17.5 42Q12 42 12 37Z'), f(T, caixa(6, 53, 52, 6, 3))],
  },
  halter: {
    fundo: Y,
    formas: [f(T, caixa(6, 28, 52, 8, 4)), f(B, caixa(12, 14, 11, 36, 5)), f(E, caixa(19, 15, 4, 34, 2)), f(V, caixa(7, 21, 7, 22, 3.5)), f(B, caixa(41, 14, 11, 36, 5)), f(E, caixa(48, 15, 4, 34, 2)), f(V, caixa(50, 21, 7, 22, 3.5)), linha(C, 3, 'M16 20V28M45 20V28')],
  },
  telefone: {
    fundo: Y,
    formas: [f(V, caixa(18, 5, 28, 54, 7)), f(T, 'M42 5.7Q46 7 46 12V52Q46 59 39 59H25Q20 59 18.4 55Q40 57 42 5.7Z'), f(R, caixa(22, 11, 20, 37, 3)), f(B, 'M26 20Q26 17 29 17H36Q39 17 39 20V26Q39 29 36 29H31L27 33V28.6Q26 28 26 26Z'), linha(C, 3, 'M27 39H37'), f(R, bola(32, 53.5, 2.2))],
  },
  carta: {
    fundo: R,
    formas: [f(A, caixa(6, 14, 52, 38, 7)), f(M, 'M52 14.3Q58 15 58 21V45Q58 52 51 52H13Q8 52 6.4 48Q50 50 52 14.3Z'), linha(H, 3.4, 'M10 19L29 34Q32 36 35 34L54 19'), f(E, bola(32, 36, 7)), linha(C, 2.8, 'M29 36L31.4 38.4L35.2 34')],
  },
  sino: {
    fundo: R,
    formas: [f(T, bola(32, 53, 6)), f(A, 'M32 8C44 8 48 17 48 27C48 38 52 41 55 45Q57 50 51 50H13Q7 50 9 45C12 41 16 38 16 27C16 17 20 8 32 8Z'), f(M, 'M40 10Q48 15 48 27C48 38 52 41 55 45Q57 50 51 50H26Q46 46 40 10Z'), f(V, bola(32, 7.5, 4)), linha(P, 3.6, 'M23 28Q23 19 28 16'), linha(B, 4, 'M15 44H49')],
  },
  carro: {
    fundo: Y,
    formas: [f(B, 'M17 17Q19 12 25 12H39Q45 12 47 17L51 28Q58 29 58 35V46H6V35Q6 29 13 28Z'), f(E, 'M46 28H51Q58 29 58 35V46H22Q46 44 46 28Z'), f(R, 'M21 19Q22 17 25 17H30V28H18Z'), f(R, 'M34 17H39Q42 17 43 19L46 28H34Z'), f(T, bola(18, 47, 8)), f(T, bola(46, 47, 8)), f(M, bola(18, 47, 3.2)), f(M, bola(46, 47, 3.2)), linha(A, 4, 'M11 36H13')],
  },
  mala: {
    fundo: Y,
    formas: [linha(T, 5, 'M23 18V12Q23 8 27 8H37Q41 8 41 12V18'), f(B, caixa(7, 17, 50, 38, 8)), f(E, 'M51 17.4Q57 19 57 25V47Q57 55 49 55H15Q9 55 7.5 51Q50 53 51 17.4Z'), f(M, caixa(16, 17, 6, 38)), f(M, caixa(42, 17, 6, 38)), linha(C, 3.4, 'M27 25H36')],
  },
  pata: {
    fundo: Y,
    formas: [f(V, 'M32 30C41 30 49 40 48 48C47 56 39 54 32 54C25 54 17 56 16 48C15 40 23 30 32 30Z'), f(V, bola(14, 28, 5.6, 7)), f(V, bola(25, 16, 5.8, 7.6)), f(V, bola(40, 16, 5.8, 7.6)), f(V, bola(50.5, 28, 5.6, 7)), linha(B, 3.6, 'M24 43Q26 37 31 36')],
  },
  planta: {
    fundo: Y,
    formas: [linha(V, 4, 'M32 40V22'), f(B, 'M31 30C18 31 12 23 12 12C24 11 32 17 31 30Z'), f(C, 'M33 26C33 13 42 7 53 8C54 20 46 28 33 26Z'), f(M, 'M17 38H47L44 54Q43 59 38 59H26Q21 59 20 54Z'), f(H, 'M41 38H47L44 54Q43 59 38 59H29Q40 56 41 38Z'), f(H, caixa(14, 35, 36, 7, 3.5))],
  },
  xicara: {
    fundo: C,
    formas: [linha(P, 5.5, 'M44 29H48A8 8 0 0 1 48 45H43'), f(P, 'M12 24H46V40Q46 53 33 53H25Q12 53 12 40Z'), f(R, 'M41 24H46V40Q46 53 33 53H26Q41 50 41 24Z'), f(V, 'M12 24H46V28H12Z'), linha(E, 3.6, 'M22 17Q19 13 22 9M34 17Q31 13 34 9'), f(T, caixa(8, 54, 42, 5, 2.5))],
  },
  casa: {
    fundo: R,
    formas: [f(A, caixa(12, 26, 40, 32, 4)), f(M, 'M45 26H48Q52 26 52 30V54Q52 58 48 58H22Q45 56 45 26Z'), f(B, 'M29 7.6Q32 5 35 7.6L58 27Q60 31 55 32H9Q4 31 6 27Z'), f(E, 'M35 7.6L58 27Q60 31 55 32H43Q46 20 35 7.6Z'), f(V, caixa(26, 39, 12, 19, 3)), f(A, bola(34.6, 49, 1.5))],
  },
} as const satisfies Record<string, Desenho>;

export type NomeDeDesenho = keyof typeof DESENHOS;

/** Sem acento e em minúscula, pra comparar. */
const cru = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// A primeira que bater vence, então o mais específico vem antes. Cada uma vale pelo começo da palavra.
const PALAVRAS: readonly (readonly [NomeDeDesenho, string])[] = [
  ['remedio', 'remedio|comprimido|vitamina|farmacia|antibiotic|xarope|insulina|vacina|medic|pilula|receita medica|posto de saude|consulta|exame'],
  ['dente', 'dentista|dente|aparelho|canal'],
  ['bolo', 'aniversario|parabens|festa|bolo|presente'],
  ['conta', 'pagar|pagamento|conta|boleto|fatura|inscricao|taxa|imposto|iptu|ipva|aluguel|cartao|pix|dinheiro|banco$'],
  ['cesta', 'mercado|feira|compra|comprar|padaria|acougue|supermercado'],
  ['pata', 'cachorr|gato|gata|pet|racao|veterinari|passear'],
  ['planta', 'planta|regar|jardim|vaso|horta'],
  ['copo', 'beber|agua(?! )|suco|copo'],
  ['halter', 'academia|treino de|malhar|musculacao|correr|corrida|caminhada|alongamento|pilates|yoga|natacao|futebol'],
  ['carro', 'carro|oficina|gasolina|onibus|uber|dirigir|autoescola|cnh|detran'],
  ['mala', 'viagem|viajar|mala|passagem|aeroporto|hotel|rodoviaria'],
  ['carta', 'e-?mail|carta|documento|mandar|enviar|responder|correio|contrato|assinar|curriculo'],
  ['telefone', 'ligar|telefon|celular|chamada|reuniao|mensagem|whats'],
  ['xicara', 'cafe|almoco|jantar|lanche|pausa'],
  ['casa', 'casa|faxina|limpar|lavar|roupa|louca|lixo|chave|encanador'],
  ['predio', 'administracao publica|gestao publica|estado,|poder, estado|governo|servico publico|organizacao administrativa|principios da administracao'],
  ['gota', 'recursos hidricos|hidric|hidro|saneamento|outorga|ambient|ecologia|uso da agua'],
  ['martelo', 'direito|lei |lei$|legisla|constitu|licitac|contratos|improbidade|agentes publicos|atos administrativos|etica|juri'],
  ['redacao', 'redacao|discursiva|intervencao|repertorio|escrever|texto dissert'],
  ['lupa', 'interpreta|leitura|compreensao|generos textuais|variacao ling|pesquis'],
  ['grafico', 'estatistic|grafico|dados|probabil|tabela|indicador|econom|contab|financ'],
  ['calculadora', 'matematic|trigonometr|regra de tres|porcent|juros|razao|proporc|funcao|funcoes(?! da)|geometri|equac|frac|aritmet|algebra|calculo|combinat'],
  ['quebracabeca', 'logic|raciocinio|argumenta|sequenc|hipoteses'],
  ['microscopio', 'biolog|citolog|genetic|celula|fisiolog|evolucao|microb|botanic'],
  ['frasco', 'quimic|estequio|soluc|mistura'],
  ['ima', 'fisic|eletric|mecanic|termolog|onda|optic|potencia'],
  ['ampulheta', 'histor|colonia|republica|ditadura|vargas|escravid'],
  ['globo', 'geograf|urbaniz|globaliz|populac|agricult|clima|geopol|socioambient|atualidade|ingles|espanhol|idioma|frances'],
  ['lampada', 'filosof|sociolog|moral|cultura|cidadania|ideia|pensamento|conhecimento|sociedade'],
  ['computador', 'informatic|computa|sistema|software|programa|linguagens \\(|python|java|sql|banco de|bancos de|bancos rel|algorit|rede|seguranca da|windows|office|excel|digital|nuvem|devops|api|html|orientacao a objetos|ti$|ti |inteligencia'],
  ['engrenagem', 'especific|engenhari|gestao|processo|projeto|metodolog|manutenc|norma|transformacao'],
  ['livro', 'portugues|linguagen|literatur|gramatic|crase|regencia|concordancia|pontua|verbo|pronome|ortograf|ler|livro|estud|revis|prova|aula|curso|faculdade|escola'],
];
const REGRAS = PALAVRAS.map(([nome, p]) => [nome, new RegExp(`(?:^|[^a-z])(?:${p})`)] as const);

function acha(textos: string[]): NomeDeDesenho | undefined {
  for (const t of textos) {
    const c = cru(t);
    const achou = c && REGRAS.find(([, r]) => r.test(c));
    if (achou) return achou[0];
  }
}

/** O mesmo, mas sem pista não devolve nada. */
export const desenhoSeHouver = (texto: string): NomeDeDesenho | undefined => acha([texto]);

/** O desenho que combina com o que está escrito. Olha primeiro o texto e depois a matéria dele. Sem pista, é o sino, ou o livro se tiver matéria. */
export const desenhoDe = (texto: string, materia = ''): NomeDeDesenho => acha([texto, materia]) ?? (materia ? 'livro' : 'sino');

/** O da matéria vem antes do tópico: numa lista de estudos, a cor e o desenho dizem a mesma coisa. */
export const desenhoDaMateria = (materia: string, topico = ''): NomeDeDesenho => acha(/^especific/.test(cru(materia)) ? [topico, materia] : [materia, topico]) ?? 'livro';
