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
  // true = precisa entrar (criar conta) para usar o app. Só vale com o Supabase ligado.
  requireLogin: true,
  // true = o cadastro também exige código de convite. Para ligar, mude aqui E
  // reative a checagem no gatilho handle_new_user (veja o README).
  requireInvite: false,
  // true = religa a geração de resumos com IA (envio de PDF/áudio + chave de API
  // em ⚙️). Desligado: o aluno estuda só pela Biblioteca de resumos prontos.
  ia: false
};
