import type { Respostas } from './abertura';
import { diasEntre } from './datas';
import { idDoTopico } from './estudo';
import type { Bloco } from './lista';

export type Prova = Respostas['prova'];

/** O que a pessoa mexeu num tópico. `visto` nulo quer dizer que vale o que ela estudou. */
export type TopicoMexido = { id: string; prova: string; materia: string; titulo: string; /** Ela que pôs, não veio do edital. */ meu: boolean; visto: boolean | null; escondido: boolean };
export type TopicoDaProva = { id: string; titulo: string; visto: boolean; meu: boolean };
export type MateriaDaProva = { nome: string; topicos: TopicoDaProva[]; /** Os que ela tirou da lista. */ escondidos: string[] };
type MateriaDoCatalogo = { nome: string; topicos: readonly string[]; questoes?: number };

export const temProva = (p: Prova) => p.modelo !== '' || p.nome.trim() !== '';

/** O nome desta prova dentro dos ids de tópico. Prova digitada tem um só dela, pra uma não misturar com a outra. */
export const chaveDaProva = (p: Prova) => (p.modelo && p.modelo !== 'outro' ? p.modelo : p.id ? `outro-${p.id}` : 'outro');

/** Visto é o que a pessoa marcou ou o que ela já terminou de estudar. Desmarcar à mão vale mais que o estudo antigo. */
export function vistosDe(blocos: readonly Pick<Bloco, 'topico' | 'feito_em'>[], mexidos: readonly TopicoMexido[]): string[] {
  const vistos = new Set(blocos.flatMap((b) => (b.topico && b.feito_em ? [b.topico] : [])));
  for (const t of mexidos) {
    if (t.visto) vistos.add(t.id);
    else if (t.visto === false) vistos.delete(t.id);
  }
  return [...vistos];
}

/** A lista do catálogo com o que a pessoa pôs, tirou e marcou por cima. Atualizar o catálogo não mexe no que é dela. */
export function listaDaProva(prova: string, catalogo: readonly MateriaDoCatalogo[], mexidos: readonly TopicoMexido[], vistos: ReadonlySet<string>): MateriaDaProva[] {
  const daqui = mexidos.filter((t) => t.prova === prova);
  const escondidos = new Set(daqui.filter((t) => t.escondido).map((t) => t.id));
  const meus = daqui.filter((t) => t.meu);
  const nomes = [...new Set([...catalogo.map((m) => m.nome), ...meus.filter((t) => !t.escondido).map((t) => t.materia)])];
  return nomes.map((nome) => {
    const doEdital = catalogo.find((m) => m.nome === nome)?.topicos ?? [];
    const dela = meus.filter((t) => t.materia === nome && !doEdital.includes(t.titulo)).map((t) => t.titulo);
    const todos = [...doEdital.map((titulo) => ({ titulo, meu: false })), ...dela.map((titulo) => ({ titulo, meu: true }))].map((t) => ({ ...t, id: idDoTopico(prova, nome, t.titulo) }));
    return {
      nome,
      topicos: todos.filter((t) => !escondidos.has(t.id)).map((t) => ({ ...t, visto: vistos.has(t.id) })),
      // O que ela mesma pôs e tirou não volta sozinho.
      escondidos: todos.filter((t) => escondidos.has(t.id) && !t.meu).map((t) => t.id),
    };
  });
}

export const quantosVistos = (m: MateriaDaProva) => m.topicos.filter((t) => t.visto).length;

type Parte = { nome: string; questoes: number; peso: number; materias: readonly string[] };
export type Fatia = { nome: string; materias: readonly string[]; questoes: number; /** Porcentagem da objetiva. */ fatia: number };

/** Quanto cada matéria vale na objetiva, pelas questões e pesos do edital. Quando ele não separa as questões, as matérias ficam juntas. */
export function quantoVale(objetiva: readonly Parte[], catalogo: readonly MateriaDoCatalogo[]): Fatia[] {
  const total = objetiva.reduce((s, p) => s + p.peso, 0);
  const questoes = (nome: string) => catalogo.find((m) => m.nome === nome)?.questoes;
  return objetiva
    .flatMap((p) => {
      const daParte = (p.peso / total) * 100;
      if (p.materias.length === 1) return [{ nome: p.materias[0], materias: p.materias, questoes: p.questoes, fatia: daParte }];
      const separadas = p.materias.map((nome) => ({ nome, materias: [nome], questoes: questoes(nome) ?? 0 }));
      if (separadas.some((m) => !m.questoes)) return [{ nome: p.nome, materias: p.materias, questoes: p.questoes, fatia: daParte }];
      return separadas.map((m) => ({ ...m, fatia: (daParte * m.questoes) / p.questoes }));
    })
    .sort((a, b) => b.fatia - a.fatia);
}

