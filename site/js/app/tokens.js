// Gerado de src/ui/tokens.ts por scripts/gera-site.mjs. Não edite aqui.
// Os valores vêm da skill bate-ponto-design. Mudou lá, mude aqui.
export const cores = {
  tinta: '#43142A',
  amarelo: '#FFE08C',
  marca: '#FFE08C',
  blush: '#E36887',
  creme: '#FFF4D9',
  rosa: '#FFD6E0',
  /** Entre o rosa e o blush. Só pra matéria. */
  chiclete: '#F4A6B9',
  vinho: '#6B2744',
  palha: '#FFECB8',
  mel: '#F6BE58',
  papel: '#FFFFFF',
  apagado: '#7C4659',
  noite: '#2C0B1A',
  bege: '#EFDDBE',
  claro: '#FFF8EA',
}         ;

export const fontes = {
  titulo: 'Fredoka_600SemiBold',
  texto: 'Outfit_400Regular',
  textoMedio: 'Outfit_500Medium',
  textoForte: 'Outfit_600SemiBold',
}         ;

export const texto = {
  tela: { fontFamily: fontes.titulo, fontSize: 34, lineHeight: 40 },
  cartao: { fontFamily: fontes.titulo, fontSize: 22, lineHeight: 26 },
  corpo: { fontFamily: fontes.texto, fontSize: 16, lineHeight: 24 },
  apoio: { fontFamily: fontes.textoMedio, fontSize: 14, lineHeight: 20 },
}         ;

export const raio = { cartao: 24, campo: 18, pilula: 999, marca: 8 }         ;
export const espaco = { margem: 20, bloco: 28, toque: 48 }         ;

/** A mesma cor, mais escura. Serve pra silhueta do fundo e pra borda da mesa. */
export function escurece(hex        , quanto        )         {
  const canal = (i        ) =>
    Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - quanto))
      .toString(16)
      .padStart(2, '0');
  return `#${canal(1)}${canal(3)}${canal(5)}`.toUpperCase();
}

/** Contraste entre duas cores, de 1 a 21, pela conta da WCAG. */
export function contraste(a        , b        )         {
  const luz = (hex        ) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
