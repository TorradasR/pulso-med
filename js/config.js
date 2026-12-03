/* =========================================================
   Configuração das contas (Supabase)
   ---------------------------------------------------------
   Deixe vazio para usar o Pulso sem contas (tudo local).
   Para ativar logins e o compartilhamento de corações:
   Supabase → Project Settings → API (ou "Connect"), copie:
     - Project URL        → supabaseUrl
     - anon / public key  → supabaseAnonKey
   A chave "anon" é feita para ficar no site: quem protege os dados
   são as regras do arquivo supabase/schema.sql.
   NUNCA coloque aqui a chave "service_role".
   ========================================================= */
window.PULSO_CONFIG = {
  supabaseUrl: 'https://eswmcynidnzgsycoavug.supabase.co',
  supabaseAnonKey: 'sb_publishable_SJHLuO-8986C5dsHCoMSyw_uPS0vYKK',
  // true = app fechado para a turma: precisa entrar para usar e o cadastro
  // exige código de convite (conferido no servidor). Só vale com o Supabase ligado.
  inviteOnly: true
};
