import { DIAS, DIAS_CURTOS, diaDaSemana, somaDias, tempo } from '../app/datas.js';
import { PROVAS } from '../app/conteudo.js';
import { desenhoDaMateria, desenhoDe } from '../app/desenhos.js';
import { entende } from '../app/entende.js';
import { quando } from '../app/frases.js';
import { emHora, montaSemana } from '../app/plano.js';
import { figurinha, icone, picote, tom } from '../desenha.js';
import { base, hoje, minuto } from '../hoje.js';
import { $, $$, anima, cria, limpa, Mola, move, prende, reduzido } from '../motor.js';
import { andou, aoMedir, cena, daVez, fala, lugarDe, perto, tico, vaiPra } from '../palco.js';

// A conversa inteira é uma linha do tempo de 0 a 1, e quem segura o ponteiro é a rolagem.
// Descer escreve, manda e monta. Subir desmonta, desmanda e apaga, na ordem contrária.
const papo = $('.papo');
const titulo = $('.papo-titulo');
const pe = $('.papo-pe');
const fio = $('#fio');
const form = $('#campo');
const campo = $('#pedido');
const ideias = $('#ideias');
const noCampo = $('.pouso', form);
const largo = matchMedia('(min-width: 901px)');

/* ---------- o que ele entendeu ---------- */
const cru = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const ENEM = PROVAS[0];
const FUVEST = PROVAS[1];

function minutosEm(t) {
  const h = /(\d{1,2})\s*h(?:oras?)?(?:\s*(?:e\s*)?(\d{2}))?/.exec(t);
  const m = /(\d{1,3})\s*min/.exec(t);
  const n = h ? Number(h[1]) * 60 + Number(h[2] ?? 0) : m ? Number(m[1]) : 0;
  return n >= 10 && n <= 180 ? n : 0;
}

function entendePedido(texto) {
  const t = cru(texto);
  if (/^(ja )?(estudei|revisei|li )/.test(t)) {
    const materia = texto.replace(/^.*?\b(?:de|sobre)\s+/i, '').replace(/[.!?]+$/, '');
    if (!minutosEm(t)) return { tipo: 'quanto' };
    return { tipo: 'estudo', min: minutosEm(t), materia: /\b(?:de|sobre)\s+/i.test(texto) ? materia.toLowerCase() : 'estudo' };
  }
  if (/^(oi|ola|opa|e ai|bom dia|boa tarde|boa noite)\b/.test(t)) return { tipo: 'oi' };
  if (/\b(cai|caiu|caem|cairam)\b/.test(t)) return { tipo: 'caiu' };
  const fala = [/\b(fuvest|usp)\b/.test(t) && FUVEST, /enem/.test(t) && ENEM].filter(Boolean);
  const varias = /\b(duas|dois|2|varias) (provas|vestibulares)\b/.test(t);
  if (!fala.length && /\b(concursos?|cetesb|tribunal|prefeitura|banco central|receita federal)\b/.test(t)) return { tipo: 'concurso' };
  if (fala.length || varias || /\b(plano|semana de estudo|minha semana|cronograma|monta|montar|vestibular)\b/.test(t)) {
    const provas = fala.length ? fala : varias ? [FUVEST, ENEM] : [ENEM];
    return { tipo: 'plano', provas: provas.slice(0, 2), min: minutosEm(t) };
  }
  const limpo = texto.replace(/^\s*(?:me\s+)?(?:lembra(?:r)?|avisa(?:r)?|anota(?:r)?)\s*(?:de|que|pra|para|a[ií])?\s*/i, '');
  const e = entende(limpo, hoje, minuto);
  if (e.titulo && (e.data || desenhoDe(limpo) !== 'sino' || limpo !== texto)) return { tipo: 'lembrete', ...e };
  return { tipo: 'nada' };
}

const frente = (p) => ({ prova: p.id, data: p.data ?? undefined, materias: p.materias, ...(p.materias.some((m) => m.questoes) && { pesos: Object.fromEntries(p.materias.map((m) => [m.nome, m.questoes ?? m.topicos.length])) }) });
/** A mesma conta que o app faz, com folga no domingo e estudo às 19h. */
export function semana(provas, min, de = base) {
  const dias = Array.from({ length: 7 }, (_, i) => somaDias(de, i + 1)).map((data) => ({ data, falta: diaDaSemana(data) ? min : 0, desde: 0 }));
  const [primeira, ...outras] = provas.map(frente);
  return { dias, blocos: montaSemana({ ...primeira, outras, dias, hora: 19 * 60, fora: new Set() }) };
}

