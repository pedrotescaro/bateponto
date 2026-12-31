import { z } from 'zod';

export const ferramentas = [
  'ver_dia',
  'ver_provas',
  'ver_incidencia',
  'criar_lembrete',
  'registrar_estudo',
  'marcar_topico',
  'propor_plano',
  'remarcar',
  'excluir',
] as const;
export const Chamada = z.object({ tipo: z.enum(ferramentas), texto: z.string().trim().min(1).max(600) });
export type Pedido = z.infer<typeof Chamada> | { tipo: 'conversa' | 'cancelar' | 'ver_conteudo' | 'ate_prova' | 'data_prova'; texto: string };
export const normal = (x: string) =>
  x
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
export const seteDias = (x: string) => /\b(?:todos os (?:7 |sete )?dias|(?:7|sete) dias|todos (?:estao |sao )?livres)\b/.test(normal(x));

export function pedidos(frase: string, assunto?: Pedido['tipo']): Pedido[] {
  if (frase.startsWith(INICIO_DICA)) return [{ tipo: 'conversa', texto: frase }];
  const frases = frase
    .trim()
    .replace(/^(?:poc|tico)[,! ]+/i, '')
    .replace(/^(separa|divide|organiza) e (?=mont)/i, '')
    .split(/\s+(?:e depois|e|depois)\s+(?=me lembr|anot|registr|estudei|marc|mont|mostr|remarc|apag)/i);
  if (frases.length > 6) return [{ tipo: 'cancelar', texto: 'Peça até seis coisas por vez.' }];
  return frases.map((texto): Pedido => {
    const x = normal(texto);
    const pede = (tipo: Pedido['tipo']): Pedido => ({ tipo, texto });
    if (/^nao sei[, ]+pesquisa[.!?]*$/.test(x)) return pede('ver_conteudo');
    if (/^(nao (?!consegui|sei)|cancela|esquece|ignore|ignora|desiste)/.test(x)) return pede('cancelar');
    if (/\b\d{1,2}\/\d{1,2}\/\d{4}\b/.test(x) &&
        (/^(?:a |minha |a minha )?(?:data da )?(?:prova|concurso|cetesb)\b|^(?:muda|altera|define|defina|configur|marc|remarc|coloc|atualiz|troca).*(?:prova|concurso|cetesb)/.test(x) ||
         (assunto === 'ate_prova' || assunto === 'data_prova') && /^\d/.test(x))) return pede('data_prova');
    const montar = /\b(?:monte|monta|montar|faz|faca|cria|crie|criar|organiza|organize|planeje|prepara|prepare|quero)\b/.test(x);
    // Mais de uma prova: a semana é que divide o tempo entre elas.
    if (montar && /plano|cronograma|semana|estud/.test(x) && /\b(?:duas|dois|tres|2|3|ambas|ambos|todas|todos) (?:as |os )?(?:minhas |meus )?(?:provas|concursos|vestibulares)\b|\b(?:as duas|os dois)\b/.test(x)) return pede('propor_plano');
    if (montar && !/^(?:como |explica|nao sei|o que |me lembr|anot|estudei|registra|cria.*lembrete)/.test(x) &&
        /(?:plano de estudo|cronograma de estudo|cetesb|para (?:o cargo de )?analista|pra (?:o cargo de )?analista|plano.*(?:prova|concurso))/.test(x))
      return pede(/semana|7 dias|sete dias/.test(x) ? 'propor_plano' : 'ate_prova');
    if ((assunto === 'ate_prova' || assunto === 'propor_plano') && /^(?:tenta (?:dnv|de novo|novamente)|refaz|tente novamente)[.! ]*$/.test(x)) return pede(assunto);
    if (/^(?:mont|faz|faca|cria|crie|organiza|planej|distribu|separa|quero|me |poc |tico |plano|cronograma|prepara)/.test(x) &&
      /ate .*?(prova|concurso|exame|cetesb)|(?:plano|cronograma) completo|(?:todos os|61) topicos/.test(x)) return pede('ate_prova');
    if (/(?:materias|disciplinas|o que cai|o que estudar|conteudo).*(?:prova|concurso|cetesb|edital)|cetesb.*(?:estudar|cai|analista|materias)/.test(x) &&
        /^(?:qual|quais|como|o que|me (?:diz|fala|mostra)|explique|explica|para |pra )/.test(x)) return pede('ver_conteudo');
    if (/^(explica|explique|como funciona|me ensina|o que e )/.test(x)) return pede('conversa');
    if (/^(?:(?:eu )?quero (?:uma? )?|me |voce )?(?:recomend|sugir|suger|sugest|dica)|^(?:qual|como|o que).*(?:devo estudar|recomenda|sugere|priorizar|melhor plano)/.test(x)) return pede('conversa');
    if (/^estudei(\s|$)/.test(x) && !/quanto/.test(x)) return pede('registrar_estudo');
    if (/^(me lemb[r]|lembra|lembre|cria.*lembrete|anot|avisa|me avisa|coloca.*lembrete)/.test(x)) return pede('criar_lembrete');
    if (/^(apaga|apague|exclu|remove|tira)\b|^exclu/.test(x)) return pede('excluir');
    if (/remarc|reagend|redistribu|adiar|ficou pra tras|nao consegui estudar/.test(x)) return pede('remarcar');
    if (assunto === 'propor_plano' && seteDias(x)) return pede('propor_plano');
    if ((assunto === 'propor_plano' || assunto === 'ver_conteudo') && /^(faca as coisas|pode montar|monta pra mim|faz pra mim)[.! ]*$/.test(x)) return pede('propor_plano');
    if (seteDias(x) && /mont|planej|organiza/.test(x)) return pede('propor_plano');
    if (/(mont|organiza|planej|prepara|faz|cria|propoe|proproe|propor|separa).*(semana|plano|cronograma)/.test(x) && !/^(explica|explique|como |nao sei)/.test(x)) return pede('propor_plano');
    if (/\b(materias|disciplinas|conteudo programatico|topicos da prova|o que (?:eu )?preciso estudar|tudo (?:que|o que) (?:eu )?preciso estudar)\b|(?:o que cai|o que estudar).*(?:prova|concurso|cetesb)|cetesb.*(?:estudar|cai|analista)/.test(x)) return pede('ver_conteudo');
    if (/^(estudei|fiz|bati|assisti|registra|registre|marca|bota|soma|adiciona|anota|coloca|lancei|li|revisei)\b/.test(x) && minutosDe(x))
      return pede('registrar_estudo');
    if (/^(marca|marque|desmarca|ja vi|terminei|conclui|risca)/.test(x)) return pede('marcar_topico');
    if (/mais (cai|caiu)|incidencia|mais cobrado/.test(x)) return pede('ver_incidencia');
    if (ehAnotacao(x)) return pede('criar_lembrete');
    if (/provas?|concurso|edital|progresso/.test(x)) return pede('ver_provas');
    if (/hoje|amanha|agenda|meu dia|estudei quanto|quanto estudei|minha meta/.test(x)) return pede('ver_dia');
    return pede('conversa');
  });
}

