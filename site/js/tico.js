// O Tico na web. O desenho, as poses e a carimbada vêm do app. Aqui fica só quem move cada parte.
import { ALTURA, ANDA, APOIO, APOIO_CABO, CAIXA, caminho, caminhoLingua, CHAO, CORES, CORPO, EXTRAS, POSES } from './app/desenho.js';
import { carimbada, FIM_CARIMBADA, FIM_PULO, FIM_VOO, IMPACTO, LIVRE, NEUTRO, pulo, trilha, voo } from './app/movimento.js';
import { anima, Mola, prende, reduzido } from './motor.js';

const VOLTA = Math.PI * 2;
const QUINA = 76;
const POUSA = 470;
const FOLEGO = { foco: 0.35, carimbando: 0, dormindo: 1.8 };
const EM_ONDA = new Set(['som', 'pontos', 'zz']);
const PARTES = ['olhoE', 'olhoD', 'brilhoE', 'brilhoD', 'boca', 'lingua'];
const suave = (t) => t * t * (3 - 2 * t);
const SVG = 'http://www.w3.org/2000/svg';
const no = (nome, atributos, pai) => {
  const e = document.createElementNS(SVG, nome);
  for (const k in atributos) e.setAttribute(k, atributos[k]);
  pai?.append(e);
  return e;
};
/** Só escreve o que mudou: parte parada não é pintada de novo. */
const escrito = new WeakMap();
function poe(e, a) {
  let m = escrito.get(e);
  if (!m) escrito.set(e, (m = {}));
  for (const k in a) if (m[k] !== a[k]) e.setAttribute(k, (m[k] = a[k]));
}
const caminhos = (pai, ...l) => l.forEach(([d, cor, traco]) => no('path', traco ? { d, stroke: cor, 'stroke-width': traco, 'stroke-linecap': 'round', fill: 'none' } : { d, fill: cor }, pai));

export class Tico {
  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'tico';
    this.el.setAttribute('aria-hidden', 'true');
    // Três pontinhos invisíveis dizem, numa medida só, como o lugar está girado e escalado.
    this.prumo = [[0, 0], [100, 0], [0, 100]].map(([x, y]) => {
      const i = document.createElement('i');
      i.style.cssText = `position:absolute;left:${x}px;top:${y}px`;
      this.el.append(i);
      return i;
    });
    const svg = no('svg', { viewBox: `${CAIXA.x} ${CAIXA.y} ${CAIXA.largura} ${CAIXA.altura}` }, this.el);
    this.chao = no('ellipse', { cx: 120, cy: CHAO.cy, rx: CHAO.rx, ry: CHAO.ry, fill: CORES.traco }, svg);
    this.tudo = no('g', {}, svg);
    caminhos(this.tudo, [CORPO.borracha, CORES.borracha], [CORPO.borrachaSombra, CORES.borrachaSombra]);
    this.haste = no('g', {}, this.tudo);
    caminhos(this.haste, [CORPO.haste, CORES.haste]);
    caminhos(this.tudo, [CORPO.bloco, CORES.corpo], [CORPO.blocoSombra, CORES.sombra], [CORPO.blocoLuz, CORES.luz, 8], [CORPO.sombraDoCabo, CORES.sombra]);
    this.cabo = no('g', {}, this.tudo);
    caminhos(this.cabo, [CORPO.cabo, CORES.corpo], [CORPO.caboSombra, CORES.sombra], [CORPO.caboLuz, CORES.luz, 9]);
    this.rosto = no('g', {}, this.tudo);
    for (const cx of [47, 193]) no('ellipse', { cx, cy: 177, rx: 12, ry: 7, fill: CORES.bochecha, opacity: 0.8 }, this.rosto);
    const olho = () => ({ forma: no('path', { fill: CORES.traco }, this.rosto), luz: no('ellipse', { fill: '#fff' }, this.rosto), reflexo: no('circle', { r: 3.4, fill: '#fff' }, this.rosto) });
    this.olhoE = olho();
    this.olhoD = olho();
    this.boca = no('path', { fill: CORES.traco }, this.rosto);
    this.lingua = no('path', { fill: CORES.lingua }, this.rosto);
    this.extras = no('g', {}, svg);

    const p = POSES.parado;
    this.nome = 'parado';
    this.corpo = p.tudo.map((v) => new Mola(v));
    this.pega = p.cabo.map((v) => new Mola(v, 0.52, 0.6));
    this.mira = [new Mola(0), new Mola(0)];
    this.peso = new Mola(0, 0.24, 0.95);
    this.tomba = new Mola(0, 0.6, 0.55);
    this.folego = new Mola(1);
    this.balanco = new Mola(0);
    this.agora = Object.fromEntries(PARTES.map((k) => [k, [...p[k]]]));
    this.centro = p.centroOlhos;
    this.cara = null;
    this.clipe = null;
    this.viagem = null;
    this.pisca = 999;
    this.proxima = 3;
    this.ciclo = 0;
    this.olhar = null;
    this.riscos = [];
    this.desenha(0);

