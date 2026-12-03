# Pulso — estudos de medicina com ofensiva de corações ❤️

App web mobile-first: **Teoria** (resumo humanizado por IA) → **Teste** (10 questões estilo residência) → **Calendário** (um coração por dia de estudo concluído).

## Celular, tablet e computador

É o mesmo app; o layout se ajusta à tela:

| Tela | Layout |
|---|---|
| Celular (até 767 px) | Uma coluna, abas na barra inferior |
| Tablet em pé (768–1023 px) | Mais espaço, fontes e calendário maiores, histórico e sessões em 2 colunas |
| Tablet deitado e computador (1024 px+) | Barra lateral com abas + resumo do dia; Teoria com painel ao lado; leitura com sumário fixo e % lido; teste com painel de questões (atalhos A–D e Enter); resultado ao lado da revisão; calendário grande com métricas ao lado |

## Como rodar

```powershell
git clone <url-deste-repositório>
cd pulso-med
node server.js
```

Abra <http://localhost:5173>. Não tem build nem dependências: é HTML, CSS e JavaScript puros.
(Abrir o `index.html` com dois cliques também funciona na maioria dos navegadores.)

## Publicar online (GitHub Pages)

Como o app é 100% estático, dá para publicar de graça:
**Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save.**
Em alguns minutos ele fica em `https://<seu-usuario>.github.io/pulso-med/`.

Cada pessoa usa a própria chave de IA, que fica só no navegador dela — nenhuma chave vai para o repositório.

## Modo Demonstração x IA real

- **Demonstração (padrão):** funciona sem chave. Usa a matéria pronta de *Fisiologia Cardiovascular* (resumo + 10 questões). Se você enviar arquivos nesse modo, o fluxo é simulado e o resumo de exemplo é carregado.
- **Google Gemini:** ⚙️ → Google Gemini → cole a chave (aistudio.google.com). Lê PDF (inclusive escaneado), PPTX e **entende áudio direto**. Áudios acima de 15 MB vão pela Files API.
- **OpenAI:** ⚙️ → OpenAI → cole a chave. Áudio é transcrito com Whisper (limite de 25 MB) e o resumo/teste vêm do chat.

**PDFs:** o texto é extraído no próprio navegador, página por página, e só ele vai para a IA (sem cabeçalhos, rodapés e números de página repetidos). Páginas sem texto (escaneadas, fotos, figuras) vão como imagens leves, só elas. O PDF inteiro só é enviado quando ele é quase todo escaneado (mais de 25 páginas de imagem, apenas no Gemini).

O modelo é escolhido automaticamente (padrões: `gemini-flash-latest` e `gpt-4.1-mini`); nas Configurações só se escolhe a IA e a chave. Se o modelo for desativado pelo provedor, o app descobre sozinho o melhor modelo disponível para a chave e passa a usá-lo.

> A chave fica salva apenas no LocalStorage do navegador e é enviada direto para o provedor. Para um app publicado para muitos alunos, mova as chamadas de `js/ai.js` para um backend e guarde a chave lá.

## Contas e compartilhamento de corações (opcional)

Com as contas ligadas, cada pessoa pode:

- **criar login** (nome, @usuário, e-mail e senha) e ter os corações salvos na nuvem, sincronizados entre celular, tablet e computador;
- **compartilhar** os números (botão 📣, que usa o compartilhamento do celular ou copia o texto) e o **link do perfil** (`…/?perfil=usuario`);
- **seguir colegas** pelo @usuário e ver o **ranking da turma** (no mês, por sequência ou total);
- deixar o perfil **visível para a turma ou privado**.

**Login obrigatório (padrão, `requireLogin: true` em `js/config.js`):** com as contas ligadas, quem abre o link sem conta vê só a tela de entrada e cria a conta ali mesmo (cadastro aberto, sem código). Perfis e corações só podem ser lidos por quem está logado.

**Código de convite (opcional, desligado):** para fechar o cadastro só para a turma, use `requireInvite: true` no `js/config.js` e descomente a checagem de convite na função `handle_new_user` do `supabase/schema.sql` (rode-a de novo). Os códigos ficam na tabela `public.invites`.