/** Por onde ir: a matéria em que o que falta ver vale mais. Sem peso conhecido, a que está mais parada. */
export function porOndeIr(lista: readonly MateriaDaProva[], fatias: readonly Fatia[]): { materia: string; fatia: number | null } | null {
  const falta = (m: MateriaDaProva) => (m.topicos.length ? 1 - quantosVistos(m) / m.topicos.length : 0);
  const vale = (nome: string) => {
    const f = fatias.find((x) => x.materias.includes(nome));
    return f ? f.fatia / f.materias.length : null;
  };
  const fila = lista.filter((m) => falta(m) > 0).map((m) => ({ materia: m.nome, fatia: vale(m.nome), nota: falta(m) * (fatias.length ? (vale(m.nome) ?? 0) : 1) }));
  if (!fila.length) return null;
  const { materia, fatia } = fila.reduce((a, b) => (b.nota > a.nota ? b : a));
  return { materia, fatia };
}

/** `mudou`: a banca trocou a data. `difere`: a pessoa tem guardada uma data que não é a do edital. */
export type AvisoDeData = { tipo: 'mudou' | 'difere'; antes: string; agora: string };

/** Fica no topo até a pessoa dizer que viu. */
export function avisoDeData(p: Prova, doCatalogo: { data: string | null; data_antiga?: string } | undefined, hoje: string): AvisoDeData | null {
  const agora = doCatalogo?.data;
  if (!agora || p.viu === agora || agora < hoje) return null;
  if (p.data && p.data !== agora) return { tipo: 'difere', antes: p.data, agora };
  return doCatalogo.data_antiga ? { tipo: 'mudou', antes: doCatalogo.data_antiga, agora } : null;
}

/** "Faltam *35 dias*". A palavra entre asteriscos leva o marca-texto. */
export function contagem(p: Prova, hoje: string): string {
  if (!p.data) return 'Sem *data* ainda';
  const n = diasEntre(hoje, p.data);
  if (n < 0) return 'Essa já *foi*';
  return n === 0 ? 'É *hoje*' : n === 1 ? 'É *amanhã*' : `Faltam *${n} dias*`;
}

/** Porcentagem com vírgula, sem zero sobrando: 15,5%. */
export const porcento = (n: number, casas = 1) => `${String(Number(n.toFixed(casas))).replace('.', ',')}%`;

/** Escolher outra prova pra ficar na frente. A que estava vai pra lista. */
export function poeNaFrente(r: Pick<Respostas, 'prova' | 'outras'>, i: number): Pick<Respostas, 'prova' | 'outras'> {
  const nova = r.outras[i];
  if (!nova) return r;
  const resto = r.outras.filter((_, n) => n !== i);
  return { prova: nova, outras: temProva(r.prova) ? [r.prova, ...resto] : resto };
}

/** Duas vezes a mesma prova e o mesmo cargo não faz sentido. */
export const mesmaProva = (a: Prova, b: Prova) => chaveDaProva(a) === chaveDaProva(b) && a.cargo === b.cargo;

type Pesquisa = { materia: string; assuntos: readonly { nome: string; parte: number; topicos: readonly string[] }[] };
export type Assunto = { nome: string; parte: number; topicos: { titulo: string; materia: string }[] };

/** Tira do levantamento o que não está no edital deste cargo. Assunto sem tópico ligado vale pra prova toda. */
export function doEdital<T extends Pesquisa>(pesquisas: readonly T[], materias: readonly MateriaDoCatalogo[]): (Omit<T, 'assuntos'> & { assuntos: Assunto[]; /** Quantos ficaram de fora. */ fora: number })[] {
  return pesquisas.flatMap((p) => {
    // Se a matéria é do cargo, só os tópicos dela contam. Senão, o assunto pode estar espalhado.
    const onde = materias.some((m) => m.nome === p.materia) ? materias.filter((m) => m.nome === p.materia) : materias;
    const assuntos = p.assuntos.flatMap((a) => {
      const topicos = onde.flatMap((m) => m.topicos.filter((t) => a.topicos.includes(t)).map((titulo) => ({ titulo, materia: m.nome })));
      return topicos.length ? [{ ...a, topicos }] : [];
    });
    return assuntos.length ? [{ ...p, assuntos, fora: p.assuntos.length - assuntos.length }] : [];
  });
}

export type Marco = { nome: string; data: string };
/** A próxima data do calendário, contando hoje. */
export const proximoMarco = (calendario: readonly Marco[], hoje: string) => calendario.find((m) => m.data >= hoje) ?? null;
