import { diasEntre, somaDias } from './datas';
import { diaOuNovo, falta, type Dias } from './dia';
import type { Bloco } from './lista';
import { emMinutos, FIM_DO_DIA, GRADE, PAUSA, vagaLivre, type Proposta } from './plano';
import type { Fatia, MateriaDaProva } from './provas';

type Entrada = {
  hoje: string;
  prova: string;
  agora: number;
  hora: number;
  dias: Dias;
  metas: readonly number[];
  blocos: readonly Bloco[];
  lista: readonly MateriaDaProva[];
  fatias: readonly Fatia[];
};

type Vaga = Pick<Proposta, 'data' | 'inicio' | 'dura'>;

/** Desconta o tempo já registrado e as reservas de todas as provas. */
function horarios(e: Entrada, unidade: number) {
  const vagas: Vaga[] = [];
  const agenda = new Map<string, Bloco[]>();
  for (const b of e.blocos) {
    if (!agenda.has(b.data)) agenda.set(b.data, []);
    agenda.get(b.data)!.push(b);
  }
  for (let data = e.hoje; data < e.prova; data = somaDias(data, 1)) {
    const blocos = agenda.get(data) ?? [];
    const ocupados = blocos.flatMap((b) => b.hora ? [{ id: b.id, inicio: emMinutos(b.hora), dura: b.minutos }] : []);
    const dia = diaOuNovo(e.dias, data, e.metas);
    let saldo = falta(dia) - blocos.reduce((s, b) => s + (b.feito_em ? 0 : b.minutos), 0);
    if (diasEntre(data, e.prova) === 1) saldo = Math.min(saldo, 45);
    let cursor = data === e.hoje ? e.agora : 0;
    const preferido = Math.max(0, Math.min(e.hora, FIM_DO_DIA - Math.ceil(saldo / unidade) * GRADE));
    let sequencia = 0;
    while (saldo >= Math.max(10, Math.min(unidade, dia.meta))) {
      const dura = Math.min(unidade, saldo);
      const inicio = vagaLivre(ocupados, Math.max(preferido, cursor), dura) ?? vagaLivre(ocupados, cursor, dura);
      if (inicio === null) break;
      vagas.push({ data, inicio, dura });
      saldo -= dura;
      sequencia += dura;
      cursor = inicio + dura;
      if (sequencia >= 45) {
        cursor += PAUSA;
        sequencia = 0;
      }
    }
  }
  return vagas;
}

export function ateProva(e: Entrada) {
  const novos: Proposta[] = [];
  const todos = e.lista.flatMap((m) => m.topicos.map((t) => ({
    titulo: t.titulo, topico: t.id, materia: m.nome, estudado: t.visto ? somaDias(e.hoje, -1) : '', revisao: '',
  })));
  const porId = new Map(todos.map((t) => [t.topico, t]));
  for (const b of e.blocos) {
    const t = b.topico && porId.get(b.topico);
    if (!t || b.data < e.hoje || b.data >= e.prova || b.feito_em) continue;
    if (b.tipo === 'revisao') {
      if (b.data > t.revisao) t.revisao = b.data;
    } else if (!t.estudado || b.data < t.estudado) t.estudado = b.data;
  }
  const faltaRever = (t: typeof todos[number]) => !t.estudado || t.revisao <= t.estudado;
  const teorias = todos.filter((t) => !t.estudado);
  const necessarias = teorias.length + todos.filter(faltaRever).length;
  let vagas = necessarias ? horarios(e, 15) : [];
  if (vagas.length < necessarias) vagas = horarios(e, 10);

  // Junta quartos de hora consecutivos sem gastar o espaço de outro tópico ou revisão.
  const sessoes: Vaga[] = [];
  let sobram = vagas.length - necessarias;
  for (const vaga of vagas) {
    const anterior = sessoes.at(-1);
    if (sobram > 0 && anterior && anterior.data === vaga.data && anterior.inicio + anterior.dura === vaga.inicio && anterior.dura < 30) {
      anterior.dura += vaga.dura;
      sobram--;
    } else sessoes.push(vaga);
  }
  const filas = e.lista.map((m) => {
    const f = e.fatias.find((f) => f.materias.includes(m.nome));
    const fila = teorias.filter((t) => t.materia === m.nome);
    return { fila, usados: 0, peso: f ? Math.max(1, f.fatia / f.materias.length) : Math.max(1, fila.length) };
  });
  // Quando sobra tempo, espalha as sessões até o último dia disponível.
  const agenda = sessoes.length > necessarias && necessarias > 1
    ? Array.from({ length: necessarias }, (_, i) => sessoes[Math.round(i * (sessoes.length - 1) / (necessarias - 1))])
    : sessoes;
  let faltam = teorias.length;
  const ultimaData = agenda.at(-1)?.data;
  const primeiroDoUltimoDia = agenda.findIndex(v => v.data === ultimaData);
  const reservaFinal = agenda.length - primeiroDoUltimoDia;
  for (const [i, vaga] of agenda.entries()) {
    const revisao = todos.filter((t) => t.estudado && t.estudado < vaga.data && faltaRever(t))
      .sort((a, b) => a.estudado.localeCompare(b.estudado))[0];
    // Antecipe as últimas teorias. Cada tópico novo precisa de uma vaga em outro dia.
    const concluirTeorias = faltam && primeiroDoUltimoDia - i <= faltam + reservaFinal;
    const podeRever = revisao && agenda.length - i > faltam && !concluirTeorias;
    const rever = podeRever && (!faltam || diasEntre(revisao.estudado, vaga.data) >= 7 || vaga.dura < 20 && diasEntre(revisao.estudado, vaga.data) >= 2);
    const fila = filas.filter((f) => f.fila.length).sort((a, b) => (a.usados + 0.5) / a.peso - (b.usados + 0.5) / b.peso)[0];
    const t = rever ? revisao : fila?.fila.shift();
    if (!t) continue;
    if (rever) t.revisao = vaga.data;
    else {
      t.estudado = vaga.data;
      fila.usados++;
      faltam--;
    }
    novos.push({ ...vaga, titulo: t.titulo, materia: t.materia, topico: t.topico, tipo: rever ? 'revisao' : 'teoria' });
  }
  return { novos, total: todos.length, faltam, semRevisao: todos.filter(faltaRever).length };
}
