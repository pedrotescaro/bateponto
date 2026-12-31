import { cores } from '../app/tokens.js';
import { contornoDaPasta } from '../desenha.js';
import { $, $$, cria } from '../motor.js';
import { aoMedir, cena, daVez, porPerto, tico } from '../palco.js';

const JEITOS = ['parado', 'foco', 'pensando', 'ouvindo'];
const pastas = $$('.pasta').map((el, i) => {
  el.style.setProperty('--i', i);
  const svg = cria('<svg aria-hidden="true"><path/></svg>');
  el.prepend(svg);
  const orelha = $('.orelha', el);
  const contorna = () => {
    const l = el.clientWidth;
    const a = el.offsetHeight;
    svg.setAttribute('viewBox', `0 0 ${l} ${a}`);
    $('path', svg).setAttribute('fill', cores[el.dataset.cor]);
    $('path', svg).setAttribute('d', contornoDaPasta(l, a, { x: orelha.offsetLeft, l: orelha.offsetWidth, a: orelha.offsetHeight }, 26));
  };
  new ResizeObserver(contorna).observe(el);
  document.fonts.ready.then(contorna);
  contorna();
  return { el, pouso: $('.fone .pouso', el) };
});

/** A pasta da frente é a última que já chegou no topo. */
const daFrente = () => {
  const linha = scrollY + innerHeight * 0.5;
  let n = 0;
  comeco.forEach((topo, i) => {
    if (topo < linha) n = i;
  });
  return n;
};
/** Onde cada pasta começa, medido uma vez. Ler a posição a cada quadro da rolagem faz a página engasgar. */
let comeco = pastas.map(() => Infinity);
const caixa = $('.pastas');
aoMedir(() => {
  let y = caixa.getBoundingClientRect().top + scrollY;
  comeco = pastas.map(({ el }) => {
    const topo = y;
    y += el.offsetHeight;
    return topo;
  });
});
let agora = 0;
// A primeira pasta chega antes do celular dela: até lá ele fica em pé na beirada da pasta.
const primeira = porPerto([$('.pastas > .pouso'), pastas[0].pouso]);
const lugar = () => (agora ? pastas[agora].pouso : primeira());
cena('gaveta', {
  pouso() {
    agora = daFrente();
    return lugar();
  },
  chega: () => tico.fica(JEITOS[agora]),
  rola() {
    if (!daVez('gaveta')) return;
    const n = daFrente();
    const mudou = n !== agora;
    agora = n;
    tico.vai(lugar());
    if (!mudou) return;
    tico.fica(JEITOS[n]);
  },
});
