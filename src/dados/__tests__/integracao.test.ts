import { INICIAL } from '@/dominio/abertura';
import { corrigeDia, garanteDias, leCaderno, poeBlocos, poeSessao } from '../caderno';
import { copia, recebe, sincroniza, vincula } from '../sincronia';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: async () => {
    const { DatabaseSync } = jest.requireActual('node:sqlite');
    const db = new DatabaseSync(':memory:');
    return {
      execAsync: async (sql: string) => db.exec(sql),
      getFirstAsync: async (sql: string, ...a: unknown[]) => db.prepare(sql).get(...a),
      getAllAsync: async (sql: string, ...a: unknown[]) => db.prepare(sql).all(...a),
      runAsync: async (sql: string, ...a: unknown[]) => db.prepare(sql).run(...a.flat()),
      withTransactionAsync: async (f: () => Promise<void>) => {
        db.exec('BEGIN');
        try {
          await f();
          db.exec('COMMIT');
        } catch (e) {
          db.exec('ROLLBACK');
          throw e;
        }
      },
    };
  },
}));

const hoje = '2026-12-28';
const r = { ...INICIAL, concluida_em: hoje, nome: 'Bia' };
test('dois estudos homônimos, edição, cópia, erro atômico e reconexão', async () => {
  await garanteDias(hoje, hoje, [45, 45, 45, 45, 45, 45, 45]);
  const dia = (await leCaderno(hoje)).dias[hoje];
  const [a, b] = await poeBlocos(['enem', 'outra'].map((prova) => ({ data: hoje, hora: null, materia: 'Física', titulo: 'Força', prova })));
  await poeSessao(dia, null, 20, a);
  await poeSessao(dia, null, 30, b);
  await corrigeDia({ ...dia, minutos: 50 }, 40, null);
  expect((await leCaderno(hoje)).tempos).toEqual({ '["enem","Física"]': 20, '["outra","Física"]': 20 });
  const backup = await copia(r);
  const novo = backup.find((i) => i.tabela === 'dias')!;
  novo.dados.atualizado_em = '2030-01-01T00:00:00.000Z';
  novo.dados.meta_min = 70;
  const errado = backup.find((i) => i.tabela === 'sessoes')!;
  errado.dados.atualizado_em = novo.dados.atualizado_em;
  errado.dados.minutos = -20;
  await expect(recebe([novo, errado])).rejects.toThrow();
  expect((await leCaderno(hoje)).dias[hoje].meta).toBe(45);
  await recebe([novo]);
  expect((await leCaderno(hoje)).dias[hoje].meta).toBe(70);
  await vincula('a');
  await expect(vincula('b')).rejects.toThrow();
  const rede = jest.fn().mockRejectedValueOnce(Error('Sem rede'));
  await expect(sincroniza('b', r, rede)).rejects.toThrow();
  expect(rede).not.toHaveBeenCalled();
  await expect(sincroniza('a', r, rede)).rejects.toThrow('Sem rede');
  const resultado = await sincroniza('a', r, async (itens) => {
    expect(itens.filter((i) => i.tabela === 'sessoes')).toHaveLength(2);
    const perfil = itens.find((i) => i.tabela === 'perfil')!;
    expect(perfil.dados.atualizado_em).toContain('1970-');
    return [{ ...perfil, dados: { ...perfil.dados, respostas: JSON.stringify({ ...r, nome: 'Pedro' }), atualizado_em: '2026-01-01T00:00:00.000Z' } }];
  });
  expect(resultado.recebido?.nome).toBe('Pedro');
  expect((await sincroniza('a', r, async (itens) => itens)).mudou).toBe(false);
});
