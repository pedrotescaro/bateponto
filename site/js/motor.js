// O relógio do site: um requestAnimationFrame só, que dorme quando não tem nada andando.
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
export const reduzido = () => calmo.matches;

export const prende = (v, a, b) => Math.max(a, Math.min(b, v));
export const espera = (ms) => new Promise((r) => setTimeout(r, reduzido() ? Math.min(ms, 60) : ms));
export const $ = (s, em = document) => em.querySelector(s);
export const $$ = (s, em = document) => [...em.querySelectorAll(s)];

/** As curvas do app, em src/ui/ritmo.ts. */
export const CHEGA = 'cubic-bezier(.23,1,.32,1)';
export const ANDA = 'cubic-bezier(.6,0,.2,1)';

const vivos = new Set();
let pedido = 0;
let antes = 0;
function quadro(t) {
  const dt = Math.min(0.05, Math.max(0, (t - antes) / 1000));
  antes = t;
  for (const f of vivos) if (f(dt, t) === false) vivos.delete(f);
  pedido = vivos.size ? requestAnimationFrame(quadro) : 0;
}
/** Chama `f(dt)` a cada quadro até ela devolver falso. */
export function anima(f) {
  vivos.add(f);
  if (!pedido) {
    antes = performance.now();
    pedido = requestAnimationFrame(quadro);
  }
}

/** Mola com a mesma conta do app: a duração é a que se percebe, e perto de 1 ela quase não passa do ponto. */
export class Mola {
  constructor(x, dura = 0.38, amortece = 0.86) {
    this.x = x;
    this.alvo = x;
    this.v = 0;
    this.w = (Math.PI * 2) / dura;
    this.c = 2 * amortece * this.w;
  }
  poe(x) {
    this.x = this.alvo = x;
    this.v = 0;
  }
  anda(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.006));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (this.w * this.w * (this.alvo - this.x) - this.c * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  get quieta() {
    return Math.abs(this.alvo - this.x) < 0.002 && Math.abs(this.v) < 0.002;
  }
}

/** Anima com a Web Animations API e resolve no fim. Com movimento reduzido, só esmaece. */
export function move(el, quadros, opcoes) {
  if (reduzido()) {
    const so = quadros.map(({ opacity, offset }) => ({ ...(opacity !== undefined && { opacity }), ...(offset !== undefined && { offset }) }));
    if (!so.some((q) => 'opacity' in q)) return Promise.resolve();
    return el.animate(so, { duration: 120, fill: opcoes.fill }).finished.catch(() => {});
  }
  return el.animate(quadros, { easing: CHEGA, ...opcoes }).finished.catch(() => {});
}

/** Mede antes, muda, mede depois e anima a diferença. Quem já estava andando parte de onde está. */
export function escorrega(els, muda, { duration = 380, easing = ANDA } = {}) {
  const de = new Map(els.filter((e) => e.isConnected).map((e) => [e, e.getBoundingClientRect()]));
  muda();
  if (reduzido()) return;
  for (const [e, a] of de) {
    if (!e.isConnected) continue;
    for (const v of e.getAnimations()) if (v.id === 'escorrega') v.cancel();
    const b = e.getBoundingClientRect();
    const dx = a.left - b.left;
    const dy = a.top - b.top;
    if (Math.abs(dx) + Math.abs(dy) < 1) continue;
    e.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { id: 'escorrega', duration, easing });
  }
}

export const cria = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};
/** O que a pessoa digita entra na página como texto, nunca como HTML. */
export const limpa = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
