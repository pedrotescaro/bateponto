// Percorre o app no Chrome, tira print de cada passo e roda o axe.
// Uso: com `npx expo start` ligado, `npm run telas [tamanho|tudo] [materiaManual|conversa|cartas|abertura|registro|registroExtra|hoje|plano|provas|duasProvas|lembretes|dedo|semLista|apuros|pecas]`, com vírgula pra mais de uma parte. Os prints vão pra `telas/`.
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { resolve, sep } from 'node:path';

import { chromium } from 'playwright-core';

const BASE = process.env.BASE ?? 'http://localhost:8081';
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
mkdirSync('telas', { recursive: true });
const problemas = [];

const TAMANHOS = [
  { nome: 'celular', viewport: { width: 390, height: 844 } },
  // Telas em alta pro site: `npm run telas site hoje,plano,provas,lembretes`.
  { nome: 'site', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
  { nome: 'pequeno', viewport: { width: 360, height: 640 } },
  // Mesma largura de um celular com tudo 30% maior.
  { nome: 'grande130', viewport: { width: 300, height: 650 } },
  { nome: 'computador', viewport: { width: 1280, height: 800 } },
  { nome: 'reduzido', viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' },
];

const navegador = await chromium.launch({ channel: 'chrome', headless: true });

/** Uma aba nova, com o relógio que dá pra adiantar: `pula('2026-12-31T10:00')`. */
async function abre({ nome, ...opcoes }) {
  const contexto = await navegador.newContext({ ...opcoes, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
  // Roda o export de produção sem abrir servidor nem fazer pedidos externos.
  if (process.env.TESTE_DIST === '1') {
    const pasta = resolve('dist');
    await contexto.route('**/*', async rota => {
      const url = new URL(rota.request().url());
      if (url.origin !== BASE) return rota.abort();
      const pagina = rota.request().resourceType() === 'document';
      const path = resolve(pasta, pagina ? 'index.html' : decodeURIComponent(url.pathname.slice(1)));
      if (!path.startsWith(pasta + sep)) return rota.abort();
      const headers = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' };
      return rota.fulfill({path,headers});
    });
  }
  await contexto.addInitScript(() => {
    const Certo = Date;
    let salto = Number(localStorage.getItem('salto') ?? 0);
    globalThis.pulaPara = (quando) => {
      salto = new Certo(quando).getTime() - Certo.now();
      localStorage.setItem('salto', String(salto));
    };
    globalThis.Date = class extends Certo {
      constructor(...a) {
        if (a.length) super(...a);
        else super(Certo.now() + salto);
      }
      static now = () => Certo.now() + salto;
    };
    // Pros apuros: `atraso` deixa o banco lento e `quebra` faz falhar a gravação que tiver esse texto.
    const manda = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (m, ...resto) {
      const { atraso, quebra } = localStorage;
      const vai = quebra ? structuredClone(m) : m;
      const troca = (o) => {
        for (const k in o) {
          if (typeof o[k] === 'string') o[k] = o[k].replaceAll(quebra, 'INTO nao_existe');
          else if (o[k] && typeof o[k] === 'object') troca(o[k]);
        }
      };
      if (quebra) troca(vai);
      if (atraso) setTimeout(() => manda.call(this, vai, ...resto), Number(atraso));
      else manda.call(this, vai, ...resto);
    };
  });
  const p = await contexto.newPage();
  p.setDefaultTimeout(20000);
  p.setDefaultNavigationTimeout(60000);
  p.on('pageerror', (e) => problemas.push(`${nome}: erro ${e.message}`));
  p.on('console', (m) => {
    if (m.type() === 'error') problemas.push(`${nome}: console ${m.text().slice(0, 200)}`);
  });
  const foto = async (tela, espera = 1300) => {
    await p.waitForTimeout(espera);
    await p.screenshot({ path: `telas/${nome}-${tela}.png` });
    const lado = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (lado > 0) problemas.push(`${nome} ${tela}: passa ${lado}px pro lado`);
    // `eval` do navegador: o axe entra só na página de teste.
    await p.evaluate(axe);
    const r = await p.evaluate(() => globalThis.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }));
    // O rótulo do quadro da meta é branco no blush por escolha do Pedro. Vale 3, não 4,5.
    const escolhido = (n) => n.any[0]?.id === 'color-contrast' && n.html.includes('data-testid="rotulo-da-meta"') && n.any[0].data.contrastRatio >= 3;
    for (const v of r.violations) v.nodes = v.nodes.filter((n) => !escolhido(n));
    for (const v of r.violations.filter((x) => x.nodes.length)) problemas.push(`${nome} ${tela}: ${v.id}: ${v.nodes.map((n) => `${n.target} ${n.any[0]?.message ?? ''}`).join(' | ').slice(0, 260)}`);
  };
  const botao = (n) => p.getByRole('button', { name: n, exact: true });
  const marca = (papel, n) => p.getByRole(papel, { name: n }).click();
  const tem = async (texto) => p.getByText(texto, { exact: false }).first().waitFor({ timeout: 15000 }).catch(() => problemas.push(`${nome}: não achei "${texto}"`));
  const pula = async (quando) => {
    await p.evaluate((q) => globalThis.pulaPara(q), quando);
    await p.waitForTimeout(350);
  };
  return { contexto, p, foto, botao, marca, tem, pula, nome };
}

async function abertura({ p, foto, botao, marca, nome }) {
  await p.goto(BASE + '/');
  await botao('Bora começar').waitFor();
  await foto('1-oi');
  await botao('Bora começar').click();
  await p.getByLabel('Seu nome').waitFor();
  await foto('2-nome-vazio');
  await p.getByLabel('Seu nome').fill('Bia');
  await foto('2-nome');
  await botao('Continuar').click();
  await foto('3-objetivo');
  await marca('radio', /^Concurso/);
  await foto('3-objetivo-escolhido');
  await botao('Continuar').click();
  await foto('4-prova');
  await p.getByLabel('Buscar prova').fill('cetesb');
    await marca('radio', /^CETESB/);
  await p.getByLabel('Buscar cargo').fill('engenharia quimica');
  await p.getByRole('radio',{name:/Engenharia Química/}).waitFor();
  await p.getByLabel('Buscar cargo').fill('sistemas');
  await marca('radio', /^Analista de TI, Sistemas/);
  await foto('4-prova-escolhida');
  // Fechar no meio e voltar cai no mesmo passo, com as respostas.
  await p.reload();
  await p.getByRole('radio', { name: /^Analista de TI, Sistemas/ }).waitFor();
  await botao('Continuar').click();
  await marca('switch', /^quarta/);
  await foto('5-tempo');
  await botao('Continuar').click();
  await marca('checkbox', 'Falta tempo');
  await marca('checkbox', 'O celular me distrai');
  await foto('6-atrapalha');
  await botao('Ver meu plano').click();
  await foto('6-plano');
  await botao('Somar 30 min de fora').click();
  await p.getByText(/Meta batida!/).waitFor();
  await foto('6-exemplo');
  await botao('Montar meu cartão').click();
  await foto('7-ponto');
  const tico = botao('Carimbar o primeiro ponto');
  await tico.scrollIntoViewIfNeeded();
  const caixa = await tico.boundingBox();
  await p.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
  await p.mouse.down();
  await p.waitForTimeout(120);
  await p.mouse.up();
  await p.getByText('Segura mais um tiquinho.').waitFor();
  await p.mouse.down();
  await p.waitForTimeout(600);
  await p.screenshot({ path: `telas/${nome}-7-segurando.png` });
  await p.mouse.up();
  await p.getByText('Agora é um dia por vez', { exact: false }).waitFor();
  await foto('7-batido');
  await botao('Abrir meu cartão').click();
  await foto('8-entrada');
  await entraNoTeste(p,botao);
  await p.getByText('Cartão da semana').waitFor();
  await foto('8-hoje');
  // Quem já terminou não vê a abertura de novo.
  await p.goto(BASE + '/');
  await p.getByText('Cartão da semana').waitFor();
}

/** A abertura no menor caminho, sem foto. */
function simulaTico() {
  const dados = new Map();
  return ({conta, conhecidas, mudancas}) => {
    if (conta !== '00000000-0000-4000-8000-000000000001') throw Error('Conta inválida');
    for (const {chave,valor} of mudancas) {
      const anterior = dados.get(chave);
      if (!anterior || (anterior.valor !== null && (conhecidas[chave] === anterior.versao || valor === null || valor === false)))
        dados.set(chave, {chave, valor, versao:(anterior?.versao ?? 0)+1, quando:Date.now()});
    }
    return [...dados.values()].filter(d => d.versao !== conhecidas[d.chave] || mudancas.some(m=>m.chave===d.chave));
  };
}
async function entraNoTeste(p,botao) {
  const memoria = simulaTico();
  await p.route('**/rpc/sincronizar_tico*',route=>route.fulfill({json:memoria(route.request().postDataJSON())}));
  await p.route('**/auth/v1/token*',route=>route.fulfill({json:{
    user:{id:'00000000-0000-4000-8000-000000000001',email:'bia@example.invalid',aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{}},
    access_token:'teste',token_type:'bearer',expires_in:3600,refresh_token:'teste'
  }}));
  await p.getByLabel('E-mail',{exact:true}).fill('bia@example.invalid');
  await p.getByLabel('Senha',{exact:true}).fill('teste-apenas-local');
  await botao('Entrar').click();
}
async function atalho({ p, botao, marca, pula }, semProva = false, entrar = true) {
  await p.goto(BASE + '/');
  await botao('Bora começar').waitFor();
  await pula('2026-12-29T10:00');
  await botao('Bora começar').click();
  await p.getByLabel('Seu nome').fill('Bia');
  await botao('Continuar').click();
  await marca('radio', semProva === 'enem' ? /^Enem/ : semProva ? /^Só me organizar/ : /^Concurso/);
  await botao('Continuar').click();
  if (semProva === 'enem') await botao('Continuar').click();
  if (!semProva) {
    await p.getByLabel('Buscar prova').fill('cetesb');
    await marca('radio', /^CETESB/);
    await marca('radio', /^Analista de TI, Sistemas/);
    await botao('Continuar').click();
  }
  await marca('switch', /^sexta/);
  await botao('Continuar').click();
  await marca('checkbox', 'Falta tempo');
  await botao('Ver meu plano').click();
  await botao('Montar meu cartão').click();
  await botao('Prefiro só tocar').click();
  await botao('Abrir meu cartão').click();
  await botao('Continuar com Google').waitFor();
  await botao('Continuar com Apple').waitFor();
  if(!entrar)return;
  await entraNoTeste(p,botao);
  await p.getByText('Cartão da semana').waitFor();
}

async function hoje(t) {
  const { p, foto, botao, marca, tem, pula, nome } = t;
  await atalho(t);
  await foto('hoje-1-primeiro');
  await tem('Esse foi por montar o plano.');
  if (nome === 'pequeno' || nome === 'grande130') {
    // Tela baixa: o botão principal tem que caber acima da barra, sem rolar.
    const [b, a] = [await botao('Estudar mais').boundingBox(), await p.getByRole('tab', { name: 'Poc' }).boundingBox()];
    if (b.y + b.height > a.y) problemas.push(`${nome}: a barra cobre ${Math.round(b.y + b.height - a.y)}px do botão principal`);
  }

  // Dia seguinte, em aberto.
  await pula('2026-12-30T10:00');
  await p.reload();
  await tem('Bora, ');
  await foto('hoje-2-aberto');
  await p.screenshot({ path: `telas/${nome}-hoje-2-inteira.png`, fullPage: true });
  await botao('Ver outra sugestão').click();
  await p.getByRole('button', { name: /^Pôr .* em hoje$/ }).click();
  await p.getByRole('checkbox').first().waitFor();
  await botao('Anotar um lembrete').click();
  await p.getByLabel('O que é').fill('Pagar a inscrição');
  await p.getByLabel('Que horas (se tiver)').fill('2575');
  await foto('hoje-3-lembrete-erro');
  await p.getByLabel('Que horas (se tiver)').fill('1830');
  await botao('Anotar').click();
  await p.getByRole('checkbox', { name: 'Pagar a inscrição' }).waitFor();
  await p.waitForTimeout(500);
  await p.getByRole('checkbox', { name: 'Pagar a inscrição' }).scrollIntoViewIfNeeded();
  await foto('hoje-3-listas');

  // O relógio: começa pelo tópico, sai, volta e guarda 12 minutos.
  await p.getByRole('button', { name: /^Estudar .* agora$/ }).click();
  await foto('hoje-4-foco');
  await pula('2026-12-30T10:12:30');
  await tem('pro carimbo');
  await botao('Voltar pro cartão').click();
  await tem('Relógio ');
  await foto('hoje-4-andando');
  await p.reload();
  // Toque duplo no parar não pode guardar em dobro.
  await botao('Parar e guardar').dblclick();
  await tem('Mais 12 min no cartão.');
  await foto('hoje-5-faltam');
  await tem('12 min de 3h');

  // Não deu, jogar pra amanhã, desfazer e desmarcar.
  await botao('Não bati').click();
  await tem('não deu');
  await foto('hoje-6-nao');
  await botao('Jogar pra amanhã').click();
  await tem('Amanhã ficou com');
  await foto('hoje-6-passou');
  await botao('Desfazer').click();
  await botao('Jogar pra amanhã').waitFor();
  await botao('Desmarcar').click();

  // O que foi jogado pra amanhã sobrevive a mudar só o horário.
  await botao('Não bati').click();
  await botao('Jogar pra amanhã').click();
  await tem('Amanhã ficou com');
  await botao('Mudar a meta').click();
  await botao('Mais tarde').click();
  await botao('Guardar a meta').click();
  await p.getByRole('button', { name: /^quinta.*1h18/ }).or(p.getByLabel(/^quinta.*1h18/)).first().waitFor();
  await botao('Desmarcar').click();

  // Passa da meta com o relógio andando, e o Tico carimba na volta.
  await botao('Começar').click();
  await pula('2026-12-30T11:20');
  await tem('Meta batida.');
  await foto('hoje-7-meta');
  await botao('Parar e guardar').click();
  await tem('Ponto ');
  await tem('batido');
  await foto('hoje-8-batido');

  // Corrigir um dia, mudar a meta.
  await p.getByRole('button', { name: /^terça/ }).click();
  await foto('hoje-9-corrigir');
  await marca('radio', /^Não bati/);
  await botao('Guardar').click();
  await p.getByRole('button', { name: /^terça.*não bateu/ }).waitFor();
  await botao('Mudar a meta').click();
  await botao('Mais tempo').click();
  await foto('hoje-9-meta');
  await botao('Guardar a meta').click();
  await p.waitForTimeout(500);

  // Dia seguinte aberto com um lembrete de ontem, relógio esquecido e folga.
  await pula('2026-12-31T08:00');
  await p.reload();
  await tem('De ontem');
  await botao('Começar').click();
  await pula('2026-12-31T13:00');
  await botao('Parar e guardar').click();
  await tem('sem parar');
  await foto('hoje-10-esquecido');
  await botao('Esqueci ligado, não conta').click();
  await botao('Começar').waitFor();
  await pula('2027-01-01T09:00');
  await p.reload();
  await tem('folga');
  await foto('hoje-11-folga');

  // As outras abas, e a pressa.
  for (const aba of ['Plano', 'Poc', 'Provas', 'Lembretes']) {
    await p.getByRole('tab', { name: aba }).click();
    await foto(`aba-${aba.toLowerCase()}`, 1000);
  }
  for (const aba of ['Hoje', 'Provas', 'Plano', 'Hoje', 'Poc', 'Hoje']) {
    await p.getByRole('tab', { name: aba }).click();
    await p.waitForTimeout(70);
  }
  await foto('aba-pressa');
  await tem('Cartão da semana');
  if (!p.url().endsWith('/hoje')) problemas.push(`${nome}: a pressa parou em ${p.url()}`);
}

/** Segura o bloco, leva `pontos` pra baixo e solta. `noMeio` roda com ele ainda na mão. */
async function arrasta(p, bloco, pontos, noMeio) {
  await bloco.scrollIntoViewIfNeeded();
  await p.waitForTimeout(250);
  let c = await bloco.boundingBox();
  // Longe da beirada de baixo, senão a página anda junto e o bloco vai mais longe. Isso quem testa é a parte `dedo`.
  if (c.y + pontos + 20 > p.viewportSize().height - 180) {
    await bloco.evaluate((e) => {
      e.style.scrollMarginTop = '130px';
      e.scrollIntoView({ block: 'start' });
    });
    await p.waitForTimeout(400);
    c = await bloco.boundingBox();
  }
  const [x, y] = [c.x + 60, c.y + Math.min(20, c.height / 2)];
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.waitForTimeout(320);
  await p.mouse.move(x, y + pontos, { steps: 12 });
  await p.waitForTimeout(260);
  await noMeio?.();
  // Depois de solto ele só assenta. Não pode voltar pra onde estava nem por um instante.
  const caminho = bloco.evaluate((e) => new Promise((pronto) => {
    const [l, t0] = [[], performance.now()];
    const olha = () => {
      l.push(e.getBoundingClientRect().top);
      if (performance.now() - t0 < 700) requestAnimationFrame(olha);
      else pronto(l);
    };
    olha();
  }));
  await p.mouse.up();
  const l = await caminho;
  const [solto, fim] = [l[0], l[l.length - 1]];
  const fora = Math.max(...l.map((t) => Math.max(Math.min(solto, fim) - t, t - Math.max(solto, fim))));
  if (fora > 24) problemas.push(`arrastar: depois de solto o bloco passou ${Math.round(fora)} pra fora do caminho`);
}

async function plano(t) {
  const { p, foto, botao, marca, tem, pula, nome } = t;
  const estudo = (n) => p.getByRole('button', { name: n });
  /** O começo de cada bloco da tela, na ordem do dia. */
  const horas = async () => (await p.getByRole('button', { name: /\d\d:\d\d às \d\d:\d\d/ }).evaluateAll((l) => l.map((e) => e.getAttribute('aria-label').match(/(\d\d:\d\d) às (\d\d:\d\d)/).slice(1)))).sort();
  const confere = async (onde, certo) => {
    await p.waitForTimeout(700);
    const l = (await horas()).map((h) => h[0]);
    if (JSON.stringify(l) !== JSON.stringify(certo)) problemas.push(`${nome} plano: ${onde}: esperava ${certo}, veio ${l}`);
  };
  await atalho(t);
  await pula('2026-12-30T10:00');
  await p.reload();
  await p.getByRole('tab', { name: 'Plano' }).click();
  await foto('plano-1-vazio');

  // Montar, desfazer e montar de novo, com toque duplo. Não pode pôr em dobro.
  await botao('Montar a semana').click();
  await tem('Pus 3 estudos na semana.');
  await botao('Desfazer').click();
  await botao('Montar a semana').dblclick();
  await tem('Pus 3 estudos na semana.');
  await foto('plano-2-semana');
  await confere('montar', ['19:00', '19:00', '19:00']);

  // Dia, com um estudo novo digitado que cai em cima do outro.
  await estudo(/^Hoje, quarta/).click();
  await foto('plano-3-dia');
  await botao('Pôr um estudo às 20:00').click();
  await foto('plano-4-novo');
  await p.getByLabel('O que é').fill('Simulado de português');
  await p.getByLabel('Matéria (se tiver)').fill('Língua Portuguesa');
  await marca('radio', 'Questões');
  await p.getByRole('button', { name: 'Mais tempo' }).click();
  for (let i = 0; i < 4; i++) await p.getByRole('button', { name: 'Mais cedo', exact: true }).click();
  await tem('1 estudo vai um pouco mais pra frente.');
  await foto('plano-4-preenchido');
  await botao('Pôr no plano').dblclick();
  await confere('pôr em cima', ['19:00', '20:15']);

  // Partes do estudo.
  await estudo(/^Simulado de português/).click();
  for (const parte of ['Ler o resumo', 'Fazer dez questões']) {
    await p.getByPlaceholder('Ler o resumo').fill(parte);
    await p.getByPlaceholder('Ler o resumo').press('Enter');
    await p.getByRole('checkbox', { name: parte }).waitFor();
  }
  await p.getByRole('checkbox', { name: 'Ler o resumo' }).click();
  await foto('plano-5-partes');
  await botao('Fechar').click();
  await botao('Fechar').waitFor({ state: 'detached' });

  // Arrastar. Na tela, 15 minutos são 22 pontos.
  const escala = 22;
  await arrasta(p, estudo(/^Simulado de português/), escala * 3, () => p.screenshot({ path: `telas/${nome}-plano-6-arrastando.png` }));
  await tem('Simulado de português: 19:45');
  await confere('arrastar pra baixo', ['19:45', '21:00']);
  await foto('plano-7-soltou');
  await botao('Desfazer').click();
  await confere('desfazer', ['19:00', '20:15']);
  // Pra cima do outro: troca de lugar.
  await arrasta(p, estudo(/^Simulado de português/), escala * 9);
  await confere('passar pra depois', ['20:15', '21:15']);
  await arrasta(p, estudo(/^Simulado de português/), 0);
  await p.waitForTimeout(400);
  if (await botao('Fechar').count()) problemas.push(`${nome} plano: segurar e soltar abriu a gaveta`);
  await confere('segurar sem mexer', ['20:15', '21:15']);
  await botao('Ver mais cedo').click();
  await foto('plano-8-mais-cedo');

  // Sem hora vai pra lista de baixo e volta.
  await estudo(/^Simulado de português/).click();
  await botao('Mudar').click();
  await botao('Deixar sem hora').click();
  await botao('Guardar').click();
  await tem('Falta pôr no dia');
  await foto('plano-9-sem-hora');
  await p.getByRole('button', { name: /^Pôr Simulado de português no próximo/ }).click();
  await p.getByText('Falta pôr no dia').waitFor({ state: 'detached' });

  // Feito, e o dia de ontem.
  await estudo(/^Simulado de português/).click();
  await botao('Já fiz').click();
  await foto('plano-10-feito');
  await p.getByRole('radio', { name: /^terça/ }).click();
  await foto('plano-11-passado');
  await botao('Voltar pra hoje').click();
  for (let i = 0; i < 5; i++) await botao('Dia seguinte').click();
  await tem('Daqui a 5 dias');
  await foto('plano-12-outra-semana');

  // Mês, e o da prova.
  await marca('radio', 'Mês');
  await foto('plano-13-mes');
  await botao('Mês seguinte').click();
  await botao('Mês seguinte').click();
  await tem('Março');
  await foto('plano-14-prova');
  await botao('Voltar pra hoje').click();
  await foto('plano-15-mes-cheio');
  // Os blocos continuam lá depois de fechar, e o Hoje mostra os de hoje.
  await p.reload();
  await foto('plano-16-de-volta');
  await estudo(/^Hoje, quarta/).click();
  await estudo(/^Linguagens/).click();
  await botao('Estudar agora').click();
  await botao('Parar e guardar').waitFor();
  if (!p.url().endsWith('/hoje')) problemas.push(`${nome} plano: estudar agora parou em ${p.url()}`);

  await tem('Linguagens');
}

/** O plano com o dedo na tela e com o aparelho sem deixar guardar. */
async function dedo(t) {
  const { contexto, p, foto, botao, marca, tem, pula, nome } = t;
  await atalho(t);
  await pula('2026-12-30T10:00');
  await p.reload();
  await p.getByRole('tab', { name: 'Plano' }).click();
  await botao('Montar a semana').click();
  await tem('Pus 3 estudos na semana.');
  await marca('radio', 'Dia');
  const bloco = p.getByRole('button', { name: /^Linguagens/ });
  const hora = async () => (await bloco.getAttribute('aria-label')).match(/\d\d:\d\d/)[0];
  const confere = async (onde, certo) => {
    await p.waitForTimeout(700);
    if ((await hora()) !== certo) problemas.push(`${nome} dedo: ${onde}: esperava ${certo}, veio ${await hora()}`);
  };
  const cdp = await contexto.newCDPSession(p);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const toca = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  /** Põe o dedo no bloco, espera, anda e tira. Devolve quanto o bloco saiu do lugar por causa da rolagem. */
  const passa = async (espera, pontos, segura = 0) => {
    await bloco.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await p.waitForTimeout(700);
    const c = await bloco.boundingBox();
    const [x, y] = [c.x + 50, c.y + 20];
    const topo = await p.evaluate(rolado);
    // Sem esperar resposta a cada passo: com a máquina ocupada, a espera sozinha já viraria "segurar".
    const passos = [toca('touchStart', x, y)];
    if (espera) await p.waitForTimeout(espera);
    for (let i = 1; i <= 10; i++) {
      passos.push(toca('touchMove', x, y + (pontos * i) / 10));
      if (espera) await p.waitForTimeout(16);
    }
    await Promise.all(passos);
    await p.waitForTimeout(120);
    await p.waitForTimeout(segura);
    const andou = (await p.evaluate(rolado)) - topo;
    await toca('touchEnd');
    return andou;
  };
  const rolado = () => Math.max(...[...document.querySelectorAll('div')].filter((e) => e.scrollHeight > e.clientHeight + 40 && getComputedStyle(e).overflowY !== 'visible' && getComputedStyle(e).overflowY !== 'hidden').map((e) => e.scrollTop), 0);

  // Passar o dedo rápido é rolar a página. O bloco não vem junto.
  const rolou = await passa(0, -90);
  if (rolou < 20) problemas.push(`${nome} dedo: passar o dedo em cima do bloco não rolou a página (${rolou})`);
  await confere('rolar', '19:00');
  // Segurar levanta o bloco, e aí a página fica parada.
  const parada = await passa(330, 44);
  if (Math.abs(parada) > 2) problemas.push(`${nome} dedo: a página rolou ${parada} com o bloco na mão`);
  await confere('segurar e levar', '19:30');

  // Não deu pra guardar: o bloco volta sozinho pra onde estava.
  await p.evaluate(() => (localStorage.quebra = 'UPDATE blocos'));
  await passa(330, 66);
  await tem('não deixou guardar');
  await confere('não guardou', '19:30');
  await foto('dedo-1-nao-guardou');
  await p.evaluate(() => localStorage.removeItem('quebra'));

  // Perto da beirada de baixo, a página anda junto.
  const altura = p.viewportSize().height;
  const beira = await passa(330, altura * 0.42, 500);
  if (beira < 20) problemas.push(`${nome} dedo: a página não andou na beirada (${beira})`);
  await tem('Linguagens (.NET, PHP, P…: 2');

  // O formulário não some com o que a pessoa escreveu.
  await botao('Dia seguinte').click();
  await p.getByRole('button', { name: /^Pôr um estudo às/ }).click();
  await p.getByLabel('O que é').fill('Não pode sumir');
  await p.evaluate(() => (localStorage.quebra = 'INTO blocos'));
  await botao('Pôr no plano').click();
  await tem('não deixou guardar');
  await p.waitForTimeout(500);
  if ((await p.getByLabel('O que é').inputValue()) !== 'Não pode sumir') problemas.push(`${nome} dedo: o formulário perdeu o texto`);
  await p.evaluate(() => localStorage.removeItem('quebra'));
  await botao('Pôr no plano').click();
  await p.getByRole('button', { name: /^Não pode sumir/ }).waitFor();

  // Pressa: dia, semana e mês um em cima do outro. Sobra só o último.
  for (const v of ['Semana', 'Mês', 'Dia', 'Mês', 'Semana']) {
    await marca('radio', v);
    await p.waitForTimeout(70);
  }
  for (let i = 0; i < 4; i++) await botao(i % 2 ? 'Semana anterior' : 'Semana seguinte').click();
  await foto('dedo-2-pressa');
  const titulos = await p.getByRole('heading').allInnerTexts();
  if (titulos.filter((x) => /semana/.test(x)).length !== 1) problemas.push(`${nome} dedo: depois da pressa sobrou ${JSON.stringify(titulos)}`);

  // Dois dias depois, o que ficou pra trás espera embaixo do dia, com a data de onde veio.
  await pula('2027-01-02T09:00');
  await p.reload();
  await p.getByRole('tab', { name: 'Plano' }).click();
  await marca('radio', 'Dia');
  await tem('Falta pôr no dia');
  await tem('De 30/12');
  await p.getByText('Falta pôr no dia').scrollIntoViewIfNeeded();
  await foto('dedo-3-atrasados');
  await p.getByRole('button', { name: /^Pôr Linguagens .* no próximo/ }).click();
  await p.getByRole('button', { name: /^Linguagens.*às/ }).waitFor();
  await p.getByRole('button', { name: /^Linguagens.*às/ }).click();
  await botao('Tirar do plano').click();
  await p.getByRole('button', { name: /^Linguagens/ }).waitFor({ state: 'detached' });
  await botao('Desfazer').click();
  await p.getByRole('button', { name: /^Linguagens.*às/ }).waitFor();
}

/** Sem lista de tópicos não tem o que montar: a pessoa põe cada estudo. */
async function semLista(t) {
  const { p, foto, botao, marca, tem, pula, nome } = t;
  await atalho(t, true);
  await pula('2026-12-30T10:00');
  await p.reload();
  await p.getByRole('tab', { name: 'Plano' }).click();
  await tem('Toca num dia que eu anoto.');
  if (await botao('Montar a semana').count()) problemas.push(`${nome} sem lista: ofereceu montar sem ter o que pôr`);
  await foto('sem-lista-1-semana');
  await marca('radio', 'Dia');
  await p.waitForTimeout(900);
  // Tocar num horário vazio abre o formulário já nele. O 21:30 fica meia hora abaixo do 21:00.
  await p.getByText('21:00').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(500);
  const nove = await p.getByText('21:00').boundingBox();
  await p.mouse.click(nove.x + 150, nove.y + 10 + 44 + 6);
  await tem('21:30');
  await p.getByLabel('O que é').fill('Violão');
  await foto('sem-lista-2-novo');
  await botao('Pôr no plano').click();
  await p.getByRole('button', { name: /^Violão.*21:30 às/ }).waitFor();
  await foto('sem-lista-3-dia');
  await marca('radio', 'Mês');
  await tem('Sem matéria');
  await foto('sem-lista-4-mes');
}

async function apuros(t) {
  const { contexto, p, foto, botao, tem, pula, nome } = t;
  await atalho(t);
  await pula('2026-12-30T10:00');

  // Banco lento.
  await p.evaluate(() => (localStorage.atraso = '90'));
  await p.reload();
  await tem('Pegando');
  await foto('apuro-1-abrindo', 500);
  await botao('Começar').waitFor();
  await p.evaluate(() => localStorage.removeItem('atraso'));

  // Sem internet, com o app já aberto, tudo continua.
  await contexto.setOffline(true);
  const escreve = async (titulo) => {
    await p.getByRole('button', { name: /^Anotar/ }).click();
    await p.getByLabel('O que é').fill(titulo);
    await botao('Anotar').click();
  };
  await escreve('Sem internet');
  await p.getByRole('checkbox', { name: 'Sem internet' }).waitFor();
  await contexto.setOffline(false);

  // O aparelho não deixa guardar: avisa e não perde o que a pessoa escreveu.
  await p.evaluate(() => (localStorage.quebra = 'INTO lembretes'));
  await escreve('Não pode sumir');
  await tem('não deixou guardar');
  await foto('apuro-2-nao-guardou');
  await p.evaluate(() => localStorage.removeItem('quebra'));
  await botao('Anotar').click();
  await p.getByRole('checkbox', { name: 'Não pode sumir' }).waitFor();

  // Falhou ao parar: o relógio continua, com o tempo todo.
  await pula('2026-12-30T10:00');
  await botao('Começar').click();
  await pula('2026-12-30T10:20:40');
  await p.evaluate(() => (localStorage.quebra = 'INTO sessoes'));
  await botao('Parar e guardar').click();
  await tem('não deixou guardar');
  await botao('Abrir o relógio').click();
  await p.evaluate(() => localStorage.removeItem('quebra'));
  await botao('Parar e guardar').click();
  await tem('Mais 20 min no cartão.');

  // Mexer no meio do movimento: abre e fecha a gaveta, entra e sai do foco, troca de aba durante a carimbada.
  for (let i = 0; i < 2; i++) {
    await botao('Mudar a meta').click();
    await p.waitForTimeout(90);
    await botao('Fechar').click({ force: true });
    // A gaveta ainda está subindo, e o clique pode cair fora do x. Aí vale um clique que não erra: se nem ele fechar, ela travou.
    const fechou = () => botao('Fechar').waitFor({ state: 'detached', timeout: 3000 }).then(() => true, () => false);
    if (!(await fechou())) {
      console.log(`${nome}: o clique com a gaveta andando não pegou no x`);
      await p.screenshot({ path: `telas/${nome}-apuro-gaveta.png` });
      await botao('Fechar').evaluate((e) => e.click());
      if (!(await fechou())) problemas.push(`${nome}: a gaveta travou aberta`);
    }
  }
  await botao('Bati').click();
  await p.waitForTimeout(250);
  await p.getByRole('tab', { name: 'Plano' }).click();
  await p.waitForTimeout(120);
  await p.getByRole('tab', { name: 'Hoje' }).click();
  await foto('apuro-3-pressa');
  await tem('batido');
  await botao('Desmarcar').click();
  await botao('Bati').click();
  await p.waitForTimeout(500);
  await botao('Estudar mais').click();
  await foto('apuro-4-relogio-na-carimbada');
  await tem('Agora');

  // Outra aba do navegador segura o banco.
  const outra = await contexto.newPage();
  await outra.goto(BASE + '/');
  await outra.getByText('Tentar de novo').waitFor().catch(() => problemas.push(`${nome}: a segunda aba não explicou o que houve`));
  await outra.waitForTimeout(900);
  await outra.screenshot({ path: `telas/${nome}-apuro-5-nao-abriu.png` });
  await p.close();
  await outra.getByRole('button', { name: 'Tentar de novo' }).click();
  await outra.getByText('Agora').waitFor().catch(() => problemas.push(`${nome}: tentar de novo não resolveu`));
  await outra.close();
}

async function pecas({ p, foto, botao, nome }) {
  await p.goto(BASE + '/vitrine');
  await botao('Bater o ponto').waitFor();
  await foto('vitrine');
  await botao('Bater o ponto').click();
  await p.getByText('Carimbado. Esse ninguém tira.').waitFor();
  await p.waitForTimeout(300);
  await p.screenshot({ path: `telas/${nome}-vitrine-batido.png` });
  for (const estado of ['Feliz', 'De folga', 'Pensando', 'Feliz', 'Te ouvindo']) {
    await botao(estado).click();
    await p.waitForTimeout(80);
  }
  await foto('vitrine-pressa');
  await p.goto(BASE + '/pecas');
  for (const aba of ['Hoje', 'Plano', 'Poc', 'Provas', 'Lembretes']) {
    await p.getByRole('tab', { name: aba }).click();
    await foto(`pecas-${aba.toLowerCase()}`);
  }
  // Toques rápidos, um em cima do outro. No fim tem que sobrar só a última aba.
  for (const aba of ['Hoje', 'Provas', 'Plano', 'Poc', 'Hoje', 'Lembretes', 'Provas']) {
    await p.getByRole('tab', { name: aba }).click();
    await p.waitForTimeout(70);
  }
  await foto('pecas-pressa');
  const titulos = await p.getByRole('heading', { name: /cartão de|Montar|Falar com|suas|lembrete/ }).allInnerTexts();
  if (titulos.length !== 1 || !titulos[0].includes('provas')) problemas.push(`${nome}: depois da pressa sobrou ${JSON.stringify(titulos)}`);
}

/** A aba Lembretes: escrever do jeito que se fala, repetir, pular, filtrar, desfazer e o dia seguinte. */
async function lembretes(t) {
  const { p, foto, botao, marca, tem, pula, nome } = t;
  const campo = p.getByLabel('Escrever um lembrete');
  const anota = async (texto) => {
    await campo.fill(texto);
    await botao('Anotar').click();
    await p.waitForFunction(() => !document.querySelector('[aria-label="Escrever um lembrete"]').value);
  };
  const caixa = (n, resto = {}) => p.getByRole('checkbox', { name: n, exact: true, ...resto });
  const some = async (alvo, oque) => alvo.waitFor({ state: 'detached', timeout: 5000 }).catch(() => problemas.push(`${nome} lembretes: ${oque}`));
  await atalho(t);
  await pula('2026-12-30T10:00');
  await p.reload();
  await p.getByRole('tab', { name: 'Lembretes' }).click();
  await tem('esquecer');
  await foto('lembretes-1-vazio');

  await botao('Dentista sexta às 14h').click();
  await tem('Sexta, 01/01, às 14:00. Certo?');
  await foto('lembretes-2-lendo');
  await botao('Anotar').click();
  await caixa('Dentista').waitFor();
  await foto('lembretes-3-anotado');
  await anota('Remédio todo dia às 8h');
  await anota('Regar as plantas toda segunda e quinta');
  await anota('Reunião hoje às 15h');
  await anota('Comprar pilha');
  await anota('Senha do armário da biblioteca: 4417');
  // Só o dia não é um lembrete: não deixa anotar nem perde o texto.
  await campo.fill('amanhã às 9h');
  await tem('Tá, e o que é?');
  await botao('Anotar').click();
  await p.waitForTimeout(300);
  if ((await campo.inputValue()) !== 'amanhã às 9h') problemas.push(`${nome} lembretes: anotou sem título`);

  // Com calma: dia no calendário, repetição por semana, assunto e detalhe.
  await campo.fill('Boleto da inscrição');
  await botao('Detalhes').click();
  await marca('radio', 'Outro dia');
  await p.getByRole('radio', { name: /^quinta, 31\/12$/ }).waitFor();
  await botao('Mês seguinte').click();
  await foto('lembretes-4-calendario');
  await p.getByRole('radio', { name: /^segunda, 11\/01$/ }).click();
  await p.getByLabel('Que horas (se tiver)').fill('2561');
  await tem('Esse horário não existe');
  await p.getByLabel('Que horas (se tiver)').fill('0930');
  await marca('radio', 'Toda semana');
  await p.getByRole('checkbox', { name: 'sexta', exact: true }).click();
  await tem('Seg e sex, às 09:30');
  await foto('lembretes-4-semana');
  await marca('radio', 'Não repete');
  await botao('Casa').click();
  await p.getByLabel('Detalhe (se tiver)').fill('Está no e-mail da banca. Conferir o valor antes.');
  await foto('lembretes-4-detalhe');
  await botao('Anotar').last().click();
  await caixa('Boleto da inscrição').waitFor();
  if (await campo.inputValue()) problemas.push(`${nome} lembretes: anotou pelos detalhes e o bloquinho não limpou`);

  await p.getByRole('button', { name: 'Mudar Comprar pilha' }).click();
  await botao('Trabalho').click();
  await botao('Guardar').click();
  await marca('radio', 'Trabalho');
  await some(caixa('Dentista'), 'o filtro não escondeu o Dentista');
  await foto('lembretes-5-filtro');
  await marca('radio', 'Tudo');
  await caixa('Dentista').waitFor();
  await foto('lembretes-5-lista');
  const tela = p.viewportSize();
  await p.setViewportSize({ width: tela.width, height: 1500 });
  await p.waitForTimeout(700);
  await p.screenshot({ path: `telas/${nome}-lembretes-5-inteira.png` });
  await p.setViewportSize(tela);

  // Feito some do que falta. O que repete passa pro próximo dia.
  await caixa('Reunião').click();
  await tem('feito');
  await caixa('Remédio').click();
  await caixa('Remédio', { checked: true }).waitFor();
  await caixa('Remédio', { checked: false }).waitFor();
  await caixa('Remédio', { checked: true }).click();
  await some(caixa('Remédio', { checked: true }), 'desmarcar o remédio não voltou');
  await p.getByRole('button', { name: 'Mudar Regar as plantas' }).click();
  await foto('lembretes-6-mudar');
  await botao('Pular esta vez').click();
  await tem('Pulei o de amanhã.');
  await p.getByRole('header', { name: 'segunda, 04/01' }).or(p.getByRole('heading', { name: 'segunda, 04/01' })).first().waitFor().catch(() => problemas.push(`${nome} lembretes: pular não foi pra segunda`));
  await caixa('Comprar pilha').click();
  await tem('Foi pros feitos.');
  await some(caixa('Comprar pilha'), 'o bilhete feito continuou no mural');
  await botao('Desfazer').click();
  await caixa('Comprar pilha').waitFor();
  await caixa('Comprar pilha').click();
  await some(caixa('Comprar pilha'), 'o bilhete feito continuou no mural');
  await p.getByRole('button', { name: /^Já feitos/ }).click();
  await caixa('Comprar pilha', { checked: true }).waitFor();
  await caixa('Comprar pilha', { checked: true }).scrollIntoViewIfNeeded();
  await foto('lembretes-7-feitos');
  await p.getByRole('button', { name: 'Mudar Dentista' }).click();
  await botao('Tirar da lista').click();
  await some(caixa('Dentista'), 'tirar não tirou');
  await botao('Desfazer').click();
  await caixa('Dentista').waitFor();

  // Dois dias depois: o que passou aparece sem cobrar, e o que repete não acumula.
  await pula('2027-01-02T09:00');
  await p.reload();
  await tem('De ontem');
  if ((await caixa('Remédio').count()) !== 1) problemas.push(`${nome} lembretes: o remédio acumulou`);
  await foto('lembretes-8-depois');
  await p.getByRole('tab', { name: 'Hoje' }).click();
  await caixa('Dentista').waitFor();

  // Não guardou: o texto continua no bloquinho e no formulário.
  await p.getByRole('tab', { name: 'Lembretes' }).click();
  await p.evaluate(() => (localStorage.quebra = 'INTO lembretes'));
  await campo.fill('Não pode sumir amanhã');
  await botao('Anotar').click();
  await tem('não deixou guardar');
  if ((await campo.inputValue()) !== 'Não pode sumir amanhã') problemas.push(`${nome} lembretes: perdeu o que a pessoa escreveu`);
  await foto('lembretes-9-nao-guardou');
  await p.evaluate(() => localStorage.removeItem('quebra'));
  await botao('Anotar').dblclick();
  await caixa('Não pode sumir').waitFor();
  await p.waitForTimeout(500);
  if ((await caixa('Não pode sumir').count()) !== 1) problemas.push(`${nome} lembretes: o toque duplo anotou duas vezes`);
}

/** A aba Provas com uma prova do catálogo: o aviso de data, as pastas, o que mais caiu e a ficha. */
async function provas(t) {
  const { p, foto, botao, marca, tem, pula, nome } = t;
  const rola = (nomeDoBotao) => p.getByRole('button', { name: nomeDoBotao }).first().scrollIntoViewIfNeeded();
  await atalho(t);
  await pula('2026-12-30T10:00');
  await p.reload();
  await p.getByRole('tab', { name: 'Provas' }).click();
  await tem('A data mudou');
  await tem('Era 21/02, agora é 07/03/2027.');
  await foto('provas-1-aviso');
  await botao('Anotado').click();
  await p.waitForTimeout(500);
  await p.reload();
  await tem('Vale 66,7% da objetiva.');
  if (await p.getByText('A data mudou').count()) problemas.push(`${nome} provas: o aviso de data voltou depois de visto`);
  await foto('provas-2-materias');
  await p.screenshot({ path: `telas/${nome}-provas-2-inteira.png`, fullPage: true });

  // Abrir a pasta, marcar, desmarcar, pôr, repetir, tirar, desfazer e trazer de volta.
  await p.getByRole('button', { name: /^Língua Portuguesa,/ }).click();
  await p.getByRole('checkbox', { name: 'Interpretação de textos' }).click();
  await p.getByRole('checkbox', { name: 'Pontuação' }).click();
  await tem('2 de 13 vistos');
  await foto('provas-3-pasta');
  await p.getByLabel('Mais um tópico').fill('pontuação');
  await botao('Pôr este tópico').click();
  await tem('Esse já está na lista.');
  await p.getByLabel('Mais um tópico').fill('Provas da FCC de 2024');
  await botao('Pôr este tópico').click();
  await p.getByRole('checkbox', { name: 'Provas da FCC de 2024' }).waitFor();
  await p.getByRole('button', { name: 'Abrir Pontuação' }).click();
  await botao('Tirar da lista').click();
  await tem('1 de 13 vistos');
  await botao('Trazer de volta o que tirei').click();
  await tem('2 de 14 vistos');
  await p.getByRole('button', { name: 'Abrir Interpretação de textos' }).click();
  await tem('29,4%');
  await foto('provas-4-topico');
  await botao('Pôr no plano').click();
  await foto('provas-4-no-plano');
  await botao('Pôr no plano').click();
  await tem('No plano: hoje');
  await botao('Voltar pras matérias').click();
  await p.getByRole('button', { name: /^Língua Portuguesa, 12 questões, 2 de 14/ }).waitFor();
  await p.waitForTimeout(600);

  // Estudar um tópico direto da pasta: o tempo entra na matéria.
  await p.getByRole('button', { name: /^Raciocínio Lógico,/ }).click();
  await p.getByRole('button', { name: 'Abrir Raciocínio sequencial' }).click();
  await pula('2026-12-30T10:00');
  await botao('Estudar agora').click();
  await botao('Parar e guardar').waitFor();
  await pula('2026-12-30T10:25:30');
  await botao('Parar e guardar').click();
  await tem('Mais 25 min no cartão.');
  await p.getByRole('checkbox', { name: 'Raciocínio sequencial' }).click();
  await p.waitForTimeout(400);
  await p.getByRole('tab', { name: 'Provas' }).click();
  await tem('25 min de estudo');
  await p.getByRole('checkbox', { name: 'Raciocínio sequencial', checked: true }).waitFor();
  await p.waitForTimeout(600);
  await botao('Voltar pras matérias').click();

  // Matéria nova, que é só dela.
  await p.waitForTimeout(700);
  await botao('Outra matéria').click();
  await p.getByLabel('Matéria', { exact: true }).fill('Inglês');
  await p.getByLabel('Primeiro tópico').fill('Leitura');
  await foto('provas-5-materia-nova');
  await botao('Pôr na gaveta').click();
  await p.getByRole('checkbox', { name: 'Leitura' }).waitFor();

  await marca('radio', 'Mais caiu');
  await tem('Direção Concursos');
  await foto('provas-6-caiu');
  await p.screenshot({ path: `telas/${nome}-provas-6-inteira.png`, fullPage: true });
  await marca('radio', 'Raciocínio Lógico');
  await tem('55,9%');
  await foto('provas-6-logica');
  await rola(/^Sequências,/);
  await p.getByRole('button', { name: /^Sequências,/ }).click();
  await tem('Já visto');
  await botao('Fechar').click();

  await marca('radio', 'A prova');
  await tem('Daqui a 12 dias');
  await foto('provas-7-a-prova');
  await p.screenshot({ path: `telas/${nome}-provas-7-inteira.png`, fullPage: true });

  // Data que a pessoa guardou diferente do edital.
  await botao('Mudar o cargo ou a data').click();
  await foto('provas-8-mudar');
  await p.getByLabel('Data da prova').fill('31022027');
  await tem('Essa data não existe');
  await p.getByLabel('Data da prova').fill('21032027');
  await botao('Guardar').click();
  await tem('Faltam');
  await tem('81 dias');

  // Trocar de aba com a pressa de sempre.
  for (const v of ['Matérias', 'Mais caiu', 'A prova', 'Matérias']) {
    await marca('radio', v);
    await p.waitForTimeout(80);
  }
  await foto('provas-9-pressa');
}

/** Quem não tinha prova escolhe uma, põe outra digitada e troca entre elas. */
async function duasProvas(t) {
  const { p, foto, botao, marca, tem, pula, nome } = t;
  await atalho(t, true);
  await pula('2026-12-30T10:00');
  await p.reload();
  await p.getByRole('tab', { name: 'Provas' }).click();
  await botao('Escolher a prova').waitFor();
  await foto('duas-1-sem-prova');
  await botao('Escolher a prova').click();
  await foto('duas-2-escolher');
  await marca('radio', /^Outra\./);
  await p.getByLabel('Nome da prova').fill('Cálculo 1');
  await botao('Pôr na frente').click();
  await tem('Me conta o que cai');
  await foto('duas-3-vazia');
  await marca('radio', 'Mais caiu');
  await tem('Só mostro número com fonte');
  await foto('duas-4-sem-levantamento');
  await marca('radio', 'A prova');
  await tem('Quando sair a data');
  await foto('duas-5-sem-data');
  await marca('radio', 'Matérias');
  await p.getByRole('button', { name: 'Pôr uma matéria' }).click();
  await p.getByLabel('Matéria', { exact: true }).fill('Limites');
  await p.getByLabel('Primeiro tópico').fill('Limites laterais');
  await botao('Pôr na gaveta').click();
  await p.getByRole('checkbox', { name: 'Limites laterais' }).waitFor();

  // O Enem na frente: nove pastas, nove levantamentos e nenhuma data inventada.
  await marca('radio', 'A prova');
  await botao('Vai fazer mais de uma?').click();
  await marca('radio', /^Enem/);
  await botao('Pôr na frente').click();
  await tem('Sem ');
  await foto('duas-6-enem');
  await marca('radio', 'Mais caiu');
  await marca('radio', 'Sociologia');
  await tem('26,5%');
  await foto('duas-6-enem-caiu');
  await marca('radio', 'Matérias');
  await tem('Bora de Matemática?');
  await foto('duas-6-enem-materias');
  await p.screenshot({ path: `telas/${nome}-duas-6-inteira.png`, fullPage: true });

  // A lista digitada continua lá quando a prova volta pra frente.
  await marca('radio', 'A prova');
  await botao('Pôr Cálculo 1 na frente').click();
  await tem('Cálculo 1 ficou na frente.');
  await marca('radio', 'Matérias');
  await p.getByRole('button', { name: /^Limites, 0 de 1/ }).waitFor();
  // Desfazer volta pro Enem.
  await botao('Desfazer').click();
  await p.getByRole('button', { name: /^Biologia/ }).waitFor();

  // A SP Águas separa as matérias gerais do jeito que o edital separa: juntas.
  await marca('radio', 'A prova');
  await botao('Pôr mais uma').click();
  await p.getByLabel('Buscar prova').fill('aguas');
    await marca('radio', /^SP Águas/);
  await marca('radio', 'Especialista, Monitoramento Hidrológico');
  await botao('Pôr na frente').click();
  await tem('32 dias');
  await marca('radio', 'Mais caiu');
  await tem('pras 4 matérias juntas');
  await tem('5 assuntos ficaram de fora');
  await foto('duas-7-aguas');
  // O banco falha ao marcar: avisa e não finge que marcou.
  await marca('radio', 'Matérias');
  await p.getByRole('button', { name: /^Transformação digital/ }).click();
  await p.evaluate(() => (localStorage.quebra = 'INTO topicos'));
  await p.getByRole('checkbox', { name: 'Governo digital' }).click();
  await tem('não deixou guardar');
  await p.getByRole('checkbox', { name: 'Governo digital', checked: false }).waitFor();
  await foto('duas-8-nao-guardou');
  await p.evaluate(() => localStorage.removeItem('quebra'));
}

/** As fotos que o site usa, de quem estuda pra FUVEST e pro Enem. `npm run telas site fotosDoSite`, depois converta pra `site/telas/*.webp`. */
async function fotosDoSite(t) {
  const { p, botao, marca, tem, pula, nome } = t;
  const foto = (n) => p.waitForTimeout(3500).then(() => p.screenshot({ path: `telas/${nome}-foto-${n}.png` }));
  await atalho(t, 'enem');
  await pula('2026-12-30T10:00');
  await p.reload();
  await marca('tab', 'Provas');
  await marca('radio', 'A prova');
  await botao('Vai fazer mais de uma?').click();
  await marca('radio', /^FUVEST/);
  await botao('Pôr na frente').click();
  await tem('FUVEST ficou na frente.');
  await p.waitForTimeout(1500); // dá tempo de guardar
  await p.reload();
  await foto('provas');
  await marca('tab', 'Hoje');
  await foto('hoje');
  await marca('tab', 'Plano');
  await botao('Montar a semana').click();
  await p.getByRole('button', { name: /^Hoje, quarta/ }).click();
  await p.waitForTimeout(7000);
  const bloco = p.getByRole('button', { name: /\d\d:\d\d às \d\d:\d\d/ }).first();
  await arrasta(p, bloco, 22 * 3, () => foto('plano'));
}

async function registro(t) {
  const { p, botao, foto, marca, pula } = t;
  await atalho(t, true);
  await pula('2026-12-30T15:00');
  await p.reload();
  await botao('Começar').click();
  await p.evaluate(() => globalThis.pulaPara(Date.now() + 12 * 60000));
  await botao('Parar e guardar').click();
  await p.getByText('Mais 12 min no cartão.').waitFor();
  await p.reload();
  await botao('Adicionar tempo').click();
  await p.getByLabel('Minutos', { exact: true }).fill('75');
  await p.getByText('Use de 0 a 59 nos minutos.').waitFor();
  await p.getByLabel('Minutos', { exact: true }).fill('13');
  await p.getByLabel('Horas', { exact: true }).fill('1');
  await p.getByText(/Total de 30\/12 .*1h25/).waitFor();
  await foto('registro-duracao');
  await botao('Adicionar 1h13').dblclick();
  await p.getByText('Mais 1h13 no cartão.').waitFor();
  await foto('registro-soma');
  await botao('Desfazer').click();
  await p.getByText('12 min', { exact: true }).first().waitFor();
  await botao('Adicionar tempo').click();
  await marca('radio', 'Ontem');
  await marca('radio', 'Horário');
  await p.getByLabel('Início', { exact: true }).fill('1400');
  await p.getByLabel('Fim', { exact: true }).fill('1525');
  await foto('registro-horario');
  await botao('Adicionar 1h25').click();
  await p.getByText('Mais 1h25 em 29/12/2026.').waitFor();
  await p.reload();
  await p.getByText('12 min', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: /^terça/ }).click();
  await p.getByText('1h25', { exact: true }).first().waitFor();
  await foto('registro-ontem');
  await botao('Fechar').click();
  await marca('tab', 'Poc');
  await p.getByText('12 min hoje • 1h37 nesta semana').waitFor();
  await foto('registro-tico');
  await botao('Estudar agora').click();
  await botao('Voltar pro cartão').click();
  await botao('Adicionar tempo').click();
  await botao('25 min').click();
  await botao('Adicionar 25 min').click();
  await botao('Abrir o relógio').click();
  await p.evaluate(() => globalThis.pulaPara(Date.now() + 5 * 60000));
  await botao('Parar e guardar').click();
  await p.getByText('Mais 5 min no cartão.').waitFor();
  await p.reload();
  await p.getByText('42 min', { exact: true }).first().waitFor();
  await foto('registro-juntos');
}

async function registroExtra(t) {
  const { p, botao, marca, pula, foto } = t;
  await atalho(t);
  await pula('2026-12-30T15:00');
  await p.reload();
  await botao('Não bati').click();
  await botao('Jogar pra amanhã').waitFor();
  await botao('Adicionar tempo').click();
  await botao('45 min').click();
  await botao('Adicionar 45 min').click();
  await botao('Desfazer').click();
  await botao('Jogar pra amanhã').waitFor();
  await botao('Adicionar tempo').click();
  await botao('Outra data').click();
  await botao('Mês seguinte').isDisabled().then((ok) => { if (!ok) throw Error('Calendário abriu o futuro'); });
  await marca('radio', /^segunda, 28\/12$/);
  await botao('25 min').click();
  await p.evaluate(() => (localStorage.quebra = 'INTO sessoes'));
  await botao('Adicionar 25 min').click();
  await p.getByText(/O aparelho não deixou guardar/).first().waitFor();
  await foto('registro-falha');
  await p.evaluate(() => localStorage.removeItem('quebra'));
  await botao('Adicionar 25 min').click();
  await p.getByText('Mais 25 min em 28/12/2026.').waitFor();
  await p.reload();
  await p.getByRole('button', { name: /^segunda, 28\/12.*25 min de estudo/ }).waitFor();
}

async function materiaManual(t) {
  const {p,foto,botao,marca}=t;
  await atalho(t);
  await botao('Adicionar tempo').click();
  await botao('25 min').click();
  await botao('Escolher matéria da prova atual').click();
  await marca('radio',/^Informática$/);
  await foto('materia-manual');
  await botao('Adicionar 25 min').click();
  await p.getByText('Mais 25 min no cartão.').waitFor();
  await p.reload();
  await marca('tab','Provas');
  await p.getByRole('button',{name:/Informática.*25 min de estudo/}).waitFor();
}

async function cartas(t) {
  const { p, foto, botao, pula, nome } = t;
  const campo = (n) => p.getByLabel(n, { exact: true });
  const escreve = async (materia, pergunta, resposta) => {
    await campo('Matéria').fill(materia);
    await campo('Pergunta').fill(pergunta);
    await campo('Resposta').fill(resposta);
  };
  /** Arrasta a carta de cima. `parte` é quanto da largura dela o dedo anda. */
  const arrasta = async (parte, noMeio) => {
    const c = await p.getByRole('button', { name: /^Resposta: / }).boundingBox();
    const [x, y] = [c.x + c.width / 2, c.y + c.height / 2];
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x + c.width * parte, y + 6, { steps: 14 });
    // Parado antes de soltar: assim conta a distância, e não o peteleco.
    await p.waitForTimeout(160);
    await noMeio?.();
    await p.mouse.up();
  };
  const carta = (s) => p.getByRole('button', { name: s });

  await atalho(t);
  await botao('Abrir cartas').click();
  await foto('cartas-vazio');
  await botao('Escrever uma carta').click();
  if (!(await botao('Guardar carta').isDisabled())) throw Error('Carta vazia não pode ser guardada');
  await escreve('Física', 'Como calcular a velocidade média?', 'Deslocamento dividido pelo tempo.');
  await foto('cartas-nova');
  // Sem conseguir guardar, o texto fica e ela pode tentar de novo.
  await p.evaluate(() => (localStorage.quebra = 'INTO cartas'));
  await botao('Guardar carta').click();
  await p.getByText('O aparelho não deixou guardar. Tenta de novo?').last().waitFor();
  if ((await campo('Resposta').inputValue()) !== 'Deslocamento dividido pelo tempo.') throw Error('A carta sumiu quando não deu pra guardar');
  await p.evaluate(() => localStorage.removeItem('quebra'));
  await botao('Guardar carta').click();
  for (const c of [['Informática', 'O que uma chave estrangeira garante?', 'Que o valor existe na tabela que ela aponta.'], ['Língua Portuguesa', 'Quando a crase é obrigatória antes de hora?', 'Sempre que a hora vier determinada: às 14h, à uma. Com "até" ela é facultativa, e com "para" não aparece.']]) {
    await botao('Nova carta').click();
    await escreve(...c);
    await botao('Guardar carta').click();
    await botao('Ver resposta').waitFor();
  }
  await foto('cartas-frente');
  await botao('Ver resposta').click();
  await carta('Resposta: Deslocamento dividido pelo tempo.').waitFor();
  await foto('cartas-verso');

  // Pouco pro lado não vale: ela volta pro lugar.
  await arrasta(0.2);
  await p.waitForTimeout(700);
  await carta('Resposta: Deslocamento dividido pelo tempo.').waitFor();
  await arrasta(0.42, () => p.screenshot({ path: `telas/${nome}-cartas-lembrei.png` }));
  await p.getByText('Volta amanhã.').last().waitFor();
  await carta('Pergunta: O que uma chave estrangeira garante?').waitFor();

  // Voltar traz a carta e o que estava guardado.
  await botao('Voltar uma carta').click();
  await carta('Pergunta: Como calcular a velocidade média?').waitFor();
  await p.waitForTimeout(500);
  await botao('Ver resposta').click();
  await botao('Lembrei').click();
  await carta('Pergunta: O que uma chave estrangeira garante?').waitFor();
  await p.waitForTimeout(500);
  await botao('Ver resposta').click();
  await p.waitForTimeout(400);
  await arrasta(-0.42, () => p.screenshot({ path: `telas/${nome}-cartas-rever.png` }));
  await carta(/^Pergunta: Quando a crase/).waitFor();
  await p.waitForTimeout(500);
  await botao('Ver resposta').click();
  await foto('cartas-comprida');
  await botao('Lembrei').click();
  await p.getByText('2 lembradas, 1 pra rever.').waitFor();
  await foto('cartas-fim', 2900);
  await botao('Voltar pro cartão').click();
  await p.getByText('Tudo em dia. A próxima volta em 30/12.').waitFor();

  await p.reload();
  await botao('Abrir cartas').click();
  await p.getByText('Tudo revisto por hoje!').last().waitFor();
  await foto('cartas-em-dia');
  await botao('Fechar').click();
  await pula('2026-12-30T11:00');
  await p.reload();
  await botao('Rever 3 cartas').waitFor();
  await botao('Rever 3 cartas').scrollIntoViewIfNeeded();
  await foto('cartas-no-hoje');
  await botao('Rever 3 cartas').click();
  await botao('Minhas cartas').click();
  await foto('cartas-lista');
  await carta(/Como calcular a velocidade média/).click();
  await campo('Pergunta').fill('Pergunta editada');
  await botao('Guardar carta').click();
  await carta(/Pergunta editada/).click();
  await botao('Excluir carta').click();
  await botao('Confirmar exclusão').click();
  await carta(/chave estrangeira/).waitFor();
  if (await carta(/Pergunta editada/).count()) throw Error('A carta excluída continua na lista');
  await botao('Voltar').click();
  await botao('Ver resposta').click();
  await botao('Lembrei').click();
  await p.getByText('Volta em 2 dias.').last().waitFor();
  await botao('Fechar').click();

  // A carta que nasce de um tópico já vem com a matéria e a pergunta.
  await p.getByRole('tab', { name: 'Provas' }).click();
  await p.getByRole('button', { name: /^Língua Portuguesa,/ }).click();
  await p.getByRole('button', { name: 'Abrir Pontuação' }).click();
  await botao('Criar carta de revisão').click();
  if ((await campo('Matéria').inputValue()) !== 'Língua Portuguesa' || (await campo('Pergunta').inputValue()) !== 'Pontuação') throw Error('A carta do tópico veio sem a matéria ou a pergunta');
  await campo('Resposta').fill('Vírgula nunca separa o sujeito do verbo.');
  await foto('cartas-do-topico');
  await botao('Guardar carta').click();
  await p.getByText('Carta guardada.').waitFor();
}

