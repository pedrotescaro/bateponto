import { VERSOES } from '../banco';

jest.mock('expo-sqlite', () => ({}));

type Banco = { exec: (sql: string) => void; prepare: (sql: string) => { all: () => unknown[]; get: () => unknown; run: (...v: string[]) => void } };
const { DatabaseSync } = jest.requireActual<{ DatabaseSync: new (onde: string) => Banco }>('node:sqlite');

/** Quem já usava o app abre a versão nova e encontra tudo. */
test('passar da versão 1 pra última guarda os estudos que já existiam', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(VERSOES[0]);
  const colunas = (db.prepare('PRAGMA table_info(blocos)').all() as { name: string; notnull: number; dflt_value: string | null }[]).filter((c) => c.notnull && c.dflt_value === null);
  const valor = (c: string) => (/data/.test(c) ? '2026-12-30' : /id/.test(c) ? 'a' : 'Crase');
  db.prepare(`INSERT INTO blocos (${colunas.map((c) => c.name).join(', ')}) VALUES (${colunas.map(() => '?').join(', ')})`).run(...colunas.map((c) => valor(c.name)));
  const antes = db.prepare('SELECT * FROM blocos').get() as object;
  for (const v of VERSOES.slice(1)) db.exec(v);
  expect(db.prepare('SELECT * FROM blocos').get()).toEqual({ ...antes, minutos: 45, tipo: null, prova: null });
  expect(db.prepare('SELECT * FROM subtarefas').all()).toEqual([]);
  expect(db.prepare('SELECT * FROM topicos').all()).toEqual([]);
});

test('a migração separa matérias homônimas sem adivinhar a prova de uma sessão livre', () => {
  const db = new DatabaseSync(':memory:');
  for (const v of VERSOES.slice(0, 4)) db.exec(v);
  db.exec(`INSERT INTO blocos(id, data, titulo, materia, topico, atualizado_em) VALUES
    ('a','2026-12-23','A','Física','enem|Física|Calor','x'), ('b','2026-12-23','B','Física','outra|Física|Calor','x');
    INSERT INTO sessoes(id, data, bloco_id, minutos, atualizado_em) VALUES
    ('1','2026-12-23','a',30,'x'),('2','2026-12-23','b',10,'x'),('3','2026-12-23',NULL,5,'x');`);
  for (const v of VERSOES.slice(4)) db.exec(v);
  db.exec("UPDATE blocos SET materia = 'Outra'");
  expect(db.prepare('SELECT prova, materia, minutos FROM sessoes ORDER BY id').all()).toEqual([
    { prova: 'enem', materia: 'Física', minutos: 30 }, { prova: 'outra', materia: 'Física', minutos: 10 }, { prova: null, materia: null, minutos: 5 },
  ]);
});

test('a versão 4 guarda os lembretes antigos e aceita bilhete sem data', () => {
  const db = new DatabaseSync(':memory:');
  for (const v of VERSOES.slice(0, 3)) db.exec(v);
  db.exec("INSERT INTO lembretes (id, data, hora, titulo, feito_em, atualizado_em, apagado_em) VALUES ('a', '2026-12-26', '08:00', 'Remédio', NULL, 'x', NULL), ('b', '2026-12-20', NULL, 'Boleto', '2026-12-21', 'y', 'z')");
  db.exec(VERSOES[3]);
  const novo = { nota: '', repete: null, assunto: '' };
  expect(db.prepare('SELECT * FROM lembretes ORDER BY id').all()).toEqual([
    { id: 'a', titulo: 'Remédio', data: '2026-12-26', hora: '08:00', feito_em: null, criado_em: 'x', atualizado_em: 'x', apagado_em: null, ...novo },
    { id: 'b', titulo: 'Boleto', data: '2026-12-20', hora: null, feito_em: '2026-12-21', criado_em: 'y', atualizado_em: 'y', apagado_em: 'z', ...novo },
  ]);
  db.exec("INSERT INTO lembretes (id, titulo, criado_em, atualizado_em) VALUES ('c', 'Senha do wifi', 'x', 'x')");
  expect(db.prepare("SELECT data FROM lembretes WHERE id = 'c'").get()).toEqual({ data: null });
});
