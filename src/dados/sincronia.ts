import { z } from 'zod';
import { RespostasEsquema, type Respostas } from '@/dominio/abertura';
import { CartaEsquema } from '@/dominio/revisao';
import { HORA } from '@/dominio/datas';
import { TIPOS } from '@/dominio/lista';
import { noBanco } from './banco';

const tabelas = ['perfil', 'dias', 'sessoes', 'blocos', 'subtarefas', 'topicos', 'lembretes', 'lembrete_vezes', 'cartas'] as const;
type Tabela = (typeof tabelas)[number];
type Linha = Record<string, string | number | null>;
type Db = Parameters<Parameters<typeof noBanco>[0]>[0];
const pacote = z.array(
  z.object({
    tabela: z.enum(tabelas),
    chave: z.string(),
    dados: z.record(z.string(), z.union([z.string(), z.number(), z.null()])),
  }),
);
// O conteúdo de uma cópia é entrada externa, inclusive quando veio da própria conta.
const dia = z.iso.date();
const hora = z.string().regex(HORA).nullable();
const identificador = z.string().min(1).max(2048);
const binario = z.union([z.literal(0), z.literal(1)]);
const item = z.object({ id: identificador, apagado_em: z.string().nullable() });
const texto = z.string();
const formatos = {
  perfil: z.object({ id: z.literal('eu'), respostas: texto }),
  dias: z.object({ data: dia, meta_min: z.number().int().nonnegative(), resultado: z.enum(['batido', 'nao_batido']).nullable() }),
  sessoes: item.extend({
    data: dia,
    minutos: z.number().int().positive(),
    inicio: texto.nullable(),
    bloco_id: texto.nullable(),
    prova: texto.nullable(),
    materia: texto.nullable(),
  }),
  blocos: item.extend({
    data: dia,
    hora,
    titulo: texto,
    materia: texto,
    topico: texto.nullable(),
    tipo: z.enum(TIPOS).nullable(),
    minutos: z.number().int().positive().max(1440),
    feito_em: dia.nullable(),
    prova: texto.nullable(),
  }),
  lembretes: item
    .extend({
      data: dia.nullable(),
      hora,
      titulo: texto,
      assunto: texto,
      nota: texto,
      repete: z
        .string()
        .regex(/^(mes|ano|[0-6]{1,7})$/)
        .nullable(),
      feito_em: dia.nullable(),
    })
    .refine((l) => l.data || (!l.hora && !l.repete)),
  subtarefas: item.extend({ bloco_id: identificador, titulo: texto, feita: binario, ordem: z.number().int() }),
  topicos: item.extend({ prova: texto, materia: texto, titulo: texto, meu: binario, visto: binario.nullable() }),
  lembrete_vezes: z.object({ lembrete_id: identificador, data: dia, feito_em: dia.nullable() }),
  cartas: CartaEsquema,
};
export type Itens = z.infer<typeof pacote>;

function chave(t: Tabela, d: Linha) {
  return JSON.stringify(t === 'dias' ? [d.data] : t === 'lembrete_vezes' ? [d.lembrete_id, d.data] : [d.id]);
}

async function ler(db: Db) {
  const itens: Itens = [];
  for (const tabela of tabelas) {
    const linhas = await db.getAllAsync<Linha>('SELECT * FROM ' + tabela);
    for (const dados of linhas) itens.push({ tabela, chave: chave(tabela, dados), dados });
  }
  return itens;
}

export function alteracoes(local: Itens, remoto: unknown) {
  const porId = new Map(local.map((i) => [i.tabela + i.chave, i.dados.atualizado_em]));
  return pacote.parse(remoto).filter(({ tabela, chave: id, dados }) => {
    const carimbo = dados.atualizado_em;
    if (typeof carimbo !== 'string' || !Number.isFinite(Date.parse(carimbo)) || id !== chave(tabela, dados)) throw Error('Registro inválido');
    const antes = porId.get(tabela + id);
    return !antes || Date.parse(carimbo) > Date.parse(String(antes));
  });
}

