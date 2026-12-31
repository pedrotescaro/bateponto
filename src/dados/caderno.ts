import { z } from 'zod';

import { diaDaSemana, somaDias } from '@/dominio/datas';
import { type Dia, type Dias, metaTrocada, type Resultado } from '@/dominio/dia';
import { type Lembrete, type Repete, repeteDoTexto, repeteEmTexto, type VezResolvida } from '@/dominio/lembretes';
import { type Bloco, type Passo, type Tipo, TIPOS } from '@/dominio/lista';
import { type TopicoMexido, vistosDe } from '@/dominio/provas';

import { CartaEsquema, type Carta } from '@/dominio/revisao';
import { noBanco, novoId } from './banco';

const DiaCru = z.object({ data: z.string(), meta: z.number(), minutos: z.number(), resultado: z.enum(['batido', 'nao_batido']).nullable() });
const ItemCru = z.object({ id: z.string(), titulo: z.string(), data: z.string(), hora: z.string().nullable(), feito_em: z.string().nullable() });
const BlocoCru = ItemCru.extend({ materia: z.string(), topico: z.string().nullable(), minutos: z.number(), tipo: z.enum(TIPOS).nullable().catch(null) });
const LembreteCru = z.object({ id: z.string(), titulo: z.string(), nota: z.string(), data: z.string().nullable(), hora: z.string().nullable(), repete: z.string().nullable(), assunto: z.string(), feito_em: z.string().nullable() });
const VezCrua = z.object({ lembrete: z.string(), data: z.string(), feito_em: z.string().nullable() });
const PassoCru = z.object({ id: z.string(), bloco: z.string(), titulo: z.string(), feita: z.number() });

const TopicoCru = z.object({ id: z.string(), prova: z.string(), materia: z.string(), titulo: z.string(), meu: z.number(), visto: z.number().nullable(), apagado_em: z.string().nullable() });
const TempoCru = z.object({ prova: z.string(), materia: z.string(), minutos: z.number() });

export type Caderno = {
  cartas: Carta[];
  dias: Dias;
  /** De todos os dias, passados e futuros. */
  blocos: Bloco[];
  /** Com data ou sem. Os feitos há muito tempo ficam só no banco. */
  lembretes: Lembrete[];
  /** Cada dia já resolvido dos que repetem. */
  resolvidas: VezResolvida[];
  /** Tópicos marcados à mão ou já estudados. */
  vistos: string[];
  /** O que a pessoa mexeu na lista das provas. */
  topicos: TopicoMexido[];
  /** Minutos estudados em cada matéria, desde o começo. */
  tempos: Record<string, number>;
};

const agora = () => new Date().toISOString();

/** Quanto tempo um lembrete feito ainda aparece, em dias. */
const FEITOS_ATE = 60;

