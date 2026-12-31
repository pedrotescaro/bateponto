import { responder } from './tico/handler.ts';
import assert from 'node:assert/strict';

const dados = { provedor: 'todos', mensagem: 'Estudei 30 minutos', hoje: '2026-12-28', hora: '19:45', fuso: 'America/Sao_Paulo' };
const conta = 'aabbccdd-0000-4000-8000-000000000001';

type Falso = Response | ((req: Request) => Response | Promise<Response>);
const NVIDIA = 'integrate.api.nvidia.com';
const GEMINI = 'generativelanguage.googleapis.com';
const ROUTER = 'openrouter.ai';
const GROQ = 'api.groq.com';

function simular(config: Record<string, string> = {}, permitir = true, provedor?: Falso, tempos = {}) {
  const descanso = new Map<string, number>();
  const vars: Record<string, string> = {
    SUPABASE_URL: 'https://exemplo.invalid',
    SUPABASE_SECRET_KEYS: JSON.stringify({ default: 'servidor' }),
    NVIDIA_API_KEY: 'teste',
    ...config,
  };
  const chamadas: Request[] = [];
  const enviar: typeof fetch = async (url, opcoes) => {
    const req = new Request(url, opcoes);
    chamadas.push(req);
    if (req.url.endsWith('/auth/v1/user')) {
      return req.headers.get('Authorization') === 'Bearer usuario'
        ? Response.json({ id: conta })
        : Response.json({ message: 'Sessão inválida' }, { status: 401 });
    }
    if (req.url.endsWith('/rest/v1/rpc/reservar_tico')) return Response.json(permitir);
    if (![NVIDIA, GEMINI, ROUTER, GROQ].includes(new URL(req.url).host)) throw Error('URL inesperada');
    if (provedor) return typeof provedor === 'function' ? provedor(req.clone()) : provedor;
    const eventos = [
      { content: 'Olá!' },
      { tool_calls: [{ index: 0, function: { name: 'registrar_estudo', arguments: '{"texto":"Estudei 12 horas"}' } }] },
      { tool_calls: [{ index: 1, function: { name: 'registrar_estudo', arguments: '{"texto":"Estudei ' } }] },
      { tool_calls: [{ index: 1, function: { arguments: '30 minutos"}' } }] },
      { tool_calls: [{ index: 2, function: { name: 'desconhecido', arguments: '{}' } }] },
    ];
    const stream = eventos.map((delta) => 'data: ' + JSON.stringify({ choices: [{ delta }] }) + '\n\n').join('');
    return new Response(stream + 'data: {"choices":[{"finish_reason":"tool_calls"}]}\n\ndata: [DONE]\n\n');
  };
  const pedir = (corpo = dados, token = 'usuario', method = 'POST') =>
    responder(
      new Request('https://exemplo.invalid/functions/v1/tico', {
        method,
        body: method === 'POST' ? JSON.stringify(corpo) : null,
        headers: token ? { Authorization: 'Bearer ' + token } : {},
      }),
      (nome) => vars[nome] ?? '',
      enviar,
      { descanso, ...tempos },
    );
  const quem = () => chamadas.map((c) => new URL(c.url).host).filter((h) => h !== 'exemplo.invalid');
  return { pedir, chamadas, quem, descanso };
}

Deno.test('distingue a falta de saldo no provedor do limite diário mesmo em HTTP 200', async () => {
  const error = { code: 'insufficient_quota', message: 'dado privado' };
  const evento = { error };
  const stream = new Response('data:' + JSON.stringify(evento) + '\r\n\r\n');
  const { pedir } = simular({}, true, stream);
  const res = await pedir();
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { erro: 'limite_provedor' });
  const semSaldo = simular({}, true, Response.json({ error }, { status: 429 }));
  const falha = await semSaldo.pedir();
  assert.equal(falha.status, 200);
  assert.deepEqual(await falha.json(), { erro: 'limite_provedor' });
});

