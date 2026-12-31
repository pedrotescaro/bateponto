# Bate-Ponto · Integrações e distribuição

## Entrada obrigatória e sincronização opcional

1. Em um projeto Supabase dedicado, aplique os arquivos de `supabase/migrations` pela ordem do nome. Execute os testes de `supabase/tests` apenas em um banco descartável de teste. Eles criam contas temporárias e fazem rollback.
2. Ative e-mail, senha e confirmação de cadastro no Auth. No serviço de envio padrão do Supabase, use um e-mail da equipe. Copie o link do botão de confirmação ou recuperação sem abri-lo e cole em **Link ou código do e-mail**. O app valida o endereço do projeto e a finalidade do link. Nunca compartilhe o link ou o código.
3. Use `.env.example` como referência para `.env.local`. Configure `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Só a chave publicável vai no aplicativo. Repita a configuração pública no ambiente do build.
4. Conclua a abertura e entre. O cartão fica salvo no aparelho. Para sincronizar, abra Minha conta e backup e vincule o caderno. O aplicativo sincroniza após mudanças, ao voltar ao primeiro plano, a cada dois minutos em primeiro plano e por solicitação.
5. Para testar entre dois aparelhos, vincule a mesma conta, registre tempo offline em um deles, reconecte e sincronize ambos. Confira também a edição de uma carta e a remoção de um lembrete.

Antes de abrir o cadastro ao público, configure [SMTP próprio](https://supabase.com/docs/guides/auth/auth-smtp). Para trocar links por códigos, em Authentication → Email Templates, use `supabase/templates/confirmation.html` em Confirm sign up e `supabase/templates/recovery.html` em Reset password. Preserve `{{ .Token }}` nos dois modelos. O ambiente Supabase local já carrega esses arquivos.

### Login social no projeto hospedado

1. Em Authentication → URL Configuration, autorize `bateponto://entrar` e a URL web exata terminada em `/entrar`. No desenvolvimento web local use, por exemplo, `http://localhost:8087/entrar`. O arquivo config.toml configura apenas a instância local.
2. No Google Auth Platform, configure a tela de consentimento e crie um cliente do tipo Aplicativo da Web. Autorize o retorno `https://<seu-projeto>.supabase.co/auth/v1/callback` com o identificador do seu projeto. Salve ID e segredo no [provedor Google](https://supabase.com/docs/guides/auth/social-login/auth-google) do Supabase.
3. No Apple Developer habilite Sign in with Apple para o App ID `com.bateponto.estudos`. Para Android e web, associe um Services ID ao App ID, cadastre o domínio `<seu-projeto>.supabase.co` e o mesmo retorno HTTPS. No [provedor Apple](https://supabase.com/docs/guides/auth/social-login/auth-apple) registre ambos os identificadores e o segredo gerado com a chave da Apple. Renove o segredo antes de vencer, em no máximo seis meses. Nunca inclua chaves privadas ou segredos no app.
4. No Expo Go teste a entrada por e-mail. Para validar o retorno dos provedores use um build com o esquema registrado. Teste cancelamento, retorno com o app fechado, reabertura e saída da conta.

Com o Metro na porta 8081 e a integração configurada, rode `$env:TESTE_CONTA='1'; npm run telas -- tudo conta` no PowerShell. Esse roteiro intercepta os pedidos ao Supabase e simula cadastro, recuperação e sincronização em cinco configurações de tela. Com a IA habilitada no cliente, defina também `$env:TESTE_TICO='1'` para simular consentimento, resposta em partes, limite da API e funcionamento local após a falha.

O SQLite é a fonte da interface. A cópia inclui o perfil, os dias, as sessões, os blocos, as subtarefas, os tópicos personalizados, os lembretes, as ocorrências e as cartas. O formato remoto atual é uma linha JSON por registro, com chave composta por conta, tabela e identificador. A sincronização compara o caderno inteiro e preserva exclusões lógicas. Alterações concorrentes no mesmo registro são resolvidas pela data de atualização do aparelho. Relógios incorretos podem afetar o resultado.

O primeiro vínculo reserva o caderno local para aquela conta. Sair encerra a sessão e deixa a cópia local acessível ao usuário do aparelho. Evite usar o mesmo perfil do aparelho para pessoas diferentes. O onboarding mostra apenas dezenas completas de contas com estudo sincronizado, a partir de dez. Sem uma consulta válida, o número fica oculto.

## Poc

Os comandos locais funcionam sem rede. Publique a função `tico` com os três arquivos TypeScript da pasta (`npx supabase functions deploy tico`) e as configurações de `supabase/config.toml`. A função valida o token no Supabase Auth antes de reservar a cota de 20 pedidos por conta por dia UTC. Cada pergunta conta uma vez, mesmo quando passa por mais de um serviço.

O Poc tenta os serviços nesta ordem e passa pro próximo quando um falha, demora 12 segundos pra começar, acaba a cota ou cai no meio da resposta. Quem falhou descansa um pouco e vai pro fim da fila. Só entra quem tem chave. Salve as chaves no projeto dedicado, em Edge Functions → Secrets.

| Ordem | Chave | Onde criar | Modelo padrão | Pra trocar o modelo |
|---|---|---|---|---|
| 1 | `NVIDIA_API_KEY` | [build.nvidia.com](https://build.nvidia.com/nvidia/nemotron-3.5-super-vl-120b-a12b) | `nvidia/nemotron-3.5-super-vl-120b-a12b` | `NVIDIA_MODELO` |
| 2 | `GEMINI_API_KEY` | [aistudio.google.com](https://aistudio.google.com/apikey) | `gemini-3.8-flash` | `GEMINI_MODELO` |
| 3 | `OPENROUTER_API_KEY` | [openrouter.ai](https://openrouter.ai/settings/keys) | três modelos `:free` | `OPENROUTER_MODELO`, até três separados por vírgula |
| 4 | `GROQ_API_KEY` | [console.groq.com](https://console.groq.com/keys) | `qwen/qwen3.8-27b` | `GROQ_MODELO` |

Antes de abrir pro público, confira as condições de cada um. Lidas em 29/12/2026:

- **NVIDIA:** a API grátis é [só pra teste](https://assets.ngc.nvidia.com/products/api-catalog/legal/NVIDIA%20API%20Trial%20Terms%20of%20Service.pdf). Não vale pra produção, e os termos proíbem mandar dado pessoal, confidencial ou de saúde.
- **Gemini:** os [termos](https://ai.google.dev/gemini-api/terms) não permitem app voltado a menores de 18 anos ou que eles provavelmente usem. Enem e FUVEST têm esse público. No plano grátis, o texto pode ser lido por revisores e usado pra melhorar os produtos.
- **OpenRouter:** os modelos grátis têm [limite](https://openrouter.ai/docs/faq) de 50 pedidos por dia na conta toda, ou 1.000 depois de comprar créditos.
- **Groq:** os [limites](https://console.groq.com/docs/rate-limits) valem pra organização inteira.

A tela de permissão cita os quatro serviços. Mudou quem recebe a pergunta? Atualize o texto em `src/agente/Conversa.tsx` e a versão em `src/agente/memoria.ts`, pra todo mundo responder de novo. `TICO_LIMITE` altera apenas a cota por conta. O registro da função anota só o serviço, o status e o código do erro.

No app, defina `EXPO_PUBLIC_TICO_IA=true`. Com sessão e consentimento, o Poc envia a pergunta, data, hora, fuso, um resumo do estudo e a última troca, sem lembretes nem agenda do dia. As propostas são validadas no aparelho e exigem confirmação antes de alterar dados. Para testar, abra Poc → Conversar com o Poc e peça uma explicação curta. Verifique uma pergunta de continuação, o cancelamento e um comando local. O status HTTP 200 só confirma o início da transmissão. O cliente espera o evento final para aceitar a resposta.

Para verificar o servidor com o Deno, sem credenciais nem consumo da API, execute na raiz do repositório

```sh
deno check --no-lock --node-modules-dir=none supabase/functions/tico/index.ts
deno test --no-lock --node-modules-dir=none supabase/functions/tico_test.ts
```

## Testes de interface e capturas

Em desenvolvimento, abra `/vitrine` para ver as animações do Poc e `/pecas` para explorar os componentes. Com o servidor web na porta 8081, `npm run telas` salva capturas em `telas/`. Para limitar o roteiro, use `npm run telas -- celular hoje`.

- `npm run telas -- tudo materiaManual,cartas,conversa` percorre o registro por matéria, as cartas, a conversa local e o backup.
- `npm run telas -- tudo registro,registroExtra` combina cronômetro e registro manual no mesmo dia.
- `npm run telas -- site hoje,plano,provas,lembretes` gera capturas em alta resolução. Converta as imagens selecionadas para WebP em `site/telas/` e confira se contêm apenas dados de demonstração.

Para testar o export em `dist/`, defina `TESTE_DIST=1` antes de executar o roteiro.

## Site de apresentação

Execute `npm run site` e abra [localhost:4173](http://localhost:4173). Quando mudar os dados das provas, as regras de estudo ou os desenhos compartilhados com o app, rode `npm run site:gera`. Os arquivos em `site/js/app/` são gerados automaticamente.

O endereço do aplicativo fica em `site/js/config.js`. Enquanto estiver vazio, a página avisa que o app está em desenvolvimento. Ao mudar o domínio do site, rode `npm run site:gera -- https://seu-endereco` para atualizar a URL de prévia nas redes sociais.

## Distribuição

O identificador inicial de Android e iOS é `com.bateponto.estudos`. Confirme a titularidade e a disponibilidade antes do primeiro envio. O arquivo `eas.json` separa APK interno, simulador iOS e produção com incremento de versão. As credenciais das lojas não fazem parte do repositório.

```sh
npx expo lint
npx tsc --noEmit
npx jest --runInBand
npx expo-doctor
npx expo export --platform all
npx eas-cli@latest build --profile preview --platform android
npx eas-cli@latest build --profile simulator --platform ios
npx eas-cli@latest build --profile production --platform all
```

O `.easignore` deixa os arquivos `.env` de fora do envio. Antes do primeiro build, cadastre no EAS as três variáveis `EXPO_PUBLIC_` do `.env.example`, no ambiente usado pelo perfil. Sem elas o app instalado não passa da tela de entrada.

O export produz pacotes JavaScript e ativos. A instalação nas lojas exige builds nativos assinados. Antes de publicar, valide em aparelho físico o tempo de execução, a permissão de avisos, o toque em Já fiz, teclado, notificações com o app fechado, leitor de tela, letra grande e o uso sem rede. Confira as datas na banca, a política de privacidade, o fluxo de exclusão de conta e as declarações de dados nas lojas.

Na web, sirva por HTTPS com fallback de rotas para `index.html`, tipo MIME `application/wasm`, `Cross-Origin-Opener-Policy: same-origin` e `Cross-Origin-Embedder-Policy: require-corp`. O SQLite web usa esses cabeçalhos. Avisos locais são um recurso dos aplicativos nativos.