async function conversa(t){
  const {p,botao,foto}=t;
  await atalho(t);
  await p.getByRole('tab',{name:'Poc'}).click();
  await p.waitForTimeout(650);
  await botao('Conversar com o Poc').click();
  await botao('Atalhos de estudo').waitFor();
  await foto('tico-chat');
  await botao('Atalhos de estudo').click();
  await botao('Tirar dúvida').click();
  if((await p.getByLabel('O que você precisa?').inputValue())!=='Explique ')throw Error('O atalho não preencheu a mensagem');
  const envia=async s=>{
    await p.getByLabel('O que você precisa?').fill(s);
    await botao('Enviar').click();
  };
  await envia('Estudei 35 min de informática');
  await foto('tico-confirma');
  await botao('Confirmar').click();
  await p.getByText('Somei no seu dia.').waitFor();
  await foto('tico-historico');
  await envia('Me lembra de comprar arroz amanhã às 9h');
  await botao('Confirmar').click();
  await p.getByText('Anotei.').waitFor();
  await envia('Vê tudo que eu preciso estudar pra prova');
  await botao('Ver todos os tópicos').click();
  await p.getByText(/Algoritmos e estruturas de dados/).waitFor();
  await botao('Recolher tópicos').click();
  await envia('Separa e monta o plano pra mim no app');
  await foto('tico-plano');
  if(await p.getByText(/Por aqui consigo/).count())throw Error('O pedido foi dividido indevidamente');
  await botao('Cancelar').click();
  await envia('Todos os 7 dias estão livres monta pra mim');
  await botao('Adicionar ao plano').click();
  await p.getByText('Salvo',{exact:true}).waitFor();
  await botao('Histórico de conversas').click();
  await botao('Nova conversa').last().click();
  await botao('Histórico de conversas').click();
  await botao(/Apagar Estudei 35 min/).click();
  await botao('Apagar conversa').click();
  await p.reload();
  await p.getByText(/35 min hoje/).waitFor();
  await p.getByRole('tab',{name:'Hoje'}).click();
  await botao(/^(Backup do caderno|Minha conta e backup)$/).click();
  await botao('Gerar cópia').click();
  const json=await p.getByLabel('Copie e guarde este texto').inputValue();
  const {itens}=JSON.parse(json);
  const datas=new Set(itens.filter(i=>i.tabela==='blocos').map(i=>i.dados.data));
  if(datas.size!==7)throw Error('Esperava sete dias distintos, recebi '+[...datas].join(', '));
  if(!itens.some(i=>i.tabela==='sessoes'&&i.dados.minutos===35&&i.dados.prova==='cetesb-2026')||!itens.some(i=>i.tabela==='lembretes'&&i.dados.titulo==='Comprar arroz'))throw Error('Registro ou lembrete ausente');
  await botao('Tenho uma cópia').click();
  await p.getByLabel('Cole sua cópia').fill(json);
  await botao('Restaurar cópia').click();
  await p.getByText('Cópia restaurada.').waitFor();
  await foto('copia');
}

