/* =========================================================
   Contas e nuvem (Supabase): login, perfis, corações e amigos
   ========================================================= */
window.Cloud = (function () {
  'use strict';

  const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js';
  const cfg = window.PULSO_CONFIG || {};
  const api = { user: null, profile: null };
  let sb = null;

  const configured = () => !!(cfg.supabaseUrl && cfg.supabaseAnonKey);
  const requireLogin = () => configured() && cfg.requireLogin !== false;
  const requireInvite = () => configured() && cfg.requireInvite === true;
  const redirect = () => location.origin + location.pathname;
  const uid = () => api.user && api.user.id;

  function loadLib() {
    return new Promise((resolve, reject) => {
      if (window.supabase && window.supabase.createClient) return resolve();
      const s = document.createElement('script');
      s.src = LIB; s.async = true;
      s.onload = resolve;
      s.onerror = () => reject(new Error('Não consegui carregar o módulo de contas. Verifique sua internet.'));
      document.head.appendChild(s);
    });
  }

  const MSGS = [
    [/invalid login credentials/i, 'E-mail ou senha incorretos.'],
    [/user already registered|already been registered/i, 'Esse e-mail já tem uma conta. Tente entrar.'],
    [/email not confirmed/i, 'Confirme seu e-mail pelo link que enviamos antes de entrar.'],
    [/password should be at least|weak password/i, 'A senha precisa ter pelo menos 6 caracteres.'],
    [/rate limit|too many requests|over_email_send_rate_limit/i, 'Muitas tentativas em pouco tempo. Espere alguns minutos e tente de novo.'],
    [/unable to validate email|invalid email|email address .* is invalid/i, 'Esse e-mail não parece válido.'],
    [/convite/i, 'Código de convite inválido ou esgotado. Peça um código novo a quem te convidou.'],
    [/database error saving new user/i, 'Não deu para criar a conta agora. Tente outro @usuário ou tente de novo em instantes.'],
    [/failed to fetch|networkerror|load failed/i, 'Sem conexão com o servidor de contas. Verifique sua internet.'],
    [/jwt|session.*(missing|expired)/i, 'Sua sessão expirou. Entre de novo.']
  ];
  function friendly(err) {
    const m = (err && (err.message || err.error_description)) || String(err);
    for (const [re, pt] of MSGS) if (re.test(m)) return pt;
    return m;
  }
  function check(res) {
    if (res.error) throw new Error(friendly(res.error));
    return res.data;
  }

  /** Conecta e escuta mudanças de login. onChange(event, user) */
  async function init(onChange) {
    if (!configured()) return null;
    await loadLib();
    sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'pulso.auth' }
    });
    // Não chamar o Supabase dentro do callback (evita travamento): adia com setTimeout
    sb.auth.onAuthStateChange((event, session) => {
      setTimeout(() => {
        api.user = (session && session.user) || null;
        if (!api.user) api.profile = null;
        onChange(event, api.user);
      }, 0);
    });
    const { data } = await sb.auth.getSession();
    api.user = (data.session && data.session.user) || null;
    return api.user;
  }

  /* ---------------- Autenticação ---------------- */
  const USER_RE = /^[a-z0-9_]{3,20}$/;

  async function signUp({ email, password, username, displayName, invite }) {
    const code = String(invite || '').trim().toUpperCase();
    if (requireInvite()) {
      if (!code) throw new Error('Digite o código de convite que você recebeu da turma.');
      const okInvite = check(await sb.rpc('check_invite', { invite_code: code }));
      if (!okInvite) throw new Error('Código de convite inválido ou esgotado. Peça um código novo a quem te convidou.');
    }
    const u = String(username || '').trim().toLowerCase().replace(/^@/, '');
    if (!USER_RE.test(u)) throw new Error('O @usuário deve ter de 3 a 20 caracteres: letras minúsculas, números ou _.');
    if (!String(displayName || '').trim()) throw new Error('Conte como você quer ser chamado(a).');
    if (String(password || '').length < 6) throw new Error('A senha precisa ter pelo menos 6 caracteres.');
    const free = check(await sb.rpc('username_available', { name: u }));
    if (!free) throw new Error('Esse @usuário já está em uso. Tente outro.');
    const data = check(await sb.auth.signUp({
      email: String(email).trim(), password,
      options: { data: { username: u, display_name: String(displayName).trim().slice(0, 40), invite: code }, emailRedirectTo: redirect() }
    }));
    return { needsConfirm: !data.session };
  }

  async function signIn(email, password) {
    check(await sb.auth.signInWithPassword({ email: String(email).trim(), password }));
  }

  async function signOut() { await sb.auth.signOut(); }

  async function resetPassword(email) {
    check(await sb.auth.resetPasswordForEmail(String(email).trim(), { redirectTo: redirect() }));
  }

  async function updatePassword(password) {
    if (String(password || '').length < 6) throw new Error('A senha precisa ter pelo menos 6 caracteres.');
    check(await sb.auth.updateUser({ password }));
  }

  /* ---------------- Perfil ---------------- */
  async function ensureProfile() {
    let p = check(await sb.from('profiles').select('id,username,display_name,is_public,avatar_url').eq('id', uid()).maybeSingle());
    if (!p) {
      // Conta criada antes do gatilho existir: cria o perfil agora
      const meta = api.user.user_metadata || {};
      const username = USER_RE.test(meta.username || '') ? meta.username : 'aluno_' + uid().replace(/-/g, '').slice(0, 8);
      p = check(await sb.from('profiles').insert({ id: uid(), username, display_name: meta.display_name || '' })
        .select('id,username,display_name,is_public,avatar_url').single());
    }
    api.profile = p;
    return p;
  }

  async function updateProfile(patch) {
    check(await sb.from('profiles').update(patch).eq('id', uid()));
    return ensureProfile();
  }

  /* ---------------- Corações ---------------- */
  async function pushDays(days) {
    if (!uid() || !days.length) return;
    const rows = days.map((day) => ({ user_id: uid(), day }));
    for (let i = 0; i < rows.length; i += 500) {
      check(await sb.from('heart_days').upsert(rows.slice(i, i + 500), { onConflict: 'user_id,day', ignoreDuplicates: true }));
    }
  }

  async function fetchAll(build) {
    const out = [];
    for (let from = 0; ; from += 1000) {
      const rows = check(await build().range(from, from + 999));
      out.push(...rows);
      if (rows.length < 1000) break;
    }
    return out;
  }

  /** { userId: ['AAAA-MM-DD', ...] } */
  async function daysFor(ids) {
    const map = {};
    ids.forEach((i) => { map[i] = []; });
    if (!ids.length) return map;
    const rows = await fetchAll(() => sb.from('heart_days').select('user_id,day').in('user_id', ids).order('user_id').order('day'));
    rows.forEach((r) => { (map[r.user_id] = map[r.user_id] || []).push(r.day); });
    return map;
  }

  async function myDays() { return (await daysFor([uid()]))[uid()] || []; }

  /* ---------------- Amigos ---------------- */
  async function following() {
    const rows = check(await sb.from('follows').select('following').eq('follower', uid()));
    const ids = rows.map((r) => r.following);
    if (!ids.length) return [];
    return check(await sb.from('profiles').select('id,username,display_name,avatar_url').in('id', ids));
  }

  async function followersCount() {
    const { count, error } = await sb.from('follows').select('follower', { count: 'exact', head: true }).eq('following', uid());
    if (error) throw new Error(friendly(error));
    return count || 0;
  }

  async function follow(id) {
    const { error } = await sb.from('follows').insert({ follower: uid(), following: id });
    if (error && error.code !== '23505') throw new Error(friendly(error)); // 23505 = já segue
  }

  async function unfollow(id) {
    check(await sb.from('follows').delete().eq('follower', uid()).eq('following', id));
  }

  async function search(q) {
    const term = String(q || '').toLowerCase().replace(/^@/, '').replace(/[^a-z0-9_]/g, '');
    if (term.length < 2) return [];
    let query = sb.from('profiles').select('id,username,display_name,avatar_url').ilike('username', term + '%').order('username').limit(10);
    if (uid()) query = query.neq('id', uid());
    return check(await query);
  }

  async function profileByUsername(username) {
    const u = String(username || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (!u) return null;
    return check(await sb.from('profiles').select('id,username,display_name,avatar_url').eq('username', u).maybeSingle());
  }

  /* ---------------- Sala geral (grupo dos estudantes) ---------------- */
  const MSG_COLS = 'id,user_id,username,display_name,body,created_at,reply_to,reply_username,reply_name,reply_body';

  /** Últimas mensagens (da mais antiga para a mais nova). before = id para carregar as anteriores. */
  async function messages({ before, limit = 50 } = {}) {
    let q = sb.from('messages').select(MSG_COLS).order('id', { ascending: false }).limit(limit);
    if (before) q = q.lt('id', before);
    return check(await q).reverse();
  }

  async function sendMessage(body, replyTo) {
    const text = String(body || '').trim();
    if (!text) throw new Error('Escreva alguma coisa antes de enviar.');
    if (text.length > 1000) throw new Error('A mensagem pode ter no máximo 1000 caracteres.');
    const row = { body: text };
    if (replyTo) row.reply_to = Number(replyTo);
    return check(await sb.from('messages').insert(row).select(MSG_COLS).single());
  }

  /** Fotos de perfil de quem aparece no chat: { userId: url } */
  async function avatarsFor(ids) {
    const map = {};
    if (!ids.length) return map;
    const rows = check(await sb.from('profiles').select('id,avatar_url').in('id', ids));
    rows.forEach((r) => { map[r.id] = r.avatar_url || ''; });
    return map;
  }

  /* ---------------- Foto de perfil ---------------- */
  async function uploadAvatar(blob) {
    if (!uid()) throw new Error('Entre na sua conta para trocar a foto.');
    const path = uid() + '/avatar.jpg';
    check(await sb.storage.from('avatars').upload(path, blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '3600' }));
    const url = sb.storage.from('avatars').getPublicUrl(path).data.publicUrl + '?v=' + Date.now();
    return updateProfile({ avatar_url: url });
  }

  async function removeAvatar() {
    await sb.storage.from('avatars').remove([uid() + '/avatar.jpg']);
    return updateProfile({ avatar_url: null });
  }

  async function deleteMessage(id) {
    check(await sb.from('messages').delete().eq('id', id).eq('user_id', uid()));
  }

  async function reportMessage(id, reason) {
    const { error } = await sb.from('message_reports').insert({ message_id: id, reason: String(reason || '').slice(0, 300) });
    if (error && error.code !== '23505') throw new Error(friendly(error)); // 23505 = já denunciou
  }

  let room = null;
  /** Recebe mensagens novas/apagadas, quem está online e quem está digitando, em tempo real. */
  function joinRoom({ onInsert, onDelete, onPresence, onTyping }) {
    if (room || !sb) return;
    const ch = sb.channel('sala-geral', { config: { presence: { key: uid() || 'anon' }, broadcast: { self: false } } });
    room = ch;
    ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (p) => onInsert && onInsert(p.new))
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, (p) => onDelete && p.old && onDelete(p.old.id))
      .on('presence', { event: 'sync' }, () => {
        if (!onPresence) return;
        // Uma pessoa por conta, mesmo com o app aberto em vários aparelhos
        const state = ch.presenceState();
        onPresence(Object.keys(state).map((id) => Object.assign({ id }, (state[id] && state[id][0]) || {})));
      })
      .on('broadcast', { event: 'typing' }, (msg) => onTyping && onTyping(msg.payload))
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') ch.track(meInfo()).catch(() => {});
      });
  }
  const meInfo = () => {
    const p = api.profile || {};
    return { username: p.username || '', display_name: p.display_name || '', avatar_url: p.avatar_url || '', at: Date.now() };
  };
  /** Atualiza o que os outros veem na lista de online (ex.: depois de trocar a foto) */
  function retrack() { if (room) room.track(meInfo()).catch(() => {}); }
  function typing(name) {
    if (!room || !uid()) return;
    room.send({ type: 'broadcast', event: 'typing', payload: { id: uid(), name: String(name || '').slice(0, 40) } }).catch(() => {});
  }
  function leaveRoom() { if (room && sb) { sb.removeChannel(room); } room = null; }

  return Object.assign(api, {
    configured, requireLogin, requireInvite, init, signUp, signIn, signOut, resetPassword, updatePassword,
    ensureProfile, updateProfile, pushDays, daysFor, myDays,
    following, followersCount, follow, unfollow, search, profileByUsername,
    messages, sendMessage, deleteMessage, reportMessage, joinRoom, leaveRoom, typing, retrack,
    avatarsFor, uploadAvatar, removeAvatar
  });
})();
