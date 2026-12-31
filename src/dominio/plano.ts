import { diasEntre } from './datas';
import { idDoTopico, type Materia } from './estudo';

/** O dia anda de 15 em 15 minutos. */
export const GRADE = 15;
export const PAUSA = 15;
export const FIM_DO_DIA = 1440;
/** Até isto entre dois estudos é pausa. Mais que isso é tempo livre. */
const PAUSA_LONGA = 45;

const dois = (n: number) => String(n).padStart(2, '0');
/** "19:30" vira 1170. */
export const emMinutos = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));
/** 1170 vira "19:30". Meia-noite do fim do dia é "00:00". */
export const emHora = (min: number) => `${dois(Math.floor(min / 60) % 24)}:${dois(min % 60)}`;
export const trecho = (inicio: number, dura: number) => `${emHora(inicio)} às ${emHora(inicio + dura)}`;
const naGrade = (min: number) => Math.ceil(min / GRADE) * GRADE;

/** Um bloco com lugar no dia, em minutos desde a meia-noite. */
export type NoDia = { id: string; inicio: number; dura: number };
/** Onde cada bloco começa. */
export type Lugares = Record<string, number>;

const porHora = (a: NoDia, b: NoDia) => {
  'worklet';
  return a.inicio - b.inicio;
};

/**
 * Põe um bloco num horário e abre espaço. Quem ficou por baixo desce pra depois dele, com uma pausa, e empurra o próximo se precisar.
 * Solto na metade de baixo de outro, ele entra logo depois. Volta nulo quando o dia não comporta.
 */
export function encaixa(doDia: readonly NoDia[], eu: NoDia, alvo: number): Lugares | null {
  'worklet';
  const outros = doDia.filter((b) => b.id !== eu.id).sort(porHora);
  let inicio = Math.max(0, Math.min(1440 - eu.dura, alvo));
  const embaixo = outros.find((b) => b.inicio < inicio && inicio < b.inicio + b.dura);
  if (embaixo) inicio = inicio < embaixo.inicio + embaixo.dura / 2 ? embaixo.inicio : embaixo.inicio + embaixo.dura;
  if (inicio + eu.dura > 1440) return null;
  const lugares: Lugares = { [eu.id]: inicio };
  let ocupado = inicio + eu.dura;
  for (const b of outros) {
    const antes = b.inicio + b.dura <= inicio;
    const novo = antes || b.inicio >= ocupado ? b.inicio : ocupado + 15;
    if (novo + b.dura > 1440) return null;
    lugares[b.id] = novo;
    if (!antes) ocupado = novo + b.dura;
  }
  return lugares;
}

/** O primeiro horário livre a partir de `desde`, com pausa depois do que já está lá. */
export function vagaLivre(doDia: readonly NoDia[], desde: number, dura: number): number | null {
  let t = naGrade(desde);
  for (const b of [...doDia].sort(porHora)) {
    if (b.inicio + b.dura <= t) continue;
    if (t + dura <= b.inicio) break;
    t = naGrade(b.inicio + b.dura + PAUSA);
  }
  return t + dura <= FIM_DO_DIA ? t : null;
}

export type Pausa = { inicio: number; dura: number };
/** Os respiros entre um estudo e outro. */
export function pausas(doDia: readonly NoDia[]): Pausa[] {
  const l = [...doDia].sort(porHora);
  return l.slice(1).flatMap((b, i) => {
    const inicio = l[i].inicio + l[i].dura;
    const dura = b.inicio - inicio;
    return dura >= GRADE && dura <= PAUSA_LONGA ? [{ inicio, dura }] : [];
  });
}

const MENOR_JANELA = 300;
/** As horas que a tela mostra: uma folga antes, uma depois, e pelo menos cinco horas. */
export function janela(doDia: readonly Omit<NoDia, 'id'>[]): { de: number; ate: number } {
  const comeco = Math.min(...doDia.map((b) => b.inicio));
  const fim = Math.max(...doDia.map((b) => b.inicio + b.dura));
  let de = Math.max(0, Math.floor((comeco - 45) / 60) * 60);
  const ate = Math.min(FIM_DO_DIA, Math.max(Math.ceil((fim + 30) / 60) * 60, de + MENOR_JANELA));
  de = Math.max(0, Math.min(de, ate - MENOR_JANELA));
  return { de, ate };
}

/** Mantém as pausas na grade e cada bloco com no máximo 50 minutos. */
export function partes(minutos: number): number[] {
  if (minutos <= 50) return [minutos];
  const n = Math.ceil(minutos / 45);
  const base = Math.floor(minutos / n / GRADE) * GRADE;
  let sobra = minutos - base * n;
  const lista = Array.from({ length: n }, () => {
    if (sobra < GRADE) return base;
    sobra -= GRADE;
    return base + GRADE;
  });
  for (let i = n - 1; sobra > 0 && i >= 0; i--) {
    const extra = Math.min(50 - lista[i], sobra);
    lista[i] += extra;
    sobra -= extra;
  }
  return lista;
}

