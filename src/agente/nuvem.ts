import { z } from 'zod';
import { cliente } from '@/conta/cliente';
import { arquivo, type Remota } from './memoria';
import { formaDaFicha } from './ficha';
import { ferramentas } from './pedidos';

const tipo = z.enum([...ferramentas, 'conversa', 'cancelar', 'ver_conteudo', 'ate_prova', 'data_prova']);
const linha = z.object({
  id: z.number().int(), autor: z.enum(['Você','Tico']), mensagem: z.string(),
  link: z.string().regex(/^https:\/\//i).optional().catch(undefined),
  detalhes: z.string().optional(), repetir: z.string().optional(), assunto: tipo.optional(),
  ficha: formaDaFicha.optional().catch(undefined),
  proposta: z.object({ tipo, texto: z.string() }).optional(),
  cartao: z.object({
    titulo: z.string(), subtitulo: z.string(), alerta: z.string().optional(),
    blocos: z.array(z.object({
      data: z.iso.date(), inicio: z.number(), dura: z.number(), titulo: z.string(),
      materia: z.string(), tipo: z.string().optional(), prova: z.string().optional(),
    })),
  }).optional(),
});
const meta = { versao: z.number().int().positive(), quando: z.number().int() };
const retorno = z.array(z.union([
  z.object({ ...meta, chave: z.literal('ia'), valor: z.boolean() }),
  z.object({ ...meta, chave: z.string().regex(/^[1-9]\d{0,14}$/), valor: z.array(linha).nullable() }),
]));

async function atualiza(conta: string) {
  const api = cliente;
  if (!api || !conta) return false;
  const banco = arquivo(conta);
  // Tenta também entregar o que mudou enquanto a resposta anterior viajava.
  for (let i = 0; i < 5; i++) {
    await banco.sincroniza(async (conhecidas, mudancas) => {
      const controle = new AbortController();
      const tempo = setTimeout(() => controle.abort(), 6500);
      try {
        const { data, error } = await api.rpc('sincronizar_tico', { conta, conhecidas, mudancas }).abortSignal(controle.signal);
        if (error) throw error;
        return retorno.parse(data) as Remota[];
      } finally { clearTimeout(tempo); }
    });
    if (!banco.pendente()) return true;
  }
  return false;
}

// Só uma requisição por vez por conta; chamadas durante o voo agendam uma rodada atualizada.
const emCurso = new Map<string, Promise<boolean>>();
const repetir = new Set<string>();
export function sincronizarTico(conta: string) {
  if (!conta) return Promise.resolve(false);
  const anterior = emCurso.get(conta);
  if (anterior) {
    repetir.add(conta);
    return anterior;
  }
  const agora = Promise.resolve()
    .then(async () => {
      let ok = false;
      do {
        repetir.delete(conta);
        ok = await atualiza(conta).catch(() => false);
      } while (ok && repetir.has(conta));
      return ok;
    })
    .finally(() => {
      emCurso.delete(conta);
      repetir.delete(conta);
    });
  emCurso.set(conta, agora);
  return agora;
}