/** Duas provas, anotações do dia a dia e a IA simulada respondendo em texto formatado. */
async function respostas(t){
  const {p,botao,foto,marca}=t;
  const RESPOSTA='Regra de três\n1. Escreva as **duas grandezas**, uma em cada coluna.\n2. Veja se elas crescem juntas.\n3. Multiplique em cruz e divida.\nExemplo: 3 cadernos custam R$ 24. Então 5 custam 5 × 24 ÷ 3 = **R$ 40**.';
  await p.route('**/functions/v1/tico',route=>route.fulfill({contentType:'application/x-ndjson',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},
    body:[{delta:'Regra de tr'},{recomeca:true},...RESPOSTA.match(/[^]{1,9}/g).map(delta=>({delta})),{fim:true}].map(o=>JSON.stringify(o)+'\n').join('')}));
  await atalho(t);
  await p.getByRole('tab',{name:'Provas'}).click();
  await marca('radio','A prova');
  await botao('Vai fazer mais de uma?').click();
  await p.getByLabel('Buscar prova').fill('enem');
  await marca('radio',/^Enem/);
  await botao('Pôr na frente').click();
  await p.getByRole('tab',{name:'Poc'}).click();
  await p.waitForTimeout(650);
  await botao('Conversar com o Poc').click();
  const envia=async s=>{await p.getByLabel('O que você precisa?').fill(s);await botao('Enviar').click();};
  await envia('Remédio às 8h todo dia');
  await foto('resp-1-remedio');
  await botao('Confirmar').click();
  await p.getByText('Anotei.').waitFor();
  await envia('Monta um plano que equilibre as duas provas');
  await p.getByText('Semana com as duas').waitFor();
  await foto('resp-2-duas');
  await botao('Adicionar ao plano').click();
  await p.getByText('Salvo',{exact:true}).waitFor();
  await envia('Como está meu dia?');
  await p.waitForTimeout(600);
  const caixa=await p.getByText('0 min de 45 min',{exact:true}).last().boundingBox();
  if(!caixa||caixa.y>p.viewportSize().height-90)throw Error('A conversa não rolou até a resposta nova');
  await foto('resp-3-dia');
  await envia('Minhas provas');
  await foto('resp-4-provas');
  await envia('O que mais caiu?');
  await foto('resp-5-caiu');
  await envia('Vê tudo que eu preciso estudar pra prova');
  await foto('resp-6-materias');
  await envia('Explique regra de três');
  await botao('Sim, permitir na minha conta').waitFor();
  await foto('resp-7-permissao');
  await botao('Sim, permitir na minha conta').click();
  await p.getByText('Exemplo',{exact:true}).waitFor();
  if(await p.getByText(/NVIDIA|Gemini|Groq|OpenRouter/).count())throw Error('Nome de serviço na conversa');
  if(await p.getByText(/Regra de trRegra/).count())throw Error('Sobrou pedaço da resposta que caiu');
  await foto('resp-8-ia');
  await botao('Histórico de conversas').click();
  await foto('resp-9-historico');
}