/* ---------- as respostas ---------- */
// Cada resposta diz as peças que se mexem: [quem, [de, até] na linha do tempo, quadros, curva].
const DIAS_NA_LINHA = [0.42, 0.76];
const entraEmFila = (els, de) => els.map((n, i) => [n, [de + i * 0.03, de + 0.08 + i * 0.03], [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }]]);
const COR_DA_PROVA = { [FUVEST.id]: { fundo: 'var(--blush)', letra: 'var(--tinta)' }, [ENEM.id]: { fundo: 'var(--amarelo)', letra: 'var(--tinta)' } };
const curto = (p) => p.nome.replace(/ \d{4}$/, '');
const nomes = (ps) => ps.map(curto).join(' e ');

function plano({ provas, min }) {
  const duas = provas.length > 1;
  const porDia = min || (duas ? 90 : 45);
  const { dias, blocos } = semana(provas, porDia);
  const soma = blocos.reduce((s, b) => s + b.dura, 0);
  const da = (b) => b.topico.split('|')[0];
  const el = cria(`<article class="resposta resposta-plano papel">${picote(largo.matches ? 46 : 17)}
    <i class="pouso"></i>
    <div class="plano-topo"><div class="antes"><h3>Fechado, vou montar aqui.</h3><p class="apoio">Olhando os tópicos e a sua folga</p></div>
    <div class="depois" style="opacity:0"><h3>Sua semana ${duas ? 'com as duas' : (provas[0] === FUVEST ? 'pra ' : 'pro ') + limpa(curto(provas[0]))}</h3><p class="apoio">${blocos.length} estudos, ${tempo(soma)}. Domingo é folga.</p></div></div>
    <div class="plano-dias"></div>
    <div class="plano-pe"><p class="fonte"></p><button class="botao tinta" type="button">Pôr na semana</button></div></article>`);
  const pe = $('.fonte', el);
  if (duas) pe.innerHTML = `<span class="legenda">${provas.map((p) => `<span><i style="background:${COR_DA_PROVA[p.id].fundo}"></i>${limpa(curto(p))}, ${tempo(blocos.filter((b) => da(b) === p.id).reduce((s, b) => s + b.dura, 0))}</span>`).join('')}</span>`;
  else pe.innerHTML = `Tópicos: <a href="${limpa(provas[0].fonte.url)}" target="_blank" rel="noopener">${limpa(provas[0].fonte.titulo)}</a>`;
  const bloco = (b) => {
    const c = duas ? COR_DA_PROVA[da(b)] : tom(b.materia, da(b));
    return cria(`<div class="estudo" style="background:${c.fundo};color:${c.letra}">${figurinha(desenhoDaMateria(b.materia, b.titulo))}<div><b>${limpa(b.titulo)}</b><small class="materia">${limpa(duas ? curto(provas.find((p) => p.id === da(b))) : b.materia)}<span class="so-celular">, ${b.dura} min</span></small></div><small class="quando">${emHora(b.inicio)}, ${b.dura} min</small></div>`);
  };
  // Os blocos já nascem no lugar, escondidos: o papel aparece do tamanho certo e não cresce enquanto enche.
  const vagas = dias.map(({ data }) => {
    const doDia = blocos.filter((b) => b.data === data);
    const d = cria(`<div class="plano-dia"><i class="pouso"></i><span>${DIAS_CURTOS[diaDaSemana(data)]} ${Number(data.slice(8))}</span><div class="plano-vaga ${doDia.length ? 'tem' : 'livre'} ${doDia.length > 1 ? 'dupla' : ''}">${doDia.length ? '' : 'folga'}</div></div>`);
    const vaga = $('.plano-vaga', d);
    if (doDia.length) vaga.replaceChildren(...doDia.map(bloco));
    $('.plano-dias', el).append(d);
    return { d, vaga, doDia };
  });
  $('button', el).addEventListener('click', (e) => {
    const b = e.currentTarget;
    b.innerHTML = `${icone('certo')} Tá na semana`;
    b.disabled = true;
    tico.fica('piscadela');
    fala('No app, isso já cai no seu plano.');
    setTimeout(() => daVez('conversa') && tico.fica('parado'), 1900);
  });

  const cheias = vagas.filter((v) => v.doDia.length);
  const anda = $(':scope > .pouso', el);
  const [ini, fim] = DIAS_NA_LINHA;
  const passo = (fim - ini) / cheias.length;
  const cai = (i) => ini + (i + 0.5) * passo;
  let xs = [];
  let feitos = -1;
  return {
    el,
    pouso: anda,
    cara: (q) => (q < fim ? 'foco' : q < 0.88 ? 'feliz' : 'parado'),
    pecas: [
      // Cada estudo sai debaixo do Tico e encaixa no dia no instante em que ele pousa.
      ...cheias.flatMap(({ vaga }, i) => [...vaga.children].flatMap((n, j) => {
        const quando = [cai(i) - passo * 0.42 + j * passo * 0.12, cai(i) + passo * 0.06 + j * passo * 0.12];
        return [
          [n, quando, largo.matches ? [{ opacity: 0, transform: 'translateY(-64px) scale(.9)' }, { opacity: 1, offset: 0.35 }, { opacity: 1, transform: 'none' }] : [{ opacity: 0, transform: 'translateX(46px) scale(.95)' }, { opacity: 1, offset: 0.45 }, { opacity: 1, transform: 'none' }]],
          [$('.figurinha', n), [quando[0], quando[1] + passo * 0.3], [{ transform: 'rotate(-18deg) scale(.7)' }, { transform: 'rotate(5deg) scale(1.06)', offset: 0.65 }, { transform: 'none' }], 'linear'],
        ];
      })),
      [$('.antes', el), [fim, fim + 0.03], [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px)' }]],
      [$('.depois', el), [fim + 0.02, fim + 0.06], [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }]],
      [$('.plano-pe', el), [fim + 0.03, fim + 0.08], [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }]],
    ],
    mede() {
      const quadro = $('.plano-dias', el);
      xs = largo.matches ? cheias.map(({ d }) => quadro.offsetLeft + d.offsetLeft + d.offsetWidth / 2) : [];
      anda.style.left = largo.matches ? '0' : '';
    },
    /** Ele vai de dia em dia no compasso da rolagem: descansa um pouco em cima de cada um e pula pro próximo. */
    toca(q) {
      const u = prende((q - cai(0)) / passo, 0, cheias.length - 1);
      const i = Math.min(cheias.length - 1, Math.floor(u));
      const k = prende((u - i - 0.3) / 0.7, 0, 1);
      const s = k * k * (3 - 2 * k);
      const pulo = 4 * k * (1 - k);
      if (xs.length) {
        const x = xs[i] + ((xs[i + 1] ?? xs[i]) - xs[i]) * s;
        anda.style.transform = `translate(${x.toFixed(1)}px, ${(-30 * pulo).toFixed(1)}px)`;
      } else anda.style.transform = `translateY(${(-13 * pulo).toFixed(1)}px)`;
      const n = cheias.filter((_, i) => q >= cai(i)).length;
      if (n === feitos) return;
      // Um tranco no corpo dele a cada dia que encaixa. Voltando, um mais leve.
      if (feitos >= 0 && !reduzido() && tico.lugar === anda) {
        tico.peso.v = n > feitos ? 8 : 4;
        tico.acorda();
      }
      feitos = n;
      cheias.forEach(({ vaga }, i) => vaga.classList.toggle('cheia', i < n));
    },
  };
}

