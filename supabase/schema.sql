-- =========================================================
-- Pulso — contas, corações e amigos
-- Cole tudo no Supabase (SQL Editor → New query) e clique em Run.
-- Pode rodar de novo sem problema: o script é idempotente.
-- =========================================================

-- Convites: só entra quem tem um código válido -------------
-- Crie os códigos pelo SQL Editor (veja o README). Sem policies:
-- ninguém lê esta tabela pelo app, só pelo painel do Supabase.
create table if not exists public.invites (
  code       text primary key,
  max_uses   int not null default 50,
  uses       int not null default 0,
  active     boolean not null default true,
  note       text not null default '',
  created_at timestamptz not null default now(),
  constraint code_format check (code = upper(code) and char_length(code) between 6 and 40)
);
alter table public.invites enable row level security;

-- Perfis (um por conta) ------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  username     text not null,
  display_name text not null default '',
  is_public    boolean not null default true,
  created_at   timestamptz not null default now(),
  constraint username_format check (username ~ '^[a-z0-9_]{3,20}$'),
  constraint display_name_len check (char_length(display_name) <= 40)
);
create unique index if not exists profiles_username_key on public.profiles (username);

-- Dias com coração (só a data; os resumos ficam no aparelho) --
create table if not exists public.heart_days (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  day        date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- Quem segue quem ------------------------------------------
create table if not exists public.follows (
  follower   uuid not null references public.profiles (id) on delete cascade,
  following  uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, following),
  constraint no_self_follow check (follower <> following)
);
create index if not exists follows_following_idx on public.follows (following);

-- Permissões das tabelas -----------------------------------
-- Projetos novos do Supabase não liberam tabelas sozinhos.
-- Só membros logados acessam; as regras abaixo (RLS) filtram cada linha.
-- Visitantes sem login (anon) ficam sem acesso a nenhuma tabela.
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.profiles   to authenticated;
grant select, insert, delete on public.heart_days to authenticated;
grant select, insert, delete on public.follows    to authenticated;

-- Segurança por linha (RLS) --------------------------------
alter table public.profiles   enable row level security;
alter table public.heart_days enable row level security;
alter table public.follows    enable row level security;

-- Só membros logados enxergam alguma coisa
drop policy if exists "perfil: ver públicos ou o próprio" on public.profiles;
create policy "perfil: ver públicos ou o próprio" on public.profiles
  for select to authenticated using (is_public or id = auth.uid());

drop policy if exists "perfil: criar o próprio" on public.profiles;
create policy "perfil: criar o próprio" on public.profiles
  for insert with check (id = auth.uid());

drop policy if exists "perfil: editar o próprio" on public.profiles;
create policy "perfil: editar o próprio" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "corações: ver públicos ou os próprios" on public.heart_days;
create policy "corações: ver públicos ou os próprios" on public.heart_days
  for select to authenticated using (
    user_id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = heart_days.user_id and p.is_public)
  );

-- Só marca coração para si mesmo e nunca em data futura (folga de 1 dia por fuso)
drop policy if exists "corações: marcar os próprios" on public.heart_days;
create policy "corações: marcar os próprios" on public.heart_days
  for insert with check (user_id = auth.uid() and day <= current_date + 1);

drop policy if exists "corações: apagar os próprios" on public.heart_days;
create policy "corações: apagar os próprios" on public.heart_days
  for delete using (user_id = auth.uid());

drop policy if exists "seguir: ver as minhas relações" on public.follows;
create policy "seguir: ver as minhas relações" on public.follows
  for select using (follower = auth.uid() or following = auth.uid());

drop policy if exists "seguir: seguir alguém" on public.follows;
create policy "seguir: seguir alguém" on public.follows
  for insert with check (follower = auth.uid());

drop policy if exists "seguir: deixar de seguir" on public.follows;
create policy "seguir: deixar de seguir" on public.follows
  for delete using (follower = auth.uid());

-- Cadastro: cria o perfil automaticamente ------------------
-- Cadastro aberto (sem código de convite). Para voltar a exigir convite,
-- descomente o bloco abaixo, rode de novo e use requireInvite: true no js/config.js.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  uname text := lower(new.raw_user_meta_data ->> 'username');
  -- inv text := upper(trim(coalesce(new.raw_user_meta_data ->> 'invite', '')));
begin
  -- if new.invited_at is null then
  --   update public.invites set uses = uses + 1
  --     where code = inv and active and uses < max_uses;
  --   if not found then
  --     raise exception 'Código de convite inválido ou esgotado';
  --   end if;
  -- end if;

  if uname is null or uname !~ '^[a-z0-9_]{3,20}$' then
    uname := 'aluno_' || substr(replace(new.id::text, '-', ''), 1, 8);
  end if;

  insert into public.profiles (id, username, display_name)
  values (new.id, uname, left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 40));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================
