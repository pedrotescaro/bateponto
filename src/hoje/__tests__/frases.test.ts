import { SEM_PROVA } from '@/dominio/abertura';
import type { Dia } from '@/dominio/dia';

import { contagem, frases } from '../frases';

const SEM = SEM_PROVA;
const prova = { ...SEM, modelo: 'cetesb-2026', nome: 'CETESB 2026', data: '2027-03-07' };
const dia = (o: Partial<Dia> = {}): Dia => ({ data: '2026-12-28', meta: 45, minutos: 0, resultado: null, ...o });
const base = { r: { nome: 'Bia Souza', hora: '19:00', prova: SEM, concluida_em: '2026-12-27' }, hoje: '2026-12-28', dia: dia(), como: 'aberto' as const, seguidos: 0, estudando: false, passou: false, batendo: false };

it('conta os dias da prova sem inventar', () => {
  expect(contagem(prova, '2026-12-27')).toBe('Faltam 70 dias pra CETESB 2026.');
  expect(contagem(prova, '2027-03-06')).toBe('Falta 1 dia pra CETESB 2026.');
  expect(contagem(prova, '2027-03-07')).toBe('CETESB 2026 é hoje. Boa prova!');
  expect(contagem(prova, '2027-03-08')).toBe('');
  expect(contagem({ ...prova, data: '' }, '2026-12-27')).toBe('');
});

it('chama pelo primeiro nome e vive sem nome', () => {
  expect(frases(base).titulo).toBe('Bora, *Bia?*');
  expect(frases({ ...base, r: { ...base.r, nome: ' ' } }).titulo).toBe('Bora *estudar?*');
});

it('cada situação tem a sua fala', () => {
  expect(frases({ ...base, dia: dia({ minutos: 15 }) }).titulo).toBe('Faltam *30 min*');
  expect(frases({ ...base, dia: dia({ meta: 90, minutos: 30 }) }).titulo).toBe('Falta *1h*');
  expect(frases({ ...base, como: 'batido', dia: dia({ minutos: 45 }), seguidos: 3 }).apoio).toBe('3 dias seguidos.');
  expect(frases({ ...base, como: 'batido', dia: dia({ minutos: 45 }), seguidos: 1 }).apoio).not.toMatch(/seguid/);
  expect(frases({ ...base, como: 'nao', dia: dia({ minutos: 15 }) }).fala).toBe('Quer jogar 30 min pra amanhã?');
  expect(frases({ ...base, como: 'folga', dia: dia({ meta: 0 }) }).titulo).toBe('Hoje é *folga*');
});

it('enquanto o Poc vai carimbar, não diz que faltam 0 min', () => {
  const t = frases({ ...base, batendo: true, dia: dia({ minutos: 45 }) });
  expect(t.titulo).toBe('Lá vem o *carimbo*');
  expect(t.fala).toBe('');
});

it('o carimbo do primeiro dia não finge que foi estudo', () => {
  const primeiro = { ...base, hoje: '2026-12-27', como: 'batido' as const, dia: dia({ data: '2026-12-27', resultado: 'batido' }) };
  expect(frases(primeiro).fala).toBe('Esse foi por montar o plano.');
  expect(frases({ ...primeiro, dia: { ...primeiro.dia, minutos: 20 } }).fala).toBe('Carimbado. Esse ninguém tira.');
});
