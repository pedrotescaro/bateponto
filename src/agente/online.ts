import { fetch } from 'expo/fetch';
import { cliente } from '@/conta/cliente';
import { Chamada, type Pedido } from './pedidos';

export const disponivel = !!cliente && process.env.EXPO_PUBLIC_TICO_IA === 'true';

export function destino(pedidos: Pedido[], consentiu: boolean, habilitada = disponivel) {
  if (!habilitada || !pedidos.length || pedidos.some((pedido) => pedido.tipo !== 'conversa')) return 'local';
  return consentiu ? 'ia' : 'pedir-permissao';
}

export type TrocaIA = { pergunta: string; resposta: string };

export async function consulta(mensagem: string, hoje: string, mostra: (trecho: string) => void, signal: AbortSignal, contexto: TrocaIA[] = [], conta?: string) {
  const sessao = (await cliente?.auth.getSession())?.data.session;
  if (conta && sessao?.user.id !== conta) throw Error('conta');
  const token = sessao?.access_token;
  if (!token) throw Error('conta');
  const res = await fetch(process.env.EXPO_PUBLIC_SUPABASE_URL + '/functions/v1/tico', {
    signal,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, apikey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY! },
    body: JSON.stringify({
      provedor: 'todos',
      mensagem,
      hoje,
      hora: new Date().toTimeString().slice(0, 5),
      fuso: Intl.DateTimeFormat().resolvedOptions().timeZone,
      contexto: contexto.slice(-2).map(({ pergunta, resposta }) => ({ pergunta: pergunta.slice(0, 600), resposta: resposta.slice(0, 900) })),
    }),
  });
  if (res.status === 502) {
    const dados = await res.json().catch(() => null);
    throw Error(dados?.erro ?? 'indisponivel');
  }
  if (!res.ok || !res.body) throw Error(String(res.status));
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let parcial = '',
    texto = '',
    fim = false;
  const acoes: Pedido[] = [];
  for (;;) {
    const { done, value } = await reader.read();

    const linhas = (parcial + (done ? dec.decode() + '\n' : dec.decode(value, { stream: true }))).split('\n');
    parcial = linhas.pop() ?? '';
    for (const linha of linhas) {
      if (!linha.trim()) continue;
      const evento = JSON.parse(linha);
      if (typeof evento.erro === 'string') throw Error(evento.erro);
      if (evento.recomeca === true) mostra((texto = ''));
      else if (typeof evento.delta === 'string') mostra((texto += evento.delta));
      else if (evento.fim === true) fim = true;
      else if (acoes.length < 6) acoes.push(Chamada.parse(evento));
    }
    if (done) break;
  }
  if (!fim || (!texto && !acoes.length)) throw Error('incompleto');
  return { texto, acoes };
}
