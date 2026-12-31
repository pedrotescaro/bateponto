import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const chave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const storage =
  Platform.OS === 'web'
    ? undefined
    : {
        getItem: (k: string) => SecureStore.getItemAsync(k),
        setItem: (k: string, v: string) => SecureStore.setItemAsync(k, v),
        removeItem: (k: string) => SecureStore.deleteItemAsync(k),
      };
export const cliente =
  url && chave && /^https?:\/\//.test(url)
    ? createClient(url, chave, {
        auth: { storage, flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
      })
    : null;

if (cliente && Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) => {
    if (s === 'active') void cliente.auth.startAutoRefresh();
    else void cliente.auth.stopAutoRefresh();
  });
}
