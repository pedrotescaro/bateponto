import './cenas/entrada.js';
import './cenas/conversa.js';
import './cenas/dia.js';
import './cenas/provas.js';
import './cenas/gaveta.js';
import './cenas/mural.js';
import './cenas/caiu.js';
import './cenas/amanha.js';
import './cenas/saida.js';
import './rodape.js';
import { $$ } from './motor.js';
import { abertura } from './abertura.js';
import { tico, vaiPra } from './palco.js';

// Só esconde pra animar quem já sabe mostrar de volta.
document.documentElement.classList.add('js');
window.__abriu = true;

/** Cada palavra do título sobe sozinha, uma logo depois da outra. */
for (const h of $$('.cena:not(.entrada) h2')) {
  let n = 0;
  for (const no of [...h.childNodes]) {
    if (no.nodeType !== 3) {
      no.classList.add('pal');
      no.style.setProperty('--n', n++);
      continue;
    }
    const partes = no.textContent.split(/(\s+)/).filter(Boolean).map((t) => {
      if (/^\s+$/.test(t)) return ' ';
      const s = document.createElement('span');
      s.className = 'pal';
      s.style.setProperty('--n', n++);
      s.textContent = t;
      return s;
    });
    no.replaceWith(...partes);
  }
}

// Quem afunda na passagem e quem entra acompanhando a rolagem.
for (const e of $$('.papo, .dia-dentro, .provas-dentro, .pasta:last-child .pasta-dentro, .mural-dentro, .caiu-dentro, .amanha-dentro')) e.classList.add('recua');
for (const e of $$('.provas-datas, .provas-botoes, .balanca-area, .bloco-de-notas, .caiu-pe, .um-dia, .saida-cartao')) e.classList.add('entra');

for (const a of $$('[data-vai]'))
  a.addEventListener('click', (e) => {
    e.preventDefault();
    vaiPra(a.dataset.vai);
    const titulo = document.querySelector(`#${a.dataset.vai} :is(h1, h2)`);
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
  });

const ve = new IntersectionObserver((es) => {
  for (const e of es)
    if (e.isIntersecting) {
      e.target.classList.add('vista');
      ve.unobserve(e.target);
    }
}, { rootMargin: '0px 0px -28% 0px' });

for (const c of $$('.cena')) ve.observe(c);
window.__tico = tico;
abertura();
