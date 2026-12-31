import { apagaItem, marcaTopico, remarcaBlocos, poeLembrete, poeSessao, tiraSessao } from '@/dados/caderno';
import { diaDigitado, diaNaTela, diaDaSemana, diasEntre, DIAS, somaDias, tempo } from '@/dominio/datas';
import { diaOuNovo } from '@/dominio/dia';
import { vezesAFrente, porLembrete } from '@/dominio/lembretes';
import { entende } from '@/dominio/entende';
import { emHora } from '@/dominio/plano';
import { chaveDaProva } from '@/dominio/provas';
import type { Diario } from '@/hoje/useDiario';
import type { Plano } from '@/plano/usePlano';
import { quando as quandoCai } from '@/lembretes/frases';
import type { Provas } from '@/provas/useProvas';
import { redistribui } from './remarcar';
import type { Ficha, ItemDaFicha } from './ficha';
import { minutosDe, normal, seteDias, type Pedido } from './pedidos';

const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export type BlocoTico = { data: string; inicio: number; dura: number; titulo: string; materia: string; tipo?: string; /** Só quando o plano divide a semana entre provas. */ prova?: string };
export type Cartao = { titulo: string; subtitulo: string; blocos: BlocoTico[]; alerta?: string };
export type Resposta = { cartao?: Cartao; /** A mesma resposta, desenhada. */ ficha?: Ficha; aviso?: { titulo: string; hora: string }; fala: string; detalhes?: string; link?: string; confirmar?: () => Promise<boolean>; calendario?: string };
export function prepara({ tipo, texto }: Pedido, d: Diario, p: Plano, v: Provas): Resposta {
  const x = normal(texto);
  const agora = new Date();
  const quando = (s: string) => entende(s, d.hoje, agora.getHours() * 60 + agora.getMinutes());
  const data = /\bontem\b/.test(x)
    ? somaDias(d.hoje, -1)
    : (quando(tipo === 'registrar_estudo' ? texto.replace(/\d+\s*h(?:oras?)?\s*\d*/gi, '') : texto).data ?? d.hoje);
  const dia = diaOuNovo(d.dias, data, d.metas);
  const volta = (f: () => Promise<unknown>) => () => void d.aplica(f);
  const responde = (fala: string) => ({ fala });
  const lembretes = d.caderno?.lembretes ?? [];
  // A semana se divide entre todas as provas. Data e plano completo valem só pra principal.
  if (['ate_prova', 'data_prova'].includes(tipo) &&
      ((x.includes('cetesb') && !normal(v.prova.nome).includes('cetesb')) ||
       (x.includes('analista') && v.prova.cargo && !normal(v.prova.cargo).includes('analista')) ||
       v.outras.some(o => o.nome && normal(o.nome) !== normal(v.prova.nome) && x.includes(normal(o.nome)))))
    return responde('Sua prova principal é ' + (v.prova.nome || 'indefinida') + '. Escolha a prova e o cargo desejados na aba Provas antes de continuar.');
  if (tipo === 'propor_plano' && x.includes('cetesb') && ![v.prova, ...v.outras].some((o) => normal(o.nome).includes('cetesb')))
    return responde('Você ainda não acompanha a CETESB. Escolha ela na aba Provas e eu monto.');
  switch (tipo) {
    case 'cancelar':
      return responde('Tudo bem. Deixei como estava.');
    case 'ver_dia': {
      const resolvidas = porLembrete(d.caderno?.resolvidas ?? []);
      const itens = [
        ...p.doDia(data),
        ...lembretes.filter((l) =>
          l.repete && l.data ? vezesAFrente({ repete: l.repete, data: l.data }, resolvidas.get(l.id) ?? new Set(), data, data).length > 0 : l.data === data,
        ),
      ].filter((b) => !b.feito_em).sort((a, b) => (a.hora ?? '99').localeCompare(b.hora ?? '99'));
      const quanto = tempo(dia.minutos) + ' de ' + tempo(dia.meta);
      return {
        ficha: {
          titulo: data === d.hoje ? 'Hoje' : maiuscula(DIAS[diaDaSemana(data)]) + ', ' + diaNaTela(data).slice(0, 5),
          sub: dia.meta ? quanto : 'Dia de folga',
          data,
          parte: dia.meta ? Math.min(1, dia.minutos / dia.meta) : undefined,
          itens: itens.map((b): ItemDaFicha => ({ titulo: b.titulo, lado: b.hora ?? undefined, ...('materia' in b ? { sub: b.materia || undefined, materia: b.materia, tema: b.titulo } : { tema: b.titulo }) })),
          nota: itens.length ? undefined : 'Nada pendente.',
        },
        fala:
        diaNaTela(data) +
          ' • ' +
          tempo(dia.minutos) +
          ' de ' +
          tempo(dia.meta) +
          '. ' +
          (itens.map((b) => [b.hora, b.titulo].filter(Boolean).join(' ')).join(' • ') || 'Nada pendente.'),
      };
    }
    case 'ver_conteudo': {
      const materias = v.lista.filter((m) => m.topicos.length);
      if (!materias.length) return responde('Escolha a prova e o cargo na aba Provas ou adicione os tópicos que quer estudar.');
      if (x.includes('cetesb') && !normal(v.prova.nome).includes('cetesb')) return responde('Selecione a CETESB e seu cargo como prova principal na aba Provas.');
      const nome = [v.prova.nome, v.prova.cargo].filter(Boolean).join(' • ');
      const resumo = materias.map((m) => m.nome + ' • ' + m.topicos.filter((t) => !t.visto).length + ' de ' + m.topicos.length + ' pendentes');
      return {
        fala: [nome, ...resumo].join('\n'),
        ficha: {
          titulo: v.prova.nome,
          sub: [v.prova.cargo, v.vistos + ' de ' + v.total + ' tópicos vistos'].filter(Boolean).join(' • '),
          data: v.prova.data || undefined,
          tema: 'prova',
          itens: materias.map((m) => {
            const vistos = m.topicos.filter((t) => t.visto).length;
            return { titulo: m.nome, materia: m.nome, tema: m.topicos[0]?.titulo, lado: vistos + ' de ' + m.topicos.length, parte: vistos / m.topicos.length };
          }),
        },
        detalhes: materias.map((m) => m.nome + '\n' + m.topicos.map((t) => (t.visto ? '✓ ' : '• ') + t.titulo).join('\n')).join('\n\n'),
        link: v.catalogo?.fonte?.url,
      };
    }
    case 'ver_provas': {
      const provas = [v.prova, ...v.outras].filter((t) => t.nome);
      return {
        ficha: provas.length
          ? {
              titulo: provas.length > 1 ? 'Suas provas' : 'Sua prova',
              tema: 'prova',
              sub: v.total ? v.vistos + ' de ' + v.total + ' tópicos vistos na principal' : undefined,
              itens: provas.map((t) => {
                const faltam = t.data ? diasEntre(d.hoje, t.data) : -1;
                return { titulo: t.nome, sub: t.cargo || undefined, data: t.data, lado: !t.data ? 'Sem data' : faltam > 1 ? 'Faltam ' + faltam + ' dias' : faltam === 1 ? 'Amanhã' : faltam === 0 ? 'Hoje' : 'Já foi' };
              }),
            }
          : undefined,
        fala:
        [v.prova, ...v.outras]
          .filter((t) => t.nome)
          .map((t) => t.nome + ' • ' + (t.data ? diaNaTela(t.data) : 'sem data'))
          .join('\n') + (v.total ? '\n' + v.vistos + ' de ' + v.total + ' tópicos vistos na prova principal.' : '') || 'Escolha uma prova na aba Provas.',
      };
    }
    case 'ver_incidencia': {
      const busca = x
        .replace(/^.*(?:mais cai[u]?|incidencia|mais cobrado)(?: em| de)?\s*/, '')
        .replace(/[?.!]/g, '')
        .trim();
      const l = v.levantamentos.find((a) => !busca || normal(a.nome ?? a.materia).includes(busca));
      if (!l) return responde('Ainda não tenho um levantamento dessa matéria para a prova principal.');
      return {
        fala:
          (l.nome ?? l.materia) +
          ' • ' +
          l.assuntos
            .slice(0, 3)
            .map((a) => a.nome + ' (' + a.parte + '%)')
            .join(', ') +
          '. ' +
          l.base,
        ficha: {
          titulo: l.nome ?? l.materia,
          sub: 'O que caiu mais',
          materia: l.materia,
          itens: l.assuntos.slice(0, 5).map((a) => ({ titulo: a.nome, lado: a.parte.toLocaleString('pt-BR') + '%', parte: a.parte / Math.max(...l.assuntos.map((b) => b.parte)) })),
          nota: l.base,
        },
        link: l.fonte.url,
      };
    }
    case 'registrar_estudo': {
      const minutos = minutosDe(x);
      if (!minutos) return responde('Quanto tempo você estudou? Tente “estudei 25 min de matemática”.');
      if (!minutos || data > d.hoje || minutos + dia.minutos > 1440) return responde('Confira a data e a duração do estudo.');
      const bloco = p.doDia(data).find((b) => x.includes(normal(b.titulo)));
      const materia = v.materias.find((m) => x.includes(normal(m)));
      const rotulo = bloco?.titulo ?? materia ?? 'Estudo livre';
      return {
        fala: rotulo + ' • ' + tempo(minutos) + ' em ' + diaNaTela(data),
        ficha: {
          titulo: rotulo,
          sub: tempo(minutos) + (data === d.hoje ? ' hoje' : ' em ' + diaNaTela(data)),
          materia: materia ?? bloco?.materia ?? 'Estudo',
          tema: rotulo,
          parte: dia.meta ? Math.min(1, (dia.minutos + minutos) / dia.meta) : undefined,
          nota: dia.meta ? `O dia fica com ${tempo(dia.minutos + minutos)} de ${tempo(dia.meta)}.` : undefined,
        },
        confirmar: async () => {
          let id = '';
          return !!(await d.aplica(
            async () => {
              id = await poeSessao(dia, null, minutos, bloco?.id ?? null, materia ? { prova: v.chave, materia } : undefined);
            },
            'Somei ' + tempo(minutos) + '.',
            volta(() => tiraSessao(id, dia)),
          ));
        },
      };
    }
    case 'criar_lembrete': {
      const l = quando(
        texto.replace(/^(?:(?:me )?(?:lembrete|lembra|lembre|avisa|anota)|(?:cria|coloca)\s+(?:um\s+)?lembrete|lembrete)\s*(?:(?:de|pra|para|que)\s+)?/i, ''),
      );
      if (!l.titulo) return responde('Do que você quer lembrar?');
      return {
        aviso: l.hora ? { titulo: l.titulo, hora: l.hora } : undefined,
        fala: [l.titulo, l.data && diaNaTela(l.data), l.hora, l.repete ? 'Com repetição' : ''].filter(Boolean).join(' • '),
        ficha: { titulo: l.titulo, tema: l.titulo, sub: l.data ? quandoCai({ ...l, data: l.data }, d.hoje) : 'Sem dia, vira bilhete no mural' },
        confirmar: async () => {
          let id = '';
          return !!(await d.aplica(
            async () => {
              id = await poeLembrete({ ...l, nota: '', assunto: '' });
            },
            'Lembrete salvo.',
            volta(() => apagaItem('lembretes', id, true)),
          ));
        },
      };
    }
    case 'marcar_topico': {
      const achou = v.lista.flatMap((m) => m.topicos.filter((t) => x.includes(normal(t.titulo))).map((t) => ({ ...t, materia: m.nome, prova: v.chave })));
      if (achou.length !== 1) return responde('Me diga o título completo de um tópico da prova principal.');
      const t = achou[0],
        visto = !x.startsWith('desmarca');
      return {
        fala: (visto ? 'Marcar como visto • ' : 'Desmarcar • ') + t.titulo,
        ficha: { titulo: t.titulo, sub: visto ? 'Marcar como visto' : 'Tirar a marca de visto', materia: t.materia, tema: t.titulo },
        confirmar: async () =>
          !!(await d.aplica(
            () => marcaTopico(t, visto),
            'Lista atualizada.',
            volta(() => marcaTopico(t, t.visto)),
          )),
      };
    }
    case 'data_prova': {
      const dia = x.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
      const nova = dia && diaDigitado(dia[1].padStart(2, '0') + '/' + dia[2].padStart(2, '0') + '/' + dia[3]);
      if (!v.prova.nome) return responde('Escolha uma prova na aba Provas antes de definir a data.');
      if (!nova || nova <= d.hoje) return responde('Use uma data futura válida, no formato DD/MM/AAAA.');
      if (nova === v.prova.data) return responde('Essa data já está salva para ' + v.prova.nome + '.');
      return {
        fala: v.prova.nome + ' • ' + diaNaTela(nova) + '\nOs blocos já agendados permanecem nas mesmas datas.',
        ficha: { titulo: v.prova.nome, sub: maiuscula(DIAS[diaDaSemana(nova)]) + ', ' + diaNaTela(nova), data: nova, nota: 'Os blocos já agendados ficam nas mesmas datas.' },
        confirmar: async () => {
          v.guardaProva({ ...v.prova, data: nova }, 'frente');
          return true;
        },
      };
    }
    case 'ate_prova': {
      if (!v.prova.data || v.prova.data <= d.hoje) return responde('Qual é a data da prova? Envie no formato DD/MM/AAAA para eu salvar e montar o plano.');
      if (!v.total) return responde('Escolha o cargo ou adicione os tópicos na aba Provas.');
      const { novos, total, faltam, semRevisao } = p.completo();
      if (!novos.length) return responde(!faltam && !semRevisao
        ? `Os ${total} tópicos já estão estudados ou agendados, com revisão. Mantive seu plano.`
        : `Sem horários disponíveis até a prova. Faltam ${faltam} tópicos e ${semRevisao} revisões. Ajuste o tempo ou as folgas.`);
      const revisoes = novos.filter(b => b.tipo === 'revisao').length;
      const resumo = [
        [v.prova.nome, v.prova.cargo].filter(Boolean).join(' • '),
        'Prova em ' + diaNaTela(v.prova.data),
        `${total - faltam} de ${total} tópicos cobertos • ${total - semRevisao} com revisão`,
        `Vou adicionar ${novos.length - revisoes} estudos e ${revisoes} revisões em ${new Set(novos.map(b => b.data)).size} dias.`,
        `${diaNaTela(novos[0].data)} a ${diaNaTela(novos[novos.length - 1].data)} • ${tempo(novos.reduce((s,b) => s+b.dura,0))}`,
        ...(faltam || semRevisao ? [`Plano parcial. Faltam ${faltam} tópicos e ${semRevisao} revisões. Aumente o tempo disponível para incluir mais.`] : []),
      ].join('\n\n');
      return {
        fala: resumo,
        cartao: {
          titulo: v.prova.nome,
          subtitulo: [v.prova.cargo, 'Até ' + diaNaTela(v.prova.data), (total - faltam) + '/' + total + ' tópicos cobertos'].filter(Boolean).join(' • '),
          blocos: novos,
          alerta: [faltam || semRevisao ? resumo.split('\n\n').at(-1) : '', v.outras.some((o) => o.nome) ? 'Esse é só da prova principal. Pra dividir com as outras, peça “monta minha semana”.' : ''].filter(Boolean).join('\n') || undefined,
        },
        confirmar: () => p.monta(novos, false, true),
      };
    }
    case 'propor_plano': {
      const todos = seteDias(x);
      const de = /proxima semana|semana que vem/.test(x) ? somaDias(p.semana[6], 1) :
        !todos && p.semana[0] > d.hoje ? p.semana[0] : d.hoje;
      const dias = Array.from({ length: 7 }, (_, i) => somaDias(de, i));
      const exceto = dias.find((dia) =>
        new RegExp('(?:sem|menos|exceto) (?:a )?' + normal(DIAS[diaDaSemana(dia)]) + '|' + normal(DIAS[diaDaSemana(dia)]) + ' (?:eu )?nao').test(x),
      );
      const plano = p.propor(de, dias[6], exceto, todos);
      if (!plano.length) {
        if (!v.total && !v.outras.length) return responde('Faltam tópicos. Escolha seu cargo ou cadastre matérias na aba Provas.');
        if ([v.prova, ...v.outras].every((prova) => prova.data && prova.data <= de))
          return responde('A data da prova já chegou para esse período. Confira a data na aba Provas.');
        const ocupados = dias.filter((dia) => p.doDia(dia).length).length;
        if (ocupados) return responde(`Já há estudos em ${ocupados} dos 7 dias. Não vou substituir os blocos. Peça “monte a próxima semana” para procurar outras datas.`);
        return responde('Confira as metas e os tópicos disponíveis na aba Provas. Para incluir folgas, diga “todos os 7 dias estão livres”.');
      }
      // O começo do endereço do tópico diz de qual prova ele é.
      const nomes = new Map([v.prova, ...v.outras].map((o) => [chaveDaProva(o), o.nome.replace(/ \d{4}$/, '')]));
      const blocos = plano.map((b) => ({ ...b, prova: nomes.get(b.topico.split('|')[0]) }));
      const duas = new Set(blocos.map((b) => b.prova)).size;
      return {
        cartao: { titulo: duas > 2 ? 'Semana com as ' + duas : duas > 1 ? 'Semana com as duas' : 'Sua semana de estudos', subtitulo: diaNaTela(de) + ' a ' + diaNaTela(dias[6]), blocos: duas > 1 ? blocos : plano,
          alerta: todos ? 'Incluí as folgas disponíveis só nesta semana.' : undefined },
        fala: (todos ? 'Incluí também as folgas disponíveis, sem mudar suas metas.\n' : '') + plano
          .map(
            (b) =>
              diaNaTela(b.data).slice(0, 5) + ' • ' + emHora(b.inicio) + ' • ' + b.materia + '\n' + (b.tipo === 'revisao' ? 'Revisar ' : '') + b.titulo + ' (' + tempo(b.dura) + ')',
          )
          .join('\n'),
        confirmar: async () => !!(await p.monta(plano, todos)),
      };
    }
    case 'remarcar': {
      const destino = quando(texto);
      const { mudancas, restam } = redistribui({
        blocos: p.blocos,
        hoje: d.hoje,
        inicio: destino.data ?? d.hoje,
        agora: p.agora,
        hora: destino.hora ?? p.horaHabitual,
        umDia: !!destino.data,
        ontem: x.includes('ontem'),
        meta: (data) => diaOuNovo(d.dias, data, d.metas).meta,
      });
      if (!mudancas.length) return responde(restam ? 'Não encontrei horário livre. Tente outra data.' : 'Não encontrei estudo atrasado.');
      const resumo = mudancas.map((m) => m.titulo + ' • ' + diaNaTela(m.para.data) + ' às ' + m.para.hora);
      if (restam) resumo.push('Ainda sem horário • ' + restam);
      return {
        fala: resumo.join('\n'),
        ficha: {
          titulo: mudancas.length > 1 ? 'Remarcar ' + mudancas.length + ' estudos' : 'Remarcar 1 estudo',
          tema: 'relógio',
          itens: mudancas.map((m) => ({ titulo: m.titulo, sub: maiuscula(DIAS[diaDaSemana(m.para.data)]) + ' às ' + m.para.hora, data: m.para.data })),
          nota: restam ? 'Ainda sem horário: ' + restam : undefined,
        },
        confirmar: async () =>
          !!(await d.aplica(
            () => remarcaBlocos(mudancas),
            'Plano atualizado.',
            volta(() => remarcaBlocos(mudancas.map((m) => ({ ...m, de: m.para, para: m.de })))),
          )),
      };
    }
    case 'excluir': {
      const achou = [...lembretes.map((l) => ({ item: l, tabela: 'lembretes' as const })), ...p.blocos.map((b) => ({ item: b, tabela: 'blocos' as const }))].filter(
        ({ item }) => x.includes(normal(item.titulo)),
      );
      if (achou.length !== 1) return responde('Qual é o título exato? Preciso identificar um único item.');
      const { item, tabela } = achou[0];
      return {
        fala: 'Excluir ' + item.titulo + (item.data ? ' de ' + diaNaTela(item.data) : '') + '?',
        ficha: { titulo: item.titulo, sub: ['Tirar da lista', item.data && diaNaTela(item.data)].filter(Boolean).join(' • '), tema: item.titulo },
        confirmar: async () =>
          !!(await d.aplica(
            () => apagaItem(tabela, item.id, true),
            'Item retirado.',
            volta(() => apagaItem(tabela, item.id, false)),
          )),
      };
    }
    default:
      return responde('Por aqui consigo montar a semana, anotar um lembrete e registrar seu tempo. Por exemplo, “estudei 30 min”.');
  }
}

/** Só a síntese de estudo. Notas privadas e dados de autenticação ficam fora. */
export function contextoEstudo(d: Diario, p: Plano, v: Provas) {
  const seguintes = p.blocos.filter(b => b.data >= d.hoje && !b.feito_em)
    .sort((a,b) => (a.data + a.hora).localeCompare(b.data + b.hora)).slice(0, 4);
  return JSON.stringify({
    prova: v.prova.nome.slice(0,80), cargo: v.prova.cargo.slice(0,80), data: v.prova.data,
    progresso: [v.vistos,v.total], minutosHoje: d.dia.minutos, metasDomASab: d.metas,
    hora: p.horaHabitual,
    proximos: seguintes.map(b => [b.data,b.hora,b.minutos,b.titulo.slice(0,45)]),
    materias: v.lista.map(m => [m.nome,m.topicos.filter(t => !t.visto).length]),
  }).slice(0,890);
}
