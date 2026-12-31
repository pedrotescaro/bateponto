import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * O `behavior` de todo `KeyboardAvoidingView`. No Android o app vai de borda a borda, então a janela não encolhe
 * mais com o teclado: sem isto ele cobre o campo. Na web quem ajusta é o navegador.
 */
export const COM_TECLADO = Platform.OS === 'web' ? undefined : 'padding';

/** Só a barra do sistema. No Expo Go do Android a margem de baixo vem somada com o teclado. */
export function margemDeBaixo(bottom: number, aberto: boolean, daBarra?: number) {
  return aberto ? 0 : Math.min(bottom, daBarra ?? bottom);
}

/**
 * As margens da tela pra quem fica junto de um campo. Com o teclado aberto a de baixo some, porque a barra do
 * sistema fica atrás dele e o espaço já é do `KeyboardAvoidingView`.
 */
export function useMargens() {
  const { top, bottom } = useSafeAreaInsets();
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const ios = Platform.OS === 'ios';
    const abre = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setAberto(true));
    const fecha = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setAberto(false));
    return () => {
      abre.remove();
      fecha.remove();
    };
  }, []);
  return { top, bottom: margemDeBaixo(bottom, aberto, Platform.OS === 'android' ? initialWindowMetrics?.insets.bottom : undefined) };
}
