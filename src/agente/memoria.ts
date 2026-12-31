import SQLite from 'expo-sqlite/kv-store';
import type { Cartao } from './acoes';
import type { Ficha } from './ficha';
import type { Pedido } from './pedidos';

export type Linha = {
  id: number; autor: string; mensagem: string; link?: string; detalhes?: string; repetir?: string;
  cartao?: Cartao; ficha?: Ficha; assunto?: Pedido['tipo']; proposta?: Pedido;
};
export type Resumo = { id: number; titulo: string; quando: number };

type Estado = { versoes: Record<string, number>; pendentes: Record<string, boolean> };
export type Mudanca = { chave: string; valor: boolean | Linha[] | null };
export type Remota = Mudanca & { versao: number; quando: number };
export type Trocar = (versoes: Estado['versoes'], mudancas: Mudanca[]) => Promise<Remota[]>;

const desvios = new Map<string, number>();
/** As duas mudam quando muda quem recebe a pergunta. Quem só leu a tela antiga responde de novo. */
const VERSAO_DA_PERMISSAO = '2';
export const TELA_NOVA_DESDE = Date.UTC(2026, 11, 29);
const prefixo = (a: Linha[], b: Linha[]) =>
  a.length <= b.length && a.every((l, i) => l.id === b[i].id && l.autor === b[i].autor && l.mensagem === b[i].mensagem);
const iguais = (a: Linha[], b: Linha[]) => a.length === b.length && prefixo(a, b);

