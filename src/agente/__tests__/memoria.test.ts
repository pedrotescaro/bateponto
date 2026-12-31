import SQLite from 'expo-sqlite/kv-store';
import { arquivo, recentes, TELA_NOVA_DESDE, type Trocar, type Remota } from '../memoria';
import { pedidos } from '../pedidos';
import { prepara, contextoEstudo } from '../acoes';
import { ateProva } from '@/dominio/ateProva';
import { listaDaProva } from '@/dominio/provas';
import { topicosDe } from '@/conteudo/topicos';

jest.mock('@/dados/caderno', () => ({}));
jest.mock('expo-sqlite/kv-store', () => {
  const db = new Map();
  return { setItemSync: (k: string, v: string) => db.set(k,v), getItemSync: (k: string) => db.get(k) ?? null, removeItemSync: (k: string) => db.delete(k) };
});

test('histórico separado por conta e consentimento independente da exclusão', () => {
  const a = arquivo('a');
  a.aceita(false);
  expect(arquivo('a').permite()).toBe(false);
  a.aceita(true);
  const linhas = [{ id: 1, autor: 'Você', mensagem: 'Monta pra CETESB' }, { id: 2, autor: 'Tico', mensagem: 'Plano salvo' }];
  a.salva(1, linhas);
  a.salva(2, linhas.slice(0,1));
  expect(arquivo('a').indice().map(c => c.id)).toEqual([2,1]);
  expect(recentes(arquivo('a').abre(1))).toEqual([{ pergunta: 'Monta pra CETESB', resposta: 'Plano salvo' }]);
  expect(arquivo('b').indice()).toEqual([]);
  expect(arquivo('b').permite()).toBe(false);
  a.apaga(1);
  expect(arquivo('a').abre(1)).toEqual([]);
  expect(arquivo('a').abre(2)).toHaveLength(1);
  expect(arquivo('a').permite()).toBe(true);
});
test('quem só leu a tela antiga da IA responde de novo, e o aceite novo vale nos outros aparelhos', async () => {
  SQLite.setItemSync('tico:v1:antiga:ia', 'sim');
  const a = arquivo('antiga');
  expect(a.permite()).toBe(false);
  const remota = (quando: number, versao: number) => async () => [{ chave: 'ia', valor: true, versao, quando }];
  await a.sincroniza(remota(TELA_NOVA_DESDE - 1, 1));
  expect(a.permite()).toBe(false);
  await a.sincroniza(remota(TELA_NOVA_DESDE, 2));
  expect(a.permite()).toBe(true);
});
test('a troca anterior vai pra IA sem lembrete nem agenda', () => {
  const troca = (assunto: 'conversa' | 'criar_lembrete' | 'ver_dia') => [{ id: 1, autor: 'Você', mensagem: 'a', assunto }, { id: 2, autor: 'Tico', mensagem: 'b', assunto }];
  expect(recentes(troca('conversa'))).toHaveLength(1);
  expect(recentes(troca('criar_lembrete'))).toEqual([]);
  expect(recentes(troca('ver_dia'))).toEqual([]);
});
const cargo = 'Analista de TI, Sistemas';
const lista = listaDaProva('cetesb-2026', topicosDe('cetesb-2026', cargo)!.materias, [], new Set());
const dados = { hoje: '2026-12-28', dias: {}, metas: [0,45,45,45,45,45,45], dia: { minutos: 15 } };
const prova = { nome: 'CETESB 2026', data: '2027-03-07', cargo };
const guardaProva = jest.fn();
const monta = jest.fn(async () => true);
const args = [dados, { monta, blocos: [], completo: () => ateProva({ ...dados, hora: 1140, agora: 660, prova: prova.data, blocos: [], lista, fatias: [] }) },
  { prova, lista, total: 61, vistos: 0, outras: [], guardaProva }] as unknown as Parameters<typeof contextoEstudo>;
test.each(['Monta pra CETESB','Pro cargo de analista faça um plano de estudos','Tenta dnv'])('prévia usa a data e salva apenas na confirmação • %s', async frase => {
  monta.mockClear();
  const pedido = pedidos(frase,'ate_prova')[0];
  expect(pedido.tipo).toBe('ate_prova');
  const resposta = prepara(pedido,...args);
  expect(resposta.cartao?.blocos).toHaveLength(122);
  expect(resposta.cartao?.subtitulo).toContain('07/03/2027');
  expect(monta).not.toHaveBeenCalled();
  await resposta.confirmar!();
  expect(monta).toHaveBeenCalledWith(resposta.cartao?.blocos,false,true);
  expect(contextoEstudo(...args)).toContain(prova.data);
});
test('valida a data da prova e espera confirmação', async () => {
  expect(prepara(pedidos('31/02/2027','ate_prova')[0], ...args).confirmar).toBeUndefined();
  const nova = prepara(pedidos('Muda a data da prova para 10/03/2027')[0], ...args);
  expect(guardaProva).not.toHaveBeenCalled();
  await nova.confirmar!();
  expect(guardaProva).toHaveBeenCalledWith({ ...prova, data: '2027-03-10' }, 'frente');
});