-- Sala geral: o grupo de conversa dos estudantes
-- Só quem tem conta lê e escreve. Cada um apaga as próprias
-- mensagens; denúncias ficam em message_reports (veja no painel).
-- =========================================================
create table if not exists public.messages (
  id           bigint generated always as identity primary key,
  user_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  username     text not null default '',
  display_name text not null default '',
  body         text not null,
  created_at   timestamptz not null default now(),
  constraint message_body_len check (char_length(btrim(body)) between 1 and 1000)
);
create index if not exists messages_user_time_idx on public.messages (user_id, created_at desc);

-- Responder uma mensagem específica (guarda um trechinho da original)
alter table public.messages add column if not exists reply_to bigint references public.messages (id) on delete set null;
alter table public.messages add column if not exists reply_username text;
alter table public.messages add column if not exists reply_name text;
alter table public.messages add column if not exists reply_body text;

create table if not exists public.message_reports (
  message_id bigint not null references public.messages (id) on delete cascade,
  reporter   uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reason     text not null default '',
  created_at timestamptz not null default now(),
  primary key (message_id, reporter),
  constraint report_reason_len check (char_length(reason) <= 300)
);

grant select, insert, delete on public.messages to authenticated;
grant insert on public.message_reports to authenticated;
grant usage on sequence public.messages_id_seq to authenticated;

alter table public.messages        enable row level security;
alter table public.message_reports enable row level security;

drop policy if exists "sala: membros leem" on public.messages;
create policy "sala: membros leem" on public.messages
  for select to authenticated using (true);

drop policy if exists "sala: enviar como si mesmo" on public.messages;
create policy "sala: enviar como si mesmo" on public.messages
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "sala: apagar as próprias" on public.messages;
create policy "sala: apagar as próprias" on public.messages
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists "denúncia: registrar" on public.message_reports;
create policy "denúncia: registrar" on public.message_reports
  for insert to authenticated with check (reporter = auth.uid());

-- Antes de gravar: autor = quem está logado, nome tirado do perfil,
-- e no máximo 1 mensagem a cada 2 segundos por pessoa (anti-spam)
create or replace function public.prepare_message()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  p record;
begin
  new.user_id := auth.uid();
  new.created_at := now();
  new.body := btrim(new.body);
  select username, display_name into p from public.profiles where id = new.user_id;
  if not found then
    raise exception 'Perfil não encontrado. Entre de novo na sua conta.';
  end if;
  new.username := p.username;
  new.display_name := p.display_name;
  new.reply_username := null; new.reply_name := null; new.reply_body := null;
  if new.reply_to is not null then
    select m.username, m.display_name, left(m.body, 160)
      into new.reply_username, new.reply_name, new.reply_body
      from public.messages m where m.id = new.reply_to;
    if not found then new.reply_to := null; end if;
  end if;
  if exists (select 1 from public.messages m
             where m.user_id = new.user_id and m.created_at > now() - interval '2 seconds') then
    raise exception 'Calma! Espere um instante antes de mandar outra mensagem.';
  end if;
  return new;
end;
$$;

drop trigger if exists before_message_insert on public.messages;
create trigger before_message_insert
  before insert on public.messages
  for each row execute function public.prepare_message();

-- Mensagens novas chegam na hora para quem está com a sala aberta
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

-- =========================================================
-- Foto de perfil: arquivo no Storage (pasta = id da conta)
-- =========================================================
alter table public.profiles add column if not exists avatar_url text;
do $$ begin
  alter table public.profiles add constraint avatar_url_len check (avatar_url is null or char_length(avatar_url) <= 500);
exception when duplicate_object then null; end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "fotos: enviar a própria" on storage.objects;
create policy "fotos: enviar a própria" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fotos: trocar a própria" on storage.objects;
create policy "fotos: trocar a própria" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fotos: apagar a própria" on storage.objects;
create policy "fotos: apagar a própria" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fotos: membros veem" on storage.objects;
create policy "fotos: membros veem" on storage.objects
  for select to authenticated using (bucket_id = 'avatars');

-- Checa se um @usuário está livre (inclusive perfis privados) --
create or replace function public.username_available(name text)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.profiles where username = lower(name));
$$;
grant execute on function public.username_available(text) to anon, authenticated;

-- Confere um convite antes do cadastro (só responde sim/não) --
create or replace function public.check_invite(invite_code text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.invites i
    where i.code = upper(trim(invite_code)) and i.active and i.uses < i.max_uses
  );
$$;
grant execute on function public.check_invite(text) to anon, authenticated;

-- Faz o app enxergar na hora as tabelas novas (sem isso pode aparecer
-- "Could not find the table ... in the schema cache")
notify pgrst, 'reload schema';