export type Proposta = { titulo: string; materia: string; topico: string; data: string; inicio: number; dura: number; tipo: 'teoria' | 'revisao' };
type Frente = { prova: string; data?: string; materias: readonly Materia[]; pesos?: Record<string, number> };
type Semana = Frente & {
  dias: readonly { data: string; falta: number; desde: number }[];
  hora: number;
  fora: ReadonlySet<string>;
  outras?: Frente[];
  vistos?: ReadonlySet<string>;
};

/** Distribuição proporcional em minutos. Primeiro escolhe a prova, depois a matéria.
 * Não usa o peso de uma prova para comparar questões de bancas diferentes. */
export function montaSemana({ dias, hora, fora, outras = [], vistos, ...frente }: Semana): Proposta[] {
  const usados = new Set(fora);
  const revisaveis: { titulo: string; materia: string; topico: string; ate?: string; dia?: string }[] = [];
  const frentes = [frente, ...outras].map((p) => ({
    data: p.data,
    gasto: 0,
    filas: p.materias.map((m) => {
      const fila = m.topicos.map((titulo) => ({ titulo, materia: m.nome, topico: idDoTopico(p.prova, m.nome, titulo) }));
      for (const t of fila) if (vistos?.has(t.topico)) revisaveis.push({ ...t, ate: p.data });
      return { nome: m.nome, peso: p.pesos?.[m.nome] ?? 1, gasto: 0, fila: fila.filter((t) => !usados.has(t.topico)) };
    }),
  }));
  const semana: Proposta[] = [];
  let total = 0,
    revisado = 0;
  for (const d of dias) {
    const ativas = frentes.filter((p) => !p.data || p.data > d.data);
    if (!ativas.length || d.falta <= 0) continue;
    const vespera = ativas.some((p) => p.data && diasEntre(d.data, p.data) === 1);
    const tamanhos = partes(vespera ? Math.min(45, Math.ceil(d.falta / 2)) : d.falta);
    const espaco = tamanhos.reduce((s, n, i) => s + (i === tamanhos.length - 1 ? n : naGrade(n) + PAUSA), 0);
    let inicio = naGrade(Math.max(d.desde, Math.min(hora, Math.floor((FIM_DO_DIA - espaco) / GRADE) * GRADE)));
    for (const dura of tamanhos) {
      if (inicio + dura > FIM_DO_DIA) break;
      const revisao = revisaveis.findIndex((t) => t.dia !== d.data && (!t.ate || t.ate > d.data));
      const custo = (p: (typeof ativas)[number]) => (p.gasto + dura / 2) * (p.data ? Math.min(60, diasEntre(d.data, p.data) + 5) : 60);
      const candidatas = ativas.filter((p) => p.filas.some((m) => m.fila.some((t) => !usados.has(t.topico))));
      const prova = candidatas.sort((a, b) => custo(a) - custo(b))[0];
      if (vistos && revisao >= 0 && (vespera || !prova || total + dura >= 5 * (revisado + dura))) {
        const [{ titulo, materia, topico }] = revisaveis.splice(revisao, 1);
        semana.push({ titulo, materia, topico, data: d.data, inicio, dura, tipo: 'revisao' });
        revisado += dura;
      } else if (prova) {
        const nota = (m: (typeof prova.filas)[number]) => ((m.gasto + dura / 2) / m.peso) * (m.nome === semana.at(-1)?.materia ? 2 : 1);
        const m = prova.filas.filter((f) => f.fila.some((t) => !usados.has(t.topico))).sort((a, b) => nota(a) - nota(b))[0];
        const t = m.fila.find((t) => !usados.has(t.topico))!;
        semana.push({ ...t, data: d.data, inicio, dura, tipo: 'teoria' });
        usados.add(t.topico);
        revisaveis.push({ ...t, dia: d.data, ate: prova.data });
        prova.gasto += dura;
        m.gasto += dura;
      } else break;
      inicio = naGrade(inicio + dura + PAUSA);
      total += dura;
    }
  }
  return semana;
}

export const TONS = 6;

/** Qual dos tons é o desta matéria. As da prova seguem a ordem do catálogo, as outras saem do próprio nome. É sempre o mesmo no app todo. */
export function tomDaMateria(materia: string, catalogo: readonly string[]): number | null {
  const nome = materia.trim().toLowerCase();
  if (!nome) return null;
  const i = catalogo.findIndex((m) => m.toLowerCase() === nome);
  if (i >= 0) return i % TONS;
  let soma = 0;
  for (const letra of nome) soma = (soma * 31 + letra.charCodeAt(0)) % 9973;
  return soma % TONS;
}

/** De 5 em 5 até meia hora, depois de 15 em 15, até 4 horas. */
export function mudaDuracao(min: number, sentido: -1 | 1): number {
  const passo = min + (sentido < 0 ? -1 : 0) < 30 ? 5 : 15;
  return Math.max(10, Math.min(240, sentido > 0 ? (Math.floor(min / passo) + 1) * passo : (Math.ceil(min / passo) - 1) * passo));
}
