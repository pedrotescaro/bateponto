import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka/600SemiBold';
import { Outfit_400Regular } from '@expo-google-fonts/outfit/400Regular';
import { Outfit_500Medium } from '@expo-google-fonts/outfit/500Medium';
import { Outfit_600SemiBold } from '@expo-google-fonts/outfit/600SemiBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

SplashScreen.preventAutoHideAsync();

export default function Raiz() {
  const [prontas, erro] = useFonts({ Fredoka_600SemiBold, Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold });

  useEffect(() => {
    // Sem a fonte, abre com a do sistema. Melhor que ficar preso na abertura.
    if (prontas || erro) SplashScreen.hideAsync();
  }, [prontas, erro]);

  if (!prontas && !erro) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }}>
        {/* Quem termina a abertura não está indo mais fundo: a tela só troca. */}
        <Stack.Screen name="[aba]" options={{ animation: 'fade' }} />
        <Stack.Screen name="abertura" options={{ animation: 'fade' }} />
        <Stack.Screen name="entrar" options={{ animation: 'fade' }} />
        {/* Telas de conferir desenho e movimento. Fora do desenvolvimento, não abrem. */}
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="vitrine" />
          <Stack.Screen name="pecas" />
        </Stack.Protected>
      </Stack>
    </GestureHandlerRootView>
  );
}
