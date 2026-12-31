import type { User } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { copia, donoLocal, recebe, sincroniza, vincula } from '@/dados/sincronia';
import type { Respostas } from '@/dominio/abertura';
import type { Diario } from '@/hoje/useDiario';
import { Botao, BotaoDeTexto } from '@/ui/Botao';
import { Campo } from '@/ui/Campo';
import { Gaveta } from '@/ui/Gaveta';
import { cores, texto } from '@/ui/tokens';
import { autentica, type Modo } from './acesso';
import { cliente } from './cliente';

type Props = { d: Diario; r: Respostas; muda: (f: (r: Respostas) => Respostas) => void; escuro: boolean; visivel: boolean };
const legenda = [texto.apoio, { color: cores.tinta }];

export function Conta({ d, r, muda, escuro, visivel }: Props) {
  const [aberta, abre] = useState(false);
  const [user, usuario] = useState<User | null>(null);
  const [dono, defineDono] = useState<string>();
  const [estado, diz] = useState('');
  const [ocupado, espera] = useState(false);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [codigo, setCodigo] = useState('');
  const [modo, troca] = useState<Modo>('entrar');
  const [backup, setBackup] = useState('');
  const [importando, importa] = useState(false);
  const trava = useRef(false);
  const atualizar = useCallback(
    ({ mudou, recebido }: { mudou: boolean; recebido?: Respostas }) => {
      if (recebido) muda(() => recebido);
      if (mudou) d.tentaDeNovo();
    },
    [d, muda],
  );

  useEffect(() => {
    if (!cliente) return;
    let ativo = true;
    const { data } = cliente.auth.onAuthStateChange((_evento, sessao) => {
      if (ativo) usuario(sessao?.user ?? null);
    });
    donoLocal()
      .then((id) => {
        if (ativo) defineDono(id);
      })
      .catch(() => diz('Não consegui ler a conta deste aparelho.'));
    return () => {
      ativo = false;
      data.subscription.unsubscribe();
    };
  }, []);
  const sincronizar = useCallback(
    async (primeira = false) => {
      if (!cliente || !user || trava.current || (!primeira && dono !== user.id)) return;
      const supa = cliente;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      trava.current = true;
      espera(true);
      try {
        if (primeira) {
          await vincula(user.id);
          defineDono(user.id);
        }
        atualizar(
          await sincroniza(user.id, r, async (itens) => {
            const { data, error } = await supa.rpc('sincronizar', { conta: user.id, itens }).abortSignal(controller.signal);
            if (error) throw error;
            return data;
          }),
        );
        diz('Tudo sincronizado.');
      } catch {
        diz('Não consegui sincronizar. Seus dados continuam aqui. Vou tentar de novo.');
      } finally {
        clearTimeout(timeout);
        trava.current = false;
        espera(false);
      }
    },
    [user, dono, atualizar, r],
  );
  const ultima = useRef(sincronizar);
  useEffect(() => {
    ultima.current = sincronizar;
  }, [sincronizar]);
  useEffect(() => {
    if (!user || user.id !== dono || !d.caderno) return;
    const roda = () => {
      if (AppState.currentState === 'active') void ultima.current();
    };
    const timer = setTimeout(roda, 1300);
    const intervalo = setInterval(roda, 120000);
    const listener = AppState.addEventListener('change', (s) => {
      if (s === 'active') roda();
    });
    return () => {
      clearTimeout(timer);
      clearInterval(intervalo);
      listener.remove();
    };
  }, [user, dono, d.caderno, r]);

  const faz = async (acao: () => Promise<void>) => {
    if (trava.current) return;
    trava.current = true;
    espera(true);
    diz('');
    try {
      await acao();
    } catch (erro) {
      if (erro instanceof Error && 'code' in erro && erro.code === 'email_address_not_authorized') {
        diz('Nesta fase de testes, use o e-mail da equipe do Bate-Ponto.');
      } else if (erro instanceof Error && 'code' in erro && erro.code === 'over_email_send_rate_limit') {
        diz('Muitos e-mails enviados. Aguarde um pouco antes de pedir outro.');
      } else if (comCodigo) {
        diz('Confira se o link ou código é o mais recente e ainda não foi usado.');
      } else diz('Não consegui concluir. Confira os dados e tente novamente.');
    } finally {
      trava.current = false;
      espera(false);
    }
  };
  const entrar = async () => {
    if (!cliente) return;
    const proximo = await autentica(cliente.auth, modo, email, senha, codigo);
    setSenha('');
    setCodigo('');
    troca(proximo);
    if (proximo === 'codigo') diz('Se a conta existir, você receberá um e-mail para trocar a senha.');
  };
  const fecha = () => {
    abre(false);
    troca('entrar');
    setSenha('');
    setCodigo('');
    setBackup('');
    importa(false);
  };
  const comCodigo = modo === 'codigo' || modo === 'confirmar';
  const comSenha = modo !== 'recuperar' && modo !== 'confirmar';
  return (
    <>
      {visivel && (
        <BotaoDeTexto escuro={escuro} onPress={() => abre(true)}>
          {cliente ? 'Minha conta e backup' : 'Backup do caderno'}
        </BotaoDeTexto>
      )}
      <Gaveta aberta={aberta} titulo={cliente ? 'Minha conta' : 'Backup do caderno'} aoFechar={fecha}>
        <View style={{ gap: 14 }}>
          {cliente &&
            (user ? (
              <>
                <Text style={legenda}>{user.email}</Text>
                <Text style={legenda}>O caderno fica neste aparelho mesmo depois de sair. Só uma conta pode sincronizá-lo.</Text>
                {dono && dono !== user.id ? (
                  <Text style={legenda}>Entre com a conta vinculada a este aparelho.</Text>
                ) : (
                  <Botao desligado={ocupado} onPress={() => void sincronizar(!dono)}>
                    {dono ? 'Sincronizar agora' : 'Vincular e sincronizar meu caderno'}
                  </Botao>
                )}
                <BotaoDeTexto
                  onPress={() =>
                    void faz(async () => {
                      if (!cliente) return;
                      const res = await cliente.auth.signOut({ scope: 'local' });
                      if (res.error) throw res.error;
                    })
                  }
                >
                  Sair da conta
                </BotaoDeTexto>
              </>
            ) : (
              <>
                <Campo
                  rotulo="E-mail"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!comCodigo}
                />
                {comCodigo && (
                  <>
                    <Text style={legenda}>No e-mail, copie o link do botão sem abrir e cole aqui. Se recebeu um código, digite os números.</Text>
                    <Campo rotulo="Link ou código do e-mail" value={codigo} onChangeText={setCodigo} secureTextEntry autoCapitalize="none" autoCorrect={false} />
                  </>
                )}
                {comSenha && (
                  <Campo rotulo={modo === 'codigo' ? 'Nova senha' : 'Senha'} secureTextEntry value={senha} onChangeText={setSenha} autoCapitalize="none" />
                )}
                <Botao desligado={ocupado || !email.trim() || (comSenha && senha.length < 6) || (comCodigo && !codigo.trim())} onPress={() => void faz(entrar)}>
                  {{ entrar: 'Entrar', criar: 'Criar conta', recuperar: 'Enviar e-mail', codigo: 'Salvar nova senha', confirmar: 'Confirmar cadastro' }[modo]}
                </Botao>
                <BotaoDeTexto
                  onPress={() => {
                    setSenha('');
                    setCodigo('');
                    troca(modo === 'entrar' ? 'criar' : 'entrar');
                    diz('');
                  }}
                >
                  {modo === 'entrar' ? 'Criar uma conta' : 'Voltar para o login'}
                </BotaoDeTexto>
                {modo === 'entrar' && <BotaoDeTexto onPress={() => troca('recuperar')}>Esqueci minha senha</BotaoDeTexto>}
              </>
            ))}
          {!!estado && (
            <Text accessibilityLiveRegion="polite" style={legenda}>
              {estado}
            </Text>
          )}
          <Text style={legenda}>Guarde uma cópia privada dos estudos e lembretes. A cópia contém seus dados em texto. Evite compartilhar.</Text>
          {importando ? (
            <>
              <Campo rotulo="Cole sua cópia" value={backup} onChangeText={setBackup} multiline numberOfLines={4} />
              <Text style={legenda}>Vou juntar os registros. Em caso de conflito, fica a versão mais recente de cada item.</Text>
              <Botao
                desligado={ocupado || !backup}
                onPress={() =>
                  void faz(async () => {
                    const b = JSON.parse(backup);
                    if (b.bateponto !== 1 || !Array.isArray(b.itens) || !b.itens.length) throw Error();
                    atualizar(await recebe(b.itens));
                    importa(false);
                    setBackup('');
                    diz('Cópia restaurada.');
                  })
                }
              >
                Restaurar cópia
              </Botao>
            </>
          ) : (
            <>
              <Botao tom="amarelo" desligado={ocupado} onPress={() => void faz(async () => setBackup(JSON.stringify({ bateponto: 1, itens: await copia(r) })))}>
                Gerar cópia
              </Botao>
              {!!backup && <Campo rotulo="Copie e guarde este texto" value={backup} onChangeText={() => {}} selectTextOnFocus multiline numberOfLines={4} />}
              <BotaoDeTexto
                onPress={() => {
                  setBackup('');
                  importa(true);
                }}
              >
                Tenho uma cópia
              </BotaoDeTexto>
            </>
          )}
        </View>
      </Gaveta>
    </>
  );
}
