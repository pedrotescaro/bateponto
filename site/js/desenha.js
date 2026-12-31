// Figurinhas, ícones, papel e carimbo em SVG.
import { contraste, cores } from './app/tokens.js';
import { DESENHOS } from './app/desenhos.js';
import { tomDaMateria } from './app/plano.js';
import { PROVAS } from './app/conteudo.js';

/** Uma figurinha: o desenho em cima da cor dele, com a borda branca de adesivo. */
export function figurinha(nome, classe = '') {
  const d = DESENHOS[nome];
  const formas = d.formas.map((f) => {
    const gira = f.gira ? ` transform="rotate(${f.gira} ${f.eixo ? f.eixo.join(' ') : '32 32'})"` : '';
    return f.traco ? `<path d="${f.d}" fill="none" stroke="${f.cor}" stroke-width="${f.traco}" stroke-linecap="round" stroke-linejoin="round"${gira}/>` : `<path d="${f.d}" fill="${f.cor}"${gira}/>`;
  });
  return `<span class="figurinha ${classe}" style="background:${d.fundo}"><svg viewBox="0 0 64 64" aria-hidden="true">${formas.join('')}</svg></span>`;
}

// Traços do Lucide (licença ISC, https://lucide.dev), os mesmos do app.
const ICONES = {
  enviar: '<path d="M12 20V4"/><path d="m5 11 7-7 7 7"/>',
  certo: '<path d="M20 6 9 17l-5-5"/>',
  avancar: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  mais: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  link: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
};
export const icone = (nome) => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">${ICONES[nome]}</svg>`;

/** O ✓ que o Tico deixa num dia. */
export const marquinha = '<svg class="marquinha" viewBox="0 0 58 44" aria-hidden="true"><g transform="rotate(-8 29 22)"><rect x="4" y="6" width="50" height="32" rx="9"/><path d="M19 22.5L26 29.5L40 15"/></g></svg>';

/** O carimbo grande, com as falhas de tinta na cor do papel. */
export const batido = (papel = cores.papel) =>
  `<svg class="batido" viewBox="0 0 200 88" role="img" aria-label="Batido"><g transform="rotate(-6 100 44)"><rect x="10" y="14" width="180" height="60" rx="12" stroke-width="6"/><rect x="19" y="23" width="162" height="42" rx="6" stroke-width="2.5"/><text x="100" y="56">BATIDO</text><path stroke="${papel}" d="M34 13L48 19M150 72L171 77M186 34L193 46M62 40L69 43M118 52L124 48M96 33L101 36M20 60L12 66M140 36L143 44M80 57L88 55"/></g></svg>`;

/** Os furos e a borda picotada do cartão de ponto. São formas simples, sem máscara, pra placa de vídeo não parar. */
export const picote = (dentes) => `<i class="furo"></i><i class="furo"></i><svg class="picote" viewBox="0 0 ${dentes * 22} 11" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0${'l11 11 11-11'.repeat(dentes)}Z"/></svg>`;

const TONS = [cores.amarelo, cores.blush, cores.vinho, cores.rosa, cores.mel, cores.chiclete];
/** A cor da matéria é a mesma do app. */
export function tom(materia, prova) {
  const catalogo = (PROVAS.find((p) => p.id === prova) ?? PROVAS[0]).materias.map((m) => m.nome);
  const fundo = TONS[tomDaMateria(materia, catalogo) ?? 0];
  return { fundo, letra: contraste(fundo, cores.tinta) >= 4.5 ? cores.tinta : cores.papel };
}

const n1 = (v) => Math.round(v * 10) / 10;
/** Contorno de pasta de arquivo, com a orelha saindo de cima. A mesma conta de src/ui/FormaDePasta.tsx. */
export function contornoDaPasta(l, a, orelha, canto) {
  const c = Math.min(canto, orelha.a / 2);
  const topo = orelha.a;
  const de = Math.max(0, orelha.x);
  const ate = Math.min(l, de + orelha.l);
  const esquerda = de < canto + c ? `M0 ${c}Q0 0 ${c} 0` : `M0 ${topo + canto}Q0 ${topo} ${canto} ${topo}H${n1(de - c)}Q${n1(de)} ${topo} ${n1(de)} ${topo - c}V${c}Q${n1(de)} 0 ${n1(de + c)} 0`;
  const direita = ate > l - canto - c ? `H${n1(l - c)}Q${n1(l)} 0 ${n1(l)} ${c}` : `H${n1(ate - c)}Q${n1(ate)} 0 ${n1(ate)} ${c}V${topo - c}Q${n1(ate)} ${topo} ${n1(ate + c)} ${topo}H${n1(l - canto)}Q${n1(l)} ${topo} ${n1(l)} ${topo + canto}`;
  return `${esquerda}${direita}V${n1(a)}H0Z`;
}
