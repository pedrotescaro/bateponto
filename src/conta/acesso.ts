import type { SupabaseClient } from '@supabase/supabase-js';
export type Modo = 'entrar' | 'criar' | 'recuperar' | 'codigo' | 'confirmar';
type Auth = Pick<SupabaseClient['auth'], 'resetPasswordForEmail' | 'signUp' | 'signInWithPassword' | 'verifyOtp' | 'updateUser' | 'signOut'>;

// Aceita o link original do e-mail padrão. Nunca abre o destino nem segue redirect_to.
function verificacao(email: string, valor: string, recuperar: boolean) {
  const token = valor.trim();
  if (/^\d{6,10}$/.test(token)) return { email, token, type: recuperar ? 'recovery' as const : 'signup' as const };
  const projeto = process.env.EXPO_PUBLIC_SUPABASE_URL;
  if (!projeto || !/^https?:\/\//i.test(token)) throw Error('Link inválido');
  const url = new URL(token);
  const tipo = url.searchParams.get('type');
  const hash = url.searchParams.get('token');
  if (
    url.origin !== new URL(projeto).origin || url.username || url.password || url.pathname !== '/auth/v1/verify' ||
    !hash || url.searchParams.getAll('token').length !== 1 || url.searchParams.getAll('type').length !== 1 ||
    (recuperar ? tipo !== 'recovery' : tipo !== 'signup' && tipo !== 'email')
  ) throw Error('Link inválido');
  return { token_hash: hash, type: recuperar ? 'recovery' as const : 'email' as const };
}

export async function autentica(auth: Auth, modo: Modo, email: string, senha: string, codigo: string): Promise<Modo> {
  const dados = { email: email.trim(), password: senha };
  if (modo === 'recuperar') {
    const { error } = await auth.resetPasswordForEmail(dados.email);
    if (error) throw error;
    return 'codigo';
  }
  if (modo === 'codigo' || modo === 'confirmar') {
    const pedido = verificacao(dados.email, codigo, modo === 'codigo');
    const { data, error } = await auth.verifyOtp(pedido);
    if (error) throw error;
    if ('token_hash' in pedido && data?.user?.email?.toLowerCase() !== dados.email.toLowerCase()) {
      await auth.signOut({ scope: 'local' });
      throw Error('O link pertence a outra conta');
    }
    if (modo === 'codigo') {
      const resultado = await auth.updateUser({ password: senha });
      if (resultado.error) {
        await auth.signOut({ scope: 'local' });
        throw resultado.error;
      }
    }
  } else {
    const { data, error } = modo === 'criar' ? await auth.signUp(dados) : await auth.signInWithPassword(dados);
    if (error) throw error;
    if (!data.session) return 'confirmar';
  }
  return 'entrar';
}
