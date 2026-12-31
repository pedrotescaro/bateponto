import { fetch } from 'expo/fetch';
import { consulta, destino } from '../online';
import { pedidos } from '../pedidos';
jest.mock('expo/fetch', () => ({ fetch: jest.fn() }));
jest.mock('@/conta/cliente', () => ({ cliente: { auth: { getSession: async () => ({ data: { session: { access_token: 'local' } } }) } } }));
const envia = fetch as jest.Mock;
test('a IA só recebe perguntas com consentimento e serviço habilitado', () => {
  const duvida = pedidos('Explique trigonometria');
  expect(destino(duvida, false, true)).toBe('pedir-permissao');
  expect(destino(duvida, true, true)).toBe('ia');
  expect(destino(duvida, true, false)).toBe('local');
  expect(destino(pedidos('Estudei 35 minutos'), true, true)).toBe('local');
  expect(destino([...duvida, ...pedidos('Anota dentista')], true, true)).toBe('local');
  expect(destino(pedidos('Cancela'), true, true)).toBe('local');
});
function resposta(linhas: string[]) {
  const blocos = linhas.map((x) => new TextEncoder().encode(x));
  envia.mockResolvedValueOnce({ ok: true, body: { getReader: () => ({ read: async () => (blocos.length ? { value: blocos.shift() } : { done: true }) }) } });
}
test('lê partes da resposta, valida a ação e limita o contexto enviado', async () => {
  resposta(['{"del', 'ta":"Olá"}\n{"tipo":"ver_dia","texto":"meu dia"}\n{"fim":true}\n']);
  const mostra = jest.fn();
  const r = await consulta('meu dia', '2026-12-28', mostra, new AbortController().signal);
  expect(r.acoes[0].tipo).toBe('ver_dia');
  expect(mostra).toHaveBeenCalledWith('Olá');
  expect(Object.keys(JSON.parse(envia.mock.calls[0][1].body)).sort()).toEqual(['contexto', 'fuso', 'hoje', 'hora', 'mensagem', 'provedor']);
});
test('falha fechada se faltar confirmação final ou houver comando desconhecido', async () => {
  for (const trecho of ['{"tipo":"excluir","texto":"a"}\n', '{"tipo":"comando_desconhecido"}\n{"fim":true}\n']) {
    resposta([trecho]);
    await expect(consulta('oi', '2026-12-28', jest.fn(), new AbortController().signal)).rejects.toThrow();
  }
});
test('mostra o limite da API separado da cota da conta, inclusive em respostas iniciadas', async () => {
  resposta(['{"erro":"limite_provedor"}\n']);
  envia.mockResolvedValueOnce({ status: 502, json: async () => ({ erro: 'limite_provedor' }) });
  for (let i = 0; i < 2; i++)
    await expect(consulta('oi', '2026-12-28', jest.fn(), new AbortController().signal)).rejects.toThrow('limite_provedor');
});

test('troca de serviço no meio apaga o pedaço e fica só com a resposta inteira', async () => {
  resposta(['{"delta":"Pela met"}\n{"recomeca":true}\n', '{"delta":"Inteira"}\n{"fim":true}\n']);
  const mostra = jest.fn();
  expect((await consulta('teste', '2026-12-28', mostra, new AbortController().signal)).texto).toBe('Inteira');
  expect(mostra.mock.calls.map(([t]) => t)).toEqual(['Pela met', '', 'Inteira']);
});

test('aceita o fim sem quebra de linha, inclusive com linhas vazias', async () => {
  resposta(['{"delta":"Pronto"}\n\n{"fim":true}']);
  expect((await consulta('teste', '2026-12-28', jest.fn(), new AbortController().signal)).texto).toBe('Pronto');
});