/** O que todas as telas precisam. */
export const leCaderno = (hoje: string): Promise<Caderno> =>
  noBanco(async (db) => {
    const dias = await db.getAllAsync(
      `SELECT d.data, d.meta_min AS meta, d.resultado, COALESCE(SUM(s.minutos), 0) AS minutos
       FROM dias d LEFT JOIN sessoes s ON s.data = d.data AND s.apagado_em IS NULL GROUP BY d.data`,
    );
    const blocos = z.array(BlocoCru).parse(await db.getAllAsync('SELECT id, titulo, data, hora, feito_em, materia, topico, minutos, tipo FROM blocos WHERE apagado_em IS NULL'));
    const passos: Record<string, Passo[]> = {};
    for (const { bloco, feita, ...p } of z.array(PassoCru).parse(await db.getAllAsync('SELECT id, bloco_id AS bloco, titulo, feita FROM subtarefas WHERE apagado_em IS NULL ORDER BY ordem')))
      (passos[bloco] ??= []).push({ ...p, feito: feita === 1 });
    const lembretes = z
      .array(LembreteCru)
      .parse(await db.getAllAsync('SELECT id, titulo, nota, data, hora, repete, assunto, feito_em FROM lembretes WHERE apagado_em IS NULL AND (feito_em IS NULL OR feito_em >= ?) ORDER BY criado_em, rowid', somaDias(hoje, -FEITOS_ATE)))
      .map((l): Lembrete => ({ ...l, repete: repeteDoTexto(l.repete) }));
    // Um ano e pouco: o anual precisa saber se o último já foi resolvido.
    const resolvidas = z.array(VezCrua).parse(await db.getAllAsync('SELECT lembrete_id AS lembrete, data, feito_em FROM lembrete_vezes WHERE apagado_em IS NULL AND data >= ?', somaDias(hoje, -400)));
    const topicos = z
      .array(TopicoCru)
      .parse(await db.getAllAsync('SELECT id, prova, materia, titulo, meu, visto, apagado_em FROM topicos ORDER BY criado_em, rowid'))
      .map(({ apagado_em, meu, visto, ...t }): TopicoMexido => ({ ...t, meu: meu === 1, visto: visto === null ? null : visto === 1, escondido: !!apagado_em }));
    const tempos = z
      .array(TempoCru)
      .parse(await db.getAllAsync("SELECT prova, materia, SUM(minutos) AS minutos FROM sessoes WHERE apagado_em IS NULL AND prova IS NOT NULL AND materia <> '' GROUP BY prova, materia"));
    return {
      cartas:z.array(CartaEsquema).parse(await db.getAllAsync('SELECT * FROM cartas WHERE apagado_em IS NULL ORDER BY proxima_em, atualizado_em')),
      dias: Object.fromEntries(z.array(DiaCru).parse(dias).map((d): [string, Dia] => [d.data, d])),
      blocos: blocos.map((b) => ({ ...b, passos: passos[b.id] ?? [] })),
      lembretes,
      resolvidas,
      vistos: vistosDe(blocos, topicos),
      topicos,
      tempos: Object.fromEntries(tempos.map((t) => [JSON.stringify([t.prova, t.materia]), t.minutos])),
    };
  });

/**
 * Escreve a meta de cada dia que já passou e ainda não tinha registro, até hoje.
 * É isso que deixa mudar a meta sem reescrever o passado. O dia da abertura já nasce batido: a pessoa carimbou.
 */
export const garanteDias = (desde: string, hoje: string, metas: readonly number[]) =>
  noBanco((db) =>
    db.withTransactionAsync(async () => {
      const ultimo = await db.getFirstAsync<{ data: string | null }>('SELECT MAX(data) AS data FROM dias WHERE data <= ?', hoje);
      for (let d = ultimo?.data ? somaDias(ultimo.data, 1) : desde; d <= hoje; d = somaDias(d, 1)) await poeDia(db, d, metas[diaDaSemana(d)], d === desde ? 'batido' : null);
    }),
  );

type Db = Parameters<Parameters<typeof noBanco>[0]>[0];
const poeDia = (db: Db, data: string, meta: number, resultado: Resultado | null) =>
  db.runAsync('INSERT OR IGNORE INTO dias (data, meta_min, resultado, atualizado_em) VALUES (?, ?, ?, ?)', data, meta, resultado, agora());

export const marcaDia = (d: Dia, resultado: Resultado | null) =>
  noBanco(async (db) => {
    await poeDia(db, d.data, d.meta, null);
    await db.runAsync('UPDATE dias SET resultado = ?, atualizado_em = ? WHERE data = ?', resultado, agora(), d.data);
  });

export const poeMeta = (data: string, meta: number) =>
  noBanco(async (db) => {
    await poeDia(db, data, meta, null);
    await db.runAsync('UPDATE dias SET meta_min = ?, atualizado_em = ? WHERE data = ?', meta, agora(), data);
  });

/** Meta nova vale de hoje em diante. */
export const trocaMetas = (hoje: string, antigas: readonly number[], novas: readonly number[]) =>
  noBanco((db) =>
    db.withTransactionAsync(async () => {
      for (const { data, meta } of await db.getAllAsync<{ data: string; meta: number }>('SELECT data, meta_min AS meta FROM dias WHERE data >= ?', hoje)) {
        const d = diaDaSemana(data);
        await db.runAsync('UPDATE dias SET meta_min = ?, atualizado_em = ? WHERE data = ?', metaTrocada(meta, antigas[d], novas[d]), agora(), data);
      }
    }),
  );

