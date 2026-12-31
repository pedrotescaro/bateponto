// O palco: um Tico só pro site inteiro. Cada cena diz onde ele pousa, e ele vai quando ela chega.
import { anima, cria, limpa, Mola, prende, reduzido } from './motor.js';
import { bateNoMenu, escureceMenu, marcaNoMenu, meioDoLink } from './menu.js';
import { Tico } from './tico.js';

export const tico = new Tico();
const cenas = [];
let ativa = null;
let ultimoY = scrollY;
let carona = null;

/** `pouso` é onde o Tico fica. `chega` roda quando a cena vira a da vez, `sai` quando deixa de ser. */
export function cena(id, { pouso, chega, sai, rola, semBeira, naBeira = 0.5 }) {
  cenas.push({ id, el: document.getElementById(id), pouso, chega, sai, rola, semBeira, naBeira, vista: false });
}
/** Uma cena é a da vez quando o Tico está nela. No caminho entre duas, não é a vez de nenhuma. */
export const daVez = (id) => ativa?.id === id && !carona;

/** Manda o Tico pra outro lugar, se a cena ainda for a da vez. */
export function pousa(id, lugar, opcoes) {
  if (daVez(id)) tico.vai(lugar, opcoes);
}

/* ---------- o balão ---------- */
const balao = cria('<p class="balao" role="status"></p>');
tico.el.append(balao);
let calando;
/** Ele fala, e o balão escolhe o lado que cabe na tela. */
export function fala(texto, { fica = 3600, lado } = {}) {
  clearTimeout(calando);
  if (!texto) return balao.classList.remove('aberto');
  balao.textContent = texto;
  // Vai pro lado que tem mais espaço e nunca passa da borda da tela.
  const { left } = tico.lugar.getBoundingClientRect();
  const largo = document.documentElement.clientWidth;
  const meio = tico.tam * 0.5 + 14;
  balao.dataset.lado = lado ?? (left > largo * 0.52 ? 'esquerda' : 'direita');
  const cabe = (balao.dataset.lado === 'esquerda' ? left : largo - left) - meio;
  balao.style.maxWidth = `${Math.max(130, Math.min(240, cabe))}px`;
  balao.classList.add('aberto');
  if (fica) calando = setTimeout(() => balao.classList.remove('aberto'), fica);
}

/* ---------- o ponto do visitante ---------- */
export const batidas = new Map();
const ouvem = [];
export const aoBater = (f) => ouvem.push(f);
function bate(c) {
  if (c.vista) return;
  c.vista = true;
  batidas.set(c.id, new Date());
  bateNoMenu(c.id, batidas.get(c.id));
  ouvem.forEach((f) => f(c.id));
}

/* ---------- onde cada cena começa ---------- */
// Medido quando a página muda de tamanho, não a cada quadro da rolagem.
let alto = innerHeight;
let fim = Infinity;
const medem = [];
export const aoMedir = (f) => medem.push(f);
function mede() {
  alto = innerHeight;
  for (const c of cenas) c.el.classList.remove('dorme');
  for (const c of cenas) {
    c.topo = c.el.offsetTop;
    c.tam = c.el.offsetHeight;
  }
  fim = document.documentElement.scrollHeight - alto;
  medeBeiras();
  for (const f of medem) f();
  // Longe da tela, a cena guarda só o tamanho e o navegador não gasta quadro com ela.
  for (const c of cenas) {
    const { paddingTop, paddingBottom } = getComputedStyle(c.el);
    c.el.style.containIntrinsicBlockSize = `auto ${c.tam - parseFloat(paddingTop) - parseFloat(paddingBottom)}px`;
    c.el.classList.add('dorme');
  }
}

