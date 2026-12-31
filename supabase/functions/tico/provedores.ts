import { z } from 'npm:zod@4.6.7';

/** Os serviços de IA, na ordem em que o Tico tenta. Sem a chave no servidor, o serviço fica de fora. */
export type Provedor = { nome: string; url: string; chave: string; variavel: string; modelo: string; extra: Record<string, unknown> };
export const PROVEDORES: readonly Provedor[] = [
  {
    nome: 'nvidia',
    url: 'https://integrate.api.nvidia.com/v1/chat/completions',
    chave: 'NVIDIA_API_KEY',
    variavel: 'NVIDIA_MODELO',
    modelo: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
    extra: { max_tokens: 900, chat_template_kwargs: { enable_thinking: false } },
  },
  {
    nome: 'gemini',
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    chave: 'GEMINI_API_KEY',
    variavel: 'GEMINI_MODELO',
    modelo: 'gemini-3.8-flash',
    // O raciocínio não desliga nesses modelos e gasta do mesmo teto.
    extra: { max_tokens: 2000, reasoning_effort: 'low' },
  },
  {
    nome: 'openrouter',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    chave: 'OPENROUTER_API_KEY',
    variavel: 'OPENROUTER_MODELO',
    // Só modelos grátis. Separados por vírgula, na ordem.
    modelo: 'nvidia/nemotron-3.5-super-vl:free,google/gemma-4-31b-it:free,z-ai/glm-5.3:free',
    extra: { max_tokens: 1500, reasoning: { effort: 'low', exclude: true } },
  },
  {
    nome: 'groq',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    chave: 'GROQ_API_KEY',
    variavel: 'GROQ_MODELO',
    modelo: 'qwen/qwen3.8-27b',
    extra: { max_completion_tokens: 900 },
  },
];

export type Motivo = 'limite_provedor' | 'ocupado' | 'incompleto' | 'indisponivel';
export class Falha extends Error {
  motivo: Motivo;
  codigo: string;
  status: number;
  /** Por quanto tempo nem adianta tentar de novo, em ms. */
  descanso: number;
  constructor(motivo: Motivo, codigo = 'desconhecido', status = 0, descanso = 0) {
    super(motivo);
    this.motivo = motivo;
    this.codigo = codigo;
    this.status = status;
    this.descanso = descanso;
  }
}

const MINUTO = 60_000;
function lida(codigo: unknown, status: number, espera: string | null = null) {
  const seguro = /^[a-zA-Z0-9_]{1,60}$/.test(String(codigo ?? '')) ? String(codigo) : 'desconhecido';
  const n = Number(codigo);
  const s = status >= 400 ? status : n >= 400 && n < 600 ? n : status;
  if (s === 402 || /^insufficient_/i.test(seguro)) return new Falha('limite_provedor', seguro, s, 10 * MINUTO);
  if (s === 429 || /rate_limit|RESOURCE_EXHAUSTED/i.test(seguro)) {
    const seg = Number(espera);
    return new Falha('ocupado', seguro, s, Math.min(60 * MINUTO, seg > 0 ? seg * 1000 : MINUTO));
  }
  // Chave recusada ou modelo retirado: não volta sozinho em segundos.
  return new Falha('indisponivel', seguro, s, s === 401 || s === 403 || s === 404 ? 10 * MINUTO : MINUTO / 2);
}

export type Acao = { tipo: string; texto: string };
type Pedido = { mensagem: string; mensagens: unknown[]; ferramentas?: unknown[]; nomes: readonly string[] };
type Tempos = { primeiro: number; total: number };