const poeSessaoEm = (db: Db, id: string, data: string, inicio: string | null, minutos: number, bloco: string | null) =>
  db.runAsync('INSERT INTO sessoes (id, data, inicio, minutos, bloco_id, atualizado_em, prova, materia) VALUES (?, ?, ?, ?, ?, ?, (SELECT prova FROM blocos WHERE id = ?), (SELECT materia FROM blocos WHERE id = ?))', id, data, inicio, minutos, bloco, agora(), bloco, bloco);

/** Guarda um tempo de estudo no dia em que ele começou. Estudar tira o "não bati". */
export async function poeSessao(d: Dia, inicio: number | null, minutos: number, bloco: string | null, origem?: {prova:string;materia:string}): Promise<string> {
  const id = novoId();
  await noBanco((db) =>
    db.withTransactionAsync(async () => {
      await poeDia(db, d.data, d.meta, null);
      await db.runAsync("UPDATE dias SET resultado = NULL, atualizado_em = ? WHERE data = ? AND resultado = 'nao_batido'", agora(), d.data);
      await poeSessaoEm(db, id, d.data, inicio === null ? null : new Date(inicio).toISOString(), minutos, bloco);
      if (!bloco && origem) await db.runAsync('UPDATE sessoes SET prova=?, materia=? WHERE id=?', origem.prova, origem.materia, id);
    }),
  );
  return id;
}

/** Desfazer também recupera o "não bati" que a sessão havia tirado. */
export const tiraSessao = (id: string, antes: Dia) =>
  noBanco((db) =>
    db.withTransactionAsync(async () => {
      await db.runAsync('UPDATE sessoes SET apagado_em = ?, atualizado_em = ? WHERE id = ?', agora(), agora(), id);
      if (antes.resultado === 'nao_batido') {
        await db.runAsync("UPDATE dias SET resultado = 'nao_batido', atualizado_em = ? WHERE data = ? AND resultado IS NULL", agora(), antes.data);
      }
    }),
  );

/** Correção à mão: o que a pessoa escreveu passa a ser o total do dia. */
export const corrigeDia = (d: Dia, minutos: number, resultado: Resultado | null) =>
  noBanco((db) =>
    db.withTransactionAsync(async () => {
      await poeDia(db, d.data, d.meta, null);
      await db.runAsync('UPDATE dias SET resultado = ?, atualizado_em = ? WHERE data = ?', resultado, agora(), d.data);
      if (minutos === d.minutos) return;
      // Diminua primeiro o último registro, sem perder a origem dos demais.
      if (minutos < d.minutos) {
        let falta = d.minutos - minutos;
        const sessoes = await db.getAllAsync<{ id: string; minutos: number }>('SELECT id, minutos FROM sessoes WHERE data = ? AND apagado_em IS NULL ORDER BY atualizado_em DESC, rowid DESC', d.data);
        for (const s of sessoes) {
          if (falta <= 0) break;
          if (s.minutos <= falta) await db.runAsync('UPDATE sessoes SET apagado_em = ?, atualizado_em = ? WHERE id = ?', agora(), agora(), s.id);
          else await db.runAsync('UPDATE sessoes SET minutos = minutos - ?, atualizado_em = ? WHERE id = ?', falta, agora(), s.id);
          falta -= s.minutos;
        }
        return;
      }
      const novos = minutos - d.minutos;
      if (novos > 0) await poeSessaoEm(db, novoId(), d.data, null, novos, null);
    }),
  );

export const guardaCarta = (carta:Carta) => noBanco(db=>{
  const c=CartaEsquema.parse(carta);
  return db.runAsync('INSERT OR REPLACE INTO cartas (id,prova,topico,materia,frente,verso,proxima_em,intervalo,atualizado_em) VALUES (?,?,?,?,?,?,?,?,?)',
    c.id,c.prova,c.topico,c.materia,c.frente,c.verso,c.proxima_em,c.intervalo,agora());
});
export const tiraCarta = (id:string)=>noBanco(db=>db.runAsync('UPDATE cartas SET apagado_em=?, atualizado_em=? WHERE id=?',agora(),agora(),id));

export type Lista = 'blocos' | 'lembretes';
/** Hora estragada no banco apaga o dia inteiro da tela. Melhor não guardar e avisar. */
const horaCerta = (h: string | null) => {
  if (h !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(h)) throw new Error(`Hora que não existe: ${h}`);
  return h;
};
export type Rascunho = { prova?: string; titulo: string; data: string; hora: string | null; materia?: string; topico?: string | null; minutos?: number; tipo?: Tipo | null };

