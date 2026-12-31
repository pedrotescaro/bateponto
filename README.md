<p align="center">
  <img src="site/previa.png" width="100%" alt="Estudou? Bate o ponto. Poc carimba o cartão de estudos da semana.">
</p>

<h1 align="center">Bate-Ponto</h1>

<p align="center">
  Um caderno de estudos para Android, iOS e web.<br>
  Você escolhe a meta do dia. Quando você chega lá, o Poc carimba o cartão.
</p>

<p align="center">
  <a href="https://batepontoapp.vercel.app/"><strong>Conheça o projeto</strong></a>
  &nbsp; · &nbsp; <a href="#como-rodar">Como rodar</a>
  &nbsp; · &nbsp; <a href="OPERACAO.md">Integrações e distribuição</a>
</p>

## Uma semana com o Poc

<p align="center">
  <img src="site/telas/hoje.webp" width="23%" alt="Hoje com o cartão da semana e a meta diária">
  <img src="site/telas/plano.webp" width="23%" alt="Plano de estudos organizado por dia">
  <img src="site/telas/provas.webp" width="23%" alt="Provas e pastas de matérias">
  <img src="site/telas/lembretes.webp" width="23%" alt="Lista de lembretes do dia">
</p>

- **Hoje** · Use o cronômetro ou registre o tempo que já estudou. Cada sessão conta para a meta do dia.
- **Plano** · Distribua as matérias pelos dias livres da semana, levando em conta o peso de cada uma e o prazo até a prova.
- **Provas e revisão** · Consulte os tópicos e as fontes de cada prova. Crie cartas de revisão e volte amanhã às que errou.
- **Lembretes** · Anote os compromissos da rotina junto com as próximas revisões.

Experimente pedir ao Poc **“monta a semana sem quinta”** ou **“me lembra de revisar amanhã às 9h”**. Ele mostra a proposta e você decide se quer salvar. Esses comandos funcionam no aparelho, mesmo sem a IA remota.

## Como rodar

Clone o projeto com Git. Para os comandos abaixo, use Node.js 24 (a partir da versão 24.3) ou 26 e npm.

```sh
git clone https://github.com/pedrotescaro/bateponto.git
cd bateponto
```

### Site de apresentação

Rode `npm run site` e abra [localhost:4173](http://localhost:4173). O site funciona sem instalar dependências ou configurar uma conta.

### Aplicativo

1. Rode `npm ci` para instalar as dependências.
2. Configure a autenticação por e-mail e aplique as [migrações](supabase/migrations) no seu projeto Supabase seguindo o [guia de configuração](OPERACAO.md).
3. Copie [`.env.example`](.env.example) para `.env.local` e preencha `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. Rode `npm run web` para abrir no navegador. Para testar no celular, use `npm run celular` e leia o QR com o Expo Go na mesma rede Wi-Fi.

O app pede login no primeiro acesso. O caderno fica salvo em SQLite no aparelho. Para sincronizar, vincule o caderno em **Minha conta e backup**. A IA remota é opcional e vem desativada no arquivo de exemplo.

> Guarde o backup manual em um lugar privado. Ele contém suas notas e seus horários em texto sem criptografia.

## Desenvolvimento

O app usa **React Native**, **Expo SDK 58**, **Expo Router** e **TypeScript**. O [site](site) usa HTML, CSS e JavaScript e compartilha os desenhos e as regras de estudo do app.

| Comando | O que faz |
| --- | --- |
| `npm run lint` | Analisa o código com ESLint |
| `npm run tipos` | Verifica os tipos com TypeScript |
| `npm test -- --runInBand` | Executa os testes com Jest |
| `npm run site:gera` | Atualiza os arquivos compartilhados com o site |

[Guia de testes e distribuição](OPERACAO.md) · [Licença MIT](LICENSE)