Na nuvem ficam **só** o perfil e as datas em que a pessoa ganhou coração. Resumos, notas e chaves de IA continuam apenas no aparelho. Sem configurar nada, o app funciona como antes (tudo local) e a aba **Amigos** explica que as contas não estão ativadas.

### Como ativar (uns 10 minutos, plano grátis)

1. Crie uma conta e um projeto em <https://supabase.com> (**New project**; anote a senha do banco).
2. No projeto: **SQL Editor → New query**, cole o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e clique em **Run**. Isso cria as tabelas e as regras de segurança (cada pessoa só altera os próprios dados; ninguém vê perfis privados).
3. *(Só se usar convites)* **Crie o código de convite da turma** (no mesmo SQL Editor; invente um código seu, de 6 a 40 caracteres, em MAIÚSCULAS):
   ```sql
   insert into public.invites (code, max_uses, note) values ('SEU-CODIGO-AQUI', 50, 'turma 2026');
   ```
   Mande o código só para os amigos (WhatsApp, por exemplo) — **não** coloque no repositório. `max_uses` é quantas contas ele pode criar.
   - Ver quantas vezes foi usado: `select * from public.invites;`
   - Desativar um código que vazou: `update public.invites set active = false where code = 'SEU-CODIGO-AQUI';`
   - Também dá para convidar por e-mail em **Authentication → Users → Invite user** (não precisa de código).
4. **Authentication → URL Configuration**: em *Site URL* coloque o endereço do app (ex.: `https://<seu-usuario>.github.io/pulso-med/`) e adicione o mesmo endereço (e `http://localhost:5173` para testes) em *Redirect URLs*. É para lá que voltam os links de confirmação de e-mail e de nova senha.
5. **Project Settings → API**: copie a *Project URL* e a chave *anon public* para [`js/config.js`](js/config.js).
   A chave *anon* foi feita para ficar no site; **nunca** use a *service_role* ali.
6. Publique de novo (commit + push). Pronto: o site passa a abrir na tela de entrada, onde cada pessoa cria a própria conta.

> Enquanto o Supabase não estiver configurado, o site publicado funciona aberto (sem contas, tudo salvo só no aparelho de cada um).

> O servidor de e-mail grátis do Supabase envia poucos e-mails por hora. Para uma turma grande, configure um SMTP próprio em **Authentication → Emails**, ou desligue *Confirm email* em **Authentication → Sign In / Providers → Email** (aí ninguém precisa confirmar o e-mail para entrar).

## Estrutura

| Arquivo | O que faz |
|---|---|
| `index.html` | Cabeçalho fixo com contador e conta, 4 abas, diálogos (configurações, celebração, dia, conta, perfil) |
| `js/cloud.js` | Contas e nuvem (Supabase): login, perfis, sincronização de corações, seguir, busca |
| `js/config.js` | Endereço e chave pública do Supabase (vazio = sem contas) |
| `supabase/schema.sql` | Tabelas e regras de segurança do banco |
| `css/styles.css` | Visual mobile-first, tema claro/escuro automático, animações |
| `js/app.js` | Estado (LocalStorage), abas, simulado, core loop do coração, calendário, aba Amigos e ranking |
| `js/ai.js` | Extração de PDF (pdf.js) e PPTX (JSZip), prompts e chamadas Gemini/OpenAI |
| `js/markdown.js` | Renderizador de Markdown seguro para os resumos |
| `js/demo-content.js` | Matéria do Modo Demonstração |

## Dados salvos (chave `pulso.v1` no LocalStorage)

Resumos, questões geradas, tentativas e notas, progresso do teste em andamento, dias com coração e configurações. Em ⚙️ → *Dados e backup* dá para exportar (sem a chave) ou apagar tudo.

## Regras do coração

- O coração do dia aparece ao tocar em **Concluir Sessão de Estudos do Dia** (depois de leitura + teste).
- Um coração por dia; sessões extras no mesmo dia ficam registradas, mas não somam outro coração.
- Sequência = dias seguidos com coração terminando hoje (ou ontem, se hoje ainda não estudou).
