const normal = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/** Toda palavra digitada aparece no texto, sem ligar pra acento, maiúscula ou ordem. */
export function achou(digitado: string, texto: string): boolean {
  const onde = normal(texto);
  return normal(digitado)
    .trim()
    .split(/\s+/)
    .every((parte) => onde.includes(parte));
}
