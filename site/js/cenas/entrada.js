import { DIAS, DIAS_CURTOS, diaDaSemana } from '../app/datas.js';
import { marquinha } from '../desenha.js';
import { hoje } from '../hoje.js';
import { $, cria, espera, move, reduzido } from '../motor.js';
import { cena, daVez, fala, tico } from '../palco.js';

const METAS = [0, 45, 45, 30, 45, 45, 60];
const agora = diaDaSemana(hoje);
const lista = $('#dias');
const conta = $('#conta-da-semana');
const cartao = $('.cartao-semana');
const total = METAS.filter(Boolean).length;
const batidos = new Set();
const fila = [];
let trabalhando = false;
let falou = 0;

export const cartaoDaSemana = $('.entrada-cartao');
/** Na abertura os dias nascem tracejados e vão sendo preenchidos. */
const abrindo = document.documentElement.classList.contains('abrindo') && !reduzido();
lista.replaceChildren();
const dias = METAS.map((min, d) => {
  const nome = `<span class="nome">${DIAS_CURTOS[d]}</span>`;
  const el = min
    ? cria(`<button type="button" class="dia-do-cartao" aria-pressed="false">${nome}<span class="vaga"><b>${min}</b><small>min</small></span><i class="pouso"></i></button>`)
    : cria(`<div class="dia-do-cartao folga">${nome}<span class="vaga">folga</span></div>`);
  el.classList.toggle('hoje', d === agora);
  el.classList.toggle('fechado', abrindo);
  if (min) {
    el.setAttribute('aria-label', `${DIAS[d]}, ${min} minutos`);
    el.addEventListener('click', () => pede(d));
  }
  lista.append(el);
  return el;
});

function arruma() {
  for (const el of dias) {
    const p = $('.pouso', el);
    if (p) p.style.top = `${5 - el.offsetTop}px`;
  }
}
/** O balão fica por cima do cartão, nunca do título. */
const lado = () => (dias.indexOf(onde.parentElement) < 4 ? 'direita' : 'esquerda');
const queda = (el) => {
  const v = $('.vaga', el);
  return el.offsetTop + v.offsetTop + v.offsetHeight * 0.86 - 5;
};

function marca(d) {
  if (batidos.has(d)) return;
  batidos.add(d);
  const el = dias[d];
  el.classList.remove('espera');
  el.classList.add('batido-ja');
  el.setAttribute('aria-pressed', 'true');
  $('.vaga', el).innerHTML = marquinha;
  if (!document.documentElement.classList.contains('abrindo')) contaDias();
}
export function contaDias() {
  const n = batidos.size;
  conta.textContent = n === total ? 'Semana fechada.' : n ? `${n} de ${total} dias batidos.` : 'Toque num dia e o Poc carimba.';
}

/** O cartão leva a batida: desce um pouco e volta. */
const baque = (d) => {
  marca(d);
  sente();
};
export const sente = () => {
  move(cartao, [{ translate: '0 0' }, { translate: '0 7px', offset: 0.25 }, { translate: '0 -2px', offset: 0.6 }, { translate: '0 0' }], { duration: 460, easing: 'ease-out' });
};

function pede(d) {
  if (batidos.has(d)) {
    if (!trabalhando) {
      tico.fica('feliz');
      fala('Esse já tá carimbado.', { lado: lado() });
      setTimeout(() => daVez('entrada') && !trabalhando && tico.fica('parado'), 1100);
    }
    return;
  }
  if (fila.includes(d)) return;
  fila.push(d);
  dias[d].classList.add('espera');
  trabalha();
}

async function trabalha() {
  if (trabalhando) return;
  trabalhando = true;
  while (fila.length) {
    const d = fila.shift();
    if (daVez('entrada')) {
      fala('');
      const lugar = $('.pouso', dias[d]);
      onde = lugar;
      if (tico.lugar !== lugar) {
        tico.fica('parado');
        await Promise.race([new Promise((r) => tico.vai(lugar, { ritmo: 1.15, aoPousar: r })), espera(1400)]);
        await espera(90);
      }
      if (daVez('entrada')) await tico.carimba(queda(dias[d]), () => baque(d));
    }
    marca(d);
  }
  trabalhando = false;
  if (!daVez('entrada')) return;
  if (batidos.size === total) {
    tico.fica('feliz');
    fala('Semana fechada. Bora descansar?', { fica: 0, lado: lado() });
  } else {
    tico.fica('piscadela');
    fala(['Carimbado. Esse ninguém tira.', 'Mais um. Tá rendendo.', 'Gostei desse som.'][falou++ % 3], { lado: lado() });
  }
  await espera(1700);
  if (daVez('entrada') && !trabalhando) tico.fica('parado');
}

for (let d = 0; d < agora; d++) if (METAS[d]) marca(d);
const primeiro = METAS[agora] ? agora : dias.findIndex((_, d) => METAS[d] && !batidos.has(d));
/** Na abertura ele fica no meio do cartão, e depois pula pro dia de hoje. */
export const meioDaSemana = $('.pouso', dias[3]);
let onde = abrindo ? meioDaSemana : $('.pouso', dias[primeiro]);
let estreou = false;

arruma();
new ResizeObserver(arruma).observe(lista);

export function abreDia(d, ja) {
  const el = dias[d];
  el.classList.remove('fechado');
  if (!ja) move($('.vaga', el), [{ opacity: 0, transform: 'translateY(-26px) scale(.92)' }, { opacity: 1, offset: 0.35 }, { opacity: 1, transform: 'none' }], { duration: 420 });
}

cena('entrada', {
  pouso: () => onde,
  async chega() {
    tico.fica('parado');
    if (estreou) return;
    estreou = true;
    await espera(980);
    pede(primeiro);
  },
});
