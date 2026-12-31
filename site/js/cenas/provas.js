import { PROVAS } from '../app/conteudo.js';
import { desenhoDaMateria } from '../app/desenhos.js';
import { DIAS_CURTOS, diaDaSemana, diasEntre, MESES, somaDias, tempo } from '../app/datas.js';
import { figurinha } from '../desenha.js';
import { $, $$, anima, cria, limpa, Mola, move } from '../motor.js';
import { cena, daVez, fala, porPerto, tico } from '../palco.js';
import { semana } from './conversa.js';

const curto = (p) => p.nome;
// As datas de 2027 não saíram, então a cena usa as da última edição. A da esquerda é a que vem antes.
const DUAS = PROVAS.map((p) => ({ ...p, data: p.ultima.data })).sort((a, b) => a.data.localeCompare(b.data));
const O = { fuvest: 'a FUVEST', enem: 'o Enem' };
const frase = (t) => t[0].toUpperCase() + t.slice(1);
const CORES = [['var(--blush)', 'var(--tinta)'], ['var(--amarelo)', 'var(--tinta)']];
const ligadas = new Set([0, 1]);
let min = 90;
let falta = 7;

const folhas = DUAS.map((p, i) => {
  const [, mes, dia] = p.data.split('-').map(Number);
  const b = cria(`<button type="button" class="folhinha" aria-pressed="true" style="--cor:${CORES[i][0]};--letra:${CORES[i][1]}"><span class="mes">${MESES[mes - 1]}</span><span class="numero">${dia}</span><span class="prova">${curto(p)}</span><small>${p.ultima.nome}</small></button>`);
  b.addEventListener('click', () => {
    if (ligadas.has(i) && ligadas.size === 1) {
      tomba(9 * (i ? 1 : -1));
      return fala('Deixa pelo menos uma.');
    }
    if (ligadas.has(i)) ligadas.delete(i);
    else ligadas.add(i);
    b.setAttribute('aria-pressed', String(ligadas.has(i)));
    refaz();
  });
  $('.folhinhas').append(b);
  return b;
});

/** Uma fileira de opções com a bolha escura que desliza até a escolhida. */
function fileira(onde, opcoes, valor, muda) {
  const caixa = $('div', onde);
  const bolha = cria('<span class="bolha" aria-hidden="true"></span>');
  const leva = () => {
    const l = $('input:checked', caixa).parentElement;
    bolha.style.width = `${l.offsetWidth}px`;
    bolha.style.transform = `translateX(${l.offsetLeft}px)`;
  };
  caixa.append(bolha);
  for (const [v, nome] of opcoes) {
    const l = cria(`<label><input type="radio" name="${onde.id}" value="${v}" ${v === valor ? 'checked' : ''}><span>${nome}</span></label>`);
    $('input', l).addEventListener('change', () => {
      muda(v);
      leva();
      refaz();
    });
    caixa.append(l);
  }
  new ResizeObserver(leva).observe(caixa);
}
fileira($('#por-dia'), [30, 45, 60, 90].map((m) => [m, tempo(m)]), min, (v) => (min = v));
fileira($('#quanto-falta'), [[91, '3 meses'], [28, '1 mês'], [7, '1 semana']], falta, (v) => (falta = v));
$('.provas-fonte').innerHTML = `Datas de 2026, da ${DUAS.map((p) => `<a href="${limpa(p.ultima.fonte.url)}" target="_blank" rel="noopener">${p.id === 'enem' ? 'página do Inep' : 'FUVEST'}</a>`).join(' e da ')}. As de 2027 ainda não saíram.`;

/* ---------- a balança ---------- */
const balanca = $('.balanca');
const travessao = $('.b-travessao');
const pratos = $$('.b-prato');
const angulo = new Mola(0, 0.95, 0.42);
let larga = balanca.clientWidth;
new ResizeObserver(() => {
  larga = balanca.clientWidth;
  anima(pende);
}).observe(balanca);
function pende(dt) {
  angulo.anda(dt);
  travessao.style.transform = `rotate(${angulo.x}deg)`;
  const s = Math.sin((angulo.x * Math.PI) / 180) * larga * 0.32;
  pratos[0].style.transform = `translateY(${-s}px) rotate(${angulo.v * 0.03}deg)`;
  pratos[1].style.transform = `translateY(${s}px) rotate(${angulo.v * 0.03}deg)`;
  // O Tico se equilibra pro lado contrário.
  if (daVez('provas')) tico.tomba.alvo = angulo.x * 0.5;
  if (angulo.quieta) return false;
}
function tomba(v) {
  angulo.v += v * 9;
  anima(pende);
}