export function arquivo(conta: string) {
  // Na web a abertura assíncrona do banco do onboarding pode coincidir com o primeiro acesso.
  const Storage = process.env.EXPO_OS === 'web' ? {
    getItemSync: (k: string) => localStorage.getItem(k),
    setItemSync: (k: string, valor: string) => localStorage.setItem(k, valor),
    removeItemSync: (k: string) => localStorage.removeItem(k),
  } : SQLite;
  const base = 'tico:v1:' + conta + ':';
  const indice = () => JSON.parse(Storage.getItemSync(base + 'indice') ?? '[]') as Resumo[];
  const grava = (lista: Resumo[]) => Storage.setItemSync(base + 'indice', JSON.stringify(lista));
  const abre = (id: number) => JSON.parse(Storage.getItemSync(base + id) ?? '[]') as Linha[];
  const existe = (id: number) => Storage.getItemSync(base + id) !== null;
  const guardada = () => Storage.getItemSync(base + 'ia') === 'sim';
  const permite = () => guardada() && Storage.getItemSync(base + 'ia-versao') === VERSAO_DA_PERMISSAO;
  const gravaEstado = (e: Estado) => Storage.setItemSync(base + 'sync', JSON.stringify(e));
  const estado = (): Estado => {
    const salvo = Storage.getItemSync(base + 'sync');
    if (salvo) return JSON.parse(salvo);
    // Migra as conversas locais da versão anterior somente para o mesmo titular.
    const pendentes: Estado['pendentes'] = {};
    for (const c of indice()) pendentes[c.id] = true;
    if (Storage.getItemSync(base + 'ia') !== null) pendentes.ia = true;
    return { versoes: {}, pendentes };
  };
  const altera = (chave: string, valor: Mudanca['valor'], quando = Date.now()) => {
    if (chave === 'ia') {
      Storage.setItemSync(base + 'ia', valor ? 'sim' : 'nao');
      // Um aceite de outro aparelho só vale aqui se foi dado na tela nova.
      if (valor && quando >= TELA_NOVA_DESDE) Storage.setItemSync(base + 'ia-versao', VERSAO_DA_PERMISSAO);
      return;
    }
    const id = Number(chave);
    const outras = indice().filter(i => i.id !== id);
    if (!Array.isArray(valor)) {
      Storage.removeItemSync(base + chave);
      grava(outras);
      return;
    }
    const titulo = valor.find(l => l.autor === 'Você')?.mensagem.slice(0, 80) || 'Conversa';
    Storage.setItemSync(base + chave, JSON.stringify(valor));
    grava([{ id, titulo, quando }, ...outras].sort((a,b) => b.quando - a.quando));
  };
  const edita = (chave: string, valor: Mudanca['valor']) => {
    const e = estado();
    altera(chave,valor);
    e.pendentes[chave] = true;
    gravaEstado(e);
  };
  const valorAtual = (chave: string) => chave === 'ia' ? guardada() :
    Storage.getItemSync(base + chave) === null ? null : abre(Number(chave));
  async function sincroniza(trocar: Trocar) {
    if (!conta) return;
    const antes = estado();
    const enviadas = Object.keys(antes.pendentes).map(chave => ({ chave, valor: valorAtual(chave) }));
    const recebidas = await trocar(antes.versoes, enviadas);
    const e = estado();
    for (const { chave, valor, versao, quando } of recebidas) {
      const local = valorAtual(chave);
      const envio = enviadas.find(m => m.chave === chave);
      const mudouDurante = Boolean(
        e.pendentes[chave] && (
          !envio ||
          (Array.isArray(envio.valor) && Array.isArray(local) ? !iguais(envio.valor, local) : JSON.stringify(envio.valor) !== JSON.stringify(local))
        ),
      );
      if (chave === 'ia') {
        e.versoes.ia = versao;
        const aceito = !!envio && envio.valor === valor;
        if (mudouDurante && (aceito || local === false)) continue;
        delete e.pendentes.ia;
        altera('ia', valor, quando);
        continue;
      }
      e.versoes[chave] = versao;
      if (valor === null) {
        delete e.pendentes[chave];
        altera(chave, null, quando);
        continue;
      }
      const aceito = !!envio && Array.isArray(envio.valor) && Array.isArray(valor) && iguais(envio.valor, valor);
      // Uma resposta lenta ao nosso próprio envio não pode apagar a mensagem que acabou de chegar.
      if (mudouDurante && (aceito || local === null)) continue;
      delete e.pendentes[chave];
      if (Array.isArray(valor) && Array.isArray(local) && (envio || mudouDurante)) {
        if (!prefixo(local, valor)) {
          // Dois aparelhos continuaram a mesma conversa. Preserve os dois caminhos.
          if (prefixo(valor, local)) {
            e.pendentes[chave] = true;
            continue;
          }
          let id = Date.now();
          while (Storage.getItemSync(base + id) !== null || e.versoes[id]) id++;
          altera(String(id), local);
          e.pendentes[id] = true;
          desvios.set(base + chave, id);
        }
      }
      altera(chave, valor, quando);
    }
    gravaEstado(e);
  }
  return {
    indice, abre, existe, permite, sincroniza,
    redireciona: (id: number) => {
      let atual = id;
      while (desvios.has(base + atual)) {
        const proximo = desvios.get(base + atual)!;
        desvios.delete(base + atual);
        atual = proximo;
      }
      return atual === id ? undefined : atual;
    },
    pendente: () => !!Object.keys(estado().pendentes).length,
    aceita: (sim: boolean) => edita('ia',sim),
    salva: (id: number, linhas: Linha[]) => edita(String(id),linhas),
    apaga: (id: number) => edita(String(id),null),
  };
}

/** Agenda e lembrete podem ter remédio, consulta e nome de gente. A IA não precisa deles pra responder. */
const PESSOAIS: readonly (Pedido['tipo'] | undefined)[] = ['criar_lembrete', 'ver_dia', 'excluir'];
export function recentes(linhas: Linha[]) {
  return linhas.flatMap((linha, i) => {
    const antes = linhas[i-1];
    return antes?.autor === 'Você' && linha.autor === 'Tico' && !linha.repetir && !PESSOAIS.includes(linha.assunto) && !PESSOAIS.includes(antes.assunto)
      ? [{ pergunta: antes.mensagem, resposta: linha.mensagem }] : [];
  }).slice(-2);
}
