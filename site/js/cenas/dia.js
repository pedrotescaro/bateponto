import { batido, figurinha } from '../desenha.js';
import { $, anima, cria, espera, Mola, move, reduzido } from '../motor.js';
import { andou, cena, daVez, tico } from '../palco.js';

const HORAS = [
  { min: 450, hora: '07:30', cor: 'var(--rosa)', desenho: 'remedio', titulo: 'Tomar o remédio', texto: 'Todo dia, na mesma hora. Eu aviso, você marca.', jeito: 'parado' },
  { min: 730, hora: '12:10', cor: 'var(--amarelo)', marca: 'var(--papel)', desenho: 'conta', titulo: 'Pagar a luz', texto: 'Vence hoje. Lembrei no almoço, que dá tempo.', jeito: 'ouvindo' },
  { min: 960, hora: '16:00', cor: 'var(--creme)', desenho: 'dente', titulo: 'Dentista', texto: 'Você só disse “dentista sexta às 16h”. Eu entendi o resto.', jeito: 'parado' },
  { min: 1140, hora: '19:00', cor: 'var(--blush)', desenho: 'livro', titulo: 'Estudar crase', texto: 'São 45 min. O relógio anda e eu fico quieto do lado.', jeito: 'foco', foco: true },
  { min: 1185, hora: '19:45', cor: 'var(--vinho)', escuro: true, titulo: 'Ponto batido', texto: 'Remédio, conta, dentista e estudo. Coube tudo.', jeito: 'parado', carimbo: true },
];
const cena_ = $('#dia');
const fundos = $('.dia-fundos');
const relogio = $('.relogio');
const noRelogio = $('.pouso', relogio);
const bilhetes = $('.dia-bilhetes');
const botoes = $('.dia-horas');

$('.r-riscos').innerHTML = Array.from({ length: 12 }, (_, i) => (i % 3 ? `<path class="fino" d="M200 42V54" transform="rotate(${i * 30} 200 200)"/>` : '')).join('');

const cartoes = HORAS.map((h, i) => {
  const el = cria(`<article class="dia-bilhete">${h.carimbo ? `<div class="carimbo"><i class="pouso"></i>${batido()}</div>` : figurinha(h.desenho)}<span class="hora">${h.hora}</span><h3>${h.titulo}</h3><p>${h.texto}</p></article>`);
  bilhetes.append(el);
  const b = cria(`<button type="button" aria-pressed="false">${h.hora}</button>`);
  b.addEventListener('click', () => {
    if (reduzido()) return troca(i);
    const r = cena_.getBoundingClientRect();
    scrollTo({ top: scrollY + r.top + ((i + 0.5) / HORAS.length) * (r.height - innerHeight), behavior: reduzido() ? 'auto' : 'smooth' });
  });
  botoes.append(b);
  return { el, b };
});

/* ---------- ponteiros ---------- */
const tempo = new Mola(HORAS[0].min, 1.25, 1);
const foco = new Mola(0, 0.9, 1);
const hora = $('.r-hora');
const minuto = $('.r-minuto');
const fatia = $('.r-foco');
let gravado = -1;
function ponteiros(dt) {
  tempo.anda(dt);
  foco.anda(dt);
  hora.style.transform = `rotate(${(tempo.x / 2) % 360}deg)`;
  minuto.style.transform = `rotate(${(tempo.x * 6) % 360}deg)`;
  const g = foco.x;
  if (g === gravado) return tempo.quieta && foco.quieta ? false : undefined;
  gravado = g;
  if (g < 1) fatia.setAttribute('d', '');
  else {
    const a = ((g - 90) * Math.PI) / 180;
    fatia.setAttribute('d', `M200 200V40A160 160 0 ${g > 180 ? 1 : 0} 1 ${200 + 160 * Math.cos(a)} ${200 + 160 * Math.sin(a)}Z`);
  }
  if (tempo.quieta && foco.quieta) return false;
}
ponteiros(0);