/* ---------- a beira entre uma cena e outra ---------- */
// O fim de cada cena mostra a próxima subindo. O Tico pula nessa beira, vem em cima dela e dali salta pro lugar novo.
const DESCE = 0.5; // passou do meio da tela, ele salta pra cena nova
const beiras = [];
function fazBeiras() {
  for (const [i, c] of cenas.slice(1).entries()) {
    if (c.semBeira) continue;
    const el = cria('<div class="beira" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 100Q50 -100 100 100Z"/></svg><i class="pouso"></i></div>');
    cenas[i].el.append(el);
    // Na entrada a mesa já é a beira: ela não se deita e não precisa de lombada.
    const mesa = cenas[i].el.querySelector('.mesa');
    if (mesa) el.firstElementChild.remove();
    el.lastElementChild.style.left = `${c.naBeira * 100}%`;
    // `sobe` é quando ela já apareceu o bastante pra ele pular.
    beiras.push({ de: cenas[i], para: c, el, mesa, sobe: mesa ? 0.8 : 0.9, lombo: mesa ? null : el.firstElementChild, pouso: el.lastElementChild, mola: new Mola(0, 0.62, 0.52), peso: new Mola(0, 0.5, 0.42) });
  }
}
function medeBeiras() {
  for (const b of beiras) {
    // A altura da lombada respeita a folga no pé da cena, pra não tampar o último botão.
    const dentro = b.el.previousElementSibling;
    const folga = b.de.el.offsetHeight - dentro.offsetTop - dentro.offsetHeight;
    b.curva = Math.min(130, Math.max(64, innerWidth * 0.075));
    if (!dentro.matches('.preso, .pastas')) b.curva = Math.min(b.curva, Math.max(40, folga + 10));
    b.el.style.setProperty('--lombo', `${b.curva}px`);
    if (b.mesa) b.pouso.style.transform = `translateY(${-b.mesa.clientHeight + 4}px)`;
    else b.el.style.color = getComputedStyle(b.para.el).backgroundColor;
  }
}
/** A lombada cresce quando a cena de cima acaba e vai se deitando conforme sobe. Balança quando ele pousa. */
function ondula(dt) {
  let quieto = true;
  for (const b of beiras) {
    if (!b.lombo) continue;
    if (b.mola.quieta && b.peso.quieta && b.mola.x === b.posto) continue;
    b.mola.anda(dt);
    b.peso.anda(dt);
    if (b.mola.quieta) b.mola.poe(b.mola.alvo);
    else quieto = false;
    if (!b.peso.quieta) quieto = false;
    const s = Math.max(0, b.mola.x + b.peso.x);
    b.posto = b.mola.x;
    b.lombo.style.transform = `scaleY(${s.toFixed(4)})`;
    // Fora do meio ele fica mais baixo e acompanha a ladeira.
    const u = b.para.naBeira;
    const ladeira = Math.atan((-4 * (1 - 2 * u) * b.curva * s) / innerWidth);
    b.pouso.style.transform = `translateY(${(-b.curva * s * 4 * u * (1 - u)).toFixed(1)}px) rotate(${ladeira.toFixed(4)}rad)`;
  }
  if (quieto) return false;
}
function andaBeiras() {
  let mexeu = false;
  for (const b of beiras) {
    b.onde = (b.para.topo - ultimoY) / alto;
    // Longe da tela ela nem existe: menos uma camada pro navegador arrumar a cada quadro.
    const perto = b.onde > -0.3 && b.onde < 1.4;
    if (perto !== b.perto) {
      b.perto = perto;
      if (b.lombo) b.lombo.style.display = perto ? '' : 'none';
    }
    const alvo = b.lombo && b.onde < 1.12 ? prende(Math.min((1 - b.onde) / 0.12, (b.onde - 0.12) / 0.55), 0, 1) : 0;
    if (Math.abs(alvo - b.mola.alvo) < 0.0005) continue;
    b.mola.alvo = alvo;
    mexeu = true;
  }
  if (mexeu) anima(ondula);
}

/* ---------- qual é a cena da vez ---------- */
const ESCURAS = new Set(['conversa', 'amanha']);
function confere(primeira) {
  const linha = ultimoY + alto * 0.55;
  let nova = cenas[0];
  for (const c of cenas) if (c.topo <= linha) nova = c;
  if (Math.ceil(ultimoY) >= fim - 2) nova = cenas.at(-1);
  andaBeiras();
  const ponte = reduzido() ? null : beiras.find((b) => b.onde > DESCE - (carona === b ? 0.03 : 0) && b.onde < b.sobe + (carona === b ? 0.03 : 0));
  if (ponte) {
    if (carona !== ponte) sobeNaBeira(ponte);
  } else if (nova !== ativa || carona) {
    const antiga = ativa;
    carona = null;
    ativa = nova;
    if (antiga !== nova) antiga?.sai?.();
    antiga?.el.classList.remove('com-tico');
    nova.el.classList.add('com-tico');
    tico.olhar = null;
    fala('');
    tico.vai(nova.pouso(), { ritmo: primeira ? 1 : 1.05 });
    noMenu(nova);
    bate(nova);
    nova.chega?.();
  }
  for (const c of cenas) if (c.rola) c.rola(ultimoY);
}
const noMenu = (c) => {
  marcaNoMenu(c.id);
  escureceMenu(ESCURAS.has(c.id));
};
function sobeNaBeira(b) {
  const vinha = ativa;
  // Sem cena ainda, ou chegando de um salto pelo menu ou pelo teclado, vale a de cima.
  if (vinha !== b.de && vinha !== b.para) {
    vinha?.el.classList.remove('com-tico');
    ativa = b.de;
    noMenu(b.de);
    bate(b.de);
  }
  carona = b;
  fala('');
  tico.olhar = null;
  tico.tomba.alvo = 0;
  vinha?.sai?.();
  tico.fica('parado');
  tico.vai(b.pouso, {
    ritmo: 1.15,
    aoPousar() {
      if (carona !== b || !b.lombo) return;
      b.peso.v = -4.2;
      anima(ondula);
    },
  });
}
let marcado = 0;
const agenda = () => {
  marcado ||= requestAnimationFrame(() => {
    marcado = 0;
    ultimoY = scrollY;
    confere();
  });
};

