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
