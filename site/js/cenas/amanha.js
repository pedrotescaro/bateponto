import { figurinha } from '../desenha.js';
import { $, ANDA, cria, espera, move, reduzido } from '../motor.js';
import { cena, daVez, fala, tico } from '../palco.js';

const secao = $('#amanha');
const sol = $('.amanhecer');
const conta = $('.amanha-conta');
const botao = $('#joga');
const vagas = { hoje: $('[data-dia=hoje] .vaga'), amanha: $('[data-dia=amanha] .vaga') };
const conteudo = (d, t, m) => `${figurinha(d)}<div><b>${t}</b><small>${m}</small></div>`;

$('.estudo.fixo').innerHTML = conteudo('livro', 'Português', '45 min');
$('.estudo.fixo').style.background = 'var(--rosa)';
const estudo = cria(`<div class="estudo" style="background:var(--amarelo)">${conteudo('ampulheta', 'História', '30 min')}<i class="pouso"></i></div>`);
vagas.hoje.append(estudo);
let noDia = 'hoje';
let ocupado = false;

/** O estudo vai de um dia pro outro com o Tico em cima, e o dia nasce junto. */
async function joga() {
  if (ocupado) return;
  ocupado = true;
  const vai = noDia === 'hoje' ? 'amanha' : 'hoje';
  if (daVez('amanha')) {
    fala('');
    tico.fica('parado');
  }
  await espera(vai === 'amanha' ? 240 : 0);
  const a = estudo.getBoundingClientRect();
  vagas[vai].append(estudo);
  noDia = vai;
  const b = estudo.getBoundingClientRect();
  const dx = a.left - b.left;
  const dy = a.top - b.top;
  estudo.style.zIndex = 5;

  const r = botao.getBoundingClientRect();
  const s = secao.getBoundingClientRect();
  const x = r.left + r.width / 2 - s.left;
  const y = r.top + r.height / 2 - s.top;
  // Um disco que cresce, em vez de um recorte: a placa de vídeo só muda o tamanho dele.
  const raio = Math.ceil(Math.hypot(s.width, s.height));
  const tamanhos = vai === 'amanha' ? ['scale(0)', 'scale(1)'] : ['scale(1)', 'scale(0)'];
  Object.assign(sol.style, { left: `${x - raio}px`, top: `${y - raio}px`, width: `${raio * 2}px`, height: `${raio * 2}px`, transform: tamanhos[1] });
  move(sol, tamanhos.map((transform) => ({ transform })), { duration: vai === 'amanha' ? 1000 : 620, easing: ANDA });
  setTimeout(() => (secao.dataset.hora = vai === 'amanha' ? 'dia' : 'noite'), reduzido() ? 0 : vai === 'amanha' ? 210 : 330);

  if (!reduzido())
    await move(estudo, [
      { translate: `${dx}px ${dy}px`, rotate: '0deg' },
      { translate: `${dx * 0.92}px ${dy - 14}px`, rotate: `${dx < 0 ? -2 : 2}deg`, offset: 0.16 },
      { translate: `${dx * 0.4}px ${dy * 0.4 - 74}px`, rotate: `${dx < 0 ? 3 : -3}deg`, offset: 0.55 },
      { translate: '0 0', rotate: '0deg' },
    ], { duration: 740, easing: 'cubic-bezier(.5,.05,.35,1)' });
  estudo.style.zIndex = '';
  move(estudo, [{ scale: '1 1' }, { scale: '1.03 .95', offset: 0.3 }, { scale: '1 1' }], { duration: 300, easing: 'ease-out' });
  conta.textContent = vai === 'amanha' ? 'Pronto. Amanhã fica com 1h15.' : 'Sobraram 30 min de história.';
  botao.textContent = vai === 'amanha' ? 'Deixar pra hoje' : 'Jogar pra amanhã';
  if (daVez('amanha')) {
    tico.fica(vai === 'amanha' ? 'feliz' : 'dormindo');
    if (vai === 'amanha') setTimeout(() => daVez('amanha') && noDia === 'amanha' && tico.fica('parado'), 1300);
  }
  ocupado = false;
}
botao.addEventListener('click', joga);

cena('amanha', { pouso: () => $('.pouso', estudo), chega: () => tico.fica(noDia === 'hoje' ? 'dormindo' : 'parado') });
