import { autentica } from '../acesso';
const email = 'teste@example.invalid';
function servico() {
  return {
    signUp: jest.fn().mockResolvedValue({ data: { session: null } }),
    signInWithPassword: jest.fn().mockResolvedValue({ data: { session: {} } }),
    resetPasswordForEmail: jest.fn().mockResolvedValue({}),
    verifyOtp: jest.fn().mockResolvedValue({}),
    updateUser: jest.fn().mockResolvedValue({}),
    signOut: jest.fn(),
  };
}
test('cadastro com confirmação e login', async () => {
  const auth = servico();
  expect(await autentica(auth, 'criar', email, 'senha', '')).toBe('confirmar');
  expect(await autentica(auth, 'confirmar', email, '', '123456')).toBe('entrar');
  expect(auth.verifyOtp).toHaveBeenCalledWith({ email, token: '123456', type: 'signup' });
  await autentica(auth, 'entrar', email, 'senha', '');
  expect(auth.signInWithPassword).toHaveBeenCalledWith({ email, password: 'senha' });
});
test('a recuperação exige o código e descarta a sessão se não puder salvar a senha', async () => {
  const auth = servico();
  expect(await autentica(auth, 'recuperar', email, '', '')).toBe('codigo');
  auth.verifyOtp.mockResolvedValueOnce({ error: Error('código inválido') });
  await expect(autentica(auth, 'codigo', email, 'nova', '999999')).rejects.toThrow('código inválido');
  expect(auth.updateUser).not.toHaveBeenCalled();
  auth.updateUser.mockResolvedValueOnce({ error: Error('recusada') });
  await expect(autentica(auth, 'codigo', email, 'nova', '123456')).rejects.toThrow();
  expect(auth.signOut).toHaveBeenCalled();
  await autentica(auth, 'codigo', email, 'nova', '123456');
  expect(auth.updateUser).toHaveBeenCalledWith({ password: 'nova' });
});

describe('links padrão do Supabase', () => {
  const projeto = 'https://teste.supabase.co';
  const link = projeto + '/auth/v1/verify?token=valor-do-teste&type=';
  const original = process.env.EXPO_PUBLIC_SUPABASE_URL;
  beforeEach(() => { process.env.EXPO_PUBLIC_SUPABASE_URL = projeto; });
  afterEach(() => {
    if (original === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    else process.env.EXPO_PUBLIC_SUPABASE_URL = original;
  });
  test.each(['email', 'signup'])('confirma %s sem navegar para o redirecionamento', async (tipo) => {
    const auth = servico();
    auth.verifyOtp.mockResolvedValueOnce({ data: { user: { email } } });
    await autentica(auth, 'confirmar', email, '', link + tipo + '&redirect_to=http://localhost:3000');
    expect(auth.verifyOtp).toHaveBeenCalledWith({ token_hash: 'valor-do-teste', type: 'email' });
    expect(auth.updateUser).not.toHaveBeenCalled();
  });
  test('recupera a conta e confere o e-mail antes de salvar a senha', async () => {
    const auth = servico();
    auth.verifyOtp.mockResolvedValueOnce({ data: { user: { email: 'outro@example.invalid' } } });
    await expect(autentica(auth, 'codigo', email, 'nova', link + 'recovery')).rejects.toThrow('outra conta');
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(auth.updateUser).not.toHaveBeenCalled();
    auth.verifyOtp.mockResolvedValueOnce({ data: { user: { email } } });
    await autentica(auth, 'codigo', email, 'nova', link + 'recovery');
    expect(auth.verifyOtp).toHaveBeenCalledWith({ token_hash: 'valor-do-teste', type: 'recovery' });
    expect(auth.updateUser).toHaveBeenCalledWith({ password: 'nova' });
  });
  test.each([link + 'signup', link + 'recovery&type=signup', link.replace('teste.', 'outro.') + 'recovery', 'qualquer texto'])(
    'recusa um link de recuperação inválido sem enviar dados ao servidor (%#)', async (url) => {
      const auth = servico();
      await expect(autentica(auth, 'codigo', email, 'nova', url)).rejects.toThrow();
      expect(auth.verifyOtp).not.toHaveBeenCalled();
    },
  );
});
