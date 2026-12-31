import { entende } from '../app/entende.js';
import { desenhoDe } from '../app/desenhos.js';
import { falaDoBloquinho, quando } from '../app/frases.js';
import { figurinha, marquinha } from '../desenha.js';
import { hoje, minuto } from '../hoje.js';
import { $, cria, escorrega, espera, limpa, move, reduzido } from '../motor.js';
import { cena, daVez, fala, tico } from '../palco.js';

const EXEMPLOS = ['Tomar vitamina todo dia às 8h', 'Pagar a internet dia 10', 'Dentista sexta às 14h', 'Aniversário da vó 18/05', 'Comprar pão amanhã', 'Regar as plantas toda quarta'];
const NOMES = ['Vitamina', 'Internet', 'Dentista', 'Aniversário', 'Pão', 'Plantas'];
const CORES = ['var(--papel)', 'var(--amarelo)', 'var(--creme)', 'var(--chiclete)'];
const LIMITE = 9;
const bloco = $('#bloco');
const texto = $('#anota');
const leitura = $('#leitura');
const parede = $('#parede');
let feitos = 0;
let escrevendo = 0;

const le = (t) => entende(t, hoje, minuto);
const mostraLeitura = () => (leitura.textContent = falaDoBloquinho(le(texto.value), !!texto.value.trim(), hoje));

function bilhete(t) {
  const e = le(t);
  const i = feitos++;
  const el = cria(`<li class="bilhete" style="--cor:${CORES[i % CORES.length]};--gira:${[-1.6, 1.2, -0.7, 1.8, -1.1][i % 5]}deg">${figurinha(desenhoDe(e.titulo))}<b>${limpa(e.titulo || t)}</b><small>${limpa(e.data ? quando(e, hoje) : 'Sem dia')}</small><button type="button" class="feito" aria-pressed="false" aria-label="Já fiz: ${limpa(e.titulo || t)}">${marquinha}</button></li>`);
  $('.feito', el).addEventListener('click', (ev) => {
    const ja = el.classList.toggle('ja');
    ev.currentTarget.setAttribute('aria-pressed', String(ja));
    if (!ja) return;
    move($('.marquinha', el), [{ opacity: 0, transform: 'scale(1.7) rotate(-10deg)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.5,0,.7,1)' });
    if (daVez('mural')) fala('Feito. Esse eu não lembro mais.');
  });
  return el;
}

async function anota(t) {
  t = t.trim().replace(/\s+/g, ' ');
  if (!t) return texto.focus();
  const el = bilhete(t);
  const de = $('.bloco-folha', bloco).getBoundingClientRect();
  const antigos = [...parede.children];
  escorrega(antigos, () => {
    parede.prepend(el);
    while (parede.children.length > LIMITE) parede.lastElementChild.remove();
  }, { duration: 460 });
  texto.value = '';
  mostraLeitura();
  if (daVez('mural')) {
    fala('');
    tico.fica('feliz');
    setTimeout(() => daVez('mural') && tico.nome === 'feliz' && tico.fica('parado'), 1100);
  }
  if (reduzido()) return;
  // A folha sai do bloco e vai pro mural em arco. Quando prende, balança pela ponta de cima.
  const a = el.getBoundingClientRect();
  const dx = de.left + de.width / 2 - (a.left + a.width / 2);
  const dy = de.top - a.top + 20;
  const esc = Math.min(1.7, de.width / a.width);
  el.style.zIndex = 6;
  await move(el, [
    { translate: `${dx}px ${dy}px`, scale: esc, rotate: '0deg', opacity: 0.4 },
    { opacity: 1, offset: 0.16 },
    { translate: `${dx * 0.42}px ${dy * 0.42 - 70}px`, scale: 1 + (esc - 1) * 0.42, rotate: `${dx < 0 ? -7 : 7}deg`, offset: 0.55 },
    { translate: '0 0', scale: 1, rotate: 'var(--gira)', opacity: 1 },
  ], { duration: 760, easing: 'cubic-bezier(.45,.05,.3,1)' });
  el.style.zIndex = '';
  move(el, [{ rotate: 'calc(var(--gira) + 4deg)' }, { rotate: 'calc(var(--gira) - 2.6deg)', offset: 0.35 }, { rotate: 'calc(var(--gira) + 1.2deg)', offset: 0.68 }, { rotate: 'var(--gira)' }], { duration: 620, easing: 'ease-in-out' });
}

bloco.addEventListener('submit', (e) => {
  e.preventDefault();
  escrevendo++;
  anota(texto.value);
});
texto.addEventListener('input', () => {
  escrevendo++;
  texto.value = texto.value.replace(/\n/g, ' ');
  mostraLeitura();
  if (daVez('mural')) tico.fica(texto.value ? 'ouvindo' : 'parado');
});
texto.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault();
  bloco.requestSubmit();
});

EXEMPLOS.forEach((t, i) => {
  const b = cria(`<button type="button" aria-label="Anotar: ${t}">${figurinha(desenhoDe(t))}${NOMES[i]}</button>`);
  b.addEventListener('click', async () => {
    const n = ++escrevendo;
    if (daVez('mural')) tico.fica('ouvindo');
    if (!reduzido())
      for (let j = 1; j <= t.length; j++) {
        if (n !== escrevendo) return;
        texto.value = t.slice(0, j);
        if (j % 4 === 0) mostraLeitura();
        await espera(19);
      }
    texto.value = t;
    mostraLeitura();
    await espera(620);
    if (n === escrevendo) anota(t);
  });
  $('.exemplos').append(b);
});

for (const t of ['Tomar remédio todo dia às 7h30', 'Pagar a luz dia 5', 'Academia segunda às 7h', 'Ligar pra vó domingo às 10h', 'Lavar o carro no sábado', 'Mandar o documento amanhã']) {
  const el = bilhete(t);
  el.classList.add('entra');
  parede.append(el);
}

cena('mural', { pouso: () => $('.pouso', bloco), chega: () => tico.fica(texto.value ? 'ouvindo' : 'parado') });
