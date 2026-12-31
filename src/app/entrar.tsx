import * as Apple from 'expo-apple-authentication';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { autentica, type Modo } from '@/conta/acesso';
import { cliente } from '@/conta/cliente';
import { concluir, social } from '@/conta/social';
import { useAbertura } from '@/abertura/useAbertura';
import { Tico } from '@/tico/Tico';
import { Botao, BotaoDeTexto } from '@/ui/Botao';
import { Campo } from '@/ui/Campo';
import { Entra } from '@/ui/Passagem';
import { COM_TECLADO, useMargens } from '@/ui/teclado';
import { cores, fontes, texto } from '@/ui/tokens';

const acao = { entrar: 'Entrar', criar: 'Criar conta', recuperar: 'Enviar e-mail', codigo: 'Salvar nova senha', confirmar: 'Confirmar cadastro' };

function Marca({ google }: { google: boolean }) {
  return google ? (
    <Svg width={21} height={21} viewBox="0 0 48 48">
      <Path fill="#4285F4" d="M46 24.5c0-1.6-.14-3.14-.4-4.62H24v8.74h12.34a10.56 10.56 0 0 1-4.58 6.92v5.68h7.42C43.52 37.22 46 31.34 46 24.5Z" />
      <Path fill="#34A853" d="M24 47c6.22 0 11.44-2.06 15.18-5.78l-7.42-5.68C29.7 36.92 27.08 37.74 24 37.74c-6 0-11.08-4.04-12.9-9.48H3.42v5.88A23 23 0 0 0 24 47Z" />
      <Path fill="#FBBC05" d="M11.1 28.26a14 14 0 0 1 0-8.52v-5.88H3.42a23 23 0 0 0 0 20.28Z" />
      <Path fill="#EA4335" d="M24 10.26c3.38 0 6.4 1.16 8.78 3.44l6.56-6.56A22 22 0 0 0 24 1 23 23 0 0 0 3.42 13.86l7.68 5.88C12.92 14.3 18 10.26 24 10.26Z" />
    </Svg>
  ) : (
    <Svg width={21} height={21} viewBox="0 0 24 24">
      <Path fill="white" d="M17.1.5c.2 2.8-2.2 5.5-5 5.3-.2-2.7 2.3-5.1 5-5.3ZM21 8.2c-4.4 2.6-3.5 8.1.9 9.8-1 2.4-3.1 5.7-5.2 5.7-1.6 0-2.3-1-4.2-1s-2.7 1-4.1 1C5 23.7 1.6 16.6 2.1 12c.5-4.8 4.4-7.4 8.3-5.8l2 .7c2.4-.5 5.7-2.8 8.6 1.3Z" />
    </Svg>
  );
}