function lembrete(e) {
  const linha = e.data ? quando(e, hoje) : 'Sem dia, vira bilhete no mural.';
  const el = cria(`<article class="resposta solta resposta-lembrete"><i class="pouso"></i>${figurinha(desenhoDe(e.titulo))}<h3>${limpa(e.titulo)}</h3><p>${limpa(linha)}</p><p class="apoio">${e.hora ? 'Anotado. No app eu aviso na hora.' : 'Anotado.'}</p></article>`);
  return {
    el,
    pouso: $('.pouso', el),
    curta: true,
    cara: (q) => (q < 0.5 ? 'foco' : q < 0.85 ? 'piscadela' : 'parado'),
    pecas: [
      [$('.figurinha', el), [0.4, 0.52], [{ opacity: 0, transform: 'rotate(-20deg) scale(.6)' }, { opacity: 1, transform: 'rotate(6deg) scale(1.05)', offset: 0.65 }, { opacity: 1, transform: 'none' }], 'linear'],
      ...entraEmFila([...el.children].filter((n) => /^(H3|P)$/.test(n.tagName)), 0.44),
    ],
  };
}

const META = 45;
function estudo({ min, materia }) {
  const bateu = min >= META;
  const el = cria(`<article class="resposta solta"><i class="pouso"></i><h3>Somei ${tempo(min)} de ${limpa(materia)}.</h3><div class="trilho"><i></i></div><p class="apoio">${bateu ? 'Meta de 45 min batida.' : `Faltam ${META - min} min pra meta de 45.`}</p></article>`);
  const cheio = Math.min(1, min / META);
  return {
    el,
    pouso: $('.pouso', el),
    curta: true,
    cara: (q) => (q < 0.66 ? 'foco' : q < 0.85 ? (bateu ? 'feliz' : 'piscadela') : 'parado'),
    pecas: [[$('.trilho i', el), [0.44, 0.66], [{ transform: 'scaleX(0)' }, { transform: `scaleX(${cheio})` }]], ...entraEmFila([$('.apoio', el)], 0.6)],
  };
}

