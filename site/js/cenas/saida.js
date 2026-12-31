import { DIAS, diaDaSemana, MESES } from '../app/datas.js';
import { ENDERECO_DO_APP } from '../config.js';
import { batido, marquinha } from '../desenha.js';
import { hoje } from '../hoje.js';
import { $, anima, cria, espera, move, reduzido } from '../motor.js';
import { aoBater, batidas, cena, daVez, fala, tico } from '../palco.js';

const NOMES = { entrada: 'Entrada', conversa: 'Conversa', dia: 'Seu dia', provas: 'Duas provas', gaveta: 'O app', mural: 'Mural', caiu: 'O que caiu', amanha: 'Amanhã' };
const lista = $('#visita');
const botao = $('#segura');
const escrito = $('.segura-texto', botao);
const carimbo = $('#visita-carimbo');
const cartao = $('.visita');
const pouso = $('.saida-cartao > .pouso');
const depois = $('.saida-depois');
let feito = false;
let segurando = 0;
let falta = 0;

$('#visita-dia').textContent = `${DIAS[diaDaSemana(hoje)]}, ${Number(hoje.slice(8))} de ${MESES[Number(hoje.slice(5, 7)) - 1]}`.replace(/^./, (c) => c.toUpperCase());
carimbo.innerHTML = batido('transparent');
const hora = (d) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** A hora em que cada parte apareceu na tela, de verdade. O que foi pulado fica em branco. */
function preenche() {
  lista.replaceChildren(...Object.entries(NOMES).map(([id, nome]) => {
    const d = batidas.get(id);
    return cria(`<li><span>${nome}</span><span>${d ? `<time>${hora(d)}</time>${marquinha}` : 'pulou'}</span></li>`);
  }));
}
preenche();
aoBater(preenche);

const queda = () => {
  const c = carimbo.offsetTop + carimbo.offsetHeight * 0.8;
  return c + cartao.offsetTop - pouso.offsetTop;
};

async function bate() {
  if (feito) return;
  feito = true;
  solta();
  botao.disabled = true;
  escrito.textContent = 'Carimbando';
  if (daVez('saida')) {
    fala('');
    await tico.carimba(queda(), () => {
      carimbo.classList.add('foi');
      move(cartao, [{ translate: '0 0' }, { translate: '0 10px', offset: 0.25 }, { translate: '0 -3px', offset: 0.6 }, { translate: '0 0' }], { duration: 500, easing: 'ease-out' });
    });
  }
  carimbo.classList.add('foi');
  $('#saida-frase').textContent = `Ponto batido às ${hora(new Date()).slice(0, 5)}. Obrigado pela visita.`;
  if (ENDERECO_DO_APP) {
    const a = cria(`<a class="botao amarelo" href="${ENDERECO_DO_APP}">Abrir o app</a>`);
    botao.replaceWith(a);
    a.focus({ preventScroll: true });
  } else {
    escrito.textContent = 'Batido';
    depois.hidden = false;
    depois.textContent = 'O app ainda tá sendo feito. Quando abrir, o botão dele aparece aqui.';
  }
  if (!daVez('saida')) return;
  tico.fica('piscadela');
  fala('Carimbado. Tá feito.', { fica: 5000 });
  await espera(2400);
  if (daVez('saida')) tico.fica('parado');
}

/* ---------- segurar ---------- */
function solta() {
  clearTimeout(falta);
  botao.classList.remove('apertando');
  tico.peso.alvo = 0;
  tico.acorda();
}
botao.addEventListener('pointerdown', (e) => {
  if (feito || e.button) return;
  botao.setPointerCapture(e.pointerId);
  botao.classList.add('apertando');
  segurando = performance.now();
  if (daVez('saida') && !reduzido()) {
    tico.fica('foco');
    anima(() => {
      if (!botao.classList.contains('apertando')) return false;
      tico.peso.alvo = Math.min(1, (performance.now() - segurando) / 750);
    });
  }
  falta = setTimeout(bate, 760);
});
for (const ev of ['pointerup', 'pointercancel'])
  botao.addEventListener(ev, () => {
    if (feito || !botao.classList.contains('apertando')) return;
    solta();
    tico.fica('parado');
    fala('Segura mais um tiquinho.');
  });
// Teclado e leitor de tela não precisam segurar.
botao.addEventListener('click', (e) => {
  if (e.detail === 0) bate();
});
botao.addEventListener('contextmenu', (e) => e.preventDefault());

cena('saida', {
  // Pro lado, senão ele cobre o botão do "Hoje não deu?".
  naBeira: 0.8, pouso: () => pouso, chega: () => tico.fica('parado') });