export function abre() {
  ultimoY = scrollY;
  fazBeiras();
  mede();
  confere(true);
  new ResizeObserver(() => {
    mede();
    agenda();
  }).observe(document.querySelector('main'));
  addEventListener('scroll', agenda, { passive: true });
  addEventListener('resize', () => {
    const tam = parseFloat(getComputedStyle(tico.lugar).getPropertyValue('--tam'));
    if (tam) tico.tam = tam;
    mede();
    agenda();
  });
}

/** Quanto da cena já passou, de 0 a 1, enquanto ela está presa na tela. */
export function andou(id) {
  const c = cenas.find((c) => c.id === id);
  return prende((ultimoY - c.topo) / Math.max(1, c.tam - alto), 0, 1);
}

/**
 * Numa tela em pé, o lugar principal da cena pode estar lá embaixo. Enquanto ele não chega, o Tico espera num lugar que já dá pra ver.
 * Devolve o último lugar da lista que já entrou na tela.
 */
export function porPerto(lugares) {
  let alturas = [];
  aoMedir(() => (alturas = lugares.map((l) => (l.offsetParent ? l.getBoundingClientRect().top + scrollY : Infinity))));
  return () => {
    let n = 0;
    alturas.forEach((y, i) => {
      if (y < ultimoY + alto * 0.8) n = i;
    });
    while (n < lugares.length - 1 && alturas[n] === Infinity) n++;
    return lugares[n];
  };
}

/** Se a cena está na tela ou quase. */
export function perto(id, folga = 0.4) {
  const c = cenas.find((c) => c.id === id);
  return ultimoY > c.topo - alto * (1 + folga) && ultimoY < c.topo + c.tam + alto * folga;
}
/** O contrário: em que altura da página a cena está em `q`. */
export function lugarDe(id, q) {
  const c = cenas.find((c) => c.id === id);
  return c.el.offsetTop + q * Math.max(1, c.el.offsetHeight - innerHeight);
}

/* ---------- de uma parte pra outra ---------- */
let tinta = null;
/** Perto, a página rola. Longe, a tinta da cor de lá se espalha pela tela e já abre no lugar certo. */
export async function vaiPra(id) {
  const c = cenas.find((c) => c.id === id);
  const folga = parseFloat(getComputedStyle(c.el).scrollMarginTop) || 0;
  const topo = c.el.offsetTop - folga;
  tinta?.remove();
  if (reduzido()) return scrollTo({ top: topo, behavior: 'instant' });
  if (Math.abs(topo - scrollY) < alto * 1.3) return scrollTo({ top: topo, behavior: 'smooth' });
  const [x, y] = meioDoLink(id) ?? [innerWidth / 2, alto / 2];
  const raio = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, alto - y)));
  const mancha = cria(`<div class="mancha" aria-hidden="true"><i style="left:${x - raio}px;top:${y - raio}px;width:${raio * 2}px;height:${raio * 2}px;background:${getComputedStyle(c.el).backgroundColor}"></i></div>`);
  tinta = mancha;
  document.body.append(mancha);
  await mancha.firstElementChild.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.35,.1,.75,.9)', fill: 'forwards' }).finished.catch(() => {});
  if (tinta !== mancha) return;
  scrollTo({ top: c.el.offsetTop - folga, behavior: 'instant' });
  // Dois quadros pra parte nova já estar pintada quando a tinta sair.
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  await mancha.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease', fill: 'forwards' }).finished.catch(() => {});
  mancha.remove();
  if (tinta === mancha) tinta = null;
}

/* ---------- os olhos seguem o cursor ---------- */
let descansa;
let mouse = null;
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  addEventListener('pointermove', (e) => {
    if (reduzido() || e.pointerType !== 'mouse') return;
    mouse = e;
    tico.calmo = false;
    clearTimeout(descansa);
    descansa = setTimeout(() => (tico.olhar = null), 2600);
  }, { passive: true });
  // A conta é feita uma vez por quadro, por mais que o mouse avise.
  tico.antes = () => {
    if (!mouse || !tico.lugar) return;
    const r = tico.lugar.getBoundingClientRect();
    const dx = mouse.clientX - r.left;
    const dy = mouse.clientY - (r.top - tico.tam * 0.45);
    mouse = null;
    const longe = Math.hypot(dx, dy) || 1;
    const forca = Math.min(1, longe / 260);
    tico.olhar = [(dx / longe) * forca, (dy / longe) * forca];
  };
}

export { limpa };