/** "Remédio às 8h todo dia", "dentista sexta": tem coisa e tem quando, e não é pergunta. O cartão ainda pede confirmação. */
function ehAnotacao(x: string) {
  const quando = /\b(?:as |a |ao |dia )?(?:\d{1,2}h(?:\d{2})?|\d{1,2}:\d{2}|\d{1,2}\/\d{1,2}(?:\/\d{4})?|meio[- ]dia|meia[- ]noite)\b|\bdia \d{1,2}\b|\b(?:amanha|hoje|domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:-feira)?\b|\b(?:todo|toda|todos|todas)(?: os| as)? (?:dias?|semanas?|mes)\b/g;
  if (!quando.test(x) || /\?|^(?:o que|oq|que |qual|quais|quant|quando|onde|quem|como|por ?que|porque|sera|posso|devo|pode|da pra|me |mostr|ve |ver |minha|meu|agenda|tenho|tem |estou|to |nao|vou|quero|preciso de ajuda|explic|resum|monta|estud)/.test(x)) return false;
  const coisa = x.replace(quando, ' ').replace(/\b(?:de|da|do|as|a|os|o|e|em|na|no|pra|para|que vem|proxim[ao]|manha|tarde|noite)\b/g, ' ').replace(/[^a-z]+/g, ' ').trim();
  return coisa.length > 2 && coisa.split(' ').length <= 8;
}

const INICIO_DICA = 'Recomende atividades para uma sessão';

/** Rascunho editável. O app calcula os tempos e a IA propõe o que praticar. */
export function dicaDePlano(titulo: string | undefined, minutos: number) {
  const tema = titulo ? ` sobre “${titulo.slice(0, 100)}”` : '';
  const total = minutos || 15;
  const estudo = Math.round(total * 0.4);
  const divisao = total < 5 ? 'Sugira só uma atividade rápida.' :
    `Use ${estudo} min de estudo, ${estudo} min de exercícios e ${total - 2 * estudo} min de revisão.`;
  return `${INICIO_DICA} de ${total} min${tema}. ${divisao} Dê um exemplo sem alterar a agenda.`;
}

export function minutosDe(frase: string) {
  const x = normal(frase)
    .replace(/\bmeia hora\b/g, '30 min')
    .replace(/\b(uma?|dois|duas|tres|quatro|cinco)\b/g, (n) =>
      String(({ um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5 } as Record<string, number>)[n] ?? 0),
    );
  const h = x.match(/\b(\d+)\s*h(?:oras?)?(?:\s*(?:e\s*)?(\d{1,2}|meia))?/);
  const m = x.match(/\b(\d+)\s*(?:min(?:utos?)?|m)\b/);
  return Number(h?.[1] ?? 0) * 60 + (h?.[2] === 'meia' ? 30 : Number(h?.[2] ?? m?.[1] ?? 0));
}
