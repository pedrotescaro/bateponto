import { CAIU } from '../app/conteudo.js';
import { $, $$, cria, limpa, reduzido } from '../motor.js';
import { cena, daVez, tico } from '../palco.js';

const ABAS = [
  ['fuvest', 'Português', 'Português, FUVEST'],
  ['enem', 'Matemática', 'Matemática, Enem'],
  ['enem', 'Biologia', 'Biologia, Enem'],
  ['enem', 'História', 'História, Enem'],
].map(([prova, materia, nome]) => ({ nome, materia, ...CAIU.find((c) => c.prova === prova && c.materia === materia) }));

const barras = $('#barras');
const pe = $('#caiu-pe');
const abas = $('.abas');
let viu = false;
let atual = 0;
const virgula = (n) => `${String(n).replace('.', ',')}%`;

ABAS.forEach((a, i) => {
  const b = cria(`<button type="button" role="tab" id="aba-${i}" aria-controls="barras">${a.nome}</button>`);
  b.addEventListener('click', () => mostra(i));
  b.addEventListener('keydown', (e) => {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!passo) return;
    const n = (i + passo + ABAS.length) % ABAS.length;
    mostra(n);
    abas.children[n].focus();
  });
  abas.append(b);
});

const pouso = cria('<i class="pouso"></i>');
if (!reduzido()) pouso.style.transition = 'left .7s cubic-bezier(.6,0,.2,1)';

function mostra(i) {
  atual = i;
  const a = ABAS[i];
  $$('button', abas).forEach((b, j) => {
    b.setAttribute('aria-selected', String(i === j));
    b.tabIndex = i === j ? 0 : -1;
  });
  barras.setAttribute('aria-labelledby', `aba-${i}`);
  const itens = a.assuntos.slice(0, 5);
  const maior = Math.max(...itens.map((x) => x.parte));
  // As linhas ficam e só mudam de tamanho. As que sobram saem, as que faltam entram do zero.
  while (barras.children.length > itens.length) barras.lastElementChild.remove();
  itens.forEach((x, j) => {
    let l = barras.children[j];
    if (!l) {
      l = cria('<div class="barra"><div class="barra-nome"><span></span><b></b></div><div class="barra-trilho" style="overflow:hidden"><i style="transform:translateX(-101%)"></i></div></div>');
      barras.append(l);
      l.offsetWidth;
    }
    $('span', l).textContent = x.nome;
    $('b', l).textContent = virgula(x.parte);
    const cheio = viu || reduzido() ? (x.parte / maior) * 100 : 0;
    $('.barra-trilho i', l).style.transform = `translateX(${cheio - 100}%)`;
    $('.barra-trilho i', l).style.transitionDelay = `${j * 45}ms`;
  });
  const primeira = barras.children[0];
  if (pouso.parentElement !== primeira) primeira.append(pouso);
  pouso.style.top = `${primeira.children[1].offsetTop + 3}px`;
  pouso.style.left = viu || reduzido() ? 'calc(100% - var(--recuo, 64px))' : '40px';
  pe.innerHTML = `<div><b>De onde vem</b><p>Porcentagem das questões de ${limpa(a.materia.toLowerCase())}. ${limpa(a.base)}</p><p><a href="${limpa(a.fonte.url)}" target="_blank" rel="noopener">${limpa(a.fonte.titulo)}</a>, conferido em ${a.fonte.conferido_em.slice(8)}/${a.fonte.conferido_em.slice(5, 7)}.</p></div>${a.outro ? `<div class="discorda"><b>Nem todo mundo concorda</b><p>${limpa(a.outro.texto)}</p><p><a href="${limpa(a.outro.fonte.url)}" target="_blank" rel="noopener">${limpa(a.outro.fonte.titulo)}</a></p></div>` : ''}`;
}
mostra(0);
new ResizeObserver(() => (pouso.style.top = `${barras.children[0].children[1].offsetTop + 3}px`)).observe(barras);

cena('caiu', {
  pouso: () => pouso,
  chega() {
    tico.fica('parado');
    if (viu) return;
    setTimeout(() => {
      viu = true;
      mostra(atual);
      if (!daVez('caiu')) return;
      tico.fica('foco');
      setTimeout(() => daVez('caiu') && tico.fica('parado'), 900);
    }, reduzido() ? 0 : 620);
  },
});