    this.visivel = true;
    new IntersectionObserver(([e]) => {
      this.visivel = e.isIntersecting;
      if (this.visivel) this.acorda();
    }).observe(svg);
    this.passo = (dt) => this.quadro(dt);
    this.acorda();
  }

  acorda() {
    this.calmo = false;
    anima(this.passo);
  }
  get esc() {
    return this.tam / ALTURA;
  }

  /** Troca de cara e de pose. */
  fica(nome) {
    if (this.nome === nome && !this.clipe) return;
    const mudou = this.nome !== nome;
    this.nome = nome;
    this.larga();
    const p = POSES[nome];
    this.poe(nome === 'feliz' ? [0, 0, 1, 1] : p.tudo, p.cabo);
    this.muda(nome, 220);
    if (mudou && !reduzido()) this.pisca = 0;
    this.folego.alvo = FOLEGO[nome] ?? 1;
    this.balanco.alvo = nome === 'pensando' ? 1 : 0;
    this.risca(p.extra);
    if (nome === 'feliz') this.toca(pulo, FIM_PULO, 0);
    this.acorda();
  }

  poe(tudo, cabo) {
    tudo.forEach((v, i) => (this.corpo[i].alvo = v));
    cabo.forEach((v, i) => (this.pega[i].alvo = v));
    if (reduzido()) {
      this.corpo.forEach((m) => m.poe(m.alvo));
      this.pega.forEach((m) => m.poe(m.alvo));
    }
  }

  /** O clipe que estava rodando vira ponto de partida das molas. Por isso dá pra interromper sem salto. */
  larga() {
    if (!this.clipe) return;
    const q = this.clipe.f(this.clipe.ms, this.clipe.queda);
    const [y, g, ex, ey] = this.corpo;
    y.x += q.y;
    g.x += q.giro;
    ex.x *= 1 + 0.7 * q.amassa;
    ey.x *= 1 - q.amassa;
    this.pega[0].x += q.cabo;
    this.pega[1].x += q.caboGiro;
    this.clipe.fim?.();
    this.clipe = null;
  }

  toca(f, dura, queda, aoBater, fim) {
    if (reduzido()) {
      aoBater?.();
      fim?.();
      return;
    }
    this.clipe = { f, dura, queda, ms: 0, aoBater, fim };
    this.acorda();
  }

  /** Bate no papel que está `queda` pontos abaixo dele. Resolve quando já dá pra trocar de cara. */
  carimba(queda, aoBater) {
    this.larga();
    this.nome = 'carimbando';
    this.poe(POSES.parado.tudo, POSES.parado.cabo);
    this.muda('foco', 220);
    this.folego.alvo = 0;
    this.balanco.alvo = 0;
    this.risca(reduzido() ? null : 'impacto');
    return new Promise((fim) => this.toca(carimbada, FIM_CARIMBADA, queda / this.esc, aoBater, fim));
  }

  muda(nome, dura) {
    const p = POSES[nome];
    this.cara = { de: structuredClone(this.agora), para: p, centro: this.centro, t: 0, dura: reduzido() ? 1 : dura };
    this.pode = p.pisca;
    this.pose = p;
  }

  risca(tipo) {
    this.extras.replaceChildren();
    this.tipo = tipo;
    this.riscos = !tipo ? [] : EXTRAS[tipo].map((t) => {
      const cor = t.cor === 'texto' ? 'currentColor' : t.cor;
      const e = no('path', t.espessura ? { d: t.d, stroke: cor, 'stroke-width': t.espessura, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' } : { d: t.d, fill: cor }, this.extras);
      e.style.opacity = 0;
      return { e, rumo: t.rumo };
    });
    this.riscou = 0;
  }

  /** Passa pra outro lugar da página. Ele é um só: sai de onde está, em arco, e vai junto com a rolagem. */
  vai(lugar, { ritmo = 1, aoPousar } = {}) {
    if (!lugar || lugar === this.lugar) return aoPousar?.();
    const antes = this.lugar && this.prumo[0].getBoundingClientRect();
    const tamanho = this.tam ? this.tam * (this.viagem?.esc ?? 1) : 0;
    this.viagem?.aoPousar?.();
    this.viagem = null;
    this.lugar = lugar;
    lugar.append(this.el);
    this.el.style.transform = 'none';
    this.tam = parseFloat(getComputedStyle(lugar).getPropertyValue('--tam')) || 120;
    if (!antes || reduzido()) return aoPousar?.();
    const [o, ax, ay] = this.prumo.map((i) => i.getBoundingClientRect());
    const [a, b, c, d] = [ax.left - o.left, ax.top - o.top, ay.left - o.left, ay.top - o.top].map((v) => v / 100);
    // Longe demais, ele entra pela borda da tela em vez de atravessar a página inteira.
    const alto = innerHeight;
    const dxTela = antes.left - o.left;
    const dyTela = prende(antes.top, -alto * 0.15, alto * 1.35) - o.top;
    const det = a * d - b * c || 1;
    const dx = (d * dxTela - c * dyTela) / det;
    const dy = (a * dyTela - b * dxTela) / det;
    const longe = Math.hypot(dxTela, dyTela);
    this.viagem = { dx, dy, esc: tamanho / this.tam, de: tamanho / this.tam, ms: 0, ritmo: ritmo / prende(longe / 520, 1, 1.7), alto: Math.min(170, 26 + longe * 0.24), lado: Math.sign(-dxTela) || 1, aoPousar };
    this.voa(0);
    this.acorda();
  }

  voa(ms) {
    const v = this.viagem;
    v.ms += ms * v.ritmo;
    const q = voo(v.ms);
    v.esc = v.de + (1 - v.de) * q.k;
    v.q = q;
    this.el.style.transform = `translate(${v.dx * (1 - q.k)}px,${v.dy * (1 - q.k) - v.alto * q.alto}px) scale(${v.esc})`;
    if (v.ms >= POUSA && v.aoPousar) {
      const f = v.aoPousar;
      v.aoPousar = null;
      f();
    }
    if (v.ms >= FIM_VOO && this.viagem === v) {
      this.viagem = null;
      this.el.style.transform = 'none';
    }
    return q;
  }

  quadro(dt) {
    if (!this.visivel && !this.viagem && !this.clipe) return false;
    // Só respirando, metade dos quadros basta: o passo é menor que um décimo de ponto e ninguém vê diferença.
    this.junta = (this.junta ?? 0) + dt;
    if (this.calmo && this.junta < 0.031) return;
    this.antes?.();
    this.desenha(Math.min(0.05, this.junta));
    this.junta = 0;
    this.calmo = !this.clipe && !this.viagem && !this.cara && this.pisca > 270 && this.riscou > 900 && !this.balanco.alvo && [...this.corpo, ...this.pega, ...this.mira, this.peso, this.tomba, this.folego].every((m) => m.quieta);
    if (reduzido() && !this.cara && this.mira.every((m) => m.quieta)) return false;
  }

  desenha(dt) {
    const parado = reduzido();
    if (!parado) this.ciclo += dt / (this.nome === 'dormindo' ? 5 : 3.6);
    let q = NEUTRO;
    if (this.clipe) {
      const c = this.clipe;
      const antes = c.ms;
      c.ms += dt * 1000;
      q = c.f(c.ms, c.queda);
      if (c.f === carimbada) {
        if (antes < IMPACTO - 110 && c.ms >= IMPACTO - 110) this.muda('carimbando', 110);
        if (antes < IMPACTO && c.ms >= IMPACTO) c.aoBater?.();
        if (antes < LIVRE && c.ms >= LIVRE) {
          c.fim?.();
          c.fim = null;
        }
      }
      if (this.clipe === c && c.ms >= c.dura) this.clipe = null;
    }
    const v = this.viagem ? this.voa(dt * 1000) : null;
    const lado = this.viagem?.lado ?? 1;

    // Rosto.
    if (this.cara) {
      const c = this.cara;
      c.t += dt * 1000;
      const k = suave(prende(c.t / c.dura, 0, 1));
      for (const p of PARTES) this.agora[p] = c.para[p].map((n, i) => c.de[p][i] + (n - c.de[p][i]) * k);
      this.centro = c.centro + (c.para.centroOlhos - c.centro) * k;
      if (k >= 1) this.cara = null;
    }
    this.pisca += dt * 1000;
    this.proxima -= dt;
    if (this.proxima < 0) {
      this.proxima = 3 + Math.random() * 3;
      if (this.pode !== false && !parado && !this.clipe) this.pisca = 0;
    }
    const abre = trilha(this.pisca, [[0, 1], [85, 0.09, 'suave'], [265, 1, 'freia']]);
    for (const [no, forma, brilho] of [[this.olhoE, this.agora.olhoE, this.agora.brilhoE], [this.olhoD, this.agora.olhoD, this.agora.brilhoD]]) {
      const [x, y, rx, ry, o, x2, y2] = brilho;
      poe(no.forma, { d: caminho(forma, this.centro, abre) });
      poe(no.luz, { cx: x, cy: this.centro + (y - this.centro) * abre, rx: Math.max(0, rx), ry: Math.max(0, ry * abre), opacity: o });
      poe(no.reflexo, { cx: x2, cy: this.centro + (y2 - this.centro) * abre, opacity: o * 0.45 * abre });
    }
    poe(this.boca, { d: caminho(this.agora.boca) });
    const [aparece, ly, le] = this.agora.lingua;
    poe(this.lingua, { d: caminhoLingua(ly, le), opacity: Math.max(0, aparece * 4 - 3) });

    const alvo = this.olhar ?? [(this.pose ?? POSES.parado).rosto[0] / ANDA.x, (this.pose ?? POSES.parado).rosto[1] / ANDA.y];
    this.mira[0].alvo = alvo[0] * ANDA.x;
    this.mira[1].alvo = alvo[1] * ANDA.y;
    const mx = this.mira[0].anda(dt);
    const my = this.mira[1].anda(dt);
    poe(this.rosto, { transform: `translate(${mx.toFixed(2)} ${my.toFixed(2)})` });

    // Corpo.
    const [y, g, ex, ey] = this.corpo.map((m) => m.anda(dt));
    const [cy, cg, cx, ce] = this.pega.map((m) => m.anda(dt));
    const folego = this.folego.anda(dt);
    const balanco = this.balanco.anda(dt);
    const p = this.peso.anda(dt);
    const r = Math.sin(VOLTA * this.ciclo) * folego;
    const amassa = q.amassa + (v ? v.amassa : 0);
    const giro = g + q.giro + this.tomba.anda(dt) + (v ? 7 * lado * v.inclina : 0);
    const ergue = QUINA * Math.abs(Math.sin((giro * Math.PI) / 180));
    const sx = ex * (1 + 0.7 * amassa) * (1 - 0.007 * r) * (1 + 0.07 * p);
    const sy = ey * (1 - amassa) * (1 + 0.011 * r) * (1 - 0.11 * p);
    const em = (o, ty, gira, ax, ay) => `translate(${o.x} ${(o.y + ty).toFixed(2)}) rotate(${gira.toFixed(2)}) scale(${ax.toFixed(4)} ${ay.toFixed(4)}) translate(${-o.x} ${-o.y})`;
    poe(this.tudo, { transform: em(APOIO, y + q.y - ergue, giro, sx, sy) });
    const atraso = Math.sin(VOLTA * this.ciclo - 0.9) * folego;
    const cabo = em(APOIO_CABO, cy + q.cabo - 1.3 * atraso + 18 * p, cg + q.caboGiro + (v ? 13 * lado * v.arrasta : 0) + 0.2 * mx + 5 * balanco * Math.sin(VOLTA * 3 * this.ciclo), cx, ce);
    poe(this.haste, { transform: cabo });
    poe(this.cabo, { transform: cabo });

    // Sombra só quando encosta.
    const perto = q.chao * (1 - 0.6 * Math.min(1, Math.abs(y) / 96)) * (1 - (v ? v.alto : 0)) * (this.viagem && this.viagem.ms < POUSA && this.viagem.ms > 60 ? 0 : 1);
    poe(this.chao, { opacity: (CHAO.opacidade * perto).toFixed(3), transform: `translate(120 ${(q.chaoY + CHAO.cy).toFixed(1)}) scale(${(ex * (0.72 + 0.28 * perto)).toFixed(3)} 1) translate(-120 ${-CHAO.cy})` });

    // Risquinhos em volta.
    this.riscou += dt * 1000;
    this.riscos.forEach(({ e, rumo: [rx, ry] }, i) => {
      if (this.tipo === 'impacto') {
        const t = this.clipe ? prende((this.clipe.ms - IMPACTO) / 360, 0, 1) : 1;
        const anda = 26 * (1 - (1 - t) * (1 - t)) - 6;
        e.style.opacity = t > 0 ? 1 - t * t : 0;
        e.setAttribute('transform', `translate(${rx * anda} ${ry * anda + (this.clipe?.queda ?? 0)})`);
        return;
      }
      const onda = EM_ONDA.has(this.tipo);
      const t0 = prende((this.riscou - (this.tipo === 'festa' ? 240 : 140) - i * 60) / 320, 0, 1);
      const t = parado ? 1 : 1 - (1 - t0) ** 3;
      const s = onda && !parado ? Math.sin(VOLTA * 2 * this.ciclo - i * 1.1) : 0;
      const anda = 14 * (t - 1) + 2.5 * s;
      e.style.opacity = t * (onda ? 0.78 + 0.22 * s : 1);
      e.setAttribute('transform', `translate(${rx * anda} ${ry * anda})`);
    });
  }
}
