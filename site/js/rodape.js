// A mesa do fim da página: onde a pessoa toca, fica um carimbo.
import { batido } from './desenha.js';
import { $, cria, move } from './motor.js';

const chao = $('.rodape-chao');
const tinta = $('.rodape-tinta');
const CABEM = 14;
let n = 0;

function carimba(x, y) {
  const c = cria(`<i style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;rotate:${((n * 37) % 34) - 15}deg">${batido('transparent')}</i>`);
  n++;
  tinta.append(c);
  if (tinta.children.length > CABEM) tinta.firstElementChild.remove();
  move(c, [{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'scale(.95)', offset: 0.55 }, { opacity: 1, transform: 'none' }], { duration: 240 });
}

chao.addEventListener('click', (e) => {
  if (e.target.closest('a, button') || String(getSelection())) return;
  const r = chao.getBoundingClientRect();
  carimba(e.clientX - r.left, Math.max(48, e.clientY - r.top));
});
// O botão espalha pela mesa, sem cair duas vezes no mesmo canto.
$('#carimba-mesa').addEventListener('click', () => carimba(chao.clientWidth * (0.14 + ((n * 0.382) % 0.74)), chao.clientHeight * (0.16 + ((n * 0.618) % 0.68))));
