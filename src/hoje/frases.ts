import type { Respostas } from '@/dominio/abertura';
import { diasEntre, faltam, tempo } from '@/dominio/datas';
import { type Dia, falta, type Situacao } from '@/dominio/dia';

type Entrada = {
  r: Pick<Respostas, 'nome' | 'hora' | 'prova' | 'concluida_em'>;
  hoje: string;
  dia: Dia;
  como: Situacao;
  seguidos: number;
  /** O relógio está andando. */
  estudando: boolean;
  passou: boolean;
  /** A meta já bateu e o Tico está indo carimbar. */
  batendo: boolean;
};

/** "Faltam 70 dias pra CETESB 2026." Prova que já passou ou sem data não aparece. */
export function contagem(prova: Respostas['prova'], hoje: string): string {
  if (!prova.nome || !prova.data) return '';
  const n = diasEntre(hoje, prova.data);
  if (n < 0) return '';
  if (n === 0) return `${prova.nome} é hoje. Boa prova!`;
  return n === 1 ? `Falta 1 dia pra ${prova.nome}.` : `Faltam ${n} dias pra ${prova.nome}.`;
}

/** Título, linha de apoio e fala do Tico. Nunca cobra, nunca compara com ontem. */
export function frases({ r, hoje, dia, como, seguidos, estudando, passou, batendo }: Entrada): { titulo: string; apoio: string; fala: string; /** O carimbo veio de montar o plano. */ daAbertura?: boolean } {
  const nome = r.nome.trim().split(/\s+/)[0];
  const prova = contagem(r.prova, hoje);
  const seguida = seguidos > 1 ? `${seguidos} dias seguidos.` : '';
  if (batendo) return { titulo: 'Lá vem o *carimbo*', apoio: prova || `Já foram ${tempo(dia.minutos)}.`, fala: '' };
  if (como === 'batido') {
    // O carimbo da abertura não veio de estudo, e o app diz isso.
    const daAbertura = r.concluida_em === hoje && dia.minutos === 0;
    return { titulo: 'Ponto *batido*', apoio: seguida || prova || 'O carimbo já está no cartão.', fala: daAbertura ? 'Esse foi por montar o plano.' : 'Carimbado. Esse ninguém tira.', daAbertura };
  }
  if (como === 'nao') return { titulo: 'Hoje *não deu*', apoio: prova || 'Acontece. O cartão continua aqui.', fala: passou ? 'Tá anotado pra amanhã.' : falta(dia) ? `Quer jogar ${tempo(falta(dia))} pra amanhã?` : 'Amanhã tem outro espaço.' };
  if (estudando) return { titulo: 'Relógio *andando*', apoio: prova || 'Dá pra voltar pra ele quando quiser.', fala: 'Tô contando.' };
  if (como === 'folga') return { titulo: 'Hoje é *folga*', apoio: prova || 'Nada marcado no cartão.', fala: 'Folga também tá no plano.' };
  if (dia.minutos > 0) return { titulo: faltam(falta(dia)).replace(' ', ' *') + '*', apoio: prova || `Já foram ${tempo(dia.minutos)}.`, fala: 'Mais um pouco e eu carimbo.' };
  return { titulo: nome ? `Bora, *${nome}?*` : 'Bora *estudar?*', apoio: prova || `O combinado é às ${r.hora}.`, fala: `${tempo(dia.meta)} e eu carimbo.` };
}
