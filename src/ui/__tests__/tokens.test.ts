import { contraste, cores } from '../tokens';

test.each([
  ['texto no creme', cores.tinta, cores.creme],
  ['texto no rosa', cores.tinta, cores.rosa],
  ['texto no chiclete', cores.tinta, cores.chiclete],
  ['texto no mel', cores.tinta, cores.mel],
  ['texto na palha', cores.tinta, cores.palha],
  ['texto no amarelo', cores.tinta, cores.amarelo],
  ['texto na palavra marcada', cores.tinta, cores.marca],
  ['texto no blush', cores.tinta, cores.blush],
  ['apoio no rosa', cores.apagado, cores.rosa],
  ['branco no vinho', cores.papel, cores.vinho],
  ['apoio no vinho', cores.claro, cores.vinho],
  ['branco na noite', cores.papel, cores.noite],
  ['apoio no papel', cores.apagado, cores.papel],
  ['apoio no creme', cores.apagado, cores.creme],
  ['apoio na palha', cores.apagado, cores.palha],
])('%s passa de 4,5', (_, a, b) => {
  expect(contraste(a, b)).toBeGreaterThanOrEqual(4.5);
});

test('blush fica só pra tinta e forma grande no papel', () => {
  expect(contraste(cores.blush, cores.papel)).toBeGreaterThanOrEqual(3);
});