export const donoLocal = () => noBanco(async (db) => (await db.getFirstAsync<{ dono: string }>('SELECT dono FROM vinculo'))?.dono);

// Consentimento explícito antes da primeira cópia. Sair da sessão não
// permite anexar o caderno a outra pessoa.
export const vincula = (uid: string) =>
  noBanco(async (db) => {
    await db.runAsync('INSERT OR IGNORE INTO vinculo (id,dono) VALUES (1, ?)', uid);
    if ((await db.getFirstAsync<{ dono: string }>('SELECT dono FROM vinculo'))?.dono !== uid) throw Error('Outro caderno');
  });

export const copia = async (perfil: Respostas) => {
  return noBanco(async (db) => {
    await db.runAsync("INSERT OR IGNORE INTO perfil VALUES ('eu', ?, ?)", JSON.stringify(perfil), new Date().toISOString());
    return ler(db);
  });
};

export async function sincroniza(uid: string, perfil: Respostas, envia: (itens: Itens) => Promise<unknown>) {
  const vinculo = await noBanco((db) => db.getFirstAsync<{ dono: string; primeira: number }>('SELECT * FROM vinculo'));
  if (vinculo?.dono !== uid) throw Error('Conta diferente');
  const antes = await copia(perfil);
  // Em uma instalação nova o perfil recém-preenchido e o primeiro ponto não
  // devem substituir o histórico da outra instalação. Se falhar, repete a leitura.
  const iniciais = vinculo.primeira ? antes.filter((i) => i.tabela === 'perfil' || (i.tabela === 'dias' && i.dados.data === perfil.concluida_em)) : [];
  const remoto = await envia(antes.map((i) => (iniciais.includes(i) ? { ...i, dados: { ...i.dados, atualizado_em: '1970-01-01T00:00:00.000Z' } } : i)));
  return recebe(remoto, iniciais, uid);
}

export function recebe(remoto: unknown, iniciais: Itens = [], uid?: string) {
  // Não segure a fila do SQLite enquanto espera pela rede. Compare de novo
  // para não desfazer uma edição local feita durante o envio.
  return noBanco(async (db) => {
    const agora = await ler(db);
    const manter = agora.filter((i) => !iniciais.some((x) => x.tabela === i.tabela && x.chave === i.chave && x.dados.atualizado_em === i.dados.atualizado_em));
    const novos = alteracoes(manter, remoto).filter((i) => i.dados.atualizado_em !== '1970-01-01T00:00:00.000Z');
    let recebido: Respostas | undefined;
    const campos = new Map<Tabela, string[]>();
    await db.withTransactionAsync(async () => {
      for (const { tabela, dados } of novos) {
        formatos[tabela].parse(dados);
        if (tabela === 'perfil') {
          recebido = RespostasEsquema.parse(JSON.parse(String(dados.respostas)));
          if (!recebido.concluida_em) throw Error('Perfil incompleto');
        }
        if (!campos.has(tabela)) {
          const info = await db.getAllAsync<{ name: string }>('PRAGMA table_info(' + tabela + ')');
          campos.set(
            tabela,
            info.map((c) => c.name),
          );
        }
        // Os nomes das colunas vêm exclusivamente do esquema local.
        const nomes = campos.get(tabela)!;
        if (Object.keys(dados).length !== nomes.length || nomes.some((n) => !(n in dados))) throw Error('Versão incompatível');
        await db.runAsync(
          'INSERT OR REPLACE INTO ' + tabela + ' (' + nomes.join(',') + ') VALUES (' + nomes.map(() => '?').join(',') + ')',
          nomes.map((n) => dados[n]),
        );
      }
      if (uid && iniciais.length) await db.runAsync('UPDATE vinculo SET primeira=0 WHERE dono=?', uid);
    });
    return { mudou: novos.length > 0, recebido };
  });
}