/* ---------- o fundo novo entra varrendo, como ponteiro ---------- */
// Cada metade da tela é uma janela, e atrás dela gira um retângulo da cor nova. Só gira, não repinta:
// quem faz o trabalho é a placa de vídeo, mesmo com a página ocupada.
const MEIA = 470;
function varre(cor) {
  if (reduzido()) return void (fundos.style.background = cor);
  const r = relogio.getBoundingClientRect();
  const f = fundos.getBoundingClientRect();
  const nitido = (v) => Math.round(v * devicePixelRatio) / devicePixelRatio;
  const x = nitido(r.left + r.width / 2 - f.left);
  const y = nitido(r.top + r.height / 2 - f.top);
  const longe = Math.ceil(Math.hypot(f.width, f.height) * 1.05);
  const camada = cria(`<div class="varrida" style="--x:${x}px;--y:${y}px;--l:${longe}px;--cor:${cor}"><div><i></i></div><div><i></i></div></div>`);
  fundos.append(camada);
  const [a, b] = camada.querySelectorAll('i');
  const gira = [{ transform: 'rotate(0deg)' }, { transform: 'rotate(180deg)' }];
  a.animate(gira, { duration: MEIA, easing: 'cubic-bezier(.32,0,.67,0)', fill: 'forwards' });
  b.animate(gira, { duration: MEIA, delay: MEIA, easing: 'cubic-bezier(.33,1,.68,1)', fill: 'both' }).finished.then(() => {
    while (camada.previousSibling) camada.previousSibling.remove();
    fundos.style.background = cor;
    camada.remove();
  }, () => {});
}

let agora = -1;
function troca(i) {
  if (i === agora) return;
  const antes = cartoes[agora]?.el;
  const desce = i > agora ? 1 : -1;
  const primeira = agora < 0;
  agora = i;
  const h = HORAS[i];
  tempo.alvo = h.min;
  foco.alvo = h.foco ? 270 : 0;
  if (reduzido()) {
    tempo.poe(h.min);
    foco.poe(foco.alvo);
  }
  anima(ponteiros);
  cartoes.forEach(({ b }, j) => b.setAttribute('aria-pressed', String(j === i)));
  if (!primeira) varre(h.cor);
  setTimeout(() => {
    if (agora !== i) return;
    cena_.toggleAttribute('data-escuro', !!h.escuro);
    cena_.style.setProperty('--marca', h.marca ?? 'var(--amarelo)');
  }, primeira || reduzido() ? 0 : 330);

  const novo = cartoes[i].el;
  for (const c of cartoes) {
    c.el.getAnimations().forEach((a) => a.cancel());
    c.el.classList.toggle('agora', c.el === novo);
  }
  if (antes) {
    antes.style.visibility = 'visible';
    move(antes, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-30 * desce}px)` }], { duration: 170 }).then(() => (antes.style.visibility = ''));
  }
  if (!primeira) {
    move(novo, [{ opacity: 0, transform: `translateY(${44 * desce}px)` }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 130, fill: 'backwards' });
    const f = $('.figurinha', novo);
    if (f) move(f, [{ transform: 'rotate(-18deg) scale(.86)' }, { transform: 'rotate(5deg) scale(1.03)', offset: 0.62 }, { transform: 'none' }], { duration: 700, delay: 130, easing: 'ease-out', fill: 'backwards' });
  }
  $('.carimbo', cartoes.at(-1).el).classList.remove('foi');
  if (daVez('dia')) participa(i);
}

async function participa(i) {
  const h = HORAS[i];
  if (!h.carimbo) {
    tico.vai(noRelogio);
    tico.fica(h.jeito);
    return;
  }
  const papel = $('.carimbo', cartoes[i].el);
  if (papel.classList.contains('foi')) return void tico.fica('parado');
  await espera(520);
  if (agora !== i || !daVez('dia')) return;
  tico.fica('parado');
  await Promise.race([new Promise((r) => tico.vai($('.pouso', papel), { aoPousar: r })), espera(1400)]);
  await espera(120);
  if (agora !== i || !daVez('dia')) return;
  await tico.carimba(papel.offsetHeight * 0.74, () => {
    papel.classList.add('foi');
    move(papel, [{ translate: '0 0' }, { translate: '0 8px', offset: 0.25 }, { translate: '0 -2px', offset: 0.6 }, { translate: '0 0' }], { duration: 460, easing: 'ease-out' });
  });
  if (agora !== i || !daVez('dia')) return;
  papel.classList.add('foi');
  tico.fica('piscadela');
}

const qual = () => Math.min(HORAS.length - 1, Math.floor(andou('dia') * HORAS.length));
troca(0);
cena('dia', {
  pouso: () => (HORAS[agora]?.carimbo && $('.carimbo', cartoes[agora].el).classList.contains('foi') ? $('.pouso', cartoes[agora].el) : noRelogio),
  chega: () => participa(agora),
  // Passou depressa: o cartão não pode ficar em branco pra trás.
  sai: () => HORAS[agora].carimbo && $('.carimbo', cartoes[agora].el).classList.add('foi'),
  rola: () => reduzido() || troca(qual()),
});
