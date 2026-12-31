import * as Apple from 'expo-apple-authentication';
import { isRunningInExpoGo } from 'expo';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as Browser from 'expo-web-browser';
import { Platform } from 'react-native';

import { cliente } from './cliente';

const retorno = 'bateponto://entrar';
const verificador = 'bateponto.pkce';
const base = process.env.EXPO_PUBLIC_SUPABASE_URL + '/auth/v1';
const apikey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
let troca: Promise<void> | undefined;

// O roteador e a sessão do navegador podem receber o mesmo retorno no Android.
export function concluir(codigo: string) {
  return troca ??= concluirUmaVez(codigo).finally(() => { troca = undefined; });
}

async function concluirUmaVez(codigo: string) {
  if (!cliente) throw Error();
  if (Platform.OS === 'web') {
    const { error } = await cliente.auth.exchangeCodeForSession(codigo);
    if (error) throw error;
    return;
  }
  const segredo = await SecureStore.getItemAsync(verificador);
  if (!segredo) {
    if ((await cliente.auth.getSession()).data.session) return;
    throw Error();
  }
  const res = await fetch(base + '/token?grant_type=pkce', {
    method: 'POST', headers: { apikey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ auth_code: codigo, code_verifier: segredo }),
  });
  if (!res.ok) throw Error();
  const { error } = await cliente.auth.setSession(await res.json());
  if (error) throw error;
  await SecureStore.deleteItemAsync(verificador);
}

export async function social(provider: 'google' | 'apple') {
  if (!cliente) throw Error();
  if (isRunningInExpoGo())
    return 'No Expo Go, entre por e-mail. O login social precisa do app instalado.';
  const settings = await fetch(base + '/settings', { headers: { apikey } });
  if (!settings.ok) throw Error();
  if (!(await settings.json()).external[provider])
    return (provider === 'apple' ? 'Apple' : 'Google') + ' ainda não está disponível. Entre por e-mail.';
  if (Platform.OS === 'ios' && provider === 'apple') {
    const nonce = Crypto.randomUUID();
    const cred = await Apple.signInAsync({
      nonce: await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce),
      requestedScopes: [Apple.AppleAuthenticationScope.EMAIL, Apple.AppleAuthenticationScope.FULL_NAME],
    });
    if (!cred.identityToken) throw Error();
    const { error } = await cliente.auth.signInWithIdToken({ provider, token: cred.identityToken, nonce });
    if (error) throw error;
    return;
  }
  if (Platform.OS === 'web') {
    const { error } = await cliente.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + '/entrar' } });
    if (error) throw error;
    return;
  }
  // Hermes pode não ter SubtleCrypto. Use S256 também nesse caso.
  const segredo = Crypto.randomUUID() + Crypto.randomUUID();
  const hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, segredo, { encoding: Crypto.CryptoEncoding.BASE64 });
  await SecureStore.setItemAsync(verificador, segredo);
  const query = new URLSearchParams({
    provider, redirect_to: retorno, code_challenge_method: 's256',
    code_challenge: hash.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  });
  const res = await Browser.openAuthSessionAsync(base + '/authorize?' + query, retorno);
  if (res.type !== 'success') return 'Entrada cancelada.';
  const codigo = new URL(res.url).searchParams.get('code');
  if (!res.url.startsWith(retorno + '?') || !codigo) throw Error();
  await concluir(codigo);
}
