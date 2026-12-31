import { cliente } from '@/conta/cliente';
import { arquivo } from '../memoria';
import { sincronizarTico } from '../nuvem';

jest.mock('expo-sqlite/kv-store', () => {
  const db = new Map<string, string>();
  return {
    setItemSync: (k: string, v: string) => db.set(k, v),
    getItemSync: (k: string) => db.get(k) ?? null,
    removeItemSync: (k: string) => db.delete(k),
  };
});

jest.mock('@/conta/cliente', () => ({
  cliente: { rpc: jest.fn() },
}));

test('chamada concorrente durante voo agenda nova rodada e entrega alterações feitas no meio', async () => {
  const conta = '00000000-0000-4000-8000-000000000099';
  const dados = new Map<string, { chave: string; valor: unknown; versao: number; quando: number }>();
  let liberarPrimeira!: () => void;
  const primeiraEmVoo = new Promise<void>((r) => {
    liberarPrimeira = r;
  });
  let chamadas = 0;

  (cliente!.rpc as jest.Mock).mockImplementation((_fn: string, args: { conhecidas: Record<string, number>; mudancas: { chave: string; valor: unknown }[] }) => ({
    abortSignal: async () => {
      chamadas++;
      if (chamadas === 1) await primeiraEmVoo;
      for (const { chave, valor } of args.mudancas) {
        const ant = dados.get(chave);
        if (!ant || (ant.valor !== null && (args.conhecidas[chave] === ant.versao || valor === null || valor === false))) {
          dados.set(chave, { chave, valor, versao: (ant?.versao ?? 0) + 1, quando: Date.now() });
        }
      }
      const resposta = [...dados.values()].filter(
        (d) => d.versao !== args.conhecidas[d.chave] || args.mudancas.some((m) => m.chave === d.chave),
      );
      return { data: resposta, error: null };
    },
  }));

  // Inicia um pull inicial e, enquanto ele aguarda na rede, grava permissão e conversa com cartão.
  const voo1 = sincronizarTico(conta);
  await Promise.resolve();
  const banco = arquivo(conta);
  banco.aceita(true);
  banco.salva(101, [
    { id: 1, autor: 'Você', mensagem: 'Monta minha semana' },
    {
      id: 2,
      autor: 'Tico',
      mensagem: 'Plano salvo',
      cartao: {
        titulo: 'Semana',
        subtitulo: '29/12 a 04/01',
        blocos: [{ data: '2026-12-29', inicio: 1140, dura: 45, titulo: 'Crase', materia: 'Português', tipo: 'teoria' }],
      },
    },
  ]);
  const voo2 = sincronizarTico(conta);
  liberarPrimeira();

  const [ok1, ok2] = await Promise.all([voo1, voo2]);
  expect(ok1).toBe(true);
  expect(ok2).toBe(true);
  expect(banco.pendente()).toBe(false);
  expect(dados.get('ia')?.valor).toBe(true);
  expect(dados.get('101')?.versao).toBe(1);
});