function simples(titulo, apoio, link) {
  const el = cria(`<article class="resposta solta"><i class="pouso"></i><h3>${titulo}</h3><p class="apoio">${apoio}</p>${link ? `<a class="link-botao" href="#${link[0]}">${link[1]}</a>` : ''}</article>`);
  $('a', el)?.addEventListener('click', (e) => {
    e.preventDefault();
    vaiPra(link[0]);
  });
  return { el, pouso: $('.pouso', el), curta: true, cara: () => 'parado', pecas: entraEmFila([...el.children].slice(1), 0.42) };
}

const responde = (p) =>
  p.tipo === 'plano' ? plano(p)
  : p.tipo === 'lembrete' ? lembrete(p)
  : p.tipo === 'estudo' ? estudo(p)
  : p.tipo === 'caiu' ? simples('Separei com a fonte do lado.', 'Tem português da FUVEST e três matérias do Enem.', ['caiu', 'Ver o que caiu mais'])
  : p.tipo === 'concurso' ? simples('Concurso eu monto no app.', 'Aqui no site eu conheço a FUVEST e o Enem.')
  : p.tipo === 'quanto' ? simples('Boa! Quanto tempo foi?', 'Fala tipo “estudei 40 min de português” que eu somo.')
  : p.tipo === 'oi' ? simples('Oi! O que a gente monta?', 'Pede uma semana de estudos, anota um lembrete ou conta quanto estudou.')
  : simples('Essa eu só respondo no app.', 'Aqui no site eu monto semana, anoto lembrete e somo o que você estudou.');

/* ---------- a linha do tempo ---------- */
const ESCREVE = [0.03, 0.2];
const MANDA = 0.23;
const PULA = 0.3;
const VOLTA = [0.83, 0.92];
const FIM = 0.95;
const SOLTA = 'cubic-bezier(.3,.1,.3,1)';
const tempo_ = new Mola(0, 0.34, 1);
let pedido = '';
let bolha;
let resposta;
let pecas = [];
let dono = false; // a pessoa está escrevendo, então a rolagem não mexe no campo
let auto = null;
let meio = 0; // quanto o campo sobe do rodapé pro meio da tela
let fora = 0; // quanto ele desce pra sumir
let sobe = 0; // quanto a bolha sobe pro Tico passar por baixo dela
let partida = null; // de onde o campo sai quando a pessoa manda um pedido
let lugar = noCampo;
let acesa = false; // longe da tela, as peças ficam soltas pra não pesar na rolagem das outras cenas
let cara = '';

const suave = (k) => k * k * (3 - 2 * k);
const trecho = (q, [a, b]) => prende((q - a) / (b - a), 0, 1);

/** Põe na mesa um pedido e a resposta dele, parados. A linha do tempo é que mostra. */
function prepara(texto) {
  pedido = texto;
  for (const { a } of pecas) a.cancel();
  resposta = responde(entendePedido(texto));
  bolha = cria(`<p class="fala-da-pessoa">${limpa(texto)}</p>`);
  fio.replaceChildren(bolha, resposta.el);
  mede();
}

