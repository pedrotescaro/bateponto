// A abertura: a semana se monta, dia por dia, enquanto a página carrega de verdade.
// Não tem cortina. O cartão que aparece carregando é o mesmo da primeira tela, e no fim ele vai pro lugar dele.
import { abreDia, cartaoDaSemana, contaDias, meioDaSemana, sente } from './cenas/entrada.js';
import { $, $$, cria, espera, reduzido } from './motor.js';
import { abre, tico } from './palco.js';

const raiz = document.documentElement;
const LIMITE = 3500;

const curvas = (cor) => `<path class="muda" fill="${cor}" d="M10 200C10 60 120 10 200 10S390 90 390 200S260 390 200 390S10 320 10 200Z"/><path class="muda" fill="${cor}" d="M10 10L390 60L200 180L380 390L20 330L120 200Z"/><path d="M20 200Q180 20 360 200T380 390" fill="none" stroke="${cor}" stroke-width="24" stroke-linecap="round"/>`;
const CURVAS = `<svg viewBox="0 0 400 400">${curvas('#000')}${curvas('rgb(0 0 0 / .5)')}<g opacity=".5"><circle cx="150" cy="150" r="90"/><circle cx="220" cy="220" r="90"/></g></svg>`;
const LINHAS = '<p>Poc bate o ponto Poc bate o ponto Poc bate o ponto Poc bate o ponto Poc bate o ponto</p>';
const FORMAS = `${CURVAS}${LINHAS}<div class="corta">${CURVAS}<i class="muda"></i><i class="muda claro"></i>${LINHAS}<div class="veu"><i class="muda"></i><b></b>${LINHAS}</div></div><div class="veu"><i class="muda"></i><b></b>${LINHAS}</div><i class="muda claro"></i><b></b><b></b><b class="fraca"></b>`;

/**
 * A placa de vídeo para um instante na primeira vez que desenha cada tipo de coisa: foto, curva, texto recortado, folha girada.
 * Estas amostras fazem isso agora, quase transparentes, em vez de no meio da rolagem.
 */
function esquenta() {
  const el = cria(`<div class="esquenta" aria-hidden="true">
    ${'<div class="folha">' + FORMAS + '</div><div class="folha fotos"><img src="telas/hoje.webp" alt=""><img class="canto" src="telas/hoje.webp" alt="">' + FORMAS + '</div>'}
    <div class="gira"><i></i><p>Poc</p></div><i class="gira cor"></i><div class="gira mini"><b></b><i></i></div><div class="gira mini corta"><p>Poc</p><i></i></div>
    <div class="gira corta"><div class="solta"><p>Poc</p><i></i></div></div><div class="gira corta reta"><div class="solta"><p>Poc</p><i></i></div></div>
  </div>`);
  // A borda tracejada em cima da noite só esquenta com a peça de verdade, então vai uma cópia dela, sem os nomes.
  const dias = $('.dois-dias').cloneNode(true);
  for (const n of [dias, ...dias.querySelectorAll('*')]) for (const a of ['id', 'data-dia']) n.removeAttribute(a);
  const noite = cria('<div class="folha noite"></div>');
  noite.append(dias, cria(CURVAS));
  el.append(noite);
  document.body.append(el);
  return el;
}

/** O que precisa chegar antes de abrir. Cada um que chega preenche um dia. */
function prepara() {
  const fontes = Promise.all(['600 1em Fredoka', '400 1em Outfit', '500 1em Outfit', '600 1em Outfit'].map((f) => document.fonts.load(f)));
  const telas = $$('.fone img').map((img) => {
    img.loading = 'eager';
    return img.decode();
  });
  return [fontes, ...telas, espera(200)];
}

export async function abertura() {
  const passos = prepara();
  let prontos = 1; // Este código já chegou.
  for (const p of passos) p.catch(() => {}).then(() => prontos++);

  // Quem recarrega no meio da página não vê a abertura.
  if (!raiz.classList.contains('abrindo') || scrollY > 80 || reduzido()) {
    raiz.classList.remove('abrindo');
    for (let d = 0; d < 7; d++) abreDia(d, true);
    contaDias();
    vemDeCima();
    return abre();
  }

  // Mexeu, abriu: ninguém fica preso esperando.
  let pressa = false;
  const corre = () => (pressa = true);
  const sinais = ['wheel', 'touchmove', 'keydown', 'pointerdown'];
  for (const s of sinais) addEventListener(s, corre, { passive: true });

  await pintou();
  const morno = esquenta();
  const inicio = performance.now();
  let pousou;
  for (let d = 0; d < 7; d++) {
    while (prontos <= d && !pressa && performance.now() - inicio < LIMITE) await espera(30);
    abreDia(d, pressa);
    morno.classList.toggle('vez', d % 2 === 0);
    // Ele pula quando falta pouco, e a batida dele no cartão é o que abre o site.
    if (d === 4) {
      vemDeCima();
      pousou = new Promise((r) => tico.vai(meioDaSemana, { ritmo: 1.1, aoPousar: r }));
    }
    if (!pressa) await espera(96);
  }
  await Promise.race([pousou, espera(pressa ? 0 : 1100)]);
  morno.remove();
  for (const s of sinais) removeEventListener(s, corre);
  sente();
  if (!pressa) await espera(150);

  const a = cartaoDaSemana.getBoundingClientRect();
  raiz.classList.remove('abrindo');
  raiz.classList.add('abriu');
  contaDias();
  const b = cartaoDaSemana.getBoundingClientRect();
  if (scrollY < 80) {
    const dx = a.left + a.width / 2 - (b.left + b.width / 2);
    const dy = a.top + a.height / 2 - (b.top + b.height / 2);
    cartaoDaSemana.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${a.width / b.width})` }, { transform: 'none' }], { duration: 880, easing: 'cubic-bezier(.65,0,.12,1)' });
  }
  abre();
}

/** Espera a tela aparecer, pra pessoa ver o primeiro dia sendo preenchido. Aba escondida não pinta, então tem limite. */
const pintou = () => Promise.race([new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), espera(400)]);

/** O Tico entra pelo alto da tela. */
function vemDeCima() {
  if (reduzido()) return;
  const ceu = cria('<i class="pouso" style="position:fixed;top:-60px;left:50%;--tam:150"></i>');
  document.body.append(ceu);
  tico.vai(ceu);
  setTimeout(() => ceu.remove(), 3000);
}
