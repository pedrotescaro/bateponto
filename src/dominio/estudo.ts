import { diasEntre } from './datas';

export type Materia = { nome: string; topicos: readonly string[] };
export type Sugestao = { id: string; titulo: string; materia: string };

export const idDoTopico = (prova: string, materia: string, topico: string) => `${prova}|${materia}|${topico}`;

/** Um tópico por vez, trocando de matéria a cada dia. `pulos` é quantas vezes a pessoa pediu outro. */
export function sugestao(prova: string, materias: readonly Materia[], fora: ReadonlySet<string>, hoje: string, pulos = 0): Sugestao | null {
  const fila = materias
    .map((m) => ({ materia: m.nome, sobra: m.topicos.filter((t) => !fora.has(idDoTopico(prova, m.nome, t))) }))
    .filter((m) => m.sobra.length > 0);
  if (!fila.length) return null;
  const n = Math.max(0, diasEntre('2026-01-01', hoje)) + pulos;
  const { materia, sobra } = fila[n % fila.length];
  // Deu a volta em todas as matérias: passa pro tópico seguinte.
  const titulo = sobra[Math.floor(pulos / fila.length) % sobra.length];
  return { id: idDoTopico(prova, materia, titulo), titulo, materia };
}