Deno.test('CORS e pedidos sem sessão não usam cota nem IA', async () => {
  const { pedir, chamadas } = simular();
  const preflight = await pedir(dados, '', 'OPTIONS');
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), '*');
  assert.equal((await pedir(dados, '', 'GET')).status, 405);
  assert.equal((await pedir(dados, '')).status, 401);
  assert.equal(chamadas.length, 0);
  assert.equal((await pedir(dados, 'invalido')).status, 401);
  assert.equal(chamadas.length, 1);
});

Deno.test('configuração pendente e entradas inválidas não descontam pedidos', async () => {
  const casos: Record<string, string>[] = [{ NVIDIA_API_KEY: '' }, { TICO_LIMITE: '1.5' }];
  for (const config of casos) {
    const { pedir, chamadas } = simular(config);
    assert.equal((await pedir()).status, 503);
    assert.equal(chamadas.length, 1);
  }
  const { pedir, chamadas } = simular();
  assert.equal((await pedir({ ...dados, mensagem: ' ' })).status, 400);
  assert.equal((await pedir({ ...dados, fuso: 'texto\nextra' })).status, 400);
  assert.equal(chamadas.length, 2);
});

Deno.test('a cota esgotada impede chamadas à IA mesmo com chave legada', async () => {
  const { pedir, chamadas } = simular({ SUPABASE_SECRET_KEYS: '', SUPABASE_SERVICE_ROLE_KEY: 'legada' }, false);
  assert.equal((await pedir()).status, 429);
  assert.equal(chamadas.length, 2);
  assert.equal(chamadas[1].headers.get('apikey'), 'legada');
});

Deno.test('recomendações de estudo não oferecem ferramentas que alteram o plano', async () => {
  const { pedir, chamadas } = simular();
  await pedir({ ...dados, mensagem: 'Recomende atividades para uma sessão de 45 min sobre “Geografia”.' });
  const payload = await chamadas[2].json();
  assert.equal(payload.tools, undefined);
  assert.match(payload.messages[0].content, /sem acrescentar tempo/);
});

Deno.test('o servidor usa a identidade da sessão e filtra ações inventadas no streaming', async () => {
  const { pedir, chamadas } = simular();
  const resposta = await pedir({ ...dados, ...{ conta: 'outra', historico: 'privado' } });
  assert.equal(resposta.status, 200);
  assert.equal(chamadas.length, 3);
  assert.equal(chamadas[1].headers.get('apikey'), 'servidor');
  assert.deepEqual(await chamadas[1].json(), { conta, limite: 20 });
  const payload = await chamadas[2].json();
  assert.equal(payload.model, 'nvidia/nemotron-3.5-super-vl-120b-a12b');
  assert.equal(payload.messages.at(-1).content, dados.mensagem);
  assert.ok(!JSON.stringify(payload).includes('privado'));
  assert.deepEqual(
    (await resposta.text())
      .trim()
      .split('\n')
      .map((s) => JSON.parse(s)),
    [{ delta: 'Olá!' }, { tipo: 'registrar_estudo', texto: dados.mensagem }, { fim: true }],
  );
});

const linhas = async (r: Response) => (await r.text()).trim().split('\n').map((s) => JSON.parse(s));
const fluxo = (...deltas: unknown[]) => new Response(deltas.map((delta) => 'data: ' + JSON.stringify({ choices: [{ delta }] }) + '\n\n').join('') + 'data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n');
const TODAS = { NVIDIA_API_KEY: 'n', GEMINI_API_KEY: 'g', OPENROUTER_API_KEY: 'o', GROQ_API_KEY: 'q' };