const poeBlocoEm = (db: Db, id: string, r: Rascunho) =>
  db.runAsync(
    'INSERT INTO blocos (id, titulo, data, hora, materia, topico, minutos, tipo, atualizado_em, prova) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ...[id, r.titulo, r.data, horaCerta(r.hora), r.materia ?? '', r.topico ?? null, r.minutos ?? 45, r.tipo ?? null, agora(), r.topico?.split('|')[0] ?? r.prova ?? null],
  );

/** Horários novos: id do bloco e a hora em que ele começa. */
export type Horas = Readonly<Record<string, string | null>>;
const poeHorasEm = async (db: Db, horas: Horas) => {
  for (const [id, hora] of Object.entries(horas)) await db.runAsync('UPDATE blocos SET hora = ?, atualizado_em = ? WHERE id = ?', horaCerta(hora), agora(), id);
};
export const poeHoras = (horas: Horas) => noBanco((db) => db.withTransactionAsync(() => poeHorasEm(db, horas)));

/** Vários estudos de uma vez, ou nenhum se der errado no meio. `empurra` são os que saíram do lugar pra eles caberem. */
export async function poeBlocos(novos: readonly Rascunho[], empurra: Horas = {}): Promise<string[]> {
  const ids = novos.map(novoId);
  await noBanco((db) =>
    db.withTransactionAsync(async () => {
      for (const [i, r] of novos.entries()) await poeBlocoEm(db, ids[i], r);
      await poeHorasEm(db, empurra);
    }),
  );
  return ids;
}

/** Reagenda o lote inteiro ou nenhum. Uma mudança concorrente invalida a proposta. */
export const remarcaBlocos = (mudancas: readonly {id:string; de:{data:string;hora:string|null}; para:{data:string;hora:string|null}}[]) =>
  noBanco(db=>db.withTransactionAsync(async()=>{
    for(const {id,de,para} of mudancas){
      const res=await db.runAsync('UPDATE blocos SET data=?, hora=?, atualizado_em=? WHERE id=? AND data=? AND hora IS ? AND feito_em IS NULL AND apagado_em IS NULL',para.data,horaCerta(para.hora),agora(),id,de.data,de.hora);
      if(res.changes!==1)throw Error('O plano mudou');
    }
  }));

export const mudaBloco = (id: string, r: Rascunho, empurra: Horas = {}) =>
  noBanco((db) =>
    db.withTransactionAsync(async () => {
      await db.runAsync(
        'UPDATE blocos SET titulo = ?, data = ?, hora = ?, materia = ?, topico = ?, minutos = ?, tipo = ?, atualizado_em = ? WHERE id = ?',
        ...[r.titulo, r.data, horaCerta(r.hora), r.materia ?? '', r.topico ?? null, r.minutos ?? 45, r.tipo ?? null, agora(), id],
      );
      await poeHorasEm(db, empurra);
    }),
  );

/** Some da tela, mas fica guardado: dá pra desfazer. */
export const apagaBlocos = (ids: readonly string[]) =>
  noBanco((db) =>
    db.withTransactionAsync(async () => {
      for (const id of ids) await db.runAsync('UPDATE blocos SET apagado_em = ?, atualizado_em = ? WHERE id = ?', agora(), agora(), id);
    }),
  );

export const poePasso = (bloco: string, titulo: string) =>
  noBanco((db) =>
    db.runAsync(
      'INSERT INTO subtarefas (id, bloco_id, titulo, ordem, atualizado_em) SELECT ?, ?, ?, COALESCE(MAX(ordem), 0) + 1, ? FROM subtarefas WHERE bloco_id = ?',
      ...[novoId(), bloco, titulo, agora(), bloco],
    ),
  );
export const fazPasso = (id: string, feito: boolean) => noBanco((db) => db.runAsync('UPDATE subtarefas SET feita = ?, atualizado_em = ? WHERE id = ?', feito ? 1 : 0, agora(), id));
export const apagaPasso = (id: string) => noBanco((db) => db.runAsync('UPDATE subtarefas SET apagado_em = ?, atualizado_em = ? WHERE id = ?', agora(), agora(), id));

