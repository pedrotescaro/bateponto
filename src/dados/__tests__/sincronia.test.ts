import { alteracoes, type Itens } from '../sincronia';
jest.mock('expo-sqlite', () => ({}));
const item = (id: string, dia: number) => ({
  tabela: 'sessoes' as const,
  chave: JSON.stringify([id]),
  dados: { id, atualizado_em: '2026-12-0' + dia + 'T01:00:00.000Z' },
});
test('concilia por item, preserva mudanças locais durante a rede e propaga exclusões', () => {
  const local: Itens = [item('a', 1), item('b', 3), item('c', 2)];
  const excluido = item('a', 2);
  const remotos = [{ ...excluido, dados: { ...excluido.dados, apagado_em: '2026-12-02' } }, item('b', 2), item('c', 2), item('d', 4)];
  expect(alteracoes(local, remotos)).toEqual([remotos[0], remotos[3]]);
  expect(alteracoes(remotos, remotos)).toEqual([]);
});
test('recusa tabela estranha, chave adulterada ou data inválida', () => {
  for (const x of [{ tabela: 'vinculo' }, { chave: 'outra' }, { dados: { id: 'a', atualizado_em: 'x' } }])
    expect(() => alteracoes([], [{ ...item('a', 1), ...x }])).toThrow();
});
