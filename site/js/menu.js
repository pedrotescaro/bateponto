// O menu: um carimbo que escorrega de uma parte pra outra, igual na barra do app.
// Em tela estreita ele vira uma pílula com a parte da vez, que abre o cartão da visita.
import { $, $$, anima, cria, Mola, move, prende, reduzido } from './motor.js';

const menu = $('.menu');
const lista = $('.menu-lista');
const botao = $('.menu-agora');
const nome = $('.menu-nome');
const links = new Map($$('a', lista).map((a) => [a.dataset.vai, a]));

/* ---------- o carimbo e a cópia clara dos nomes ---------- */
// A cópia só aparece por dentro do carimbo. Assim a letra troca de cor bem na borda dele, sem piscar.
const carimbo = cria('<i class="menu-carimbo" aria-hidden="true"><svg viewBox="0 0 30 24"><path d="M15 0C22 0 27 3.500 27 7.500C27 11.500 22 13 20 16V24H10V16C8 13 3 11.500 3 7.500C3 3.500 8 0 15 0Z"/></svg></i>');
const copia = cria(`<div class="menu-lista menu-copia" aria-hidden="true">${[...links].map(([id, a]) => `<span class="${a.className}" data-de="${id}">${a.firstElementChild.textContent}</span>`).join('')}</div>`);
menu.append(carimbo, copia);
const cabo = $('svg', carimbo);

const x = new Mola(0, 0.46, 0.86);
const w = new Mola(80, 0.42, 0.95);
const surge = new Mola(0, 0.36, 0.9);
const pende = new Mola(0, 0.5, 0.42);
let lugares = new Map();
let largura = 0;
let agora = null;

function quadro(dt) {
  x.anda(dt);
  w.anda(dt);
  pende.alvo = prende(x.v * -0.018, -20, 20);
  pende.anda(dt);
  const s = prende(surge.anda(dt), 0, 1);
  carimbo.style.width = `${w.x.toFixed(1)}px`;
  carimbo.style.transform = `translate(${x.x.toFixed(1)}px, ${((1 - s) * -18).toFixed(1)}px)`;
  carimbo.style.opacity = s;
  copia.style.opacity = s;
  copia.style.clipPath = `inset(0 ${(largura - x.x - w.x).toFixed(1)}px 0 ${x.x.toFixed(1)}px round 13px)`;
  cabo.style.transform = `rotate(${pende.x.toFixed(1)}deg)`;
  if ([x, w, surge, pende].every((m) => Math.abs(m.alvo - m.x) < 0.02 && Math.abs(m.v) < 0.05)) return false;
}
function mede() {
  largura = lista.offsetWidth;
  lugares = new Map([...links].map(([id, a]) => [id, [a.offsetLeft, a.offsetWidth]]));
  aponta(true);
}
function aponta(ja) {
  const l = agora && lugares.get(agora);
  const cabe = l && l[1] > 0;
  surge.alvo = cabe ? 1 : 0;
  if (cabe) {
    x.alvo = l[0];
    w.alvo = l[1];
    // Da primeira vez ele cai no lugar. Depois, escorrega.
    if (ja || reduzido() || surge.x < 0.05) (x.poe(l[0]), w.poe(l[1]));
  }
  if (reduzido()) surge.poe(surge.alvo);
  anima(quadro);
}
new ResizeObserver(mede).observe(lista);
document.fonts.ready.then(mede);

/* ---------- a parte da vez ---------- */
export function marcaNoMenu(id) {
  if (id === agora) return;
  const desce = !agora || [...links.keys()].indexOf(id) > [...links.keys()].indexOf(agora) ? 1 : -1;
  agora = id;
  for (const [k, a] of links) k === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  aponta();
  const velho = nome.lastElementChild;
  const novo = cria(`<span>${links.get(id).firstElementChild.textContent}</span>`);
  nome.append(novo);
  while (nome.children.length > 2) nome.firstElementChild.remove();
  move(novo, [{ opacity: 0, transform: `translateY(${70 * desce}%)` }, { opacity: 1, transform: 'none' }], { duration: 300 });
  if (velho) move(velho, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-70 * desce}%)` }], { duration: 180, fill: 'forwards' }).then(() => velho.remove());
}
/** Cor do carimbo: em fundo escuro ele fica amarelo, igual ao Tico. */
export const escureceMenu = (sim) => menu.toggleAttribute('data-escuro', sim);
/** A hora em que a pessoa passou por ali. */
export function bateNoMenu(id, quando) {
  const t = links.get(id)?.querySelector('time');
  if (t) t.textContent = quando.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}
/** O meio do link, de onde a tinta se espalha. */
export function meioDoLink(id) {
  const r = (links.get(id)?.offsetWidth ? links.get(id) : botao).getBoundingClientRect();
  return r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null;
}

/* ---------- aberto, em tela estreita ---------- */
function abre(sim) {
  botao.setAttribute('aria-expanded', String(sim));
  menu.classList.toggle('aberto', sim);
}
botao.addEventListener('click', () => abre(botao.getAttribute('aria-expanded') !== 'true'));
lista.addEventListener('click', () => abre(false));
addEventListener('pointerdown', (e) => menu.contains(e.target) || abre(false));
addEventListener('scroll', () => menu.classList.contains('aberto') && abre(false), { passive: true });
menu.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !menu.classList.contains('aberto')) return;
  abre(false);
  botao.focus();
});
