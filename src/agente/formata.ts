import { desenhoSeHouver, type NomeDeDesenho } from '@/desenhos/desenhos';

export type Parte = { tipo: 'passo' | 'item' | 'exemplo' | 'texto'; texto: string; numero?: string; desenho?: NomeDeDesenho };
export type Formatada = { titulo?: string; desenho?: NomeDeDesenho; partes: Parte[] };

const limpo = (t: string) => t.replace(/^#+\s*/, '').replace(/^\*\*(.+?)\*\*:?$/, '$1').replace(/:$/, '').trim();

/** Lê a resposta escrita e separa em título, passos, itens e exemplo. Serve também pra resposta que ainda está chegando. */
export function formata(mensagem: string, pergunta = ''): Formatada {
  const linhas = mensagem.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const partes: Parte[] = [];
  let titulo: string | undefined;
  linhas.forEach((linha, i) => {
    const lista = linha.match(/^(?:[-•*]\s+|(\d{1,2})[.)]\s+)(.+)/);
    const exemplo = linha.match(/^\**exemplo\**\s*:\s*\**\s*(.+)/i);
    if (!i && !lista && !exemplo && (/^#/.test(linha) || (linhas.length > 1 && linha.length < 54 && !/[.!?…]$/.test(linha)))) titulo = limpo(linha);
    else if (lista) partes.push(lista[1] ? { tipo: 'passo', numero: lista[1], texto: lista[2] } : { tipo: 'item', texto: lista[2] });
    else if (exemplo) partes.push({ tipo: 'exemplo', texto: exemplo[1] });
    else partes.push({ tipo: 'texto', texto: linha.replace(/^#+\s*/, '') });
  });
  // Numa lista de coisas, cada uma ganha a figurinha dela. Se quase nenhuma tem, ficam só os pontos.
  const itens = partes.filter((p) => p.tipo === 'item');
  const achados = itens.map((p) => desenhoSeHouver(p.texto));
  if (new Set(achados.filter(Boolean)).size > 1 && achados.filter(Boolean).length * 2 > itens.length) itens.forEach((p, i) => (p.desenho = achados[i]));
  return { titulo, desenho: titulo ? (desenhoSeHouver(titulo) ?? desenhoSeHouver(pergunta) ?? 'lampada') : undefined, partes };
}