export default function Entrar() {
  const router = useRouter();
  const { code, error } = useLocalSearchParams<{ code?: string; error?: string }>();
  const { r } = useAbertura();
  const { top, bottom } = useMargens();
  const scroll = useRef<ScrollViewInstance>(null);
  const [modo, troca] = useState<Modo>('entrar');
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const listener = Keyboard.addListener('keyboardDidShow', () => {
      // O Android primeiro reposiciona a rolagem no campo que recebeu foco.
      if (modo === 'codigo' || modo === 'confirmar') return;
      timer = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 200);
    });
    return () => {
      clearTimeout(timer);
      listener.remove();
    };
  }, [modo]);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [codigo, setCodigo] = useState('');
  const [aviso, diz] = useState('');
  const [ocupado, espera] = useState(false);
  const comCodigo = modo === 'codigo' || modo === 'confirmar';
  const comSenha = modo !== 'recuperar' && modo !== 'confirmar';

  useEffect(() => {
    let ativo = true;
    async function inicia() {
      if (!cliente) return diz('Conexão com o Bate-Ponto indisponível.');
      if (error) diz('Entrada cancelada. Tente novamente.');
      if (code) await concluir(code);
      const { data } = await cliente.auth.getSession();
      if (ativo && data.session) router.replace('/hoje');
    }
    inicia().catch(() => ativo && diz('Não consegui validar a entrada. Tente novamente.'));
    return () => { ativo = false; };
  }, [code, error, router]);

  function muda(m: Modo) {
    troca(m);
    setSenha('');
    setCodigo('');
    diz('');
  }

  async function entrar(provedor?: 'google' | 'apple') {
    if (ocupado || !cliente) return;
    espera(true);
    diz('');
    try {
      if (provedor) {
        const recado = await social(provedor);
        if (recado) return diz(recado);
      } else {
        const proximo = await autentica(cliente.auth, modo, email, senha, codigo);
        if (proximo !== 'entrar') return muda(proximo);
      }
      if ((await cliente.auth.getSession()).data.session) router.replace('/hoje');
    } catch (e) {
      const motivo = e instanceof Error && 'code' in e ? e.code : '';
      if (motivo === 'ERR_REQUEST_CANCELED') return;
      if (motivo === 'email_not_confirmed') muda('confirmar');
      else if (motivo === 'invalid_credentials') diz('E-mail ou senha incorretos. Confira e tente de novo.');
      else if (motivo === 'over_email_send_rate_limit') diz('Aguarde um pouco antes de pedir outro e-mail.');
      else diz(comCodigo ? 'Confira o link ou código mais recente.' : 'Não consegui entrar. Confira a conexão e tente novamente.');
    } finally {
      espera(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: cores.amarelo }} behavior={COM_TECLADO}>
    <ScrollView ref={scroll} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <StatusBar style="dark" />
      <Entra de="cima" style={[s.capa, { paddingTop: top + 28 }]}>
        <View style={s.fita} />
        <View style={s.cracha}>
          <View style={s.furo} />
          <Tico estado="feliz" tamanho={76} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[texto.cartao, s.tinta]} numberOfLines={1}>{r.nome.trim() || 'Bate-Ponto'}</Text>
            <Text style={[texto.apoio, s.tinta]} numberOfLines={1}>{r.prova.nome || 'Cartão de estudo'}</Text>
            <View style={{ flexDirection: 'row', gap: 2 }}>
              {[3,1,4,1,2,3,1,1,4,2,1,3,1,4,1,2,1,3,2,1,4,1,2].map((width,i) =>
                <View key={i} style={{ width, height: 16, backgroundColor: cores.tinta }} />)}
            </View>
          </View>
        </View>
      </Entra>
      <Entra de="baixo" ordem={1} style={[s.folha, { paddingBottom: bottom + 16 }]}>
        <View style={s.form}>
          <Text accessibilityRole="header" style={s.titulo}>{modo === 'entrar' ? 'Entre no Bate-Ponto' : modo === 'recuperar' ? 'Recuperar senha' : acao[modo]}</Text>
          {modo === 'entrar' && <>
            {(['google','apple'] as const).map((p) => p === 'apple' && Platform.OS === 'ios' ?
              <Apple.AppleAuthenticationButton key={p} buttonType={Apple.AppleAuthenticationButtonType.CONTINUE}
                buttonStyle={Apple.AppleAuthenticationButtonStyle.BLACK} cornerRadius={26} style={{ height: 52 }} onPress={() => void entrar(p)} /> :
              <Pressable key={p} disabled={ocupado} accessibilityRole="button" onPress={() => void entrar(p)}
                style={({ pressed }) => [s.social, p === 'apple' && { backgroundColor: 'black', borderColor: 'black' }, pressed && { opacity: .7 }]}>
                <Marca google={p === 'google'} />
                <Text style={{ fontFamily: fontes.textoForte, fontSize: 17, color: p === 'apple' ? 'white' : cores.tinta }}>
                  {p === 'google' ? 'Continuar com Google' : 'Continuar com Apple'}
                </Text>
              </Pressable>)}
            <View style={s.linha}><View style={s.traco} /><Text style={[texto.apoio, s.tinta]}>ou</Text><View style={s.traco} /></View>
          </>}
          {!!aviso && <Text accessibilityRole="alert" style={[texto.corpo, s.tinta]}>{aviso}</Text>}
          <Campo claro rotulo="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" />
          {comCodigo && <>
            <Text style={[texto.apoio, s.tinta]}>Copie o link do e-mail sem abrir ou digite o código recebido.</Text>
            <Campo claro rotulo="Link ou código do e-mail" secureTextEntry value={codigo} onChangeText={setCodigo} autoCapitalize="none" />
          </>}
          {comSenha && <Campo claro rotulo={modo === 'codigo' ? 'Nova senha' : 'Senha'} secureTextEntry value={senha}
            returnKeyType="go" onSubmitEditing={() => { if (email.trim() && senha.length >= 6 && (!comCodigo || codigo.trim())) void entrar(); }}
            autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} onChangeText={setSenha} autoCapitalize="none" />}
          <Botao desligado={ocupado || !cliente || !email.trim() || (comSenha && senha.length < 6) || (comCodigo && !codigo.trim())}
            onPress={() => void entrar()}>{ocupado ? 'Aguarde…' : acao[modo]}</Botao>
          <View style={s.links}>
            <BotaoDeTexto onPress={() => !ocupado && muda(modo === 'entrar' ? 'criar' : 'entrar')}>{modo === 'entrar' ? 'Criar uma conta' : 'Voltar para o login'}</BotaoDeTexto>
            {modo === 'entrar' && <BotaoDeTexto onPress={() => !ocupado && muda('recuperar')}>Esqueci minha senha</BotaoDeTexto>}
          </View>
        </View>
      </Entra>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  tinta: { color: cores.tinta },
  capa: { alignItems: 'center', justifyContent: 'center', paddingBottom: 30, flexGrow: 1 },
  fita: { position: 'absolute', top: 0, height: '50%', width: 22, backgroundColor: cores.blush },
  cracha: { backgroundColor: cores.creme, borderColor: 'white', borderWidth: 4, borderRadius: 22, padding: 12, paddingTop: 23,
    width: '80%', maxWidth: 276, flexDirection: 'row', gap: 12, alignItems: 'center', transform: [{ rotate: '-5deg' }], boxShadow: '0 6px 0 #edb34c' },
  furo: { position: 'absolute', top: 8, alignSelf: 'center', left: '46%', width: 32, height: 7, borderRadius: 8, backgroundColor: cores.blush },
  folha: { backgroundColor: 'white', borderTopLeftRadius: 54, borderTopRightRadius: 54, flexGrow: 2, padding: 22, alignItems: 'center' },
  form: { width: '100%', maxWidth: 416, gap: 12 },
  titulo: { ...texto.tela, fontSize: 30, textAlign: 'center', color: cores.tinta, marginBottom: 6 },
  social: { borderWidth: 1, borderColor: '#CBBBC1', borderRadius: 26, minHeight: 52, padding: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  traco: { flex: 1, height: 1, backgroundColor: cores.bege },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-evenly', alignItems: 'center' },
});