/** Simula o Supabase inteiro e bloqueia qualquer outro destino externo antes de abrir o app. */
async function conta(t, testarIA = true){
  const {p,botao,foto}=t;
  const dados=new Map();
  const memoria=simulaTico();
  const user={id:'00000000-0000-4000-8000-000000000001',email:'bia@example.invalid',aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{}};
  const sessao={access_token:'teste',token_type:'bearer',expires_in:3600,refresh_token:'teste',user};
  const chamadas=[];
  let desafio;
  const provedores=[];
  let simulaLimite=false;
  let projeto;
  const intercepta=pagina=>pagina.route('**/*',async route=>{
    const req=route.request();
    const url=new URL(req.url());
    if(url.origin===BASE)return route.fallback();
    if(url.origin!=='http://127.0.0.1:55487'&&!url.hostname.endsWith('.supabase.co'))return route.abort();
    const path=url.pathname;
    const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,PUT,POST,OPTIONS'};
    if(req.method()==='OPTIONS')return route.fulfill({status:200,headers});
    chamadas.push(path);
    if(path.endsWith('/settings'))return route.fulfill({json:{external:{google:true,apple:true}},headers});
    if(path.endsWith('/authorize')){
      const params=url.searchParams;
      desafio=params.get('code_challenge');
      if(params.get('redirect_to')!==BASE+'/entrar'||params.get('code_challenge_method')?.toLowerCase()!=='s256')throw Error('Retorno social inválido');
      provedores.push(params.get('provider'));
      return route.fulfill({status:302,headers:{location:BASE+'/entrar?code=retorno-teste'}});
    }
    if(path.endsWith('/token')&&url.searchParams.get('grant_type')==='pkce'){
      const body=req.postDataJSON();
      if(body.auth_code!=='retorno-teste'||createHash('sha256').update(body.code_verifier).digest('base64url')!==desafio)throw Error('Retorno sem verificador correspondente');
      desafio=null;
    }
    if(path.endsWith('/contas_com_estudo'))return route.fulfill({json:20,headers});
    if(path.endsWith('/sincronizar_tico'))return route.fulfill({json:memoria(req.postDataJSON()),headers});
    if(path.endsWith('/sincronizar')){
      const {conta,itens}=req.postDataJSON();
      if(conta!==user.id)throw Error('Conta trocada');
      for(const item of itens){
        const k=item.tabela+item.chave;
        if(!dados.has(k)||item.dados.atualizado_em>dados.get(k).dados.atualizado_em)dados.set(k,item);
      }
      return route.fulfill({json:[...dados.values()],headers});
    }
    if(path.endsWith('/tico')){
      const enviado=Object.keys(req.postDataJSON()).sort().join(',');
      if(enviado!=='contexto,fuso,hoje,hora,mensagem,provedor'||req.postDataJSON().provedor!=='todos')throw Error('Enviou contexto indevido.');
      const eventos=simulaLimite?[{erro:'limite_provedor'}]:[{delta:'Teste de '},{delta:'resposta'},{fim:true}];
      return route.fulfill({body:eventos.map(o=>JSON.stringify(o)+'\n').join(''),headers,contentType:'application/x-ndjson'});
    }
    if(path.endsWith('/signup')){
      projeto=url.origin;
      return route.fulfill({json:user,headers});
    }
    if(path.endsWith('/verify')){
      const body=req.postDataJSON();
      if(body.type==='email'&&body.token_hash!=='teste')throw Error('Link de cadastro incorreto');
      if(body.type==='recovery'&&body.token!=='123456')throw Error('Código de recuperação incorreto');
    }
    if(path.endsWith('/user')) return route.fulfill({json:user,headers});
    if(path.endsWith('/logout')||path.endsWith('/recover'))return route.fulfill({json:{},headers});
    return route.fulfill({json:sessao,headers});
  });
  await intercepta(p);
  await atalho(t,false,false);
  await p.reload();
  if(t.nome==='pequeno'){
    for(const marca of ['Google','Apple']){
      await botao('Continuar com '+marca).click();
      await botao('Minha conta e backup').click();
      if(desafio!==null||provedores.at(-1)!==marca.toLowerCase())throw Error('Provedor incorreto ou retorno não validado');
      await botao('Sair da conta').click();
    }
  }
  await botao('Criar uma conta').click();
  const email=p.getByLabel('E-mail',{exact:true});
  await email.fill(user.email);
  await p.getByLabel('Senha',{exact:true}).fill('teste-apenas-local');
  await botao('Criar conta').click();
  await p.getByLabel('Link ou código do e-mail').waitFor();
  await p.getByLabel('Link ou código do e-mail').fill(projeto+'/auth/v1/verify?token=teste&type=signup');
  await foto('confirmar-cadastro');
  await botao('Confirmar cadastro').click();
  await botao('Minha conta e backup').click();
  await botao('Vincular e sincronizar meu caderno').click();
  await p.getByText('Tudo sincronizado.').waitFor();
  if(![...dados.values()].some(i=>i.tabela==='perfil'))throw Error('Não copiou o perfil');
  await foto('conta');
  await botao('Sair da conta').click();
  await botao('Esqueci minha senha').click();
  await email.fill(user.email);
  await botao('Enviar e-mail').click();
  await p.getByLabel('Link ou código do e-mail').fill('123456');
  await p.getByLabel('Nova senha').fill('outra-senha-local');
  await botao('Salvar nova senha').click();
  await botao('Minha conta e backup').click();
  await botao('Sair da conta').click();
  await email.fill(user.email);
  await p.getByLabel('Senha',{exact:true}).fill('outra-senha-local');
  await botao('Entrar').click();
  await botao('Minha conta e backup').click();
  await botao('Sincronizar agora').waitFor();
  await p.reload();
  if(!testarIA){
    await botao('Minha conta e backup').click();
    await botao('Sincronizar agora').waitFor();
    return;
  }
  await p.getByRole('tab',{name:'Poc'}).click();
  await p.waitForTimeout(650);
  await botao('Conversar com o Poc').click();
  await p.getByLabel('O que você precisa?').fill('Explique trigonometria');
  await botao('Enviar').click();
  await botao('Sim, permitir na minha conta').waitFor();
  if(chamadas.some(x=>x.endsWith('/tico')))throw Error('Consulta antes de consentir');
  await botao('Continuar sem IA').click();
  await p.getByLabel('O que você precisa?').fill('Explique trigonometria');
  await botao('Enviar').click();
  await botao('Sim, permitir na minha conta').click();
  await p.getByText('Teste de resposta').waitFor();
  await foto('tico-ia');
  simulaLimite=true;
  await p.getByLabel('O que você precisa?').fill('Explique porcentagem');
  await botao('Enviar').click();
  await p.getByText(/O serviço de IA atingiu/).waitFor();
  await p.getByLabel('O que você precisa?').fill('Estudei 35 min de informática');
  await botao('Enviar').click();
  await botao('Confirmar').click();
  await p.getByText('Somei no seu dia.').waitFor();
  if(chamadas.filter(x=>x.endsWith('/tico')).length!==2)throw Error('O comando local acionou a IA.');
  simulaLimite=false;
  await botao('Fechar').click();
  await botao('Minha conta e backup').click();
  await botao('Sair da conta').click();
  await botao('Entrar').waitFor();
  await p.goto(BASE+'/plano');
  await botao('Entrar').waitFor();
  if(chamadas.filter(x=>x.endsWith('/tico')).length!==2)throw Error('A recomendação saiu sem login');
  await foto('tico-acesso');
  // Outro aparelho, sem histórico nem permissão locais.
  await p.evaluate(() => Object.keys(localStorage).filter(k=>k.startsWith('tico:v1:')).forEach(k=>localStorage.removeItem(k)));
  await email.fill(user.email);
  await p.getByLabel('Senha',{exact:true}).fill('outra-senha-local');
  await botao('Entrar').click();
  await p.getByRole('tab',{name:'Plano'}).click();
  await botao('Recomendação do Poc com IA').click();
  await p.getByText(/^Recomende atividades para uma sessão/).waitFor();
  if(await botao('Sim, permitir na minha conta').count())throw Error('Permissão repetida após novo login');
  await p.getByText('Somei no seu dia.').waitFor();
  await p.getByText('Teste de resposta').nth(1).waitFor();
  if(chamadas.filter(x=>x.endsWith('/tico')).length!==3)throw Error('O login não retomou a pergunta uma única vez');

  if(t.nome==='celular'){
    // Segundo aparelho simultâneo (iPhone) na mesma conta, com os dois chats abertos ao mesmo tempo.
    const iphone=await abre({
      nome:'iphone',
      viewport:{width:390,height:844},
      userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1',
    });
    try{
      await intercepta(iphone.p);
      await atalho(iphone,false,false);
      await iphone.p.getByLabel('E-mail',{exact:true}).fill(user.email);
      await iphone.p.getByLabel('Senha',{exact:true}).fill('outra-senha-local');
      await iphone.botao('Entrar').click();
      await iphone.p.getByText('Cartão da semana').waitFor();
      await iphone.p.getByRole('tab',{name:'Poc'}).click();
      await iphone.p.waitForTimeout(650);
      await iphone.botao('Conversar com o Poc').click();
      await iphone.p.getByText('Somei no seu dia.').waitFor();
      await iphone.botao('Histórico de conversas').click();
      await iphone.p.getByText('Conversas sincronizadas · IA permitida').waitFor();

      // Revoga no iPhone e verifica bloqueio imediato + reautorização no Android com o chat já aberto.
      await iphone.botao('Revogar permissão da IA').click();
      await iphone.p.getByText('Conversas sincronizadas · IA desativada').waitFor();
      await p.getByLabel('O que você precisa?').fill('Explique frações');
      await botao('Enviar').click();
      await botao('Sim, permitir na minha conta').waitFor();
      if(chamadas.filter(x=>x.endsWith('/tico')).length!==3)throw Error('Consultou a IA após revogação no iPhone');
      await botao('Sim, permitir na minha conta').click();
      await p.getByText('Explique frações').waitFor();
      await p.getByText('Teste de resposta').nth(2).waitFor();
      if(chamadas.filter(x=>x.endsWith('/tico')).length!==4)throw Error('Reautorização após revogação falhou');

      // iPhone sincroniza com o histórico aberto, vê a permissão reativada e recebe a nova mensagem no chat aberto.
      await iphone.botao('Sincronizar agora').click();
      await iphone.p.getByText('Conversas sincronizadas · IA permitida').waitFor();
      await iphone.botao('Voltar ao chat').click();
      await iphone.p.getByText('Explique frações').waitFor();

      // Apagar conversa no iPhone limpa a conversa aberta no Android ao sincronizar.
      await iphone.botao('Histórico de conversas').click();
      await iphone.p.getByRole('button',{name:/^Apagar /}).first().click();
      await iphone.botao('Apagar conversa').click();
      await iphone.p.getByText('Suas conversas vão aparecer aqui.').waitFor();
      await botao('Histórico de conversas').click();
      await p.getByText('Suas conversas vão aparecer aqui.').waitFor();
      await botao('Voltar ao chat').click();
      await p.getByText(/Fala do/).waitFor();
    }finally{
      await iphone.contexto.close();
    }
  }
}

