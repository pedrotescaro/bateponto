import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { cores } from './tokens';

// Traços do Lucide 1.96 (licença ISC, https://lucide.dev). Só os que o app usa.
const TRACOS = {
  enviar: ['M12 20V4', 'm5 11 7-7 7 7'],
  limpar: ['M3 6h18', 'M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2', 'm5 6 1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14', 'M10 10v7', 'M14 10v7'],
  parar: ['M6 6h12v12H6z'],
  avancar: ['M5 12h14', 'm12 5 7 7-7 7'],
  voltar: ['m15 18-6-6 6-6'],
  certo: ['M20 6 9 17l-5-5'],
  menos: ['M5 12h14'],
  mais: ['M5 12h14', 'M12 5v14'],
  sino: [
    'M10.268 21a2 2 0 0 0 3.464 0',
    'M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326',
  ],
  hoje: ['M8 2v3', 'M16 2v3', 'M3 9h18', 'm9 15 2 2 4-4'],
  plano: ['M8 2v3', 'M16 2v3', 'M3 9h18', 'M8 13h.01', 'M12 13h.01', 'M16 13h.01', 'M8 17h.01', 'M12 17h.01', 'M16 17h.01'],
  provas: ['M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2', 'M12 11h4', 'M12 16h4', 'M8 11h.01', 'M8 16h.01'],
  relogio: ['M12 6v6l4 2'],
  livro: ['M12 7v14', 'M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z'],
  cafe: ['M10 2v2', 'M14 2v2', 'M6 2v2', 'M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1'],
  subir: ['m18 15-6-6-6 6'],
  descer: ['m6 9 6 6 6-6'],
  seguinte: ['m9 18 6-6-6-6'],
  tocar: ['M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z'],
  outra: ['M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8', 'M21 3v5h-5'],
  fechar: ['M18 6 6 18', 'm6 6 12 12'],
  lapis: [
    'M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z',
    'm15 5 4 4',
  ],
} as const;

export type NomeDeIcone = keyof typeof TRACOS;

/** Sempre junto de um texto ou de um rótulo: sozinho ele não diz nada pro leitor de tela. */
export function Icone({ nome, tamanho = 22, cor = cores.tinta }: { nome: NomeDeIcone; tamanho?: number; cor?: string }) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      {(nome === 'hoje' || nome === 'plano') && <Rect x={3} y={3} width={18} height={18} rx={4} />}
      {nome === 'provas' && <Rect x={8} y={2} width={8} height={4} rx={1} />}
      {nome === 'relogio' && <Circle cx={12} cy={12} r={10} />}
      {TRACOS[nome].map((d) => (
        <Path key={d} d={d} />
      ))}
    </Svg>
  );
}
