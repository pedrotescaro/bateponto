import { formata } from '../formata';

test('separa título, passos e exemplo', () => {
  expect(formata('**Regra de três**\n1. Monte a **proporção**.\n2) Multiplique em cruz.\nExemplo: 2 está para 4.')).toEqual({
    titulo: 'Regra de três',
    desenho: expect.any(String),
    partes: [
      { tipo: 'passo', numero: '1', texto: 'Monte a **proporção**.' },
      { tipo: 'passo', numero: '2', texto: 'Multiplique em cruz.' },
      { tipo: 'exemplo', texto: '2 está para 4.' },
    ],
  });
});
test('frase solta não vira título', () => {
  expect(formata('Crase é a fusão de dois sons.')).toEqual({ titulo: undefined, desenho: undefined, partes: [{ tipo: 'texto', texto: 'Crase é a fusão de dois sons.' }] });
});
test('lista de coisas ganha uma figurinha por item, lista de estudo fica nos pontos', () => {
  const coisas = formata('Pra não esquecer\n- Tomar o remédio\n- Pagar a conta de luz\n- Dentista').partes.map((p) => p.desenho);
  expect(coisas).toEqual(['remedio', 'conta', 'dente']);
  expect(formata('Dicas\n- Leia em voz alta\n- Descanse bem').partes.every((p) => !p.desenho)).toBe(true);
});
test('texto cortado no meio não quebra', () => {
  for (let i = 0, t = '# Título\n1. **For'; i <= t.length; i++) expect(() => formata(t.slice(0, i))).not.toThrow();
});