const conta = $('.balanca-conta');
const lista = $('.semana-duas');
let colunas = [];

/** Junta o que já está lá com o que falta: só o que entrou cai, o que ficou não pisca. */
function empilha(prato, blocos, cor) {
  const alt = (b) => `${(b.dura * 0.062).toFixed(2)}cqw`;
  const tem = [...prato.children];
  tem.slice(blocos.length).forEach((e) => e.remove());
  blocos.forEach((b, i) => {
    let e = tem[i];
    if (!e) {
      e = cria(`<i style="background:${cor}"></i>`);
      prato.append(e);
      move(e, [{ opacity: 0, transform: 'translateY(-70px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: Math.max(0, i - tem.length) * 42, fill: 'backwards', easing: 'cubic-bezier(.5,0,.6,1)' });
    }
    e.style.height = alt(b);
  });
}

function refaz(primeira) {
  const ativas = DUAS.filter((_, i) => ligadas.has(i));
  const { dias, blocos } = semana(ativas, min, somaDias(DUAS[0].data, -falta));
  const da = (b) => DUAS.findIndex((p) => p.id === b.topico.split('|')[0]);
  const somas = [0, 1].map((i) => blocos.filter((b) => da(b) === i).reduce((s, b) => s + b.dura, 0));
  const total = somas[0] + somas[1] || 1;
  angulo.alvo = (-(somas[0] - somas[1]) / total) * 13;
  if (primeira) angulo.poe(angulo.alvo);
  anima(pende);
  pratos.forEach((p, i) => empilha($('.b-pilha', p), blocos.filter((b) => da(b) === i), CORES[i][0]));

  if (!colunas.length)
    colunas = dias.map(({ data }) => {
      const li = cria(`<li><span>${DIAS_CURTOS[diaDaSemana(data)]}</span><div class="coluna"></div></li>`);
      lista.append(li);
      return $('.coluna', li);
    });
  dias.forEach(({ data }, i) => {
    const doDia = blocos.filter((b) => b.data === data);
    const chave = doDia.map((b) => `${da(b)}:${b.dura}:${b.materia}`).join();
    if (colunas[i].dataset.chave === chave) return;
    colunas[i].dataset.chave = chave;
    colunas[i].classList.toggle('livre', !doDia.length);
    const tijolos = doDia.map((b) => cria(`<div class="tijolo" style="background:${CORES[da(b)][0]};height:${(b.dura / 90) * 100}%" title="${curto(DUAS[da(b)])}: ${b.titulo}">${figurinha(desenhoDaMateria(b.materia, b.titulo))}<span>${b.dura}</span></div>`));
    // Primeiro na página, depois a animação: animado fora dela, o Chrome deixa o tijolo parado no quadro transparente.
    colunas[i].replaceChildren(...tijolos);
    if (!primeira) tijolos.forEach((e, j) => move(e, [{ opacity: 0, transform: 'translateY(-18px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: 40 + i * 28 + j * 40, fill: 'backwards' }));
  });

  const [a, b] = DUAS.map((p) => O[p.id]);
  const antes = diasEntre(DUAS[0].data, DUAS[1].data);
  conta.textContent = ligadas.size === 1 ? `A semana inteira fica pr${ligadas.has(0) ? a : b}: ${tempo(total)}. Liga a outra pra ver a divisão.`
    : somas[0] === somas[1] ? `Com as duas longe, dá empate: ${tempo(somas[0])} pra cada uma.`
    : somas[0] > somas[1] ? `${frase(a)} vem ${antes} dias antes, então leva ${tempo(somas[0])}. ${frase(b)} fica com ${tempo(somas[1])}.`
    : `${frase(b)} leva ${tempo(somas[1])} e ${a} fica com ${tempo(somas[0])}.`;
  if (!primeira && daVez('provas')) {
    tico.fica(ligadas.size === 1 ? 'preocupado' : 'parado');
  }
}
refaz(true);

let estreou = false;
const onde = porPerto([$('.provas-datas > .pouso'), $('.pouso', balanca)]);
cena('provas', {
  pouso: onde,
  rola() {
    if (daVez('provas')) tico.vai(onde());
  },
  chega() {
    tico.fica('parado');
    // O peso dele chegando mexe a balança.
    setTimeout(() => daVez('provas') && tomba(estreou ? 4 : 8), 560);
    estreou = true;
  },
  sai() {
    tico.tomba.alvo = 0;
  },
});