function mede() {
  if (!resposta || !acesa) return;
  papo.classList.remove('apertado');
  papo.classList.toggle('apertado', fio.scrollHeight > fio.clientHeight + 1);
  const alto = papo.clientHeight;
  const cabe = titulo.offsetHeight + pe.offsetHeight;
  const vao = Math.min(alto * (largo.matches ? 0.19 : 0.2), 176);
  const topo = Math.max(largo.matches ? 96 : 84, (alto - cabe - vao) / 2);
  titulo.style.top = `${topo}px`;
  meio = topo + titulo.offsetHeight + vao - pe.offsetTop;
  fora = alto - pe.offsetTop + 150;
  resposta.mede?.();
  sobe = 0;
  resposta.pouso.style.removeProperty('--tam');
  if (!resposta.curta && largo.matches) {
    // Em tela baixa não cabe a bolha em cima dele, então ele encolhe um pouco.
    const tam = parseFloat(getComputedStyle(resposta.pouso).getPropertyValue('--tam'));
    const livre = resposta.el.offsetTop - bolha.offsetTop - bolha.offsetHeight;
    const teto = Math.max(0, bolha.offsetTop + pe.offsetHeight / 2 - 88);
    const cabe = Math.max(60, Math.min(tam, (livre + teto - 26) / 1.1));
    if (cabe < tam) resposta.pouso.style.setProperty('--tam', cabe.toFixed(0));
    sobe = prende(cabe * 1.1 + 26 - livre, 0, teto);
  }
  // A bolha nasce em cima do texto do campo e a resposta vem de baixo, no rastro dele.
  for (const { a } of pecas) a.cancel();
  const dx = pe.offsetLeft + form.offsetLeft + 26 - bolha.offsetLeft - 22;
  const dy = (y) => pe.offsetTop + y + form.offsetTop + form.offsetHeight / 2 - bolha.offsetTop - bolha.offsetHeight / 2 - pe.offsetHeight / 2;
  const de = dy(partida ?? meio);
  pecas = [
    [titulo, [MANDA - 0.02, MANDA + 0.07], [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-70px) scale(.96)' }]],
    [bolha, [MANDA, MANDA + 0.11], [{ opacity: 0, transform: `translate(${dx}px, ${de}px)` }, { opacity: 1, offset: 0.12 }, { opacity: 1, transform: 'none' }], 'cubic-bezier(.45,0,.15,1)'],
    [resposta.el, [MANDA + 0.03, MANDA + 0.18], [{ transform: `translateY(${Math.round(alto - resposta.el.offsetTop + 60)}px) rotate(3deg)` }, { transform: 'none' }]],
    ...resposta.pecas,
  ].map(([el, q, quadros, easing = SOLTA]) => {
    const a = el.animate(quadros, { duration: 1000, fill: 'both', easing });
    a.pause();
    return { a, q, el };
  });
  desenha(tempo_.x, true);
}

function desenha(q, tudo) {
  if (!resposta) return;
  if (partida !== null && q > MANDA + 0.12) {
    partida = null;
    queueMicrotask(mede);
  }
  for (const p of pecas) {
    const k = trecho(q, p.q);
    if (k === p.k && !tudo) continue;
    p.k = k;
    p.a.currentTime = k * 1000;
  }
  // O campo: escreve no meio, desce e sai quando manda, e volta no rodapé quando a resposta fica pronta.
  const sai = trecho(q, [MANDA, MANDA + 0.1]);
  const volta = trecho(q, VOLTA);
  const y0 = partida ?? meio;
  const y = volta > 0 ? fora * (1 - (1 - (1 - volta) ** 3)) : y0 + (fora - y0) * suave(sai);
  pe.style.transform = `translateY(${y.toFixed(1)}px)`;
  fio.style.transform = `translateY(${((pe.offsetHeight / 2) * (1 - suave(volta))).toFixed(1)}px)`;
  bolha.style.translate = `0 ${(-sobe * (1 - suave(volta))).toFixed(1)}px`;
  resposta.el.style.visibility = q > MANDA + 0.03 ? 'visible' : 'hidden';
  papo.classList.toggle('pronto', q >= DIAS_NA_LINHA[1] + 0.02);
  if (!dono) {
    const n = q >= MANDA ? 0 : Math.round(trecho(q, ESCREVE) * pedido.length);
    const texto = pedido.slice(0, n);
    if (campo.value !== texto) campo.value = texto;
    campo.placeholder = q >= VOLTA[0] ? 'Pede outra coisa' : 'O que a gente monta?';
  }
  form.classList.toggle('manda', q > MANDA - 0.022 && q < MANDA + 0.012);
  resposta.toca?.(q);

  const novo = q >= PULA ? resposta.pouso : noCampo;
  const jeito = q < ESCREVE[0] ? 'parado' : q < MANDA ? 'ouvindo' : q < 0.4 ? 'pensando' : resposta.cara(q);
  if (novo !== lugar) {
    lugar = novo;
    if (daVez('conversa')) tico.vai(lugar, { ritmo: 1.15 });
  }
  if (jeito !== cara) {
    cara = jeito;
    if (daVez('conversa')) tico.fica(cara);
  }
}

function anda(dt) {
  if (auto) {
    auto.ms += dt * 1000;
    const k = Math.min(1, auto.ms / auto.dura);
    const q = auto.de + (auto.ate - auto.de) * (0.35 * k + 0.65 * suave(k));
    scrollTo({ top: lugarDe('conversa', q), behavior: 'instant' });
    tempo_.poe(q);
    if (k === 1) auto = null;
  }
  tempo_.anda(dt);
  desenha(tempo_.x);
  if (auto || !tempo_.quieta) return;
  tempo_.poe(tempo_.alvo);
  desenha(tempo_.x);
  return false;
}
function acende(sim) {
  acesa = sim;
  papo.classList.toggle('acesa', sim);
  if (sim) return mede();
  for (const { a } of pecas) a.cancel();
  pecas = [];
}
function segue() {
  const sim = perto('conversa');
  if (sim !== acesa) {
    tempo_.poe(andou('conversa'));
    acende(sim);
  }
  if (auto || !acesa) return;
  const q = andou('conversa');
  if (reduzido()) {
    // Sem movimento, são dois quadros: o pedido e a resposta pronta.
    const passo = q < MANDA ? 0 : 1;
    if (tempo_.x !== passo) (tempo_.poe(passo), desenha(passo));
    return;
  }
  if (q === tempo_.alvo) return;
  tempo_.alvo = q;
  anima(anda);
}

/* ---------- a pessoa pede ---------- */
/** O pedido dela entra na mesma linha do tempo. A página desce sozinha enquanto ele monta, e rolar toma o controle de volta. */
async function pede(texto) {
  texto = texto.trim().replace(/\s+/g, ' ');
  if (!texto) return campo.focus();
  fala('');
  dono = false;
  auto = null;
  fio.setAttribute('aria-live', 'polite');
  const atual = new DOMMatrix(getComputedStyle(pe).transform).m42;
  if (tempo_.x > MANDA + 0.05 && !reduzido()) {
    if (daVez('conversa')) tico.vai(noCampo, { ritmo: 1.6 });
    await Promise.all([...fio.children].map((e) => move(e, [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -30px' }], { duration: 180, fill: 'forwards' })));
  }
  lugar = noCampo;
  tempo_.poe(MANDA);
  partida = atual;
  prepara(texto);
  if (reduzido()) {
    partida = null;
    scrollTo({ top: lugarDe('conversa', FIM), behavior: 'instant' });
    tempo_.poe(1);
    return mede();
  }
  scrollTo({ top: lugarDe('conversa', MANDA), behavior: 'instant' });
  auto = { de: MANDA, ate: FIM, ms: 0, dura: resposta.curta ? 2600 : 4200 };
  anima(anda);
}
const solta = () => {
  if (!auto) return;
  auto = null;
  tempo_.alvo = andou('conversa');
};
for (const s of ['wheel', 'touchmove']) addEventListener(s, solta, { passive: true });
addEventListener('keydown', (e) => /^(Arrow(Up|Down)|Page|Home|End)/.test(e.key) && solta());

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const texto = campo.value || (tempo_.x < MANDA ? pedido : '');
  if (matchMedia('(pointer: coarse)').matches) campo.blur();
  pede(texto);
});
for (const b of $$('button', ideias)) b.addEventListener('click', () => pede(b.dataset.pede));
// Quem chega pelo teclado com o campo guardado vê ele voltar.
pe.addEventListener('focusin', () => {
  if (!auto && tempo_.x > MANDA && tempo_.x < VOLTA[1]) scrollTo({ top: lugarDe('conversa', FIM), behavior: reduzido() ? 'instant' : 'smooth' });
});
campo.addEventListener('blur', () => {
  if (!campo.value) dono = false;
});
let ouvindo;
campo.addEventListener('input', () => {
  dono = true;
  if (!daVez('conversa') || !campo.value) return;
  tico.fica('ouvindo');
  clearTimeout(ouvindo);
  ouvindo = setTimeout(() => daVez('conversa') && tico.nome === 'ouvindo' && tico.fica('parado'), 1400);
});

prepara('Monta minha semana pro Enem');
aoMedir(mede);

cena('conversa', {
  pouso: () => lugar,
  chega: () => tico.fica(cara || 'parado'),
  rola: segue,
});
