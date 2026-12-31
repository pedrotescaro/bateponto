import { useRef, useState } from 'react';
import { Keyboard, Text } from 'react-native';
import { autentica } from '@/conta/acesso';
import { cliente } from '@/conta/cliente';
import { Botao, BotaoDeTexto } from '@/ui/Botao';
import { Campo } from '@/ui/Campo';
import { cores, texto } from '@/ui/tokens';

export function Entrar({ continuar, cancelar }: { continuar: () => void; cancelar: () => void }) {
  const [email, defineEmail] = useState('');
  const [senha, defineSenha] = useState('');
  const [erro, avisa] = useState('');
  const [ocupado, espera] = useState(false);
  const trava = useRef(false);
  const pronto = !!email.trim() && senha.length >= 6;
  const entrar = async () => {
    if (!cliente || !pronto || trava.current) return;
    trava.current = true;
    espera(true);
    avisa('');
    Keyboard.dismiss();
    try {
      const modo = await autentica(cliente.auth, 'entrar', email, senha, '');
      if (modo === 'entrar') continuar();
      else avisa('Confirme seu e-mail em Minha conta e backup.');
    } catch {
      avisa('Não consegui entrar. Confira o e-mail, a senha e a conexão.');
    } finally {
      trava.current = false;
      espera(false);
    }
  };
  return (
    <>
      <Text style={[texto.cartao, { color: cores.tinta }]}>Entre para usar a IA</Text>
      <Text style={[texto.apoio, { color: cores.tinta }]}>Use sua conta do Bate-Ponto. O backup é opcional.</Text>
      <Campo claro rotulo="E-mail" value={email} onChangeText={defineEmail} editable={!ocupado}
        autoCapitalize="none" keyboardType="email-address" autoCorrect={false} autoComplete="email" />
      <Campo claro rotulo="Senha" value={senha} onChangeText={defineSenha} editable={!ocupado}
        secureTextEntry autoCapitalize="none" autoComplete="current-password" onSubmitEditing={entrar} erro={erro} />
      <Botao desligado={!pronto || ocupado} onPress={entrar}>{ocupado ? 'Entrando…' : 'Entrar e enviar'}</Botao>
      {!ocupado && <BotaoDeTexto onPress={cancelar}>Voltar sem enviar</BotaoDeTexto>}
    </>
  );
}
