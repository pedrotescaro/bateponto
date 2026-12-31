/** Guarda a hora que começou, não uma contagem. Fechar o app não perde tempo. */
export type Cronometro = { inicio: number; oque: { titulo: string; bloco: string | null } | null };

/** Passou disso sem parar, o app pergunta quanto foi estudo de verdade. */
export const LONGO = 180;

export const segundosDe = (inicio: number, agora: number) => Math.max(0, Math.floor((agora - inicio) / 1000));
export const minutosDe = (inicio: number, agora = Date.now()) => Math.floor(segundosDe(inicio, agora) / 60);

const dois = (n: number) => String(n).padStart(2, '0');

/** 754 vira "12:34" e 3723 vira "1:02:03". */
export function mostrador(segundos: number): string {
  const h = Math.floor(segundos / 3600);
  return `${h ? `${h}:` : ''}${dois(Math.floor(segundos / 60) % 60)}:${dois(segundos % 60)}`;
}

/** Pro leitor de tela: "12 minutos e 34 segundos" cansa, então só minutos. */
export function porExtenso(segundos: number): string {
  const m = Math.floor(segundos / 60);
  return m === 0 ? 'Menos de um minuto' : m === 1 ? 'Um minuto' : `${m} minutos`;
}