const PARTES = { fotosDoSite, materiaManual, cartas, conversa, respostas, registroExtra, registro, abertura, hoje, plano, provas, duasProvas, lembretes, dedo, semLista, apuros, pecas };
if(process.env.TESTE_CONTA==='1' && /^http:\/\/localhost:(8081|8082|8087|8094)$/.test(BASE))PARTES.conta=t=>conta(t,process.env.TESTE_TICO==='1'||BASE==='http://localhost:8094');
const [tamanho = 'tudo', parte = 'tudo'] = process.argv.slice(2);
const fila = TAMANHOS.filter((t) => (tamanho === 'tudo' ? t.nome !== 'site' : t.nome === tamanho)).flatMap((t) => Object.keys(PARTES).filter((n) => parte === 'tudo' || parte.split(',').includes(n)).map((n) => [t, n]));
if (!fila.length) throw Error('Nenhum teste selecionado. Para conta, defina TESTE_CONTA=1 e use o Metro local.');
// Seis abas por vez: mais que isso falta memória e os tempos ficam falsos.
await Promise.all(
  Array.from({ length: Number(process.env.ABAS ?? 6) }, async () => {
    for (let vez = fila.shift(); vez; vez = fila.shift()) {
      const [t, n] = vez;
      const aba = await abre(t);
      await PARTES[n](aba).catch(async (e) => {
        problemas.push(`${t.nome} ${n}: parou. ${e.message.split('\n').slice(0, 14).join(' ')}`);
        await aba.p.screenshot({ path: `telas/${t.nome}-${n}-parou.png` }).catch(() => {});
      });
      await aba.contexto.close();
    }
  }),
);
await navegador.close();
console.log(problemas.length ? [...new Set(problemas)].join('\n') : 'Nenhum problema.');
process.exitCode = problemas.length ? 1 : 0;
