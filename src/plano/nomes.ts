import type { Tipo } from '@/dominio/lista';
import type { NomeDeIcone } from '@/ui/Icone';

export const NOME_DO_TIPO: Record<Tipo, string> = { teoria: 'Teoria', questoes: 'Questões', revisao: 'Revisão' };
export const ICONE_DO_TIPO: Record<Tipo, NomeDeIcone> = { teoria: 'livro', questoes: 'provas', revisao: 'outra' };
