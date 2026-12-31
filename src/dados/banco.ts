import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

// Uma entrada por versão. Nunca mude uma que já saiu: acrescente outra no fim.
// Todo id nasce no aparelho. `atualizado_em` e `apagado_em` existem pra sincronizar depois.
export const VERSOES = [
  `CREATE TABLE dias (data TEXT PRIMARY KEY NOT NULL, meta_min INTEGER NOT NULL, resultado TEXT, atualizado_em TEXT NOT NULL);
   CREATE TABLE sessoes (id TEXT PRIMARY KEY NOT NULL, data TEXT NOT NULL, inicio TEXT, minutos INTEGER NOT NULL, bloco_id TEXT, atualizado_em TEXT NOT NULL, apagado_em TEXT);
   CREATE INDEX sessoes_data ON sessoes (data);
   CREATE TABLE blocos (id TEXT PRIMARY KEY NOT NULL, data TEXT NOT NULL, hora TEXT, titulo TEXT NOT NULL, materia TEXT NOT NULL DEFAULT '', topico TEXT, feito_em TEXT, atualizado_em TEXT NOT NULL, apagado_em TEXT);
   CREATE TABLE lembretes (id TEXT PRIMARY KEY NOT NULL, data TEXT NOT NULL, hora TEXT, titulo TEXT NOT NULL, feito_em TEXT, atualizado_em TEXT NOT NULL, apagado_em TEXT);`,
  // O plano: quanto o estudo dura, de que tipo é, e as partes dele.
  `ALTER TABLE blocos ADD COLUMN minutos INTEGER NOT NULL DEFAULT 45;
   ALTER TABLE blocos ADD COLUMN tipo TEXT;
   CREATE TABLE subtarefas (id TEXT PRIMARY KEY NOT NULL, bloco_id TEXT NOT NULL, titulo TEXT NOT NULL, feita INTEGER NOT NULL DEFAULT 0, ordem INTEGER NOT NULL, atualizado_em TEXT NOT NULL, apagado_em TEXT);
   CREATE INDEX subtarefas_bloco ON subtarefas (bloco_id);
   CREATE INDEX blocos_data ON blocos (data);`,
  // Só o que a pessoa mexeu nos tópicos da prova. O resto vem do catálogo do app. `visto` nulo quer dizer que vale o que ela estudou.
  `CREATE TABLE topicos (id TEXT PRIMARY KEY NOT NULL, prova TEXT NOT NULL, materia TEXT NOT NULL, titulo TEXT NOT NULL, meu INTEGER NOT NULL DEFAULT 0, visto INTEGER, criado_em TEXT NOT NULL, atualizado_em TEXT NOT NULL, apagado_em TEXT);
   CREATE INDEX topicos_prova ON topicos (prova);`,
  // Lembrete sem data é bilhete, então a tabela precisa ser refeita. `lembrete_vezes` guarda cada dia resolvido de um que repete, e `feito_em` nulo ali é o que foi pulado.
  `CREATE TABLE lembretes_4 (id TEXT PRIMARY KEY NOT NULL, titulo TEXT NOT NULL, nota TEXT NOT NULL DEFAULT '', data TEXT, hora TEXT, repete TEXT, assunto TEXT NOT NULL DEFAULT '', feito_em TEXT, criado_em TEXT NOT NULL, atualizado_em TEXT NOT NULL, apagado_em TEXT);
   INSERT INTO lembretes_4 (id, titulo, data, hora, feito_em, criado_em, atualizado_em, apagado_em) SELECT id, titulo, data, hora, feito_em, atualizado_em, atualizado_em, apagado_em FROM lembretes;
   DROP TABLE lembretes;
   ALTER TABLE lembretes_4 RENAME TO lembretes;
   CREATE TABLE lembrete_vezes (lembrete_id TEXT NOT NULL, data TEXT NOT NULL, feito_em TEXT, atualizado_em TEXT NOT NULL, apagado_em TEXT, PRIMARY KEY (lembrete_id, data));`,
  // Na época dos blocos sem prova, só o identificador do tópico guardava a origem.
  `ALTER TABLE blocos ADD COLUMN prova TEXT;
   UPDATE blocos SET prova = substr(topico, 1, instr(topico, '|') - 1) WHERE instr(topico, '|') > 1;
   ALTER TABLE sessoes ADD COLUMN prova TEXT;
   ALTER TABLE sessoes ADD COLUMN materia TEXT;
   UPDATE sessoes SET (prova, materia) = (SELECT prova, materia FROM blocos WHERE id = sessoes.bloco_id);
   CREATE INDEX sessoes_prova ON sessoes(prova, materia) WHERE apagado_em IS NULL;`,
  `CREATE TABLE vinculo (id INTEGER PRIMARY KEY CHECK(id = 1), dono TEXT NOT NULL);
   CREATE TABLE perfil (id TEXT PRIMARY KEY, respostas TEXT NOT NULL, atualizado_em TEXT NOT NULL);`,
  `CREATE TABLE cartas (id TEXT PRIMARY KEY, prova TEXT NOT NULL, topico TEXT, materia TEXT NOT NULL, frente TEXT NOT NULL, verso TEXT NOT NULL, proxima_em TEXT NOT NULL, intervalo INTEGER NOT NULL, atualizado_em TEXT NOT NULL, apagado_em TEXT);
   CREATE INDEX cartas_fila ON cartas(proxima_em) WHERE apagado_em IS NULL;`,
  `ALTER TABLE vinculo ADD COLUMN primeira INTEGER NOT NULL DEFAULT 1;`,
];

async function abre(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync('bateponto.db');
  await db.execAsync('PRAGMA journal_mode = WAL');
  const v = (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version ?? 0;
  for (let i = v; i < VERSOES.length; i++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(VERSOES[i]);
      await db.execAsync(`PRAGMA user_version = ${i + 1}`);
    });
  }
  return db;
}

let aberto: Promise<SQLiteDatabase> | null = null;
let fila: Promise<unknown> = Promise.resolve();

/**
 * Uma operação por vez, na ordem em que foram pedidas. Sem isso, uma escrita solta entraria na transação da outra.
 * Se não abrir, tenta de novo na próxima chamada.
 */
export function noBanco<T>(f: (db: SQLiteDatabase) => Promise<T>): Promise<T> {
  const vez = fila.then(async () => {
    aberto ??= abre();
    try {
      return await f(await aberto);
    } catch (e) {
      await aberto.catch(() => (aberto = null));
      throw e;
    }
  });
  fila = vez.catch(() => {});
  return vez;
}

/** Id de 32 letras, que o Postgres aceita como uuid. */
export function novoId(): string {
  const b = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  return Array.from(b, (n) => n.toString(16).padStart(2, '0')).join('');
}