function servidor(): Trocar {
  const remoto = new Map<string, Remota>();
  return async (versoes, mudancas) => {
    for (const { chave, valor } of mudancas) {
      const antes = remoto.get(chave);
      if (!antes || (antes.valor !== null && (versoes[chave] === antes.versao || valor === null || valor === false)))
        remoto.set(chave, { chave, valor, versao: (antes?.versao ?? 0) + 1, quando: Date.now() });
    }
    return [...remoto.values()].filter(m => versoes[m.chave] !== m.versao || mudancas.some(d => d.chave === m.chave));
  };
}
const oi = { autor: 'Você', id: 1, mensagem: 'Oi' };
const resposta = { autor: 'Tico', id: 2, mensagem: 'Olá' };

test('outro aparelho restaura a conversa e o aceite, exclusão e revogação vencem o aparelho offline', async () => {
  const a = arquivo('celular-a'), b = arquivo('celular-b'), nuvem = servidor();
  a.salva(12, [oi,resposta]);
  a.aceita(true);
  await expect(a.sincroniza(async () => { throw Error('offline'); })).rejects.toThrow();
  expect(a.pendente()).toBe(true);
  await a.sincroniza(nuvem);
  await b.sincroniza(nuvem);
  expect(b.abre(12)).toEqual([oi,resposta]);
  expect(b.permite()).toBe(true);
  b.aceita(false);
  b.apaga(12);
  await b.sincroniza(nuvem);
  a.salva(12,[oi,resposta,{...oi,id:3}]);
  a.aceita(true);
  await a.sincroniza(nuvem);
  expect(a.indice()).toEqual([]);
  expect(a.abre(12)).toEqual([]);
  expect(a.permite()).toBe(false);
  expect(a.pendente()).toBe(false);
  a.aceita(true);
  await a.sincroniza(nuvem);
  await b.sincroniza(nuvem);
  expect(b.permite()).toBe(true);
});

test('resposta do servidor não sobrescreve mensagem nova e duas continuações ficam disponíveis', async () => {
  const a = arquivo('um'), b = arquivo('dois'), nuvem = servidor();
  a.salva(9,[oi]);
  await a.sincroniza(async (v,m) => {
    a.salva(9,[oi,resposta]);
    return nuvem(v,m);
  });
  expect(a.pendente()).toBe(true);
  await a.sincroniza(nuvem);
  await b.sincroniza(nuvem);
  expect(b.abre(9)).toEqual([oi,resposta]);
  a.salva(9,[oi,resposta,{...oi,id:3,mensagem:'A'}]);
  b.salva(9,[oi,resposta,{...oi,id:3,mensagem:'B'}]);
  await a.sincroniza(nuvem);
  await b.sincroniza(nuvem);
  await b.sincroniza(nuvem);
  await a.sincroniza(nuvem);
  expect(a.indice().map(c=>a.abre(c.id).at(-1)?.mensagem).sort()).toEqual(['A','B']);
});

test('edição local durante sincronização concorrente entre Android e iPhone bifurca sem apagar o outro aparelho', async () => {
  const android = arquivo('android-div'), iphone = arquivo('iphone-div'), nuvem = servidor();
  android.salva(50, [oi]);
  await android.sincroniza(nuvem);
  await iphone.sincroniza(nuvem);

  // Android avança a conversa 50 no servidor para a versão 2.
  android.salva(50, [oi, { id: 2, autor: 'Tico', mensagem: 'Resposta Android' }]);
  await android.sincroniza(nuvem);

  // iPhone envia uma mensagem antiga (v1) e recebe outra edição local enquanto a rede responde.
  iphone.salva(50, [oi, { id: 2, autor: 'Você', mensagem: 'Pergunta iPhone 1' }]);
  await iphone.sincroniza(async (v, m) => {
    iphone.salva(50, [oi, { id: 2, autor: 'Você', mensagem: 'Pergunta iPhone 1' }, { id: 3, autor: 'Tico', mensagem: 'Resposta iPhone 2' }]);
    return nuvem(v, m);
  });
  const novoId = iphone.redireciona(50);
  expect(novoId).toBeDefined();
  expect(iphone.pendente()).toBe(true);
  await iphone.sincroniza(nuvem);
  await android.sincroniza(nuvem);

  // Os dois caminhos permanecem salvos nos dois aparelhos.
  expect(android.abre(50).at(-1)?.mensagem).toBe('Resposta Android');
  expect(iphone.abre(50).at(-1)?.mensagem).toBe('Resposta Android');
  expect(iphone.abre(novoId!).at(-1)?.mensagem).toBe('Resposta iPhone 2');
  expect(android.abre(novoId!).at(-1)?.mensagem).toBe('Resposta iPhone 2');
});