Deno.test('acabou um, passa pro outro na ordem, sem contar quem respondeu', async () => {
  const host = (r: Request) => new URL(r.url).host;
  const s = simular(TODAS, true, (r) =>
    host(r) === NVIDIA ? Response.json({ error: { code: 429, message: 'privado' } }, { status: 429, headers: { 'retry-after': '120' } })
    : host(r) === GEMINI ? Response.json([{ error: { code: 503, status: 'UNAVAILABLE' } }], { status: 503 })
    : fluxo({ content: 'Oi' }),
  );
  const res = await s.pedir();
  assert.deepEqual(await linhas(res), [{ delta: 'Oi' }, { fim: true }]);
  assert.deepEqual(s.quem(), [NVIDIA, GEMINI, ROUTER]);
  assert.equal(s.chamadas.filter((c) => c.url.includes('reservar_tico')).length, 1);
  assert.ok((s.descanso.get('nvidia') ?? 0) > Date.now() + 100_000);
  // Na pergunta seguinte, os dois que falharam ficam pro fim.
  await (await s.pedir()).text();
  assert.deepEqual(s.quem().slice(3), [ROUTER]);
  const corpo = await s.chamadas.at(-1)!.json();
  assert.ok(corpo.models.every((m: string) => m.endsWith(':free')));
});

Deno.test('queda no meio da frase recomeça com o próximo', async () => {
  const s = simular(TODAS, true, (r) => (new URL(r.url).host === NVIDIA ? new Response('data: {"choices":[{"delta":{"content":"Pela met"}}]}\n\n') : fluxo({ content: 'Inteira' })));
  assert.deepEqual(await linhas(await s.pedir()), [{ delta: 'Pela met' }, { recomeca: true }, { delta: 'Inteira' }, { fim: true }]);
});

Deno.test('serviço mudo não segura a conversa', async () => {
  const s = simular(TODAS, true, (r) => (new URL(r.url).host === NVIDIA ? new Promise<Response>(() => {}) : new URL(r.url).host === GEMINI ? new Response(new ReadableStream()) : fluxo({ content: 'Oi' })), { primeiro: 30 });
  assert.deepEqual(await linhas(await s.pedir()), [{ delta: 'Oi' }, { fim: true }]);
});

Deno.test('todos fora: um erro só, sem detalhe', async () => {
  const s = simular(TODAS, true, () => Response.json({ error: { code: 'rate_limit_exceeded', message: 'privado' } }, { status: 429 }));
  assert.deepEqual(await linhas(await s.pedir()), [{ erro: 'ocupado' }]);
  assert.equal(s.quem().length, 4);
});

Deno.test('quem só aceitou a Groq continua só com ela', async () => {
  const s = simular(TODAS, true, () => fluxo({ content: 'Oi' }));
  await (await s.pedir({ ...dados, provedor: 'groq' })).text();
  assert.deepEqual(s.quem(), [GROQ]);
  const sem = simular({ GROQ_API_KEY: '' });
  assert.equal((await sem.pedir({ ...dados, provedor: 'groq' })).status, 503);
});

Deno.test('junta ferramentas sem índice, com índice repetido e com fim "stop"', async () => {
  const mensagem = 'Estudei 30 minutos e me lembra do remédio às 8h';
  const chama = (id: string, name: string, texto: string, index?: number) => ({ tool_calls: [{ id, index, function: { name, arguments: JSON.stringify({ texto }) } }] });
  for (const index of [undefined, 0]) {
    const s = simular({}, true, fluxo(chama('a', 'registrar_estudo', 'Estudei 30 minutos', index), chama('b', 'criar_lembrete', 'me lembra do remédio às 8h', index)));
    assert.deepEqual(await linhas(await s.pedir({ ...dados, mensagem })), [
      { tipo: 'registrar_estudo', texto: 'Estudei 30 minutos' },
      { tipo: 'criar_lembrete', texto: 'me lembra do remédio às 8h' },
      { fim: true },
    ]);
  }
});

Deno.test('a pessoa parou: larga o serviço e não chama o próximo', async () => {
  let cortou = false;
  const s = simular(TODAS, true, (r) => {
    r.signal.addEventListener('abort', () => (cortou = true));
    return new Response(new ReadableStream({ start: (c) => c.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"Oi"}}]}\n\n')) }));
  });
  const leitor = (await s.pedir()).body!.getReader();
  await leitor.read();
  await leitor.cancel();
  await new Promise((ok) => setTimeout(ok, 30));
  assert.ok(cortou);
  assert.deepEqual(s.quem(), [NVIDIA]);
});