/** Pergunta a um serviço. Devolve o texto aos pedaços e, no fim, só as ações que copiam o que a pessoa escreveu. */
export async function* pergunta(
  p: Provedor,
  { mensagem, mensagens, ferramentas, nomes }: Pedido,
  env: (nome: string) => string,
  enviar: typeof fetch,
  signal: AbortSignal,
  tempos: Tempos,
): AsyncGenerator<string, Acao[]> {
  const corte = new AbortController();
  const parou = new Promise<never>((_, nao) => corte.signal.addEventListener('abort', () => nao(new Falha('indisponivel', 'tempo', 0, MINUTO / 2)), { once: true }));
  parou.catch(() => {});
  const corta = () => corte.abort();
  if (signal.aborted) corta();
  signal.addEventListener('abort', corta, { once: true });
  const total = setTimeout(corta, tempos.total);
  let primeiro: ReturnType<typeof setTimeout> | undefined = setTimeout(corta, tempos.primeiro);
  const chegou = () => {
    clearTimeout(primeiro);
    primeiro = undefined;
  };
  let leitor: ReadableStreamDefaultReader<Uint8Array> | undefined;
  try {
    const modelos = (env(p.variavel).trim() || p.modelo).split(',').map((m) => m.trim()).filter(Boolean);
    const res = await Promise.race([
      enviar(p.url, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + env(p.chave).trim(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: modelos[0],
          ...(modelos.length > 1 ? { models: modelos.slice(0, 3) } : {}),
          stream: true,
          ...p.extra,
          messages: mensagens,
          ...(ferramentas ? { tools: ferramentas } : {}),
        }),
        signal: corte.signal,
      }),
      parou,
    ]);
    if (!res.ok || !res.body) {
      const corpo = await Promise.race([res.json().catch(() => null), parou]);
      const falha = (Array.isArray(corpo) ? corpo[0] : corpo)?.error;
      throw lida(falha?.status ?? falha?.code ?? falha?.type, res.status, res.headers.get('retry-after'));
    }
    leitor = res.body.getReader();
    const dec = new TextDecoder();
    // Os argumentos vêm em pedaços. Alguns serviços mandam o índice, outros só o id, outros nenhum dos dois.
    const chamadas: { i?: number; id?: string; nome: string; args: string }[] = [];
    let buffer = '',
      termino = '',
      temTexto = false,
      fim = false;
    while (!fim) {
      const { done, value } = await Promise.race([leitor.read(), parou]);
      buffer += done ? dec.decode() + '\n' : dec.decode(value, { stream: true });
      const linhas = buffer.split('\n');
      buffer = linhas.pop() ?? '';
      for (const linha of linhas) {
        if (!linha.startsWith('data:')) continue;
        const parte = linha.slice(5).trim();
        if (!parte) continue;
        if (parte === '[DONE]') {
          fim = true;
          break;
        }
        const evento = JSON.parse(parte);
        if (evento.error) throw lida(evento.error.code ?? evento.error.type, res.status);
        const escolha = evento.choices?.[0];
        if (escolha?.finish_reason) termino = escolha.finish_reason;
        const delta = escolha?.delta;
        if (typeof delta?.content === 'string' && delta.content) {
          chegou();
          temTexto = true;
          yield delta.content;
        }
        for (const c of delta?.tool_calls ?? []) {
          chegou();
          const i = Number.isInteger(c.index) ? (c.index as number) : undefined;
          const nova = !!(c.id || c.function?.name);
          let atual = i !== undefined ? chamadas.findLast((a) => a.i === i && (!c.id || !a.id || a.id === c.id)) : nova && !(c.id && chamadas.at(-1)?.id === c.id) ? undefined : chamadas.at(-1);
          if (!atual) {
            if (chamadas.length >= 6) continue;
            chamadas.push((atual = { i, nome: '', args: '' }));
          }
          atual.id ??= c.id || undefined;
          atual.nome ||= c.function?.name ?? '';
          atual.args += c.function?.arguments ?? '';
        }
      }
      if (done) fim = true;
    }
    if (termino !== 'stop' && termino !== 'tool_calls') throw new Falha('incompleto', termino || 'sem_fim', res.status);
    const validas = new Map<string, Acao>();
    for (const { nome, args } of chamadas) {
      if (!nomes.includes(nome)) continue;
      let obj;
      try {
        obj = JSON.parse(args);
      } catch {
        continue;
      }
      const arg = z.object({ texto: z.string().trim().min(1).max(600) }).safeParse(obj);
      if (arg.success && mensagem.includes(arg.data.texto)) validas.set(nome + arg.data.texto, { tipo: nome, texto: arg.data.texto });
    }
    if (!validas.size && !temTexto) throw new Falha('incompleto', 'vazio', res.status);
    return [...validas.values()];
  } catch (e) {
    throw e instanceof Falha ? e : new Falha('indisponivel', corte.signal.aborted ? 'tempo' : 'rede', 0, MINUTO / 2);
  } finally {
    clearTimeout(total);
    clearTimeout(primeiro);
    signal.removeEventListener('abort', corta);
    void leitor?.cancel().catch(() => {});
    corte.abort();
  }
}