export const fazBloco = (id: string, feito_em: string | null) =>
  noBanco((db) =>
    db.withTransactionAsync(async () => {
      await db.runAsync('UPDATE blocos SET feito_em = ?, atualizado_em = ? WHERE id = ?', feito_em, agora(), id);
      // Terminou de estudar um tópico que tinha desmarcado antes: volta a valer o estudo.
      if (feito_em) await db.runAsync('UPDATE topicos SET visto = NULL, atualizado_em = ? WHERE visto = 0 AND id = (SELECT topico FROM blocos WHERE id = ?)', agora(), id);
    }),
  );

export type RascunhoDeLembrete = { titulo: string; nota: string; data: string | null; hora: string | null; repete: Repete | null; assunto: string };
/** Hora ou repetição sem dia não tem quando avisar. */
const camposDoLembrete = (r: RascunhoDeLembrete) => {
  if (!r.data && (r.hora || r.repete)) throw new Error('Lembrete com hora precisa de um dia');
  return [r.titulo, r.nota, r.data, horaCerta(r.hora), repeteEmTexto(r.repete), r.assunto, agora()];
};

export async function poeLembrete(r: RascunhoDeLembrete): Promise<string> {
  const id = novoId();
  await noBanco((db) => db.runAsync('INSERT INTO lembretes (titulo, nota, data, hora, repete, assunto, atualizado_em, criado_em, id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', ...camposDoLembrete(r), agora(), id));
  return id;
}

export const mudaLembrete = (id: string, r: RascunhoDeLembrete) =>
  noBanco((db) => db.runAsync('UPDATE lembretes SET titulo = ?, nota = ?, data = ?, hora = ?, repete = ?, assunto = ?, atualizado_em = ? WHERE id = ?', ...camposDoLembrete(r), id));

export const fazLembrete = (id: string, feito_em: string | null) => noBanco((db) => db.runAsync('UPDATE lembretes SET feito_em = ?, atualizado_em = ? WHERE id = ?', feito_em, agora(), id));

/** Um dia de um lembrete que repete: feito, pulado (`feito_em` nulo) ou em aberto de novo. */
export const resolveVez = (id: string, data: string, como: { feito_em: string | null } | null) =>
  noBanco((db) =>
    db.runAsync(
      `INSERT INTO lembrete_vezes (lembrete_id, data, feito_em, atualizado_em, apagado_em) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (lembrete_id, data) DO UPDATE SET feito_em = excluded.feito_em, atualizado_em = excluded.atualizado_em, apagado_em = excluded.apagado_em`,
      ...[id, data, como?.feito_em ?? null, agora(), como ? null : agora()],
    ),
  );

export type DadosDoTopico = Pick<TopicoMexido, 'id' | 'prova' | 'materia' | 'titulo' | 'meu'>;
const garanteTopico = (db: Db, t: DadosDoTopico) =>
  db.runAsync('INSERT OR IGNORE INTO topicos (id, prova, materia, titulo, meu, criado_em, atualizado_em) VALUES (?, ?, ?, ?, ?, ?, ?)', t.id, t.prova, t.materia, t.titulo, t.meu ? 1 : 0, agora(), agora());

export const marcaTopico = (t: DadosDoTopico, visto: boolean | null) =>
  noBanco((db) =>
    db.withTransactionAsync(async () => {
      await garanteTopico(db, t);
      await db.runAsync('UPDATE topicos SET visto = ?, atualizado_em = ? WHERE id = ?', visto === null ? null : visto ? 1 : 0, agora(), t.id);
    }),
  );

/** Pôr um tópico da pessoa, tirar da lista ou trazer de volta. Nada é apagado de verdade. */
export const mostraTopicos = (lista: readonly DadosDoTopico[], mostra: boolean) =>
  noBanco((db) =>
    db.withTransactionAsync(async () => {
      for (const t of lista) {
        await garanteTopico(db, t);
        await db.runAsync('UPDATE topicos SET apagado_em = ?, atualizado_em = ? WHERE id = ?', mostra ? null : agora(), agora(), t.id);
      }
    }),
  );

/** Some da tela, mas fica guardado: dá pra desfazer. */
export const apagaItem = (lista: Lista, id: string, apaga: boolean) => noBanco((db) => db.runAsync(`UPDATE ${lista} SET apagado_em = ?, atualizado_em = ? WHERE id = ?`, apaga ? agora() : null, agora(), id));
