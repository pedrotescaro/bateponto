import { entende } from '@/dominio/entende';
import { type Lembrete, vezesDe } from '@/dominio/lembretes';

import { cabeca, falaDoBloquinho, quando } from '../frases';

const HOJE = '2026-12-27';
const fala = (t: string) => falaDoBloquinho(entende(t, HOJE, 900), !!t, HOJE);
const vez = (o: Partial<Lembrete>) => vezesDe([{ id: 'a', titulo: 'Dentista', nota: '', data: HOJE, hora: null, repete: null, assunto: '', feito_em: null, ...o }], [], HOJE)[0];
const nada = { abertos: [], feitosHoje: 0, proximo: null, bilhetes: 0, hoje: HOJE, agora: '10:00' };

test('o Poc repete o que entendeu', () => {
  expect(fala('')).toBe('Escreve como você fala.');
  expect(fala('Comprar pilha')).toBe('Sem dia, vira bilhete.');
  expect(fala('Dentista sexta às 14h')).toBe('Sexta, 01/01, às 14:00. Certo?');
  expect(fala('Lixo toda terça às 20h')).toBe('Toda terça, às 20:00. Certo?');
  expect(fala('amanhã às 9h')).toBe('Tá, e o que é?');
});

test('longe leva o ano', () => {
  expect(quando({ data: '2027-12-20', hora: null, repete: null }, HOJE)).toBe('Segunda, 20/12/2027');
  expect(quando({ data: '2026-12-28', hora: '08:00', repete: null }, HOJE)).toBe('Amanhã, às 08:00');
});

test('o título conta o dia, sem cobrar', () => {
  expect(cabeca(nada).titulo).toBe('Pode *esquecer*');
  expect(cabeca({ ...nada, abertos: [vez({}), vez({ hora: '14:00' })] })).toEqual({ titulo: '2 pra *hoje*', apoio: 'Às 14:00: Dentista' });
  expect(cabeca({ ...nada, abertos: [vez({ hora: '08:00' }), vez({ hora: '14:00' })] }).apoio).toBe('Às 14:00: Dentista');
  expect(cabeca({ ...nada, abertos: [vez({ data: '2026-12-20', hora: '14:00' })] }).apoio).toBe('Nada marcado pra frente.');
  expect(cabeca({ ...nada, feitosHoje: 1, proximo: vez({ data: '2026-12-28', hora: '09:00' }) })).toEqual({ titulo: 'Hoje tá *feito*', apoio: 'Amanhã às 09:00: Dentista' });
  expect(cabeca({ ...nada, bilhetes: 2 })).toEqual({ titulo: 'Hoje tá *livre*', apoio: 'Só tem bilhete no mural.' });
});
