import { tomDaMateria } from '@/dominio/plano';

import { cores } from './tokens';

export type Tom = { fundo: string; letra: string; apoio: string };
const claro = (fundo: string): Tom => ({ fundo, letra: cores.tinta, apoio: cores.tinta });

/** As cores das matérias saem todas do amarelo e do rosa. O nome vem sempre junto, porque depois de seis elas repetem. */
const MATERIAS: readonly Tom[] = [claro(cores.amarelo), claro(cores.blush), { fundo: cores.vinho, letra: cores.papel, apoio: cores.claro }, claro(cores.rosa), claro(cores.mel), claro(cores.chiclete)];
const SEM_MATERIA = claro(cores.palha);

export function tomDe(materia: string, catalogo: readonly string[]): Tom {
  const i = tomDaMateria(materia, catalogo);
  return i === null ? SEM_MATERIA : MATERIAS[i];
}
