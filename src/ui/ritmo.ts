import { Easing } from 'react-native-reanimated';

/** Molas do app. A duração é a que se percebe. Perto de 1, a mola quase não passa do ponto. */
export const MACIA = { duration: 380, dampingRatio: 0.86 } as const;
/** Pra peça solta, que chega depois e balança um pouco: o cabo, o cartão que levou a batida. */
export const MOLE = { duration: 520, dampingRatio: 0.6 } as const;

/** `chega` freia forte no fim, pra quem entra. `anda` acelera e freia, pra quem já está na tela. */
export const CURVA = { chega: Easing.bezier(0.23, 1, 0.32, 1), anda: Easing.bezier(0.6, 0, 0.2, 1) } as const;

/** Troca de tela: o que sai esmaece rápido, o que entra vem logo atrás. */
export const PASSAGEM = { sai: 110, entra: 420, degrau: 45, cor: 360 } as const;
