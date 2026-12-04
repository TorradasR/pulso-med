/* =========================================================
   Pulso — lógica da aplicação (estado, abas, core loop)
   ========================================================= */
(function () {
  'use strict';

  /* ---------------- Utilitários ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const KEY = 'pulso.v1';
  const LETTERS = ['A', 'B', 'C', 'D', 'E'];
  const QUIZ_SIZE = 10;

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const keyToDate = (k) => new Date(k + 'T12:00:00');
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function fmtSize(b) { return b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1).replace('.', ',')} MB`; }
  const fmtDate = (d, o) => new Date(d).toLocaleDateString('pt-BR', o || { day: '2-digit', month: 'short' });

  /* ---------------- Mensagens ---------------- */
  const RESULT_MSGS = {
    perfect: [
      'Gabaritou! 🏆 Você não só leu — você entendeu. Guarda essa sensação para os dias difíceis.',
      'Dez de dez! Se o plantão fosse hoje, você seria a pessoa que todo mundo quer do lado.'
    ],
    high: [
      'Mandou muito bem! 🎉 Esse conteúdo já está criando raiz. Revise só o que escapou e ele fica de vez.',
      'Que desempenho! Dá pra ver que você estava presente na leitura. Bora manter esse ritmo.'
    ],
    mid: [
      'Bom resultado! 💪 A base está aí — os erros de hoje são exatamente o mapa do que revisar amanhã.',
      'Você está no caminho. Mais uma passada rápida nos pontos que escaparam e isso vira nota alta.'
    ],
    low: [
      'Ei, tudo bem. 💛 O simulado é o lugar mais barato para errar — muito melhor aqui do que na prova. Relê o resumo com calma e tenta de novo.',
      'Hoje foi mais difícil, e isso é normal: ninguém aprende tudo de primeira. O importante é que você apareceu e estudou. Amanhã você volta mais forte.'
    ]
  };

  const CELEBRATION_MSGS = [
    'Medicina não se aprende num dia — se aprende todo dia. E hoje você fez a sua parte.',
    'Cada coração no calendário é um paciente futuro mais bem cuidado.',
    'Na rotina puxada da faculdade, constância vence intensidade. Hoje você escolheu aparecer.',
    'O plantão é longo e a matéria é infinita — mas você está avançando um dia de cada vez.',
    'Você não precisa saber tudo hoje. Precisa só não parar. E não parou.',
    'Lá na frente, alguém vai ficar bem porque você estudou num dia de cansaço.',
    'Disciplina é lembrar por que você escolheu a medicina. Hoje você lembrou.',
    'Mais um dia de estudo guardado. A sua versão residente agradece.',
    'Leitura feita, teste feito, coração conquistado. Esse é o ritmo de quem chega lá.',
    'O cansaço é real, mas o progresso também. Descanse hoje com a consciência tranquila.'
  ];

  /* ---------------- Estado (LocalStorage) ---------------- */
  const defaults = () => ({
    version: 1,
    settings: { provider: 'demo', apiKey: '', model: '', theme: 'auto' },
    subjects: [],          // { id, title, summary, demo, demoNotice, sources, createdAt, readAt, quiz, attempts[] }
    currentSubjectId: null,
    quizProgress: null,    // { subjectId, questions[], index, answers[], finished, finishedAt, score, message, concluded }
    hearts: {},            // { 'AAAA-MM-DD': { sessions: [{ subjectId, title, score, total, at }] } }
    events: [],            // datas do aluno: { id, date, time, type, title, materia, notes }
    termo: null,           // termo escolhido na Biblioteca ('3', '4'…); null = padrão da biblioteca
    ownerId: null         // conta dona dos corações deste aparelho (null = nunca entrou)
  });

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      const s = Object.assign(defaults(), JSON.parse(raw));
      s.settings = Object.assign(defaults().settings, s.settings);
      if (!Array.isArray(s.events)) s.events = [];
      s.settings.model = ''; // modelo antigo digitado à mão deixa de valer: agora é automático
      return s;
    } catch (_) { return defaults(); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (_) { toast('Não consegui salvar no navegador (armazenamento cheio?).', 'error'); }
  }

  let state = load();
  const ui = {
    tab: sessionStorage.getItem('pulso.tab') || 'teoria',
    teoriaMode: null,   // 'upload' | 'reading'
    files: [], notes: '', title: '', materia: '',
    libDisc: null,      // disciplina aberta na Biblioteca
    editingEvent: null,
    quizLoading: false, quizError: null,
    cal: null,          // mês aberto no calendário (definido ao abrir, dentro de jan–jun/2027)
    cloud: {
      status: 'off',        // off | loading | ready | error
      error: '', user: null, profile: null,
      friends: null, followers: 0, friendsLoading: false, friendsError: '',
      sort: 'month', results: null, searching: false,
      authMode: 'login', recovery: false, notice: '', pendingFollow: null
    },
    // Aba Chat: sala geral da turma
    chat: {
      msgs: null, loading: false, error: '', sending: false, draft: '', hasMore: true, older: false, unread: 0,
      tag: null, online: 0, typing: {}, rulesHidden: false,
      onlineList: [], showOnline: false, avatars: {}, replyTo: null, mentionList: [], mentionIdx: 0
    }
  };

  const currentSubject = () => state.subjects.find((s) => s.id === state.currentSubjectId) || null;
  const progressFor = (subj) => (subj && state.quizProgress && state.quizProgress.subjectId === subj.id ? state.quizProgress : null);

  /* ---------------- Métricas ---------------- */
  // Funções genéricas: servem para os seus corações e para os dos amigos
  function streakFrom(set) {
    const d = new Date();
    if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
    let n = 0;
    while (set.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function bestFrom(set) {
    let best = 0, run = 0, prev = null;
    for (const k of Array.from(set).sort()) {
      const d = keyToDate(k);
      run = prev && Math.round((d - prev) / 86400000) === 1 ? run + 1 : 1;
      best = Math.max(best, run); prev = d;
    }
    return best;
  }
  function statsFromDays(days) {
    const set = new Set(days);
    const now = new Date();
    const prefix = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
    const last7 = [];
    for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); last7.push(set.has(dayKey(d))); }
    return { total: set.size, month: days.filter((k) => k.startsWith(prefix)).length, streak: streakFrom(set), best: bestFrom(set), last7, set };
  }
  const heartsTotal = () => Object.keys(state.hearts).length;
  const streakNow = () => streakFrom(new Set(Object.keys(state.hearts)));
  const bestStreak = () => bestFrom(new Set(Object.keys(state.hearts)));
  function todayStatus() {
    const s = currentSubject();
    const p = progressFor(s);
    const today = dayKey();
    return {
      read: !!(s && ((s.readAt && dayKey(new Date(s.readAt)) === today) || s.openedDay === today)),
      tested: !!(p && p.finished && dayKey(new Date(p.finishedAt)) === today),
      heart: !!state.hearts[today]
    };
  }

  /* ---------------- Biblioteca de resumos prontos ---------------- */
  // IA desligada (padrão): o aluno estuda só pela Biblioteca. Liga com ia: true em js/config.js
  const AI_ON = !!(window.PULSO_CONFIG && window.PULSO_CONFIG.ia === true);
  const LIB = window.PULSO_BIBLIOTECA || { termos: [] };
  if (!LIB.termos) LIB.termos = [{ id: '1', nome: 'Disciplinas', disciplinas: LIB.disciplinas || [] }];
  const ALL_DISCS = LIB.termos.flatMap((t) => t.disciplinas.map((d) => Object.assign(d, { termo: t.id })));
  const termoAtual = () => {
    const want = state.termo || LIB.padrao;
    return LIB.termos.find((t) => t.id === want) || LIB.termos[LIB.termos.length - 1] || { id: '', nome: '', disciplinas: [] };
  };
  /** Disciplinas do termo escolhido pelo aluno */
  const termDiscs = () => termoAtual().disciplinas;
  const libKey = (d, t) => `${d}/${t}`;
  const libSubjectId = (d, t) => `lib:${libKey(d, t)}`;
  const findDisc = (id) => ALL_DISCS.find((d) => d.id === id) || null;
  const discByName = (name) => {
    const full = norm(name); const n = baseMateria(name);
    if (!n) return null;
    // 1º nome exato (qualquer termo); depois, aproximado só no termo atual ("Patologia Geral" ≠ I e II)
    return ALL_DISCS.find((d) => norm(d.nome) === full || norm(d.curto) === full)
      || termDiscs().find((d) => baseMateria(d.nome) === n || baseMateria(d.nome).includes(n) || n.includes(baseMateria(d.nome)))
      || null;
  };
  const readyTemas = (d) => (d ? d.temas.filter((t) => t.pronto) : []);

  const temaCache = {};
  /** Baixa o arquivo do tema (resumo + questões) só quando o aluno abre. */
  function loadTema(discId, temaId) {
    const key = libKey(discId, temaId);
    if (!temaCache[key]) {
      temaCache[key] = new Promise((resolve, reject) => {
        const have = window.PULSO_TEMAS && window.PULSO_TEMAS[key];
        if (have) return resolve(have);
        const s = document.createElement('script');
        s.src = `conteudo/${discId}/${temaId}.js`;
        s.onload = () => (window.PULSO_TEMAS && window.PULSO_TEMAS[key] ? resolve(window.PULSO_TEMAS[key]) : reject(new Error('Tema sem conteúdo.')));
        s.onerror = () => { delete temaCache[key]; reject(new Error('Não consegui abrir esse tema. Verifique sua internet e tente de novo.')); };
        document.head.appendChild(s);
      });
    }
    return temaCache[key];
  }

  /* ---------------- Datas: provas, trabalhos e calendário da faculdade ---------------- */
  const FAC = window.PULSO_FACULDADE || { disciplinas: [], eventos: [] };
  const INTENSIVE_DAYS = 3;   // modo intensivo liga quando faltam até 3 dias para uma prova
  const EV_TYPES = {
    prova: { icon: '📝', label: 'Prova', cls: 'prova' },
    trabalho: { icon: '📚', label: 'Trabalho', cls: 'trabalho' },
    seminario: { icon: '🎤', label: 'Seminário', cls: 'seminario' },
    lembrete: { icon: '📌', label: 'Lembrete', cls: 'lembrete' },
    repositiva: { icon: '🔁', label: 'Repositiva', cls: 'trabalho' },
    exame: { icon: '🧪', label: 'Exame', cls: 'trabalho' },
    feriado: { icon: '🏖️', label: 'Feriado', cls: 'feriado' },
    recesso: { icon: '🏖️', label: 'Recesso', cls: 'feriado' },
    evento: { icon: '🏛️', label: 'Evento', cls: 'evento' }
  };
  const evType = (t) => EV_TYPES[t] || EV_TYPES.evento;
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const daysBetween = (a, b) => Math.round((keyToDate(b) - keyToDate(a)) / 86400000);
  const shortDate = (k) => keyToDate(k).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  function whenLabel(k) {
    const n = daysBetween(dayKey(), k);
    return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : n > 0 ? `em ${n} dias` : `há ${-n} dias`;
  }

  function allEvents() {
    const fac = (FAC.eventos || []).map((e, i) => ({
      id: 'fac-' + i, fixed: true, date: e.data, end: e.ate || e.data, type: e.tipo || 'evento',
      title: e.titulo || '', materia: e.disciplina || '', time: e.hora || '', notes: e.obs || ''
    }));
    const mine = (state.events || []).map((e) => ({ ...e, end: e.end || e.date }));
    return fac.concat(mine).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  }
  const eventsOn = (k, list = allEvents()) => list.filter((e) => e.date <= k && k <= e.end);

  // O calendário do app cobre só o período do calendário oficial (jan–jun/2027)
  const monthOf = (ym) => { const [y, m] = String(ym || '').split('-').map(Number); return y && m ? new Date(y, m - 1, 1) : null; };
  const CAL_MIN = monthOf(FAC.inicio);
  const CAL_MAX = monthOf(FAC.fim);
  function clampMonth(d) {
    const m = new Date(d.getFullYear(), d.getMonth(), 1);
    if (CAL_MIN && m < CAL_MIN) return new Date(CAL_MIN);
    if (CAL_MAX && m > CAL_MAX) return new Date(CAL_MAX);
    return m;
  }
  const inCalRange = (k) => (!FAC.inicio || k.slice(0, 7) >= FAC.inicio) && (!FAC.fim || k.slice(0, 7) <= FAC.fim);

  // Matérias conhecidas: as da faculdade + as que o aluno usou
  function materias() {
    const seen = new Map();
    const add = (m) => { const t = String(m || '').trim(); if (t && !seen.has(norm(t))) seen.set(norm(t), t); };
    termDiscs().forEach((d) => add(d.nome));
    (state.events || []).forEach((e) => add(e.materia));
    state.subjects.forEach((s) => add(s.materia));
    return Array.from(seen.values());
  }
  // "Farmacologia II" casa com resumos marcados como Farmacologia (ignora I, II, III…)
  const baseMateria = (m) => norm(m).replace(/\s+\b(i{1,3}|iv|v|vi{0,3})\b\s*$/, '').trim();
  function matchesMateria(subj, materia) {
    const m = baseMateria(materia);
    if (!m) return true;
    const own = baseMateria(subj.materia);
    if (own) return own === m || own.includes(m) || m.includes(own);
    return norm(subj.title).includes(m);
  }
  const studySubjects = () => state.subjects.filter((s) => !s.relampago);

  /** Prova mais próxima dentro da janela do modo intensivo (ou acontecendo agora). */
  function intensiveInfo() {
    const today = dayKey();
    const exams = allEvents().filter((e) => e.type === 'prova' && e.end >= today);
    if (!exams.length) return null;
    const next = exams[0];
    const until = daysBetween(today, next.date);
    if (until > INTENSIVE_DAYS) return null;
    return {
      exam: next, days: Math.max(0, until), ongoing: until <= 0,
      others: exams.slice(1).filter((e) => daysBetween(today, e.date) <= INTENSIVE_DAYS)
    };
  }

  /* ---------------- UI geral ---------------- */
  let toastTimer;
  function toast(msg, type) {
    const t = $('#toast');
    t.textContent = msg; t.className = 'toast' + (type ? ' ' + type : ''); t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, type === 'error' ? 6000 : 3200);
  }
  function setBusy(on, msg) {
    $('#busy').hidden = !on;
    if (msg) $('#busyMsg').textContent = msg;
  }

  function renderHeader(bump) {
    $('#heartTotal').textContent = heartsTotal();
    $('#streakLabel').textContent = plural(streakNow(), 'dia seguido', 'dias seguidos');
    $('#demoBadge').hidden = !AI_ON || state.settings.provider !== 'demo';
    document.body.classList.toggle('no-ai', !AI_ON);
    const acc = $('#accountBtn');
    const prof = ui.cloud.profile;
    acc.innerHTML = prof
      ? avatarHTML(prof)
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
    acc.setAttribute('aria-label', prof ? `Minha conta (@${prof.username})` : 'Entrar ou criar conta');
    if (bump) { const p = $('#heartPill'); p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
    renderIntensiveBar();
    renderNavExtra();
  }

  function examLabel(info) {
    const e = info.exam;
    if (info.ongoing) return `${esc(e.title)} acontecendo agora${e.end > e.date ? ` (até ${shortDate(e.end)})` : ''}`;
    return `${esc(e.title)} ${info.days === 0 ? 'é hoje' : info.days === 1 ? 'é amanhã' : `em ${info.days} dias`}`;
  }

  function renderIntensiveBar() {
    const info = intensiveInfo();
    document.body.classList.toggle('intensivo', !!info);
    const bar = $('#intensiveBar');
    if (!info) { bar.hidden = true; bar.innerHTML = ''; return; }
    const more = info.others.length ? `<span class="ib-more">+${plural(info.others.length, 'prova', 'provas')} esta semana</span>` : '';
    bar.hidden = false;
    bar.innerHTML = `
      <span class="ib-fire" aria-hidden="true">🔥</span>
      <span class="ib-text"><b>Modo intensivo</b><span>${examLabel(info)}${info.exam.materia ? ` · ${esc(info.exam.materia)}` : ''}</span>${more}</span>
      ${ui.tab === 'teoria' && ui.teoriaMode !== 'reading' ? '' : '<button class="btn sm ib-btn" data-action="showPlan">Ver plano</button>'}`;
  }

  // Painel extra da barra lateral (só aparece em telas largas)
  function renderNavExtra() {
    const st = todayStatus();
    const subj = currentSubject();
    const step = (ok, label) => `<li class="${ok ? 'done' : ''}"><span class="dot">${ok ? '✓' : ''}</span>${label}</li>`;
    const today = dayKey();
    const nextExam = allEvents().find((e) => e.type === 'prova' && e.end >= today);
    const examCard = nextExam ? `
      <button class="ne-card ne-exam" data-action="tab" data-tab="calendario">
        <p class="ne-label">Próxima prova</p>
        <b>${esc(nextExam.title)}</b>
        <span>${nextExam.date <= today ? 'acontecendo agora' : `${whenLabel(nextExam.date)} · ${shortDate(nextExam.date)}`}</span>
      </button>` : '';
    $('#navExtra').innerHTML = examCard + `
      <div class="ne-card">
        <p class="ne-label">Hoje</p>
        <ul class="ne-steps">${step(st.read, 'Leitura')}${step(st.tested, 'Teste')}${step(st.heart, 'Coração do dia')}</ul>
        ${subj ? `<p class="ne-subject" title="${esc(subj.title)}">📘 ${esc(subj.title)}</p>` : ''}
      </div>
      <div class="ne-stats">
        <div><b>${heartsTotal()}</b><span>❤️ corações</span></div>
        <div><b>${streakNow()}</b><span>🔥 seguidos</span></div>
      </div>`;
  }

  function switchTab(tab) {
    ui.tab = tab;
    sessionStorage.setItem('pulso.tab', tab);
    document.querySelectorAll('.tab').forEach((s) => { s.hidden = s.dataset.tab !== tab; });
    document.querySelectorAll('.tab-btn').forEach((b) => {
      if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    render();
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  function render() {
    applyTheme();
    $('#materiasList').innerHTML = materias().map((m) => `<option value="${esc(m)}"></option>`).join('');
    renderHeader();
    if (ui.tab === 'teoria') renderTeoria();
    else if (ui.tab === 'teste') renderTeste();
    else if (ui.tab === 'amigos') renderAmigos();
    else if (ui.tab === 'chat') renderChat();
    else renderCalendar();
    document.body.classList.toggle('chat-on', ui.tab === 'chat');
    paintStudied();
    updateReadBar();
  }

  /* =========================================================
     ABA 1 — TEORIA
     ========================================================= */
  const FILE_ICONS = { pdf: '📄', pptx: '📊', audio: '🎧', ppt: '📊', other: '📎' };

  function renderTeoria() { renderTeoriaBody(); paintStudied(); }
  function renderTeoriaBody() {
    const el = $('#tab-teoria');
    const subj = currentSubject();
    if (ui.teoriaMode === null) {
      // volta para o resumo que estava aberto, se o estudo dele ainda não foi finalizado hoje
      ui.teoriaMode = subj && !subj.relampago && !finishedToday(subj) ? 'reading' : 'upload';
    }
    if (ui.teoriaMode === 'writing' && ui.live) { el.innerHTML = writingHTML(ui.live.text); return; }
    if (ui.teoriaMode === 'reading' && subj && !subj.relampago) { el.innerHTML = readingHTML(subj); return; }
    ui.teoriaMode = 'upload';
    if (!AI_ON) { el.innerHTML = libraryHTML(); return; }
    el.innerHTML = uploadHTML();
    renderFileList();
  }

  /* ---------------- Biblioteca: disciplinas → temas ---------------- */
  const finishedToday = (subj) => !!(subj && subj.finishedDay === dayKey());
  const temaStudied = (d, t) => { const s = state.subjects.find((x) => x.id === libSubjectId(d, t)); return s && s.finishedDay ? s : null; };

  function libraryHTML() {
    const st = todayStatus();
    const today = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    const track = `
      <div class="track area-track" aria-label="Progresso de hoje">
        <div class="track-step ${st.read ? 'done' : ''}"><span class="dot">${st.read ? '✓' : '1'}</span>Leitura</div>
        <div class="track-step ${st.tested ? 'done' : ''}"><span class="dot">${st.tested ? '✓' : '2'}</span>Teste <small>opcional</small></div>
        <div class="track-step heart ${st.heart ? 'done' : ''}"><span class="dot">${st.heart ? '❤' : '3'}</span>Coração</div>
      </div>`;
    const d = ui.libDisc && findDisc(ui.libDisc);
    if (d) {
      const temas = d.temas.map((t) => {
        const done = temaStudied(d.id, t.id);
        return t.pronto
          ? `<li><button class="tema ${done ? 'done' : ''}" data-action="openTema" data-d="${d.id}" data-t="${t.id}">
              <span class="t-mark" aria-hidden="true">${done ? '✓' : '📖'}</span>
              <span class="t-main"><span class="t-title">${esc(t.titulo)}</span><span class="t-sub">${done ? `estudado em ${fmtDate(keyToDate(done.finishedDay))}` : 'resumo pronto'}</span></span>
              <span class="t-go" aria-hidden="true">›</span></button></li>`
          : `<li><div class="tema soon"><span class="t-mark" aria-hidden="true">⏳</span><span class="t-main"><span class="t-title">${esc(t.titulo)}</span><span class="t-sub">em breve</span></span></div></li>`;
      }).join('');
      return `
      ${intensivePlanHTML()}
      <div class="lib">
        <button class="link" data-action="libHome">← Todas as disciplinas</button>
        <section class="hero lib-hero">
          <p class="eyebrow">${d.icone || '📘'} Disciplina</p>
          <h1>${esc(d.nome)}</h1>
          <p class="lede">${readyTemas(d).length ? 'Escolha o tema, leia o resumo e finalize o estudo para ganhar o coração do dia.' : 'Os resumos desta disciplina estão sendo preparados.'}</p>
        </section>
        ${temas ? `<ul class="temas">${temas}</ul>` : '<p class="muted">Nenhum tema publicado ainda. Volte em breve! 📚</p>'}
      </div>`;
    }
    const cur = currentSubject();
    const resume = cur && cur.library && !finishedToday(cur)
      ? `<button class="card resume-card" data-action="openSubject" data-id="${cur.id}"><span class="eyebrow">Continuar lendo</span><b>${esc(cur.title)}</b><span class="muted">${esc(cur.materia)}</span></button>` : '';
    return `
    ${intensivePlanHTML()}
    <div class="lib">
      <section class="hero lib-hero">
        <p class="eyebrow">${esc(today)}</p>
        <h1>O que vamos estudar hoje?</h1>
        <p class="lede">Escolha a disciplina, leia o resumo e toque em <b>Finalizar estudo</b> para ganhar o coração do dia. O teste é opcional, para quem quiser se desafiar.</p>
      </section>
      ${track}
      ${resume}
      ${LIB.termos.length > 1 ? `<div class="termo-switch" role="tablist" aria-label="Escolha o termo">${LIB.termos.map((t) =>
        `<button role="tab" aria-selected="${t.id === termoAtual().id}" data-action="setTermo" data-id="${t.id}">${esc(t.nome)}</button>`).join('')}</div>` : ''}
      <div class="section-title"><h2>Disciplinas · ${esc(termoAtual().nome)}${FAC.periodo ? ` · ${esc(FAC.periodo)}` : ''}</h2></div>
      ${discMapHTML()}
    </div>`;
  }

  /* ---------- Mapa das disciplinas (cartões ligados por linhas) ----------
     Celular: fileiras de 2 e 1 cartão, em zigue-zague.
     Tablet/computador: fileiras de 3 e 2, mais espalhadas.
     As duas versões vão no HTML e o CSS mostra a certa para a tela. */
  function mapLayout(n, pattern, xs) {
    const rows = [];
    for (let i = 0, r = 0; i < n; r++) { const k = Math.min(pattern[r % pattern.length], n - i); rows.push(k); i += k; }
    const nodes = [];
    rows.forEach((k, r) => {
      const set = xs[k] || xs[1];
      for (let j = 0; j < k; j++) {
        const jitterY = ((nodes.length * 37) % 5 - 2) * 0.05;        // leve desalinhamento, como desenho à mão
        const jitterX = r % 2 && k > 1 ? (j ? 3 : -3) : 0;
        nodes.push({ x: set[j] + jitterX, y: (r + 0.5 + jitterY) / rows.length * 100, row: r });
      }
    });
    const edges = [];
    nodes.forEach((a, i) => nodes.forEach((b, j) => {
      if (j <= i) return;
      const sameRowNext = a.row === b.row && j === i + 1;
      const nextRowNear = b.row === a.row + 1 && Math.abs(a.x - b.x) <= 36;
      if (sameRowNext || nextRowNear) edges.push([i, j]);
    }));
    return { rows: rows.length, nodes, edges };
  }

  function discMapHTML() {
    const list = termDiscs();
    const info = list.map((x) => {
      const ready = readyTemas(x).length;
      const done = x.temas.filter((t) => t.pronto && temaStudied(x.id, t.id)).length;
      return { x, ready, done, all: ready > 0 && done >= ready };
    });
    const mob = mapLayout(list.length, [2, 1], { 1: [50], 2: [26, 74] });
    const wide = mapLayout(list.length, [3, 2], { 1: [50], 2: [32, 68], 3: [14, 50, 86] });
    const svg = (L, cls) => `<svg class="map-lines ${cls}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${
      L.edges.map(([i, j]) => {
        const a = L.nodes[i], b = L.nodes[j];
        const lit = info[i].all && info[j].all ? ' lit' : '';
        return `<line class="${lit}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" vector-effect="non-scaling-stroke"/>`;
      }).join('')}</svg>`;
    const cards = info.map(({ x, ready, done, all }, i) => {
      const m = mob.nodes[i], w = wide.nodes[i];
      const sub = !ready ? 'em breve' : all ? '❤ estudado' : done ? `${done} de ${ready} estudados` : plural(ready, 'resumo', 'resumos');
      return `<li class="map-node" style="--mx:${m.x}%;--my:${m.y}%;--wx:${w.x}%;--wy:${w.y}%">
        <button class="disc-card ${all ? 'studied' : ''} ${ready ? '' : 'empty'}" data-action="openDisc" data-id="${x.id}" title="${esc(x.nome)}">
          <span class="dc-pic" aria-hidden="true">${all ? '<span class="dc-check">✓</span>' : ''}${x.icone || '📘'}</span>
          <span class="dc-name">${esc(x.curto || x.nome)}</span>
          <span class="dc-sub">${sub}</span>
        </button></li>`;
    }).join('');
    return `<div class="disc-map" style="--rows-m:${mob.rows};--rows-w:${wide.rows}">
      ${svg(mob, 'for-mob')}${svg(wide, 'for-wide')}
      <ul class="map-nodes">${cards}</ul>
    </div>`;
  }

  /** Página fica rosa quando o resumo aberto já foi estudado (continua acessível). */
  function paintStudied() {
    const s = currentSubject();
    const on = ui.tab === 'teoria' && ui.teoriaMode === 'reading' && s && s.library && !!s.finishedDay;
    document.body.classList.toggle('estudado', !!on);
  }

  async function openTema(discId, temaId) {
    const d = findDisc(discId);
    const t = d && d.temas.find((x) => x.id === temaId);
    if (!t || !t.pronto) return;
    setBusy(true, 'Abrindo o resumo…');
    try {
      const data = await loadTema(discId, temaId);
      const id = libSubjectId(discId, temaId);
      let subj = state.subjects.find((s) => s.id === id);
      if (!subj) {
        subj = { id, library: true, createdAt: new Date().toISOString(), readAt: null, attempts: [], quizSeen: [], sources: [] };
        state.subjects.unshift(subj);
      }
      // o conteúdo vem sempre do arquivo: correções publicadas chegam para todos
      Object.assign(subj, { title: data.titulo || t.titulo, materia: d.nome, summary: data.resumo, quiz: data.questoes || [], hard: data.desafio || [], demo: false, openedDay: dayKey() });
      state.currentSubjectId = id;
      save();
      ui.teoriaMode = 'reading'; ui.quizError = null;
      renderTeoria(); updateReadBar(); window.scrollTo(0, 0);
    } catch (err) {
      toast(err.message, 'error');
    } finally { setBusy(false); }
  }

  function uploadHTML() {
    const st = todayStatus();
    const today = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    const demo = state.settings.provider === 'demo';
    const history = studySubjects().map((s) => {
      const best = s.attempts && s.attempts.length ? Math.max(...s.attempts.map((a) => a.score)) : null;
      return `<li class="history-item">
        <button class="open" data-action="openSubject" data-id="${s.id}">
          <span class="h-title">${esc(s.title)}</span>
          <span class="h-sub">${s.materia ? esc(s.materia) + ' · ' : ''}${fmtDate(s.createdAt)} · ${best === null ? 'sem teste ainda' : `melhor nota ${best}/${QUIZ_SIZE}`}${s.demo ? ' · demo' : ''}</span>
        </button>
        <button class="icon-btn del" data-action="deleteSubject" data-id="${s.id}" aria-label="Excluir resumo ${esc(s.title)}">🗑️</button>
      </li>`;
    }).join('');

    return `
    ${intensivePlanHTML()}
    <div class="teoria-grid">
      <section class="hero area-hero">
        <p class="eyebrow">${esc(today)}</p>
        <h1>O que vamos estudar hoje?</h1>
        <p class="lede">Mande os slides, o áudio da aula ou suas anotações. A gente transforma num resumo que dá vontade de ler — e depois testa se ficou.</p>
      </section>

      <div class="track area-track" aria-label="Progresso de hoje">
        <div class="track-step ${st.read ? 'done' : ''}"><span class="dot">${st.read ? '✓' : '1'}</span>Teoria</div>
        <div class="track-step ${st.tested ? 'done' : ''}"><span class="dot">${st.tested ? '✓' : '2'}</span>Teste</div>
        <div class="track-step heart ${st.heart ? 'done' : ''}"><span class="dot">${st.heart ? '❤' : '3'}</span>Coração</div>
      </div>

      <div class="stack area-form">
        <label class="dropzone" id="dropzone" for="fileInput">
          <span class="dz-ico"><svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg></span>
          <strong>Toque para enviar ou arraste aqui</strong>
          <small>Slides ou áudio da aula — pode mandar mais de um</small>
          <span class="chips"><span class="chip">PDF</span><span class="chip">PPTX</span><span class="chip">MP3</span><span class="chip">WAV</span><span class="chip">M4A</span></span>
          <input type="file" id="fileInput" multiple accept=".pdf,.pptx,.ppt,.mp3,.wav,.m4a,.aac,.ogg,.flac,application/pdf,audio/*" />
        </label>
        <ul class="file-list" id="fileList"></ul>

        <label class="field">
          <span>Anotações <small>(opcional)</small></span>
          <textarea id="notes" placeholder="Cole aqui o que o professor falou, tópicos do caderno, dúvidas…">${esc(ui.notes)}</textarea>
        </label>

        <label class="field">
          <span>Disciplina <small>(liga o resumo às provas do calendário)</small></span>
          <input type="text" id="materiaInput" value="${esc(ui.materia)}" list="materiasList" autocomplete="off" placeholder="Ex.: Imunologia" />
        </label>

        <label class="field">
          <span>Tema da aula <small>(opcional — a IA deduz)</small></span>
          <input type="text" id="titleInput" value="${esc(ui.title)}" placeholder="Ex.: Hipersensibilidade tipo I" />
        </label>

        <button class="btn primary block" id="genBtn" data-action="generate">✨ Gerar resumo humanizado</button>
      </div>

        ${demo ? `
        <div class="demo-card area-demo">
          <span class="emoji">🫀</span>
          <div>
            <strong>Você está no Modo Demonstração</strong>
            <p>Sem chave de IA, o app usa uma matéria pronta para você testar o fluxo inteiro. Para resumir seus próprios arquivos, conecte o Gemini ou a OpenAI em ⚙️.</p>
            <div class="row">
              <button class="btn ghost sm" data-action="loadDemo">Estudar Fisiologia Cardiovascular</button>
              <button class="btn ghost sm" data-action="openSettings">Conectar IA</button>
            </div>
          </div>
        </div>` : ''}

      ${history ? `<div class="area-hist"><div class="section-title"><h2>Seus resumos</h2><span class="muted">${state.subjects.length}</span></div><ul class="history">${history}</ul></div>` : ''}
    </div>`;
  }

  /* ---------------- Modo intensivo: plano até a prova ---------------- */
  function intensivePlanHTML() {
    const info = intensiveInfo();
    if (!info) return '';
    const e = info.exam;
    const today = dayKey();
    const disc = !AI_ON && e.materia ? discByName(e.materia) : null;
    const related = AI_ON
      ? (e.materia ? studySubjects().filter((s) => matchesMateria(s, e.materia)) : [])
      : readyTemas(disc);
    // O que revisar: os resumos da matéria; sem matéria (semana de provas), uma disciplina por vez
    const items = !AI_ON
      ? (disc ? related.map((t) => ({ label: t.titulo })) : termDiscs().map((d) => ({ label: d.nome.replace(/ –.*$/, ''), sub: readyTemas(d).length ? plural(readyTemas(d).length, 'resumo', 'resumos') : 'em breve' })))
      : e.materia
        ? related.map((s) => ({ label: s.title, id: s.id }))
        : materias().map((m) => {
          const n = studySubjects().filter((s) => matchesMateria(s, m)).length;
          return { label: m, sub: n ? plural(n, 'resumo', 'resumos') : 'sem resumo ainda' };
        });
    const lastDay = info.ongoing ? e.end : e.date;
    const nDays = Math.max(1, daysBetween(today, lastDay) + (info.ongoing ? 1 : 0));
    const perDay = Math.max(1, Math.ceil(items.length / Math.max(1, nDays - (info.ongoing ? 0 : 1))));
    const rows = [];
    for (let i = 0; i < Math.min(nDays, 8); i++) {
      const d = new Date(); d.setDate(d.getDate() + i);
      const k = dayKey(d);
      const label = i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : d.toLocaleDateString('pt-BR', { weekday: 'long' }).replace(/-feira/, '').replace(/^./, (c) => c.toUpperCase());
      const isEve = !info.ongoing && i === nDays - 1 && nDays > 1;
      const slice = isEve ? [] : items.slice(i * perDay, (i + 1) * perDay);
      const task = isEve
        ? '⚡ Revisão relâmpago de tudo e dormir cedo 😴'
        : slice.length
          ? slice.map((it) => `<span class="pl-item">${esc(it.label)}${it.sub ? ` <small>${esc(it.sub)}</small>` : ''}</span>`).join('')
          : '⚡ Revisão relâmpago + refazer as questões que você errou';
      const exams = eventsOn(k).filter((x) => x.type === 'prova');
      rows.push(`<li class="${i === 0 ? 'now' : ''}"><span class="pl-day">${label}<small>${shortDate(k)}</small></span><span class="pl-task">${task}${exams.length && k >= e.date ? ` <span class="pl-exam">📝 ${esc(exams.map((x) => x.title).join(', '))}</span>` : ''}</span></li>`);
    }
    const hasQuiz = AI_ON
      ? studySubjects().some((s) => s.quiz && s.quiz.length && (!e.materia || matchesMateria(s, e.materia)))
      : (disc ? readyTemas(disc).length > 0 : termDiscs().some((d) => readyTemas(d).length));
    const big = info.ongoing ? '📝' : info.days;
    return `
    <section class="card intensive-card" id="intensivePlan">
      <div class="ic-head">
        <div class="ic-count"><b>${big}</b><span>${info.ongoing ? 'em provas' : info.days === 1 ? 'dia' : 'dias'}</span></div>
        <div>
          <p class="eyebrow">🔥 Modo intensivo</p>
          <h2>${esc(e.title)}${e.materia ? ` · ${esc(e.materia)}` : ''}</h2>
          <p class="muted">${info.ongoing ? `Semana de provas até ${shortDate(e.end)}.` : `${keyToDate(e.date).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}${e.time ? ` às ${esc(e.time)}` : ''}.`} Foco total: revisão curta todo dia rende mais que maratona na véspera.</p>
        </div>
      </div>
      <ol class="plan">${rows.join('')}</ol>
      ${e.materia && !related.length ? `<p class="note">${AI_ON ? `Você ainda não tem resumos de <b>${esc(e.materia)}</b>. Gere um aqui embaixo, escolhendo a disciplina, e ele entra no plano.` : `Os resumos de <b>${esc(e.materia)}</b> ainda não foram publicados na Biblioteca.`}</p>` : ''}
      <div class="row ic-actions">
        <button class="btn primary" data-action="relampago" data-materia="${esc(e.materia)}" ${hasQuiz ? '' : 'disabled'}>⚡ Revisão relâmpago</button>
        <button class="btn ghost" data-action="tab" data-tab="calendario">📅 Ver calendário</button>
      </div>
      ${hasQuiz ? '<p class="note">10 questões misturadas dos resumos' + (e.materia ? ' dessa matéria' : ' de todas as disciplinas') + '. Depois, toque em Finalizar estudo para ganhar o coração do dia.</p>' : '<p class="note">A revisão relâmpago libera quando houver resumos com questões dessa matéria.</p>'}
    </section>`;
  }

  /** Teste rápido com questões de vários resumos (sem IA). */
  async function startRelampago(materia) {
    let src;
    const hot = !!intensiveInfo(); // no intensivo, a revisão relâmpago usa as questões difíceis
    if (!AI_ON) {
      // Biblioteca: questões de todos os temas prontos da disciplina (ou de todas, na semana de provas)
      const disc = materia ? discByName(materia) : null;
      const discs = disc ? [disc] : termDiscs();
      const wanted = discs.flatMap((d) => readyTemas(d).map((t) => [d, t]));
      setBusy(true, 'Separando as questões…');
      const loaded = await Promise.all(wanted.map(([d, t]) => loadTema(d.id, t.id).then((x) => ({ title: x.titulo || t.titulo, quiz: (hot && x.desafio && x.desafio.length ? x.desafio : x.questoes) || [] })).catch(() => null)));
      setBusy(false);
      src = loaded.filter((x) => x && x.quiz.length);
    } else {
      const withQuiz = studySubjects().filter((s) => s.quiz && s.quiz.length);
      src = materia ? withQuiz.filter((s) => matchesMateria(s, materia)) : withQuiz;
      if (!src.length) src = withQuiz;
    }
    if (!src.length) { toast('Ainda não há questões para essa revisão.'); return; }
    const pool = shuffle(src.flatMap((s) => s.quiz)).slice(0, 60);
    state.subjects = state.subjects.filter((s) => !s.relampago);
    const subj = {
      id: 'relampago', relampago: true, materia: materia || '',
      title: `Revisão relâmpago${materia ? ' · ' + materia : ''}`,
      summary: '', demo: false, sources: src.map((s) => s.title),
      createdAt: new Date().toISOString(), readAt: new Date().toISOString(),
      quiz: pool, quizSeen: [], attempts: [], hardAll: hot && pool.some((q) => q.alternativas.length > 4)
    };
    state.subjects.push(subj);
    state.currentSubjectId = subj.id;
    ui.quizError = null;
    startQuiz(subj);
    switchTab('teste');
  }

  function renderFileList() {
    const list = $('#fileList');
    if (!list) return;
    list.innerHTML = ui.files.map((f, i) => {
      const k = AI.kindOf(f);
      return `<li class="file-item">
        <span class="f-ico">${FILE_ICONS[k]}</span>
        <span class="f-meta"><span class="f-name">${esc(f.name)}</span><span class="f-sub">${k === 'audio' ? 'Áudio' : k.toUpperCase()} · ${fmtSize(f.size)}</span></span>
        <button class="icon-btn" data-action="removeFile" data-i="${i}" aria-label="Remover ${esc(f.name)}">✕</button>
      </li>`;
    }).join('');
    updateGenBtn();
  }

  function updateGenBtn() {
    const b = $('#genBtn');
    if (b) b.disabled = !ui.files.length && !ui.notes.trim();
  }

  function addFiles(fileList) {
    let rejected = 0;
    for (const f of Array.from(fileList)) {
      const k = AI.kindOf(f);
      if (k === 'other') { rejected++; continue; }
      if (k === 'ppt') { toast(`"${f.name}" é .ppt antigo. Salve como .pptx ou PDF.`, 'error'); continue; }
      if (!ui.files.some((x) => x.name === f.name && x.size === f.size)) ui.files.push(f);
    }
    if (rejected) toast(`${plural(rejected, 'arquivo ignorado', 'arquivos ignorados')}: use PDF, PPTX, MP3, WAV ou M4A.`, 'error');
    renderFileList();
  }

  function readingHTML(subj) {
    const notice = subj.demoNotice
      ? `<div class="notice">🧪 <strong>Modo Demonstração:</strong> seu material não foi analisado — este é o resumo de exemplo. Conecte uma IA em ⚙️ para resumos dos seus próprios arquivos.</div>` : '';
    const hasQuiz = subj.quiz && subj.quiz.length || AI_ON;
    const testBtn = hasQuiz ? '<button class="btn ghost" data-action="takeTest">📝 Fazer teste <small>(opcional)</small></button>' : '';
    const cta = finishedToday(subj)
      ? `<div class="cta-row"><button class="btn ghost" data-action="newMaterial">📚 Outro tema</button>${testBtn}</div>`
      : `<div class="cta-row"><button class="btn heart" data-action="finishStudy">✅ Finalizar estudo</button>${testBtn}</div>`;
    const toc = (subj.summary.match(/^##\s+.+$/gm) || []).map((h, i) =>
      `<li><a href="#sec-${i + 1}" data-action="toc" data-target="sec-${i + 1}">${esc(h.replace(/^##\s+/, '').replace(/[*_`]/g, ''))}</a></li>`).join('');
    return `
    <div class="reading-grid">
      <div class="reading-main">
        <div class="reading-top">
          <button class="link" data-action="newMaterial">${AI_ON ? '← Novo material' : '← Biblioteca'}</button>
          <span class="tag">${subj.library ? esc(subj.materia) : `${subj.demo ? 'Demonstração' : 'Resumo da IA'} · ${fmtDate(subj.createdAt)}`}${finishedToday(subj) ? ' · ❤️ estudado hoje' : ''}</span>
        </div>
        ${notice}
        <article class="card summary md" id="summaryArticle">${window.renderMarkdown(subj.summary)}</article>
        <div class="sticky-cta">${cta}</div>
      </div>
      <aside class="reading-side" aria-label="Sumário">
        <div class="card toc">
          <p class="eyebrow">Neste resumo</p>
          <ol>${toc}</ol>
          <div class="toc-progress">
            <div class="mb-top"><span>Leitura</span><span id="tocPct">0%</span></div>
            <div class="progress"><span id="tocBar" style="width:0"></span></div>
          </div>
          <div class="toc-cta">${cta}</div>
        </div>
      </aside>
    </div>`;
  }

  /* Resumo aparecendo enquanto a IA escreve */
  const cleanLive = (t) => {
    t = t.replace(/^```(?:markdown|md)?\s*/i, '').replace(/```\s*$/, '');
    // negrito ainda aberto no meio da escrita: fecha provisoriamente para não aparecer "**"
    if (((t.match(/\*\*/g) || []).length) % 2) t = /\*\*\s*$/.test(t) ? t.replace(/\*\*\s*$/, '') : t + '**';
    return t;
  };
  const countWords = (t) => (t.match(/\S+/g) || []).length;
  const liveToc = (t) => (t.match(/^##\s+.+$/gm) || []).map((h) => `<li><span>${esc(h.replace(/^##\s+/, '').replace(/[*_`]/g, ''))}</span></li>`).join('');

  function writingHTML(text) {
    const t = cleanLive(text);
    return `
    <div class="reading-grid">
      <div class="reading-main">
        <div class="reading-top">
          <span class="tag live-tag" role="status"><span class="live-dot" aria-hidden="true"></span>A IA está escrevendo… <b id="liveWords">${countWords(t)}</b> palavras</span>
        </div>
        <article class="card summary md writing" id="summaryArticle">${window.renderMarkdown(t)}<span class="caret" aria-hidden="true"></span></article>
        <div class="sticky-cta"><button class="btn primary block" disabled>Pode ir lendo: o teste libera quando o resumo terminar</button></div>
      </div>
      <aside class="reading-side" aria-label="Sumário">
        <div class="card toc"><p class="eyebrow">Neste resumo</p><ol id="liveToc">${liveToc(t)}</ol></div>
      </aside>
    </div>`;
  }

  function showLive(text) {
    ui.live.text = text;
    if (ui.live.pending) return;
    ui.live.pending = true;
    // no máximo ~6 atualizações por segundo para não pesar no celular
    setTimeout(() => {
      if (!ui.live) return; // já terminou
      ui.live.pending = false;
      if (ui.teoriaMode !== 'writing') return;
      const art = $('#summaryArticle');
      if (!art || !art.classList.contains('writing')) { if (ui.tab === 'teoria') renderTeoria(); return; }
      const t = cleanLive(ui.live.text);
      art.innerHTML = window.renderMarkdown(t) + '<span class="caret" aria-hidden="true"></span>';
      $('#liveWords').textContent = countWords(t).toLocaleString('pt-BR');
      $('#liveToc').innerHTML = liveToc(t);
    }, 160);
  }

  function updateReadBar() {
    const bar = $('#readBar');
    const art = $('#summaryArticle');
    if (ui.tab !== 'teoria' || ui.teoriaMode !== 'reading' || !art) { bar.style.width = '0'; return; }
    const r = art.getBoundingClientRect();
    const total = r.height - window.innerHeight * 0.6;
    const pct = total <= 0 ? 100 : Math.min(100, Math.max(0, ((-r.top + 80) / total) * 100));
    bar.style.width = pct + '%';
    const tb = $('#tocBar');
    if (tb) { tb.style.width = pct + '%'; $('#tocPct').textContent = Math.round(pct) + '%'; }
    // destaca no sumário a seção que está sendo lida
    const links = document.querySelectorAll('.toc a[data-target]');
    if (links.length) {
      let active = links[0].dataset.target;
      art.querySelectorAll('h2[id]').forEach((h) => { if (h.getBoundingClientRect().top < 160) active = h.id; });
      links.forEach((l) => l.classList.toggle('active', l.dataset.target === active));
    }
  }

  function createSubject({ title, summary, demo = false, demoNotice = false, sources = [], materia = '' }) {
    const subj = { id: uid(), title, summary, demo, demoNotice, sources, materia: String(materia || '').trim(), createdAt: new Date().toISOString(), readAt: null, quiz: null, attempts: [] };
    state.subjects.unshift(subj);
    state.currentSubjectId = subj.id;
    save();
    return subj;
  }

  function createDemoSubject(fromUpload) {
    const D = window.DEMO_SUBJECT;
    createSubject({ title: D.title, summary: D.summary, demo: true, demoNotice: !!fromUpload, sources: ui.files.map((f) => f.name) });
    ui.files = []; ui.notes = ''; ui.title = '';
    ui.teoriaMode = 'reading';
    render();
    window.scrollTo(0, 0);
  }

  async function generate() {
    if (!ui.files.length && !ui.notes.trim()) { toast('Envie um arquivo ou cole suas anotações primeiro.'); return; }
    const s = state.settings;

    if (s.provider === 'demo') {
      const kinds = ui.files.map((f) => AI.kindOf(f));
      if (kinds.some((k) => k === 'pdf' || k === 'pptx')) { setBusy(true, 'Lendo seus slides…'); await sleep(900); }
      if (kinds.includes('audio')) { setBusy(true, 'Ouvindo a aula…'); await sleep(900); }
      setBusy(true, 'Escrevendo o resumo do jeito humano…'); await sleep(1000);
      setBusy(false);
      createDemoSubject(true);
      return;
    }

    if (!s.apiKey) { toast('Adicione sua chave de API para usar a IA de verdade.'); openSettings(); return; }

    setBusy(true, 'Lendo seu material…');
    try {
      const material = await AI.prepareMaterial(ui.files, ui.notes, s, (m) => setBusy(true, m));
      setBusy(true, 'Esperando a IA começar a escrever…');
      ui.live = null;
      const md = await AI.generateSummary(material, s, ui.title, (txt) => {
        if (!ui.live) {
          // Chegaram as primeiras palavras: sai a tela de espera e o resumo vai aparecendo
          ui.live = { text: txt, pending: false };
          ui.teoriaMode = 'writing';
          setBusy(false);
          if (ui.tab === 'teoria') renderTeoria(); else switchTab('teoria');
          window.scrollTo(0, 0);
        } else showLive(txt);
      });
      const h1 = md.match(/^#\s+(.+)$/m);
      const title = (ui.title.trim() || (h1 && h1[1].replace(/[*_`]/g, '').split(':')[0].trim()) || 'Matéria sem título').slice(0, 90);
      createSubject({ title, summary: md, sources: ui.files.map((f) => f.name), materia: ui.materia });
      ui.files = []; ui.notes = ''; ui.title = ''; ui.materia = '';
      ui.teoriaMode = 'reading';
      toast('Resumo pronto! Boa leitura 📖');
      // Já prepara as questões enquanto a pessoa lê: o teste abre na hora
      setTimeout(() => ensureQuiz(), 0);
    } catch (err) {
      console.error(err);
      if (ui.teoriaMode === 'writing') ui.teoriaMode = 'upload'; // volta com os arquivos ainda selecionados
      toast(err.message || 'Algo deu errado ao gerar o resumo.', 'error');
    } finally {
      const wasLive = !!ui.live;
      ui.live = null;
      setBusy(false);
      render();
      if (!wasLive) window.scrollTo(0, 0); // quem já está lendo continua no mesmo ponto
    }
  }

  function finishReading() {
    const subj = currentSubject();
    if (!subj) return;
    subj.readAt = new Date().toISOString();
    save();
    switchTab('teste');
    ensureQuiz();
  }

  /* =========================================================
     ABA 2 — TESTE
     ========================================================= */
  /* O banco tem até 20 questões: cada teste usa 10 ainda não vistas.
     "Refazer" repete as mesmas 10; "Novas questões" pega as outras 10 sem gastar pedido à IA. */
  /* Modo intensivo: usa o banco "desafio" (casos clínicos, 5 alternativas) quando o tema tiver */
  const hardMode = (subj) => !!(subj && (subj.hardAll || (intensiveInfo() && subj.hard && subj.hard.length >= QUIZ_SIZE)));
  const bankFor = (subj) => (subj && !subj.hardAll && hardMode(subj) ? subj.hard : (subj && subj.quiz) || []);
  const unseenOf = (subj) => { const seen = new Set(subj.quizSeen || []); return bankFor(subj).filter((q) => !seen.has(q.enunciado)); };

  function startQuiz(subj, retake) {
    const prev = progressFor(subj);
    let pick;
    if (retake && prev) {
      const same = new Set(prev.questions.map((q) => q.enunciado));
      pick = bankFor(subj).filter((q) => same.has(q.enunciado));
    }
    if (!pick || pick.length < QUIZ_SIZE) {
      const unseen = shuffle(unseenOf(subj));
      const seenQs = shuffle(bankFor(subj).filter((q) => !unseen.includes(q)));
      pick = unseen.concat(seenQs).slice(0, QUIZ_SIZE);
    }
    subj.quizSeen = Array.from(new Set([...(subj.quizSeen || []), ...pick.map((q) => q.enunciado)]));
    const questions = shuffle(pick).map((q) => {
      const order = shuffle(q.alternativas.map((_, i) => i));
      return { enunciado: q.enunciado, alternativas: order.map((i) => q.alternativas[i]), correta: order.indexOf(q.correta), explicacao: q.explicacao };
    });
    state.quizProgress = { subjectId: subj.id, hard: hardMode(subj), questions, index: 0, answers: [], finished: false, finishedAt: null, score: 0, message: '', concluded: false };
    save();
  }

  async function ensureQuiz(forceNew) {
    const subj = currentSubject();
    if (!subj || ui.quizLoading) return;
    // Biblioteca e revisão relâmpago: recomeça o sorteio entre as questões já salvas, sem IA
    if (forceNew && (subj.relampago || subj.library || !AI_ON) && unseenOf(subj).length < QUIZ_SIZE) subj.quizSeen = [];
    // Só pede um banco novo à IA quando não sobrar questão inédita para um teste inteiro
    else if (forceNew && !subj.demo && unseenOf(subj).length < QUIZ_SIZE) subj.quiz = null;

    if (!subj.quiz) {
      if (subj.demo) {
        subj.quiz = window.DEMO_SUBJECT.quiz;
      } else {
        ui.quizLoading = true; ui.quizError = null;
        if (ui.tab === 'teste') renderTeste();
        try {
          subj.quiz = await AI.generateQuiz(subj, state.settings, subj.quizSeen || []);
        } catch (e) {
          console.error(e);
          ui.quizError = e.message || 'Não consegui gerar o simulado.';
        } finally {
          ui.quizLoading = false;
        }
      }
      save();
    }
    if (subj.quiz && (forceNew || !progressFor(subj))) startQuiz(subj);
    if (ui.tab === 'teste') renderTeste();
  }

  function emptyHTML(emoji, title, text, btn) {
    return `<div class="empty"><div class="emoji">${emoji}</div><h2>${title}</h2><p>${text}</p>${btn || ''}</div>`;
  }

  function renderTeste() {
    const el = $('#tab-teste');
    const subj = currentSubject();
    if (!subj) {
      el.innerHTML = emptyHTML('📚', 'Nada para testar ainda', 'O simulado é gerado a partir do resumo que você estudar. Comece pela Teoria.', `<button class="btn primary" data-action="tab" data-tab="teoria">Ir para a Teoria</button>`);
      return;
    }
    // Teste é opcional: liberado a qualquer momento, desde que o tema tenha questões
    if (!AI_ON && !(subj.quiz && subj.quiz.length)) {
      el.innerHTML = emptyHTML('📝', 'Sem teste para este tema', `<strong>${esc(subj.title)}</strong> ainda não tem questões. O teste é opcional: você pode finalizar o estudo direto pelo resumo.`, `<button class="btn primary" data-action="tab" data-tab="teoria">Voltar para o resumo</button>`);
      return;
    }
    if (ui.quizLoading) {
      el.innerHTML = `<div class="loading"><svg class="ecg" viewBox="0 0 220 60" aria-hidden="true"><polyline points="0,32 50,32 60,32 66,22 72,32 84,32 92,6 100,56 108,32 124,32 134,25 144,32 220,32"/></svg><h2>Montando seu simulado…</h2><p class="muted">10 questões no estilo residência, baseadas em ${esc(subj.title)}.</p></div>`;
      return;
    }
    if (ui.quizError) {
      el.innerHTML = emptyHTML('😕', 'Não deu para gerar o teste', esc(ui.quizError), `<button class="btn primary" data-action="retryQuiz">Tentar de novo</button>`);
      return;
    }
    const p = progressFor(subj);
    if (!p) {
      if (subj.quiz) { startQuiz(subj); renderTeste(); } else ensureQuiz();
      return;
    }
    el.innerHTML = p.finished ? resultHTML(subj, p) : questionHTML(subj, p);
    if (p.finished) requestAnimationFrame(() => { const v = el.querySelector('.ring .val'); if (v) v.style.strokeDashoffset = v.dataset.target; });
  }

  function questionHTML(subj, p) {
    const q = p.questions[p.index];
    const ans = p.answers[p.index];
    const answered = ans !== undefined;
    const correctSoFar = p.answers.filter((a, i) => a === p.questions[i].correta).length;
    const dots = p.questions.map((qq, i) => {
      const a = p.answers[i];
      const cls = a === undefined ? (i === p.index ? 'cur' : '') : (a === qq.correta ? 'ok' : 'bad');
      return `<i class="${cls}"></i>`;
    }).join('');

    const opts = q.alternativas.map((alt, i) => {
      let cls = '';
      if (answered) {
        if (i === q.correta) cls = 'correct';
        else if (i === ans) cls = 'wrong';
        else cls = 'dim';
      }
      return `<button class="opt ${cls}" data-action="answer" data-i="${i}" ${answered ? 'disabled' : ''}>
        <span class="letter">${LETTERS[i]}</span><span>${esc(alt)}</span></button>`;
    }).join('');

    const ok = answered && ans === q.correta;
    const last = p.index === p.questions.length - 1;
    const feedback = answered ? `
      <div class="feedback ${ok ? 'ok' : 'bad'}" role="status">
        <strong>${ok ? pick(['Isso aí! ✨', 'Na mosca! 🎯', 'Perfeito! 💚']) : `Quase! A correta é a letra ${LETTERS[q.correta]}.`}</strong>
        <p>${esc(q.explicacao)}</p>
      </div>
      <div class="next-row"><button class="btn primary block" data-action="nextQuestion" id="nextBtn">${last ? 'Ver meu resultado' : 'Próxima questão →'}</button></div>` : '';

    const answeredCount = p.answers.filter((a) => a !== undefined).length;
    const wrongSoFar = answeredCount - correctSoFar;
    const navChips = p.questions.map((qq, i) => {
      const a = p.answers[i];
      const cls = a === undefined ? (i === p.index ? 'cur' : '') : (a === qq.correta ? 'ok' : 'bad');
      return `<span class="qchip ${cls}">${i + 1}</span>`;
    }).join('');

    return `
    <div class="quiz-grid">
      <div class="quiz-main">
        <div class="quiz-head">
          <p class="eyebrow">${esc(subj.title)}</p>
          ${p.hard ? '<p class="hard-badge">🔥 Nível intensivo · casos clínicos com 5 alternativas</p>' : ''}
          <div class="quiz-meta"><span>Questão ${p.index + 1} de ${p.questions.length}</span><span class="live">✓ ${correctSoFar} ${correctSoFar === 1 ? 'acerto' : 'acertos'}</span></div>
          <div class="progress-dots" aria-hidden="true">${dots}</div>
        </div>
        <div class="card q-card">
          <h2 class="q-stem">${esc(q.enunciado)}</h2>
          <div class="options">${opts}</div>
          ${feedback}
        </div>
      </div>
      <aside class="quiz-side card" aria-label="Painel do simulado">
        <p class="eyebrow">Simulado</p>
        <h3 class="qs-title">${esc(subj.title)}</h3>
        <div class="qchips" aria-hidden="true">${navChips}</div>
        <div class="qs-stats">
          <div class="ok"><b>${correctSoFar}</b><span>acertos</span></div>
          <div class="bad"><b>${wrongSoFar}</b><span>erros</span></div>
          <div><b>${p.questions.length - answeredCount}</b><span>restantes</span></div>
        </div>
        <p class="qs-keys"><kbd>A</kbd>–<kbd>${p.hard ? 'E' : 'D'}</kbd> respondem · <kbd>Enter</kbd> avança</p>
        ${subj.relampago ? '' : '<button class="btn ghost sm block" data-action="reviewSummary">📖 Consultar o resumo</button>'}
      </aside>
    </div>`;
  }

  function resultHTML(subj, p) {
    const total = p.questions.length;
    const pct = Math.round((p.score / total) * 100);
    const C = 2 * Math.PI * 62;
    const tier = pct >= 80 ? 'high' : pct < 50 ? 'low' : '';
    const title = pct === 100 ? 'Gabaritou!' : pct >= 80 ? 'Excelente!' : pct >= 50 ? 'Bom trabalho!' : 'Valeu o esforço!';

    const review = p.questions.map((q, i) => {
      const a = p.answers[i];
      const ok = a === q.correta;
      return `<details>
        <summary><span class="mark ${ok ? 'ok' : 'bad'}">${ok ? '✓' : '✕'}</span><span>${i + 1}. ${esc(q.enunciado)}</span></summary>
        <div class="rv-body">
          ${ok ? '' : `<p>Sua resposta: <strong>${LETTERS[a]}) ${esc(q.alternativas[a])}</strong></p>`}
          <p>Correta: <strong>${LETTERS[q.correta]}) ${esc(q.alternativas[q.correta])}</strong></p>
          <p>${esc(q.explicacao)}</p>
        </div>
      </details>`;
    }).join('');

    const concludeBtn = finishedToday(subj) || (subj.relampago && state.hearts[dayKey()])
      ? `<button class="btn primary block" data-action="tab" data-tab="calendario">❤️ Ver meu calendário</button>`
      : `<button class="btn heart block" data-action="finishStudy">✅ Finalizar estudo</button>`;

    return `
    <div class="result-grid">
      <div class="card result">
        <p class="eyebrow">${esc(subj.title)}</p>
        <div class="ring ${tier}">
          <svg viewBox="0 0 150 150" aria-hidden="true">
            <circle class="track-c" cx="75" cy="75" r="62"/>
            <circle class="val" cx="75" cy="75" r="62" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-target="${C * (1 - pct / 100)}"/>
          </svg>
          <div class="ring-label">${pct}%</div>
        </div>
        <h2>${title}</h2>
        <p class="score-line">${p.score}/${total} - ${pct}% de aproveitamento</p>
        <div class="stack-btns">
          ${concludeBtn}
          <div class="row">
            <button class="btn ghost sm" data-action="retake">↻ Refazer teste</button>
            ${subj.demo ? '' : '<button class="btn ghost sm" data-action="newQuiz">✨ Novas questões</button>'}
            ${subj.relampago ? '<button class="btn ghost sm" data-action="tab" data-tab="teoria">🔥 Voltar ao plano</button>' : '<button class="btn ghost sm" data-action="reviewSummary">📖 Rever resumo</button>'}
          </div>
        </div>
      </div>
      <div class="review">
        <div class="section-title"><h2>Revisão das questões</h2><span class="muted">${p.score} de ${total} certas</span></div>
        ${review}
      </div>
    </div>`;
  }

  function answer(i) {
    const p = progressFor(currentSubject());
    if (!p || p.answers[p.index] !== undefined) return;
    p.answers[p.index] = i;
    save();
    renderTeste();
    const nb = $('#nextBtn');
    if (nb) { nb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }

  function nextQuestion() {
    const subj = currentSubject();
    const p = progressFor(subj);
    if (!p) return;
    if (p.index < p.questions.length - 1) {
      p.index++;
    } else {
      p.finished = true;
      p.finishedAt = new Date().toISOString();
      p.score = p.answers.filter((a, i) => a === p.questions[i].correta).length;
      const pct = (p.score / p.questions.length) * 100;
      p.message = pick(RESULT_MSGS[pct === 100 ? 'perfect' : pct >= 80 ? 'high' : pct >= 50 ? 'mid' : 'low']);
      subj.attempts.push({ at: p.finishedAt, score: p.score, total: p.questions.length });
    }
    save();
    renderTeste();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------------- Core loop: finalizar estudo → frase + coração ---------------- */
  function finishStudy() {
    const subj = currentSubject();
    if (!subj) return;
    if (finishedToday(subj)) { toast('Este estudo já foi finalizado hoje ❤️'); return; }
    const k = dayKey();
    const p = progressFor(subj);
    const tested = p && p.finished && p.finishedAt && dayKey(new Date(p.finishedAt)) === k;
    const isNew = !state.hearts[k];
    if (isNew) state.hearts[k] = { sessions: [] };
    const session = { subjectId: subj.id, title: subj.title, materia: subj.materia || '', at: new Date().toISOString() };
    if (tested) Object.assign(session, { score: p.score, total: p.questions.length });
    state.hearts[k].sessions.push(session);
    subj.readAt = session.at;
    subj.finishedDay = k;
    if (p) p.concluded = true;
    save();
    if (ui.cloud.user) {
      Cloud.pushDays([k]).catch(() => toast('Coração salvo aqui; ele vai para a nuvem quando a conexão voltar.'));
      if (ui.cloud.friends) ui.cloud.friends = null; // recarrega o ranking na próxima visita
    }
    render();
    renderHeader(isNew);
    celebrate(isNew);
  }

  function celebrate(isNew) {
    const streak = streakNow();
    $('#plusOne').textContent = isNew ? '+1 coração' : 'Coração de hoje já garantido';
    $('#plusOne').classList.toggle('already', !isNew);
    $('#celebrateTitle').textContent = isNew ? 'Estudo do dia finalizado!' : 'Mais um estudo finalizado!';
    $('#celebrateMsg').textContent = isNew
      ? pick(CELEBRATION_MSGS)
      : 'Você já tinha conquistado o coração de hoje — esse estudo extra é puro bônus para o seu cérebro. ' + pick(CELEBRATION_MSGS);

    const milestones = { 3: 'Três dias seguidos! O hábito está nascendo. 🌱', 7: 'Uma semana inteira! 🔥 Isso já é rotina de residente.', 14: 'Duas semanas sem parar! Que consistência. 🔥', 30: 'Trinta dias seguidos! Você é inspiração. 🏆' };
    let note = $('#celebrateDialog .streak-note');
    if (note) note.remove();
    if (isNew && milestones[streak]) {
      note = document.createElement('p'); note.className = 'streak-note'; note.textContent = milestones[streak];
      $('#celebrateMsg').after(note);
    }
    $('#celebrateStats').innerHTML = `
      <div><b>${heartsTotal()}</b><span>corações</span></div>
      <div><b>${streak}</b><span>${streak === 1 ? 'dia seguido' : 'dias seguidos'}</span></div>
      <div><b>${monthCount(new Date())}</b><span>neste mês</span></div>`;

    const burst = $('#burst');
    burst.innerHTML = '';
    const glyphs = ['❤️', '💖', '💗', '✨', '🩺', '💕'];
    for (let i = 0; i < 34; i++) {
      const s = document.createElement('span');
      s.textContent = pick(glyphs);
      s.style.left = Math.random() * 100 + '%';
      s.style.setProperty('--x', (Math.random() * 160 - 80) + 'px');
      s.style.setProperty('--r', (Math.random() * 120 - 60) + 'deg');
      s.style.setProperty('--s', (16 + Math.random() * 22) + 'px');
      s.style.setProperty('--d', (2.2 + Math.random() * 1.8) + 's');
      s.style.setProperty('--delay', (Math.random() * 0.8) + 's');
      burst.appendChild(s);
    }
    $('#celebrateDialog').showModal();
  }

  /* =========================================================
     ABA 3 — CALENDÁRIO
     ========================================================= */
  function monthCount(d) {
    const prefix = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    return Object.keys(state.hearts).filter((k) => k.startsWith(prefix)).length;
  }

  function renderCalendar() {
    const el = $('#tab-calendario');
    ui.cal = clampMonth(ui.cal || new Date());
    const atMin = CAL_MIN && ui.cal <= CAL_MIN;
    const atMax = CAL_MAX && ui.cal >= CAL_MAX;
    const thisMonth = clampMonth(new Date());
    const y = ui.cal.getFullYear(), m = ui.cal.getMonth();
    const now = new Date();
    const isCurrent = y === now.getFullYear() && m === now.getMonth();
    const today = dayKey();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const firstDow = new Date(y, m, 1).getDay();
    const mCount = monthCount(ui.cal);
    const elapsed = isCurrent ? now.getDate() : (ui.cal < now ? daysInMonth : 0);
    const fill = elapsed ? Math.round((mCount / elapsed) * 100) : 0;

    const evs = allEvents();
    let cells = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => `<div class="cal-dow" aria-hidden="true">${d}</div>`).join('');
    for (let i = 0; i < firstDow; i++) cells += '<div class="cal-cell empty"></div>';
    for (let d = 1; d <= daysInMonth; d++) {
      const k = `${y}-${pad(m + 1)}-${pad(d)}`;
      const has = !!state.hearts[k];
      const dayEvs = eventsOn(k, evs);
      const exam = dayEvs.some((e) => e.type === 'prova');
      const off = dayEvs.some((e) => evType(e.type).cls === 'feriado');
      const cls = [has && 'has', k === today && 'today', k > today && 'future', exam && 'ev-exam', off && 'ev-off'].filter(Boolean).join(' ');
      const dots = Array.from(new Set(dayEvs.map((e) => evType(e.type).cls))).slice(0, 3).map((c) => `<i class="dot-${c}"></i>`).join('');
      const evLabel = dayEvs.length ? ', ' + dayEvs.map((e) => e.title).join(', ') : '';
      cells += `<button class="cal-cell ${cls}" data-action="dayInfo" data-key="${k}" aria-label="${d} de ${ui.cal.toLocaleDateString('pt-BR', { month: 'long' })}${has ? ', estudou' : ''}${esc(evLabel)}">
        <span class="n">${d}</span>${has ? '<span class="h" aria-hidden="true">❤️</span>' : ''}${dots ? `<span class="ev-dots" aria-hidden="true">${dots}</span>` : ''}</button>`;
    }

    // Próximas datas (60 dias)
    const limit = new Date(); limit.setDate(limit.getDate() + 60);
    const upcoming = evs.filter((e) => e.end >= today && e.date <= dayKey(limit)).slice(0, 8);
    const upcomingHTML = upcoming.length
      ? `<ul class="ev-list">${upcoming.map((e) => evItemHTML(e, true)).join('')}</ul>`
      : `<p class="muted">Nada marcado para os próximos 60 dias. Toque num dia do calendário ou em “Adicionar” para registrar provas, trabalhos e lembretes.</p>`;

    const prefix = `${y}-${pad(m + 1)}`;
    const sessions = Object.keys(state.hearts).filter((k) => k.startsWith(prefix)).sort().reverse()
      .flatMap((k) => state.hearts[k].sessions.slice().reverse().map((s) => ({ k, ...s })));
    const sessionsHTML = sessions.length
      ? `<ul class="sessions">${sessions.map((s) => `<li class="session-item">
          <span class="s-date">${keyToDate(s.k).getDate()}<small>${keyToDate(s.k).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</small></span>
          <span><span class="s-title">${esc(s.title)}</span><br><span class="s-sub">${s.total ? `Teste: ${s.score}/${s.total} · ${Math.round((s.score / s.total) * 100)}%` : `${s.materia ? esc(s.materia) + ' · ' : ''}leitura finalizada`}</span></span>
        </li>`).join('')}</ul>`
      : `<p class="muted">Nenhuma sessão neste mês ainda. O primeiro coração está a uma leitura de distância. ❤️</p>`;

    el.innerHTML = `
      <section class="hero">
        <p class="eyebrow">Ofensiva de corações${FAC.inicio ? ' · 2027' : ''}</p>
        <h1>Sua constância, dia a dia</h1>
        ${FAC.inicio ? '<p class="lede">O calendário vai de janeiro a dezembro de 2027. As datas oficiais da faculdade do 2º semestre entram assim que o calendário for divulgado.</p>' : ''}
      </section>

    <div class="cal-layout">
      <div class="metrics area-metrics">
        <div class="metric hero-m"><div class="m-val">${mCount}<small>❤️</small></div><div class="m-label">Corações no mês</div></div>
        <div class="metric"><div class="m-val">${heartsTotal()}</div><div class="m-label">Total geral</div></div>
        <div class="metric"><div class="m-val">${streakNow()}<small>🔥</small></div><div class="m-label">Sequência atual</div></div>
        <div class="metric"><div class="m-val">${bestStreak()}</div><div class="m-label">Melhor sequência</div></div>
      </div>

      <div class="card cal area-cal">
        <div class="cal-head">
          <h2>${ui.cal.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).replace(/^./, (c) => c.toUpperCase())}</h2>
          <div class="cal-nav">
            <button class="icon-btn" data-action="calPrev" aria-label="Mês anterior" ${atMin ? 'disabled' : ''}>‹</button>
            ${ui.cal.getTime() === thisMonth.getTime() ? '' : '<button class="btn ghost sm" data-action="calToday">Hoje</button>'}
            <button class="icon-btn" data-action="calNext" aria-label="Próximo mês" ${atMax ? 'disabled' : ''}>›</button>
          </div>
        </div>
        <div class="cal-grid">${cells}</div>
        <div class="cal-legend" aria-hidden="true">
          <span><i class="dot-prova"></i>Prova</span><span><i class="dot-trabalho"></i>Trabalho</span>
          <span><i class="dot-seminario"></i>Seminário</span><span><i class="dot-lembrete"></i>Lembrete</span>
          <span><i class="dot-feriado"></i>Feriado</span><span><i class="dot-evento"></i>Faculdade</span>
        </div>
        ${elapsed ? `<div class="month-bar">
          <div class="mb-top"><span>${mCount} de ${elapsed} dias ${isCurrent ? 'até hoje' : 'do mês'}</span><span>${fill}%</span></div>
          <div class="progress"><span style="width:${fill}%"></span></div>
        </div>` : ''}
      </div>

      <div class="area-upcoming">
        <div class="section-title"><h2>Próximas datas</h2><button class="btn ghost sm" data-action="addEvent">+ Adicionar</button></div>
        ${upcomingHTML}
        ${FAC.eventos && FAC.eventos.length ? `<p class="note">🏛️ Calendário da faculdade${FAC.nome ? ` (${esc(FAC.nome)})` : ''} já incluído${FAC.fonte ? `. ${esc(FAC.fonte)}` : ''}.</p>` : ''}
      </div>

      <div class="area-sessions">
        <div class="section-title"><h2>Sessões do mês</h2></div>
        ${sessionsHTML}
      </div>
    </div>`;
  }

  function evItemHTML(e, withDate) {
    const t = evType(e.type);
    const range = e.end > e.date ? `${shortDate(e.date)} a ${shortDate(e.end)}` : '';
    const sub = [t.label, e.materia, e.time, withDate ? '' : range, e.fixed ? '🏛️ Faculdade' : ''].filter(Boolean).map(esc).join(' · ');
    const today = dayKey();
    const when = e.date <= today && e.end >= today && e.end > e.date ? 'agora' : whenLabel(e.date);
    return `<li class="ev-item ev-${t.cls}">
      ${withDate
        ? `<span class="ev-date"><b>${keyToDate(e.date).getDate()}</b><small>${keyToDate(e.date).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</small></span>`
        : `<span class="ev-ico" aria-hidden="true">${t.icon}</span>`}
      <span class="ev-main">
        <span class="ev-title">${withDate ? t.icon + ' ' : ''}${esc(e.title)}</span>
        <span class="ev-sub">${withDate ? `<span class="ev-when ${e.type === 'prova' && daysBetween(today, e.date) <= INTENSIVE_DAYS ? 'hot' : ''}">${when}</span>` : ''}${sub}${withDate && range ? ` · ${range}` : ''}</span>
        ${e.notes ? `<span class="ev-notes">${esc(e.notes)}</span>` : ''}
      </span>
      ${e.fixed ? '' : `<button type="button" class="icon-btn ev-edit" data-action="editEvent" data-id="${esc(e.id)}" aria-label="Editar ${esc(e.title)}">✏️</button>`}
    </li>`;
  }

  function dayInfo(k) {
    const entry = state.hearts[k];
    const today = dayKey();
    const evs = eventsOn(k);
    $('#dayTitle').textContent = keyToDate(k).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase());
    const hearts = entry
      ? `<ul class="sessions">${entry.sessions.map((s) => `<li class="session-item">
          <span class="s-date">❤️</span>
          <span><span class="s-title">${esc(s.title)}</span><br><span class="s-sub">${s.total ? `Teste: ${s.score}/${s.total} · ` : ''}finalizado às ${new Date(s.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span></span>
        </li>`).join('')}</ul>`
      : k === today ? '<p class="muted">Hoje ainda está esperando o seu coração ❤️ — leitura + teste e ele é seu.</p>'
        : k < today ? '<p class="muted">Sem sessão de estudo nesse dia.</p>' : '';
    $('#dayBody').innerHTML = `
      ${evs.length ? `<ul class="ev-list">${evs.map((e) => evItemHTML(e, false)).join('')}</ul>` : (k > today ? '<p class="muted">Nada marcado nesse dia.</p>' : '')}
      ${hearts}
      <button type="button" class="btn primary block day-add" data-action="addEvent" data-date="${k}">+ Adicionar prova, trabalho ou lembrete</button>`;
    if (!$('#dayDialog').open) $('#dayDialog').showModal();
  }

  /* ---------------- Adicionar / editar datas ---------------- */
  const EV_PLACEHOLDERS = { prova: 'Ex.: P1 de Farmacologia', trabalho: 'Ex.: Entrega do relatório de Microbiologia', seminario: 'Ex.: Seminário de Imunologia', lembrete: 'Ex.: Revisar Parasitologia' };

  function openEventForm(id, date) {
    const ev = id ? state.events.find((e) => e.id === id) : null;
    ui.editingEvent = ev ? ev.id : null;
    const type = ev ? ev.type : 'prova';
    $('#eventTitle').textContent = ev ? 'Editar data' : 'Nova data';
    document.querySelectorAll('input[name="evType"]').forEach((r) => { r.checked = r.value === type; });
    $('#evTitle').value = ev ? ev.title : '';
    $('#evTitle').placeholder = EV_PLACEHOLDERS[type] || '';
    $('#evMateria').value = ev ? ev.materia || '' : '';
    const fallback = inCalRange(dayKey()) ? dayKey() : `${FAC.inicio}-01`;
    $('#evDate').value = ev ? ev.date : (date && inCalRange(date) ? date : fallback);
    if (FAC.inicio) $('#evDate').min = `${FAC.inicio}-01`;
    if (CAL_MAX) $('#evDate').max = dayKey(new Date(CAL_MAX.getFullYear(), CAL_MAX.getMonth() + 1, 0));
    $('#evTime').value = ev ? ev.time || '' : '';
    $('#evNotes').value = ev ? ev.notes || '' : '';
    $('#evDelete').hidden = !ev;
    $('#evError').hidden = true;
    if ($('#dayDialog').open) $('#dayDialog').close();
    $('#eventDialog').showModal();
    setTimeout(() => $('#evTitle').focus(), 50);
  }

  function saveEvent() {
    const type = document.querySelector('input[name="evType"]:checked')?.value || 'lembrete';
    const title = $('#evTitle').value.trim();
    const date = $('#evDate').value;
    const err = !title ? 'Dê um título, por exemplo “P1 de Farmacologia”.'
      : !/^\d{4}-\d{2}-\d{2}$/.test(date) ? 'Escolha a data.'
        : !inCalRange(date) ? 'Escolha uma data entre janeiro e junho de 2027 (período do calendário).' : '';
    if (err) { const p = $('#evError'); p.textContent = err; p.hidden = false; return; }
    const data = { type, title, date, time: $('#evTime').value, materia: $('#evMateria').value.trim(), notes: $('#evNotes').value.trim() };
    const ev = ui.editingEvent && state.events.find((e) => e.id === ui.editingEvent);
    if (ev) Object.assign(ev, data);
    else state.events.push({ id: uid(), ...data });
    save();
    $('#eventDialog').close();
    ui.cal = new Date(keyToDate(date).getFullYear(), keyToDate(date).getMonth(), 1);
    render();
    const n = daysBetween(dayKey(), date);
    toast(type === 'prova' && n >= 0 && n <= INTENSIVE_DAYS ? '🔥 Prova chegando: modo intensivo ligado!' : `${evType(type).icon} ${ev ? 'Data atualizada' : 'Data salva'} · ${whenLabel(date)}`);
  }

  function deleteEvent() {
    const ev = state.events.find((e) => e.id === ui.editingEvent);
    if (!ev || !confirm(`Apagar “${ev.title}” do seu calendário?`)) return;
    state.events = state.events.filter((e) => e.id !== ev.id);
    save();
    $('#eventDialog').close();
    render();
    toast('Data apagada.');
  }

  /* =========================================================
     Configurações
     ========================================================= */
  function syncKeyFields() {
    const form = $('#settingsForm');
    const prov = form.querySelector('input[name="provider"]:checked')?.value || 'demo';
    $('#keyFields').hidden = prov === 'demo';
    $('#apiKey').placeholder = prov === 'gemini' ? 'AIza…  (aistudio.google.com)' : 'sk-…  (platform.openai.com)';
  }

  function openSettings() {
    const s = state.settings;
    const form = $('#settingsForm');
    form.querySelectorAll('input[name="provider"]').forEach((r) => { r.checked = r.value === s.provider; });
    $('#apiKey').value = s.apiKey || '';
    $('#apiKey').type = 'password';
    form.querySelectorAll('input[name="theme"]').forEach((r) => { r.checked = r.value === (s.theme || 'auto'); });
    syncKeyFields();
    $('#settingsDialog').showModal();
  }

  function saveSettings() {
    const form = $('#settingsForm');
    const prov = form.querySelector('input[name="provider"]:checked')?.value || 'demo';
    const key = $('#apiKey').value.trim();
    if (prov !== 'demo' && !key) { toast('Cole a chave de API para usar esse provedor.', 'error'); return; }
    // O modelo é sempre automático (model vazio = padrão + troca automática)
    state.settings = { provider: prov, apiKey: prov === 'demo' ? state.settings.apiKey : key, model: '', theme: state.settings.theme || 'auto' };
    save();
    $('#settingsDialog').close();
    toast(prov === 'demo' ? 'Modo Demonstração ativado.' : `Pronto! Usando ${prov === 'gemini' ? 'Google Gemini' : 'OpenAI'}.`);
    render();
  }

  /* Tema: 'auto' segue o sistema; 'light'/'dark' fixam a escolha do estudante */
  const darkMQ = matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    const pref = state.settings.theme || 'auto';
    const t = pref === 'light' || pref === 'dark' ? pref : (darkMQ.matches ? 'dark' : 'light');
    document.documentElement.dataset.theme = t;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = t === 'dark' ? '#11141b' : '#D6336C';
  }
  darkMQ.addEventListener && darkMQ.addEventListener('change', () => { if ((state.settings.theme || 'auto') === 'auto') applyTheme(); });

  function setTheme(value) {
    state.settings.theme = ['light', 'dark'].includes(value) ? value : 'auto';
    save();
    applyTheme();
    toast(value === 'dark' ? 'Modo escuro ativado 🌙' : value === 'light' ? 'Modo claro ativado ☀️' : 'Tema automático: segue o seu aparelho 🌗');
  }

  function exportData() {
    const copy = JSON.parse(JSON.stringify(state));
    copy.settings.apiKey = '';
    const blob = new Blob([JSON.stringify(copy, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `pulso-backup-${dayKey()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function clearData() {
    const logged = !!ui.cloud.user;
    if (!confirm(logged
      ? 'Apagar todos os resumos, notas e corações DESTE APARELHO? Isso não pode ser desfeito aqui.\n\nOs corações salvos na sua conta continuam na nuvem e voltam na próxima sincronização.'
      : 'Apagar todos os resumos, notas e corações deste navegador? Isso não pode ser desfeito.')) return;
    localStorage.removeItem(KEY);
    state = defaults();
    if (logged) state.ownerId = ui.cloud.user.id;
    Object.assign(ui, { teoriaMode: null, files: [], notes: '', title: '', quizLoading: false, quizError: null });
    $('#settingsDialog').close();
    toast('Tudo apagado. Recomeço novinho em folha.');
    switchTab('teoria');
  }

  /* =========================================================
     CONTAS, AMIGOS E COMPARTILHAMENTO
     ========================================================= */
  const SORTS = { month: 'Este mês', streak: 'Sequência', total: 'Total' };

  function avatarHTML(p, size) {
    const name = (p.display_name || p.username || '?').trim();
    let h = 0; for (const ch of p.username || name) h = (h * 31 + ch.charCodeAt(0)) % 360;
    h = (300 + (h % 80)) % 360; // só tons de rosa/lilás (sem azul)
    const url = safeImg(p.avatar_url);
    if (url) return `<span class="avatar has-img ${size || ''}" style="--h:${h}" aria-hidden="true"><img src="${esc(url)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">${esc(name.charAt(0).toUpperCase())}</span>`;
    return `<span class="avatar ${size || ''}" style="--h:${h}" aria-hidden="true">${esc(name.charAt(0).toUpperCase())}</span>`;
  }
  /** Só aceita fotos https (ou blob: da prévia local) */
  const safeImg = (u) => (typeof u === 'string' && /^(https:\/\/|blob:)[^\s"'<>]+$/.test(u) ? u : '');
  /* ---------------- Foto de perfil ---------------- */
  /** Corta no centro, reduz para 320×320 e salva como JPEG (também remove dados de localização da foto) */
  function squareJpeg(file) {
    return new Promise((resolve, reject) => {
      if (!/^image\//.test(file.type)) return reject(new Error('Escolha um arquivo de imagem (JPG, PNG…).'));
      if (file.size > 15 * 1024 * 1024) return reject(new Error('Essa imagem é grande demais. Escolha uma de até 15 MB.'));
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const s = Math.min(img.naturalWidth, img.naturalHeight), size = 320;
        const cv = document.createElement('canvas'); cv.width = cv.height = size;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
        URL.revokeObjectURL(url);
        cv.toBlob((b) => (b ? resolve(b) : reject(new Error('Não consegui ler essa imagem.'))), 'image/jpeg', 0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Não consegui abrir essa imagem. Tente outra (JPG ou PNG).')); };
      img.src = url;
    });
  }

  async function changeAvatar(file) {
    const c = ui.cloud;
    if (!c.user) return;
    c.avatarBusy = true; renderAmigos();
    try {
      const blob = await squareJpeg(file);
      c.profile = await Cloud.uploadAvatar(blob);
      afterAvatarChange();
      toast('Foto de perfil atualizada! 📸');
    } catch (e) {
      toast(/bucket|not found|row-level|policy/i.test(e.message) ? 'As fotos ainda não estão ativadas no servidor (falta rodar o SQL novo no Supabase).' : e.message, 'error');
    } finally { c.avatarBusy = false; renderAmigos(); }
  }

  function afterAvatarChange() {
    const c = ui.cloud;
    if (c.user) ui.chat.avatars[c.user.id] = (c.profile && c.profile.avatar_url) || '';
    Cloud.retrack && Cloud.retrack();
    renderHeader();
    if (ui.tab === 'chat') renderChat();
  }

  const profileLink = (username) => `${location.origin}${location.pathname}?perfil=${encodeURIComponent(username)}`;
  const strip = (last7) => `<span class="strip" aria-label="Últimos 7 dias">${last7.map((v) => `<i class="${v ? 'on' : ''}"></i>`).join('')}</span>`;

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (_) {
      const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      const ok = document.execCommand('copy'); t.remove(); return ok;
    }
  }

  async function shareHearts() {
    const s = statsFromDays(Object.keys(state.hearts));
    const prof = ui.cloud.profile;
    const text = `Já conquistei ${s.total} ❤️ estudando medicina no Pulso — ${plural(s.streak, 'dia seguido', 'dias seguidos')}!${prof ? ' Me acompanha por lá:' : ''}`;
    const url = prof ? profileLink(prof.username) : location.origin + location.pathname;
    if (navigator.share) {
      try { await navigator.share({ title: 'Meus corações no Pulso', text, url }); } catch (_) { /* cancelado */ }
    } else if (await copyText(`${text} ${url}`)) {
      toast('Texto copiado! Cole no WhatsApp, Instagram ou onde quiser.');
    }
  }

  /* ---------------- Conexão e sincronização ---------------- */
  let handledUser = null;
  let sharedProfileHandled = false;

  async function initCloud() {
    if (!Cloud.configured()) { ui.cloud.status = 'off'; return; }
    ui.cloud.status = 'loading';
    updateGate();
    try {
      const user = await Cloud.init(onAuth);
      if (ui.cloud.status === 'loading') await onAuth('INITIAL_SESSION', user);
    } catch (e) {
      ui.cloud.status = 'error'; ui.cloud.error = e.message;
      refreshCloudUI();
    }
  }

  function refreshCloudUI() {
    updateGate();
    renderHeader();
    if ($('#accountDialog').open) renderAccount();
    if (ui.tab === 'amigos') renderAmigos();
    if (ui.tab === 'chat') renderChat();
  }

  async function onAuth(event, user) {
    const c = ui.cloud;
    if (event === 'PASSWORD_RECOVERY') { c.recovery = true; openAccount(); }
    if (!user) {
      Object.assign(c, { user: null, profile: null, friends: null, followers: 0, results: null, status: 'ready' });
      handledUser = null;
      resetChat();
    } else {
      c.user = user;
      if (handledUser !== user.id) {
        handledUser = user.id;
        await afterSignIn(user, event);
      }
      c.status = 'ready';
    }
    refreshCloudUI();
    // Link de perfil: com login obrigatório, abre depois que a pessoa entrar
    if (!sharedProfileHandled && (c.user || !Cloud.requireLogin())) { sharedProfileHandled = true; openSharedProfileFromUrl(); }
  }

  async function afterSignIn(user, event) {
    const c = ui.cloud;
    try {
      if (state.ownerId && state.ownerId !== user.id && Object.keys(state.hearts).length) {
        const ok = confirm('Este aparelho tem corações de outra conta do Pulso. Trocar pelos corações da conta que acabou de entrar?\n\n(Os resumos salvos continuam aqui.)');
        if (!ok) { await Cloud.signOut(); return; }
        state.hearts = {};
      }
      state.ownerId = user.id;
      save();
      c.profile = await Cloud.ensureProfile();
      await syncHearts();
      c.notice = '';
      if (event === 'SIGNED_IN') {
        toast(`Oi, ${c.profile.display_name || '@' + c.profile.username}! Seus corações agora ficam salvos na sua conta.`);
        if ($('#accountDialog').open && !c.recovery) $('#accountDialog').close();
      }
      if (c.pendingFollow) {
        const id = c.pendingFollow; c.pendingFollow = null;
        if (id !== user.id) { await Cloud.follow(id); c.friends = null; toast('Pronto! Agora você acompanha esse perfil.'); }
      }
      if (ui.tab === 'amigos') loadFriends(true);
      loadChat(); // entra na sala já no login: avisa mensagens novas na aba Chat
    } catch (e) {
      console.error(e);
      toast(e.message, 'error');
    }
  }

  /** Envia os dias locais e traz os da nuvem (outros aparelhos). */
  async function syncHearts() {
    if (!ui.cloud.user) return;
    await Cloud.pushDays(Object.keys(state.hearts));
    let changed = false;
    for (const d of await Cloud.myDays()) {
      if (!state.hearts[d]) { state.hearts[d] = { sessions: [], fromCloud: true }; changed = true; }
    }
    if (changed) { save(); render(); }
  }

  /* ---------------- Diálogo da conta ---------------- */
  function openAccount(mode) {
    if (mode) ui.cloud.authMode = mode;
    renderAccount();
    const d = $('#accountDialog');
    if (!d.open) d.showModal();
  }

  /* ---------------- Tela de entrada (login obrigatório) ---------------- */
  const isLocked = () => Cloud.requireLogin() && !(ui.cloud.status === 'ready' && ui.cloud.user);

  function updateGate() {
    const locked = isLocked();
    $('#gate').hidden = !locked;
    document.body.classList.toggle('locked', locked);
    if (locked) {
      if ($('#accountDialog').open) $('#accountDialog').close();
      renderAccount();
    }
  }

  function renderAccount() {
    const b = isLocked() ? $('#gateBody') : $('#accountBody');
    const c = ui.cloud;

    if (!Cloud.configured()) {
      b.innerHTML = `
        <div class="acc-empty">
          <div class="emoji">🔐</div>
          <p><strong>As contas ainda não estão ativadas neste Pulso.</strong></p>
          <p class="muted">Quem publicou o app precisa ligar o servidor de contas (Supabase, grátis): criar o projeto, rodar <code>supabase/schema.sql</code> e preencher <code>js/config.js</code>. O passo a passo está no README.</p>
          <p class="muted">Enquanto isso, tudo continua funcionando e salvo neste aparelho.</p>
        </div>`;
      return;
    }
    if (c.status === 'loading') { b.innerHTML = '<p class="muted">Conectando…</p>'; return; }
    if (c.status === 'error') {
      b.innerHTML = `<p class="form-error">${esc(c.error)}</p><button class="btn primary block" data-action="retryCloud">Tentar de novo</button>`;
      return;
    }

    if (c.recovery && c.user) {
      b.innerHTML = `
        <form id="pwForm" class="stack" novalidate>
          <p>Crie uma nova senha para <strong>${esc(c.user.email)}</strong>.</p>
          <label class="field"><span>Nova senha</span><input type="password" name="password" autocomplete="new-password" minlength="6" required /></label>
          <p class="form-error" id="authError" role="alert"></p>
          <button class="btn primary block" type="submit">Salvar nova senha</button>
        </form>`;
      return;
    }

    if (!c.user) {
      const signup = c.authMode === 'signup';
      b.innerHTML = `
        <div class="seg" role="tablist">
          <button role="tab" aria-selected="${!signup}" class="${signup ? '' : 'on'}" data-action="authMode" data-mode="login">Entrar</button>
          <button role="tab" aria-selected="${signup}" class="${signup ? 'on' : ''}" data-action="authMode" data-mode="signup">Criar conta</button>
        </div>
        ${c.notice ? `<div class="notice">${esc(c.notice)}</div>` : ''}
        <form id="authForm" class="stack" novalidate>
          ${signup && Cloud.requireInvite() ? `
          <label class="field"><span>Código de convite <small>(peça para quem te chamou)</small></span><input name="invite" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="EX.: TURMA-2026" required /></label>` : ''}
          ${signup ? `
          <label class="field"><span>Seu nome</span><input name="displayName" maxlength="40" autocomplete="name" placeholder="Como os amigos te chamam" required /></label>
          <label class="field"><span>@usuário <small>(é por ele que te encontram)</small></span>
            <div class="at-input"><span>@</span><input name="username" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="ana_med" required /></div></label>` : ''}
          <label class="field"><span>E-mail</span><input type="email" name="email" autocomplete="email" autocapitalize="none" required /></label>
          <label class="field"><span>Senha</span><input type="password" name="password" autocomplete="${signup ? 'new-password' : 'current-password'}" minlength="6" required /></label>
          <p class="form-error" id="authError" role="alert"></p>
          <button class="btn primary block" type="submit" id="authSubmit">${signup ? 'Criar minha conta' : 'Entrar'}</button>
          ${signup ? '' : '<button type="button" class="link" data-action="forgotPassword">Esqueci minha senha</button>'}
        </form>
        <p class="note">☁️ Na nuvem ficam só seu perfil e os dias em que você ganhou coração. Resumos, notas e chaves de IA continuam apenas neste aparelho.</p>`;
      return;
    }

    const p = c.profile;
    if (!p) { b.innerHTML = '<p class="muted">Carregando seu perfil…</p>'; return; }
    const s = statsFromDays(Object.keys(state.hearts));
    b.innerHTML = `
      <div class="acc-head">
        ${avatarHTML(p, 'lg')}
        <div><strong>${esc(p.display_name || p.username)}</strong><span class="muted">@${esc(p.username)}</span></div>
      </div>
      <div class="acc-stats">
        <div><b>${s.total}</b><span>❤️ corações</span></div>
        <div><b>${s.streak}</b><span>🔥 seguidos</span></div>
        <div><b>${c.followers}</b><span>👥 seguidores</span></div>
      </div>
      <label class="switch-row">
        <input type="checkbox" id="publicToggle" ${p.is_public ? 'checked' : ''} />
        <span><strong>Visível para a turma</strong><small>${p.is_public
          ? 'Membros logados do Pulso podem te encontrar e ver seus corações e sua sequência. Quem não tem conta não vê nada.'
          : 'Ninguém vê seus corações — nem quem te segue. Você também some das buscas.'}</small></span>
      </label>
      <div class="row">
        <button class="btn primary" data-action="shareHearts">📣 Compartilhar</button>
        <button class="btn ghost" data-action="copyProfileLink">🔗 Copiar link</button>
      </div>
      <button class="btn ghost block" data-action="tabFromDialog" data-tab="amigos" style="margin-top:10px">👥 Ver amigos e ranking</button>
      <button class="link danger-link" data-action="signOut">Sair da conta</button>
      <p class="note">☁️ Na nuvem ficam só seu perfil e os dias em que você ganhou coração. Resumos, notas e chaves de IA continuam apenas neste aparelho.</p>`;
    Cloud.followersCount().then((n) => { if (n !== c.followers) { c.followers = n; if ($('#accountDialog').open) renderAccount(); } }).catch(() => {});
  }

  async function submitAuth(form) {
    const c = ui.cloud;
    const fd = new FormData(form);
    const err = $('#authError');
    const btn = $('#authSubmit');
    err.textContent = '';
    if (btn) { btn.disabled = true; btn.textContent = 'Aguarde…'; }
    try {
      if (c.authMode === 'signup') {
        const r = await Cloud.signUp({ email: fd.get('email'), password: fd.get('password'), username: fd.get('username'), displayName: fd.get('displayName'), invite: fd.get('invite') });
        if (r.needsConfirm) {
          c.notice = `Quase lá! Enviamos um link de confirmação para ${fd.get('email')}. Abra o e-mail, toque no link e você volta já com a conta ativa.`;
          c.authMode = 'login';
          renderAccount();
        }
      } else {
        await Cloud.signIn(fd.get('email'), fd.get('password'));
      }
    } catch (e) {
      err.textContent = e.message;
      if (btn) { btn.disabled = false; btn.textContent = c.authMode === 'signup' ? 'Criar minha conta' : 'Entrar'; }
    }
  }

  async function submitNewPassword(form) {
    const err = $('#authError');
    try {
      await Cloud.updatePassword(new FormData(form).get('password'));
      ui.cloud.recovery = false;
      $('#accountDialog').close();
      toast('Senha atualizada! 🔒');
    } catch (e) { err.textContent = e.message; }
  }

  async function forgotPassword() {
    const email = ($('#authForm input[name="email"]') || {}).value || '';
    const err = $('#authError');
    if (!/\S+@\S+\.\S+/.test(email)) { err.textContent = 'Digite seu e-mail no campo acima e toque de novo em “Esqueci minha senha”.'; return; }
    try {
      await Cloud.resetPassword(email);
      ui.cloud.notice = `Se existir uma conta com ${email}, enviamos um link para criar uma nova senha.`;
      renderAccount();
    } catch (e) { err.textContent = e.message; }
  }

  /* ---------------- Aba Amigos ---------------- */
  async function loadFriends(force) {
    const c = ui.cloud;
    if (!c.user || c.friendsLoading || (c.friends && !force)) return;
    c.friendsLoading = true; c.friendsError = '';
    if (ui.tab === 'amigos') renderAmigos();
    try {
      const list = await Cloud.following();
      const map = await Cloud.daysFor(list.map((p) => p.id));
      c.friends = list.map((p) => ({ ...p, days: map[p.id] || [] }));
      c.followers = await Cloud.followersCount();
    } catch (e) {
      c.friendsError = e.message;
    } finally {
      c.friendsLoading = false;
      if (ui.tab === 'amigos') renderAmigos();
    }
  }

  function renderAmigos() {
    const el = $('#tab-amigos');
    const c = ui.cloud;
    const mine = statsFromDays(Object.keys(state.hearts));
    const hero = `
      <section class="hero">
        <p class="eyebrow">Comunidade</p>
        <h1>Estudar junto dá mais vontade</h1>
        <p class="lede">Crie sua conta, siga os colegas da turma e acompanhe quem está mantendo a ofensiva de corações.</p>
      </section>`;
    const myStatsCard = (extra) => `
      <div class="card me-card">
        <div class="me-top">
          ${c.profile ? `<span class="avatar-edit">
              <button type="button" class="avatar-pick" data-action="pickAvatar" aria-label="${c.profile.avatar_url ? 'Trocar' : 'Adicionar'} foto de perfil" ${c.avatarBusy ? 'disabled' : ''}>
                ${avatarHTML(c.profile, 'xl')}<span class="avatar-cam" aria-hidden="true">${c.avatarBusy ? '⏳' : '📷'}</span>
              </button>
              ${c.profile.avatar_url && !c.avatarBusy ? '<button type="button" class="link avatar-rm" data-action="removeAvatar">Remover foto</button>' : ''}
            </span>` : '<span class="avatar lg" style="--h:350">❤</span>'}
          <div class="me-id">
            <strong>${c.profile ? esc(c.profile.display_name || c.profile.username) : 'Você'}</strong>
            <span class="muted">${c.profile ? '@' + esc(c.profile.username) : 'sem conta — dados só neste aparelho'}</span>
          </div>
        </div>
        <div class="acc-stats">
          <div><b>${mine.month}</b><span>❤️ no mês</span></div>
          <div><b>${mine.total}</b><span>❤️ total</span></div>
          <div><b>${mine.streak}</b><span>🔥 seguidos</span></div>
        </div>
        ${extra || ''}
      </div>`;

    if (!Cloud.configured()) {
      el.innerHTML = `${hero}
        <div class="friends-grid">
          ${myStatsCard(`<button class="btn primary block" data-action="shareHearts">📣 Compartilhar meus corações</button>`)}
          <div class="card info-card">
            <h2>Contas ainda não ativadas</h2>
            <p class="muted">Para criar logins, seguir amigos e ver o ranking, quem publicou o app precisa ligar o servidor de contas (Supabase, grátis). Passo a passo no README do projeto.</p>
            <p class="muted">Você já pode compartilhar seus números com o botão ao lado.</p>
          </div>
        </div>`;
      return;
    }
    if (c.status === 'loading') { el.innerHTML = hero + '<p class="muted">Conectando…</p>'; return; }
    if (c.status === 'error') {
      el.innerHTML = hero + emptyHTML('📡', 'Sem conexão com as contas', esc(c.error), '<button class="btn primary" data-action="retryCloud">Tentar de novo</button>');
      return;
    }

    if (!c.user) {
      el.innerHTML = `${hero}
        <div class="friends-grid">
          <div class="card info-card cta-card">
            <div class="emoji">👥</div>
            <h2>Entre para ver seus amigos</h2>
            <p class="muted">Com uma conta, seus corações ficam salvos na nuvem (inclusive no celular e no computador), você ganha um link de perfil para compartilhar e pode seguir a turma.</p>
            <div class="row">
              <button class="btn primary" data-action="openAccount" data-mode="signup">Criar conta grátis</button>
              <button class="btn ghost" data-action="openAccount" data-mode="login">Já tenho conta</button>
            </div>
          </div>
          ${myStatsCard(`<button class="btn ghost block" data-action="shareHearts">📣 Compartilhar mesmo assim</button>`)}
        </div>`;
      return;
    }

    if (!c.friends && !c.friendsLoading && !c.friendsError) loadFriends();
    const followingIds = new Set((c.friends || []).map((f) => f.id));

    const results = c.results === null ? '' : (c.results.length
      ? `<ul class="people">${c.results.map((p) => `<li class="person">
          ${avatarHTML(p)}
          <span class="p-id"><strong>${esc(p.display_name || p.username)}</strong><span class="muted">@${esc(p.username)}</span></span>
          ${followingIds.has(p.id)
            ? `<button class="btn ghost sm" data-action="unfollow" data-id="${p.id}">Seguindo ✓</button>`
            : `<button class="btn primary sm" data-action="follow" data-id="${p.id}">Seguir</button>`}
        </li>`).join('')}</ul>`
      : '<p class="muted">Ninguém encontrado com esse @. Perfis privados não aparecem na busca.</p>');

    let ranking;
    if (c.friendsLoading && !c.friends) ranking = '<p class="muted">Carregando ranking…</p>';
    else if (c.friendsError) ranking = `<p class="form-error">${esc(c.friendsError)}</p><button class="btn ghost sm" data-action="reloadFriends">Tentar de novo</button>`;
    else {
      const rows = [{ ...c.profile, me: true, stats: mine }]
        .concat((c.friends || []).map((f) => ({ ...f, stats: statsFromDays(f.days) })))
        .sort((a, b) => (b.stats[c.sort] - a.stats[c.sort]) || (b.stats.total - a.stats.total));
      const medal = ['🥇', '🥈', '🥉'];
      ranking = `
        <div class="seg small" role="tablist">${Object.entries(SORTS).map(([k, label]) =>
          `<button role="tab" aria-selected="${c.sort === k}" class="${c.sort === k ? 'on' : ''}" data-action="sortRanking" data-sort="${k}">${label}</button>`).join('')}</div>
        <ol class="ranking">${rows.map((r, i) => `
          <li class="rank-row ${r.me ? 'me' : ''}">
            <span class="pos">${medal[i] || i + 1}</span>
            ${avatarHTML(r)}
            <span class="p-id">
              <strong>${esc(r.display_name || r.username)}${r.me ? ' <em>(você)</em>' : ''}</strong>
              <span class="muted">@${esc(r.username)} · 🔥 ${r.stats.streak}</span>
              ${strip(r.stats.last7)}
            </span>
            <span class="score"><b>${r.stats[c.sort]}</b><small>${c.sort === 'streak' ? 'dias' : '❤️'}</small></span>
            ${r.me ? '' : `<button class="icon-btn unf" data-action="unfollow" data-id="${r.id}" aria-label="Deixar de seguir @${esc(r.username)}" title="Deixar de seguir">✕</button>`}
          </li>`).join('')}</ol>
        ${(c.friends || []).length ? '' : '<p class="muted">Você ainda não segue ninguém. Busque os colegas pelo @usuário ou mande seu link para a turma!</p>'}`;
    }

    el.innerHTML = `${hero}
      <div class="friends-grid">
        <div class="friends-side">
          ${myStatsCard(`
            <p class="muted small-note">👥 ${plural(c.followers, 'seguidor', 'seguidores')} · seguindo ${(c.friends || []).length}</p>
            <div class="row">
              <button class="btn primary" data-action="shareHearts">📣 Compartilhar</button>
              <button class="btn ghost" data-action="copyProfileLink">🔗 Copiar link</button>
            </div>`)}
          <div class="card">
            <h2 class="card-h">Encontrar amigos</h2>
            <form id="searchForm" class="search-row" role="search">
              <div class="at-input"><span>@</span><input name="q" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="usuário do colega" aria-label="Buscar por @usuário" /></div>
              <button class="btn primary sm" type="submit">${c.searching ? '…' : 'Buscar'}</button>
            </form>
            ${results}
          </div>
        </div>
        <div class="card ranking-card">
          <div class="section-title" style="margin-top:0"><h2>Ranking da turma</h2><button class="link" data-action="reloadFriends">↻ Atualizar</button></div>
          ${ranking}
        </div>
      </div>`;
  }

  /* ---------------- Sala geral (grupo dos estudantes) ---------------- */
  function renderChat() {
    const el = $('#tab-chat');
    el.innerHTML = chatShellHTML();
    paintChat(true);
    paintPresence();
    paintReplyBar();
  }

  function chatShellHTML() {
    const c = ui.cloud;
    if (!Cloud.configured()) {
      return `<div class="card info-card"><h2>Contas ainda não ativadas</h2>
        <p class="muted">O chat da turma usa o servidor de contas (Supabase). Quando ele estiver ligado, a conversa aparece aqui.</p></div>`;
    }
    if (c.status === 'loading') return '<p class="muted">Conectando…</p>';
    if (c.status === 'error') return emptyHTML('📡', 'Sem conexão com as contas', esc(c.error), '<button class="btn primary" data-action="retryCloud">Tentar de novo</button>');
    if (!c.user) {
      return `<div class="card info-card cta-card">
        <div class="emoji">💬</div>
        <h2>Entre para conversar com a turma</h2>
        <p class="muted">O grupo é só para estudantes com conta no Pulso. Seu nome e @usuário aparecem nas mensagens que você enviar.</p>
        <div class="row">
          <button class="btn primary" data-action="openAccount" data-mode="signup">Criar conta grátis</button>
          <button class="btn ghost" data-action="openAccount" data-mode="login">Já tenho conta</button>
        </div></div>`;
    }
    const chips = termDiscs().map((d) =>
      `<button type="button" class="chip-tag ${ui.chat.tag === d.curto ? 'on' : ''}" data-action="chatTag" data-tag="${esc(d.curto)}">${d.icone || '📚'} ${esc(d.curto)}</button>`).join('');
    return `<div class="card chat-card">
      <div class="chat-head">
        <span class="chat-logo" aria-hidden="true">💬</span>
        <div class="chat-title"><h2>Sala da turma</h2>
          <button type="button" id="chatPresence" class="chat-presence" data-action="toggleOnline" aria-expanded="${!!ui.chat.showOnline}" aria-controls="onlinePanel">conectando…</button></div>
        <div class="online-stack" id="onlineStack" data-action="toggleOnline" aria-hidden="true"></div>
        <button class="icon-btn chat-info" data-action="chatRules" aria-label="Regras do chat" title="Regras do chat">ⓘ</button>
      </div>
      <div class="online-panel" id="onlinePanel" ${ui.chat.showOnline ? '' : 'hidden'}></div>
      <p class="chat-rules" ${ui.chat.rulesHidden ? 'hidden' : ''}>🤝 Respeito sempre · 🔒 Nunca poste nomes, fotos ou dados de pacientes</p>
      <div class="chat-list" id="chatList" aria-live="polite"></div>
      <p class="chat-typing" id="chatTyping" aria-live="polite"></p>
      <div class="chat-chips" role="group" aria-label="Marcar a matéria da mensagem">${chips}</div>
      <div class="reply-bar" id="replyBar" hidden></div>
      <div class="mention-box" id="mentionBox" role="listbox" aria-label="Marcar alguém" hidden></div>
      <form id="chatForm" class="chat-form">
        <textarea id="chatInput" name="body" rows="1" maxlength="1000" placeholder="Mensagem ou @colega…" aria-label="Escreva uma mensagem para a turma"></textarea>
        <button class="btn primary chat-send" type="submit" aria-label="Enviar mensagem" ${ui.chat.sending ? 'disabled' : ''}>➤</button>
      </form>
    </div>`;
  }

  const chatDay = (iso) => {
    const d = new Date(iso), k = dayKey(d);
    if (k === dayKey()) return 'Hoje';
    const y = new Date(); y.setDate(y.getDate() - 1);
    if (k === dayKey(y)) return 'Ontem';
    return d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  };
  const chatTime = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  /** Desenha só a lista de mensagens (o texto que a pessoa está digitando não se perde). */
  function paintChat(fullRender) {
    const list = $('#chatList');
    const input = $('#chatInput');
    if (fullRender && input) { input.value = ui.chat.draft; autoGrow(input); }
    if (!list) return;
    const ch = ui.chat;
    ch.unread = 0; updateChatBadge();
    if (ch.msgs === null) { if (!ch.loading) loadChat(); list.innerHTML = '<p class="muted chat-empty">Carregando conversa…</p>'; return; }
    if (ch.error && !ch.msgs.length) {
      list.innerHTML = `<p class="form-error chat-empty">${esc(ch.error)}</p><button class="btn ghost sm" data-action="reloadChat">Tentar de novo</button>`;
      return;
    }
    const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
    const me = ui.cloud.user && ui.cloud.user.id;
    const myName = myUsername();
    let html = ch.hasMore && ch.msgs.length >= 50
      ? `<button class="link chat-older" data-action="olderChat">${ch.older ? 'Carregando…' : '↑ Mensagens anteriores'}</button>` : '';
    if (!ch.msgs.length) html += '<div class="chat-empty"><div class="emoji">👋</div><p>Ninguém falou ainda. Que tal começar a conversa?</p></div>';
    let lastDay = '', last = null;
    const seen = ch.seenMax || 0;
    ch.seenMax = ch.msgs.reduce((a, m) => Math.max(a, Number(m.id) || 0), seen);
    for (const m of ch.msgs) {
      const day = chatDay(m.created_at);
      if (day !== lastDay) { html += `<div class="chat-day"><span>${esc(day)}</span></div>`; lastDay = day; last = null; }
      const mine = m.user_id === me;
      const grouped = last && last.user_id === m.user_id && (new Date(m.created_at) - new Date(last.created_at)) < 5 * 60000;
      const forMe = !mine && myName && mentions(m.body).includes(myName);
      const quote = m.reply_to || m.reply_body ? `
          <button type="button" class="msg-quote" data-action="jumpMsg" data-id="${m.reply_to || ''}" aria-label="Ver a mensagem respondida">
            <b>${m.reply_username && m.reply_username === myName ? 'Você' : esc(m.reply_name || ('@' + (m.reply_username || '')))}</b>
            <span>${m.reply_body ? esc(stripTag(m.reply_body)) : 'Mensagem apagada'}</span>
          </button>` : '';
      html += `<div class="msg ${mine ? 'mine' : ''} ${grouped ? 'grouped' : ''} ${forMe ? 'for-me' : ''} ${seen && m.id > seen ? 'pop' : ''}" data-id="${m.id}">
        ${mine || grouped ? '<span class="msg-av"></span>' : `<span class="msg-av">${avatarHTML({ ...m, avatar_url: ch.avatars[m.user_id] })}</span>`}
        <div class="msg-bubble" data-action="replyMsg" data-id="${m.id}" title="Toque para responder">
          ${mine || grouped ? '' : `<span class="msg-who">${esc(m.display_name || m.username)} <small>@${esc(m.username)}</small></span>`}
          ${quote}
          ${msgBodyHTML(m.body, myName)}
          <span class="msg-meta">${chatTime(m.created_at)}
            <button type="button" class="msg-act" data-action="replyMsg" data-id="${m.id}" aria-label="Responder esta mensagem">↩ Responder</button>
            ${mine
              ? `<button type="button" class="msg-act" data-action="deleteMsg" data-id="${m.id}" aria-label="Apagar mensagem">Apagar</button>`
              : `<button type="button" class="msg-act" data-action="reportMsg" data-id="${m.id}" aria-label="Denunciar mensagem">Denunciar</button>`}
          </span>
        </div>
      </div>`;
      last = m;
    }
    const prevH = list.scrollHeight, prevTop = list.scrollTop;
    list.innerHTML = html;
    if (fullRender || nearBottom || ch.stick) { list.scrollTop = list.scrollHeight; ch.stick = false; }
    else if (ch.keepPos) { list.scrollTop = prevTop + (list.scrollHeight - prevH); ch.keepPos = false; }
  }

  /** "[Matéria] texto" vira uma etiqueta colorida + o texto */
  const TAG_RE = /^\[([^\]\n]{1,30})\]\s*/;
  const MENTION_RE = /(^|[^a-z0-9_@])@([a-z0-9_]{3,20})(?![a-z0-9_])/gi;
  const mentions = (body) => [...String(body || '').matchAll(MENTION_RE)].map((x) => x[2].toLowerCase());
  const stripTag = (body) => String(body || '').replace(TAG_RE, '');
  const myUsername = () => (ui.cloud.profile && ui.cloud.profile.username) || '';

  function msgBodyHTML(body, myName) {
    const t = String(body || '').match(TAG_RE);
    const rest = t ? body.slice(t[0].length) : body;
    let h = 0; if (t) for (const ch of t[1]) h = (h * 31 + ch.charCodeAt(0)) % 360;
    // @usuário vira destaque (o seu fica mais forte); o texto já foi escapado antes
    const text = esc(rest).replace(MENTION_RE, (all, pre, u) =>
      `${pre}<span class="mention ${myName && u.toLowerCase() === myName ? 'me' : ''}">@${u}</span>`).replace(/\n/g, '<br>');
    return (t ? `<span class="msg-tag" style="--h:${300 + (h % 80)}">📚 ${esc(t[1])}</span>` : '') +
      `<p class="msg-text">${text}</p>`;
  }

  /** "12 online agora", a lista de quem está online e "Ana está digitando…" */
  function paintPresence() {
    const ch = ui.chat;
    const people = ch.onlineList || [];
    const me = ui.cloud.user && ui.cloud.user.id;
    const p = $('#chatPresence');
    if (p) {
      const n = people.length;
      p.innerHTML = n ? `<span class="dot-live"></span>${n === 1 ? 'só você online agora' : `${n} online agora`} <span class="chev" aria-hidden="true">${ch.showOnline ? '▴' : '▾'}</span>` : 'conectando…';
      p.setAttribute('aria-expanded', String(!!ch.showOnline));
    }
    const stack = $('#onlineStack');
    if (stack) {
      const others = people.filter((x) => x.id !== me);
      stack.innerHTML = others.slice(0, 4).map((x) => avatarHTML(x)).join('') +
        (others.length > 4 ? `<span class="avatar more">+${others.length - 4}</span>` : '');
    }
    const panel = $('#onlinePanel');
    if (panel) {
      panel.hidden = !ch.showOnline;
      const sorted = people.slice().sort((a, b) => (a.id === me) - (b.id === me) || String(a.display_name || a.username).localeCompare(String(b.display_name || b.username), 'pt-BR'));
      panel.innerHTML = `<p class="online-title">🟢 Online agora</p>` + (sorted.length ? `<ul class="online-list">${sorted.map((x) => `
        <li>${avatarHTML(x)}<span class="on-dot"></span>
          <span class="on-name"><b>${esc(x.display_name || x.username || 'Estudante')}${x.id === me ? ' (você)' : ''}</b>${x.username ? `<small>@${esc(x.username)}</small>` : ''}</span>
          ${x.id !== me && x.username ? `<button type="button" class="btn ghost sm" data-action="mentionUser" data-u="${esc(x.username)}">@ Marcar</button>` : ''}
        </li>`).join('')}</ul>` : '<p class="muted">Ninguém por aqui agora.</p>');
    }
    const t = $('#chatTyping');
    if (t) {
      const names = Object.values(ui.chat.typing || {}).map((x) => x.name);
      t.innerHTML = !names.length ? '' :
        `<span class="typing-dots"><i></i><i></i><i></i></span> ${esc(names.length === 1 ? names[0] + ' está digitando…' : names.length === 2 ? names.join(' e ') + ' estão digitando…' : 'Várias pessoas estão digitando…')}`;
    }
  }

  let lastTypingSent = 0;
  function sendTyping() {
    const now = Date.now();
    if (now - lastTypingSent < 2500 || !ui.cloud.profile) return;
    lastTypingSent = now;
    Cloud.typing && Cloud.typing(ui.cloud.profile.display_name || '@' + ui.cloud.profile.username);
  }

  function updateChatBadge() {
    const btn = document.querySelector('.tab-btn[data-tab="chat"]');
    if (!btn) return;
    let b = btn.querySelector('.tab-badge');
    if (!b) { b = document.createElement('span'); b.className = 'tab-badge'; b.setAttribute('aria-label', 'mensagens novas'); btn.appendChild(b); }
    const n = ui.chat.unread;
    b.hidden = !n; b.textContent = n > 9 ? '9+' : String(n);
  }

  const chatVisible = () => ui.tab === 'chat' && !document.hidden;

  async function loadChat() {
    const ch = ui.chat;
    if (ch.loading || !ui.cloud.user) return;
    ch.loading = true; ch.error = '';
    try {
      ch.msgs = await Cloud.messages();
      ch.hasMore = ch.msgs.length >= 50;
      loadAvatars(ch.msgs);
      Cloud.joinRoom({
        onPresence: (list) => { ch.onlineList = list; ch.online = list.length; paintPresence(); },
        onTyping: (who) => {
          if (!who || who.id === (ui.cloud.user && ui.cloud.user.id)) return;
          ch.typing = ch.typing || {};
          clearTimeout((ch.typing[who.id] || {}).timer);
          ch.typing[who.id] = { name: who.name, timer: setTimeout(() => { delete ch.typing[who.id]; paintPresence(); }, 4000) };
          paintPresence();
        },
        onInsert: (m) => {
          if (!ch.msgs || ch.msgs.some((x) => x.id === m.id)) return;
          if (ch.typing && ch.typing[m.user_id]) { clearTimeout(ch.typing[m.user_id].timer); delete ch.typing[m.user_id]; paintPresence(); }
          ch.msgs.push(m);
          loadAvatars([m]);
          const fromOther = m.user_id !== (ui.cloud.user && ui.cloud.user.id);
          const tagged = fromOther && myUsername() && (mentions(m.body).includes(myUsername()) || m.reply_username === myUsername());
          if (chatVisible()) paintChat();
          else if (fromOther) {
            ch.unread++; updateChatBadge();
            if (tagged) toast(`💬 ${m.display_name || '@' + m.username} ${m.reply_username === myUsername() ? 'respondeu você' : 'marcou você'} no chat`);
          }
        },
        onDelete: (id) => {
          if (!ch.msgs) return;
          const before = ch.msgs.length;
          ch.msgs = ch.msgs.filter((x) => x.id !== id);
          if (ch.msgs.length !== before && chatVisible()) paintChat();
        }
      });
    } catch (e) {
      ch.error = e.message; ch.msgs = ch.msgs || [];
    } finally {
      ch.loading = false;
      if (chatVisible()) paintChat(true);
    }
  }

  async function olderChat() {
    const ch = ui.chat;
    if (ch.older || !ch.msgs || !ch.msgs.length) return;
    ch.older = true; paintChat();
    try {
      const prev = await Cloud.messages({ before: ch.msgs[0].id });
      ch.hasMore = prev.length >= 50;
      ch.msgs = prev.concat(ch.msgs);
      ch.keepPos = true;
    } catch (e) { toast(e.message, 'error'); }
    finally { ch.older = false; paintChat(); }
  }

  async function sendChat(form) {
    const ch = ui.chat;
    const input = form.querySelector('textarea');
    const text = input.value.trim();
    if (!text || ch.sending) return;
    ch.sending = true; form.querySelector('button[type="submit"]').disabled = true;
    try {
      const m = await Cloud.sendMessage(ch.tag && !TAG_RE.test(text) ? `[${ch.tag}] ${text}` : text, ch.replyTo && ch.replyTo.id);
      input.value = ''; ch.draft = ''; autoGrow(input);
      setReply(null); hideMentions();
      ch.tag = null; document.querySelectorAll('.chip-tag.on').forEach((b) => b.classList.remove('on'));
      input.placeholder = 'Mensagem ou @colega…';
      if (ch.msgs && !ch.msgs.some((x) => x.id === m.id)) ch.msgs.push(m);
      ch.stick = true; paintChat();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      ch.sending = false;
      const b = $('#chatForm button[type="submit"]'); if (b) b.disabled = false;
      const i = $('#chatInput'); if (i && matchMedia('(hover: hover)').matches) i.focus();
    }
  }

  async function deleteMsg(id) {
    if (!confirm('Apagar esta mensagem para todo mundo?')) return;
    try {
      await Cloud.deleteMessage(id);
      ui.chat.msgs = (ui.chat.msgs || []).filter((x) => String(x.id) !== String(id));
      paintChat();
    } catch (e) { toast(e.message, 'error'); }
  }

  async function reportMsg(id) {
    const reason = prompt('Por que você está denunciando esta mensagem? (opcional)\n\nEx.: ofensa, spam, dados de paciente.');
    if (reason === null) return;
    try { await Cloud.reportMessage(Number(id), reason); toast('Denúncia enviada. Obrigado por cuidar da turma 💗'); }
    catch (e) { toast(e.message, 'error'); }
  }

  /** Busca as fotos de perfil de quem escreveu (uma vez por pessoa) */
  async function loadAvatars(msgs) {
    const ch = ui.chat;
    const ids = [...new Set(msgs.map((m) => m.user_id))].filter((id) => !(id in ch.avatars));
    if (!ids.length || !Cloud.avatarsFor) return;
    ids.forEach((id) => { ch.avatars[id] = ''; });
    try {
      const map = await Cloud.avatarsFor(ids);
      Object.assign(ch.avatars, map);
      if (Object.values(map).some(Boolean) && chatVisible()) paintChat();
    } catch (e) { /* sem foto: fica a inicial */ }
  }

  /* ---- Responder uma mensagem específica ---- */
  function setReply(m) {
    const ch = ui.chat;
    ch.replyTo = m ? { id: m.id, name: m.user_id === (ui.cloud.user && ui.cloud.user.id) ? 'você mesmo(a)' : (m.display_name || '@' + m.username), body: stripTag(m.body).slice(0, 120) } : null;
    paintReplyBar();
  }
  function paintReplyBar() {
    const ch = ui.chat;
    const bar = $('#replyBar');
    if (!bar) return;
    bar.hidden = !ch.replyTo;
    bar.innerHTML = ch.replyTo ? `
      <div class="reply-quote"><b>↩ Respondendo a ${esc(ch.replyTo.name)}</b><span>${esc(ch.replyTo.body)}</span></div>
      <button type="button" class="icon-btn" data-action="cancelReply" aria-label="Cancelar resposta">✕</button>` : '';
  }

  function jumpMsg(id) {
    const el = id && document.querySelector(`.msg[data-id="${CSS.escape(String(id))}"]`);
    if (!el) { toast('Essa mensagem é mais antiga ou foi apagada.'); return; }
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }

  /* ---- Marcar alguém com @ ---- */
  let mentionSeq = 0;
  async function onMentionInput(t) {
    const before = t.value.slice(0, t.selectionStart);
    const mt = before.match(/(?:^|[^a-z0-9_@])@([a-z0-9_]{0,20})$/i);
    if (!mt) { hideMentions(); return; }
    const term = mt[1].toLowerCase();
    const me = ui.cloud.user && ui.cloud.user.id;
    const ch = ui.chat;
    // Primeiro quem está online e quem já falou no chat; depois a busca por @usuário
    const pool = new Map();
    (ch.onlineList || []).forEach((x) => x.username && pool.set(x.username, { ...x, online: true }));
    (ch.msgs || []).slice().reverse().forEach((m) => { if (!pool.has(m.username)) pool.set(m.username, { id: m.user_id, username: m.username, display_name: m.display_name }); });
    let list = [...pool.values()].filter((x) => x.id !== me && (x.username.startsWith(term) || String(x.display_name || '').toLowerCase().startsWith(term)));
    const seq = ++mentionSeq;
    showMentions(list.slice(0, 6), term);
    if (term.length >= 2 && Cloud.search) {
      try {
        const found = await Cloud.search(term);
        if (seq !== mentionSeq) return;
        found.forEach((x) => { if (!list.some((y) => y.username === x.username)) list.push(x); });
        showMentions(list.slice(0, 6), term);
      } catch (e) { /* busca opcional */ }
    }
  }

  function showMentions(list, term) {
    const box = $('#mentionBox');
    if (!box) return;
    ui.chat.mentionList = list; ui.chat.mentionIdx = 0;
    if (!list.length) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = list.map((x, i) => `
      <button type="button" role="option" class="mention-opt ${i === 0 ? 'on' : ''}" data-action="pickMention" data-u="${esc(x.username)}" aria-selected="${i === 0}">
        ${avatarHTML({ ...x, avatar_url: x.avatar_url || ui.chat.avatars[x.id] })}
        <span><b>${esc(x.display_name || x.username)}</b><small>@${esc(x.username)}${x.online ? ' · 🟢 online' : ''}</small></span>
      </button>`).join('');
  }
  function hideMentions() { const b = $('#mentionBox'); if (b) b.hidden = true; if (ui.chat) ui.chat.mentionList = []; }

  function insertMention(username) {
    const t = $('#chatInput');
    if (!t || !username) return;
    const pos = t.selectionStart ?? t.value.length;
    const before = t.value.slice(0, pos), after = t.value.slice(pos);
    const mt = before.match(/(?:^|[^a-z0-9_@])@([a-z0-9_]{0,20})$/i);
    const start = mt ? pos - mt[1].length - 1 : pos;
    const lead = !mt && before && !/\s$/.test(before) ? ' ' : '';
    t.value = t.value.slice(0, start) + lead + '@' + username + ' ' + after.replace(/^\s+/, '');
    const caret = start + lead.length + username.length + 2;
    t.focus(); t.setSelectionRange(caret, caret);
    ui.chat.draft = t.value; autoGrow(t); hideMentions();
  }

  function autoGrow(t) { if (!t) return; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 140) + 'px'; t.style.overflowY = t.scrollHeight > 140 ? 'auto' : 'hidden'; }

  function resetChat() {
    Cloud.leaveRoom && Cloud.configured() && Cloud.leaveRoom();
    Object.values(ui.chat.typing || {}).forEach((t) => clearTimeout(t.timer));
    Object.assign(ui.chat, { msgs: null, loading: false, error: '', sending: false, hasMore: true, older: false, unread: 0, online: 0, typing: {}, seenMax: 0, onlineList: [], replyTo: null });
    updateChatBadge();
  }

  async function doSearch(form) {
    const q = new FormData(form).get('q');
    ui.cloud.searching = true;
    try { ui.cloud.results = await Cloud.search(q); }
    catch (e) { toast(e.message, 'error'); }
    finally { ui.cloud.searching = false; renderAmigos(); const i = $('#searchForm input'); if (i) i.value = q; }
  }

  async function followUser(id) {
    const c = ui.cloud;
    if (!c.user) { c.pendingFollow = id; $('#profileDialog').close(); openAccount('signup'); return; }
    try {
      await Cloud.follow(id);
      toast('Pronto! Agora você acompanha esse perfil. 👥');
      await loadFriends(true);
      if ($('#profileDialog').open) openSharedProfile(currentProfileView);
    } catch (e) { toast(e.message, 'error'); }
  }

  async function unfollowUser(id) {
    try {
      await Cloud.unfollow(id);
      await loadFriends(true);
      if ($('#profileDialog').open) openSharedProfile(currentProfileView);
    } catch (e) { toast(e.message, 'error'); }
  }

  /* ---------------- Perfil compartilhado (?perfil=usuario) ---------------- */
  let currentProfileView = null;

  function openSharedProfileFromUrl() {
    const u = new URLSearchParams(location.search).get('perfil');
    if (!u) return;
    history.replaceState(null, '', location.pathname + location.hash);
    openSharedProfile(u);
  }

  async function openSharedProfile(username) {
    currentProfileView = username;
    const body = $('#profileBody');
    const d = $('#profileDialog');
    body.innerHTML = '<p class="muted">Carregando perfil…</p>';
    if (!d.open) d.showModal();
    try {
      const p = await Cloud.profileByUsername(username);
      if (!p) { body.innerHTML = emptyHTML('🔒', 'Perfil não encontrado', 'Esse @usuário não existe ou deixou o perfil privado.'); return; }
      const days = (await Cloud.daysFor([p.id]))[p.id] || [];
      const s = statsFromDays(days);
      const c = ui.cloud;
      const isMe = c.user && c.user.id === p.id;
      if (c.user && !c.friends) await loadFriends();
      const follows = (c.friends || []).some((f) => f.id === p.id);
      const cells = [];
      for (let i = 27; i >= 0; i--) {
        const dt = new Date(); dt.setDate(dt.getDate() - i);
        const has = s.set.has(dayKey(dt));
        cells.push(`<span class="mini-day ${has ? 'has' : ''}" title="${dt.toLocaleDateString('pt-BR')}">${has ? '❤️' : dt.getDate()}</span>`);
      }
      body.innerHTML = `
        <div class="acc-head">
          ${avatarHTML(p, 'lg')}
          <div><strong>${esc(p.display_name || p.username)}</strong><span class="muted">@${esc(p.username)} estuda com o Pulso</span></div>
        </div>
        <div class="acc-stats">
          <div><b>${s.total}</b><span>❤️ corações</span></div>
          <div><b>${s.streak}</b><span>🔥 seguidos</span></div>
          <div><b>${s.best}</b><span>🏆 recorde</span></div>
        </div>
        <p class="eyebrow" style="margin-top:16px">Últimos 28 dias</p>
        <div class="mini-cal">${cells.join('')}</div>
        <div style="margin-top:16px">
          ${isMe ? '<button class="btn ghost block" data-action="shareHearts">📣 Compartilhar meu perfil</button>'
            : follows ? `<button class="btn ghost block" data-action="unfollow" data-id="${p.id}">Seguindo ✓ (toque para deixar de seguir)</button>`
            : `<button class="btn primary block" data-action="follow" data-id="${p.id}">${c.user ? `Seguir @${esc(p.username)}` : 'Criar conta para acompanhar'}</button>`}
        </div>`;
    } catch (e) {
      body.innerHTML = `<p class="form-error">${esc(e.message)}</p>`;
    }
  }

  /* =========================================================
     Ações (delegação de eventos)
     ========================================================= */
  const actions = {
    tab: (el) => switchTab(el.dataset.tab),
    openSettings,
    saveSettings,
    exportData,
    clearData,
    toggleKey: (el) => { const i = $('#apiKey'); i.type = i.type === 'password' ? 'text' : 'password'; el.textContent = i.type === 'password' ? 'Mostrar' : 'Ocultar'; },
    generate,
    loadDemo: () => createDemoSubject(false),
    removeFile: (el) => { ui.files.splice(Number(el.dataset.i), 1); renderFileList(); },
    newMaterial: () => {
      const s = currentSubject();
      if (s && s.library) { // volta para a disciplina do tema (ou para o mapa, se ela só tem um tema)
        const d = findDisc(s.id.slice(4).split('/')[0]);
        ui.libDisc = d && d.temas.length > 1 ? d.id : null;
      }
      ui.teoriaMode = 'upload'; switchTab('teoria'); updateReadBar(); window.scrollTo(0, 0);
    },
    openDisc: (el) => {
      const d = findDisc(el.dataset.id);
      // disciplina com um único resumo: abre direto, sem passar pela lista de temas
      if (d && d.temas.length === 1 && d.temas[0].pronto) { ui.libDisc = null; openTema(d.id, d.temas[0].id); return; }
      ui.libDisc = el.dataset.id; renderTeoria(); window.scrollTo(0, 0);
    },
    libHome: () => { ui.libDisc = null; renderTeoria(); window.scrollTo(0, 0); },
    setTermo: (el) => { state.termo = el.dataset.id; ui.libDisc = null; save(); render(); },
    openTema: (el) => openTema(el.dataset.d, el.dataset.t),
    finishStudy,
    takeTest: () => {
      const s = currentSubject();
      if (s) { s.openedDay = s.openedDay || dayKey(); save(); }
      switchTab('teste');
      ensureQuiz();
    },
    openSubject: (el) => {
      state.currentSubjectId = el.dataset.id; save();
      ui.teoriaMode = 'reading'; ui.quizError = null;
      renderTeoria(); window.scrollTo(0, 0);
    },
    deleteSubject: (el) => {
      const s = state.subjects.find((x) => x.id === el.dataset.id);
      if (!s || !confirm(`Excluir o resumo "${s.title}"? Os corações já conquistados continuam no calendário.`)) return;
      state.subjects = state.subjects.filter((x) => x.id !== s.id);
      if (state.currentSubjectId === s.id) { state.currentSubjectId = null; state.quizProgress = null; }
      save(); renderTeoria();
    },
    finishReading,
    toc: (el) => { document.getElementById(el.dataset.target)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    answer: (el) => answer(Number(el.dataset.i)),
    nextQuestion,
    retryQuiz: () => { ui.quizError = null; ensureQuiz(); },
    retake: () => { const s = currentSubject(); if (s && s.quiz) { startQuiz(s, true); renderTeste(); window.scrollTo(0, 0); } },
    newQuiz: () => { ui.quizError = null; ensureQuiz(true); },
    reviewSummary: () => { ui.teoriaMode = 'reading'; switchTab('teoria'); },
    concludeSession: finishStudy,
    closeCelebrate: () => $('#celebrateDialog').close(),
    celebrateToCalendar: () => { $('#celebrateDialog').close(); ui.cal = clampMonth(new Date()); switchTab('calendario'); },
    calPrev: () => { ui.cal = clampMonth(new Date(ui.cal.getFullYear(), ui.cal.getMonth() - 1, 1)); renderCalendar(); },
    calNext: () => { ui.cal = clampMonth(new Date(ui.cal.getFullYear(), ui.cal.getMonth() + 1, 1)); renderCalendar(); },
    dayInfo: (el) => dayInfo(el.dataset.key),
    calToday: () => { ui.cal = clampMonth(new Date()); renderCalendar(); },
    addEvent: (el) => openEventForm(null, el.dataset.date),
    editEvent: (el) => openEventForm(el.dataset.id),
    deleteEvent,
    relampago: (el) => startRelampago(el.dataset.materia),
    showPlan: () => {
      ui.teoriaMode = 'upload';
      switchTab('teoria');
      setTimeout(() => $('#intensivePlan')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    },
    // Contas e amigos
    openAccount: (el) => openAccount(el.dataset.mode),
    closeDialog: (el) => $('#' + el.dataset.id).close(),
    authMode: (el) => { ui.cloud.authMode = el.dataset.mode; ui.cloud.notice = ''; renderAccount(); },
    forgotPassword,
    signOut: async () => {
      if (!confirm('Sair da conta neste aparelho? Seus corações continuam salvos na nuvem.')) return;
      await Cloud.signOut();
      $('#accountDialog').close();
      toast('Você saiu da conta.');
    },
    retryCloud: () => { ui.cloud.error = ''; initCloud().then(refreshCloudUI); },
    shareHearts,
    copyProfileLink: async () => {
      const p = ui.cloud.profile;
      if (p && await copyText(profileLink(p.username))) toast('Link do seu perfil copiado! 🔗');
    },
    tabFromDialog: (el) => { el.closest('dialog').close(); switchTab(el.dataset.tab); },
    sortRanking: (el) => { ui.cloud.sort = el.dataset.sort; renderAmigos(); },
    chatTag: (el) => {
      const ch = ui.chat, tag = el.dataset.tag;
      ch.tag = ch.tag === tag ? null : tag;
      document.querySelectorAll('.chip-tag').forEach((b) => b.classList.toggle('on', b.dataset.tag === ch.tag));
      const i = $('#chatInput');
      if (i) { i.placeholder = ch.tag ? `Pergunta ou dica sobre ${ch.tag}…` : 'Mensagem ou @colega…'; i.focus(); }
    },
    pickAvatar: () => {
      let f = $('#avatarFile');
      if (!f) {
        f = document.createElement('input');
        f.type = 'file'; f.id = 'avatarFile'; f.accept = 'image/*'; f.hidden = true;
        f.addEventListener('change', () => { const file = f.files && f.files[0]; f.value = ''; if (file) changeAvatar(file); });
        document.body.appendChild(f);
      }
      f.click();
    },
    removeAvatar: async () => {
      if (!confirm('Remover sua foto de perfil?')) return;
      const c = ui.cloud;
      c.avatarBusy = true; renderAmigos();
      try { c.profile = await Cloud.removeAvatar(); afterAvatarChange(); toast('Foto removida.'); }
      catch (e) { toast(e.message, 'error'); }
      finally { c.avatarBusy = false; renderAmigos(); }
    },
    replyMsg: (el, e) => {
      // Tocar na mensagem responde; selecionar texto ou tocar num link não
      if (e && e.target && e.target.closest('a')) return;
      if (String(window.getSelection && window.getSelection()) !== '') return;
      const m = (ui.chat.msgs || []).find((x) => String(x.id) === String(el.dataset.id));
      if (!m) return;
      setReply(m);
      const i = $('#chatInput'); if (i) i.focus();
    },
    cancelReply: () => setReply(null),
    jumpMsg: (el) => jumpMsg(el.dataset.id),
    toggleOnline: () => { ui.chat.showOnline = !ui.chat.showOnline; paintPresence(); },
    mentionUser: (el) => { ui.chat.showOnline = false; paintPresence(); insertMention(el.dataset.u); },
    pickMention: (el) => insertMention(el.dataset.u),
    chatRules: () => {
      ui.chat.rulesHidden = !ui.chat.rulesHidden;
      const r = $('.chat-rules'); if (r) r.hidden = ui.chat.rulesHidden;
    },
    reloadChat: () => { ui.chat.msgs = null; ui.chat.error = ''; paintChat(); },
    olderChat,
    deleteMsg: (el) => deleteMsg(el.dataset.id),
    reportMsg: (el) => reportMsg(el.dataset.id),
    reloadFriends: () => loadFriends(true),
    follow: (el) => followUser(el.dataset.id),
    unfollow: (el) => unfollowUser(el.dataset.id)
  };

  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (f.id === 'authForm') { e.preventDefault(); submitAuth(f); }
    else if (f.id === 'pwForm') { e.preventDefault(); submitNewPassword(f); }
    else if (f.id === 'searchForm') { e.preventDefault(); doSearch(f); }
    else if (f.id === 'chatForm') { e.preventDefault(); sendChat(f); }
    else if (f.id === 'eventForm') { e.preventDefault(); saveEvent(); }
  });

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const fn = actions[el.dataset.action];
    if (fn) { e.preventDefault(); fn(el, e); }
  });

  document.addEventListener('input', (e) => {
    if (e.target.name === 'theme' && e.target.closest('#settingsForm')) { setTheme(e.target.value); return; }
    if (e.target.id === 'chatInput') { ui.chat.draft = e.target.value; autoGrow(e.target); if (e.target.value.trim()) sendTyping(); onMentionInput(e.target); }
    else if (e.target.id === 'notes') { ui.notes = e.target.value; updateGenBtn(); }
    else if (e.target.id === 'titleInput') ui.title = e.target.value;
    else if (e.target.id === 'materiaInput') ui.materia = e.target.value;
  });

  document.addEventListener('change', (e) => {
    if (e.target.id === 'fileInput') { addFiles(e.target.files); e.target.value = ''; }
    else if (e.target.name === 'provider') syncKeyFields();
    else if (e.target.name === 'evType') $('#evTitle').placeholder = EV_PLACEHOLDERS[e.target.value] || '';
    else if (e.target.id === 'publicToggle') {
      const on = e.target.checked;
      Cloud.updateProfile({ is_public: on })
        .then((p) => { ui.cloud.profile = p; renderAccount(); toast(on ? 'Perfil público: seus amigos veem seus corações.' : 'Perfil privado: ninguém vê seus corações.'); })
        .catch((err) => { e.target.checked = !on; toast(err.message, 'error'); });
    }
  });

  // Arrastar e soltar
  window.addEventListener('dragover', (e) => {
    e.preventDefault();
    const dz = $('#dropzone');
    if (dz) dz.classList.toggle('drag', !!e.target.closest?.('#dropzone'));
  });
  window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('#dropzone')?.classList.remove('drag'); });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    const dz = $('#dropzone');
    if (dz) dz.classList.remove('drag');
    if (dz && e.dataTransfer?.files?.length) {
      if (ui.tab !== 'teoria' || ui.teoriaMode !== 'reading') addFiles(e.dataTransfer.files);
    }
  });

  // Fechar diálogos clicando fora
  document.querySelectorAll('dialog').forEach((d) => {
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  });

  // Atalhos de teclado no teste (A–D / 1–4, Enter)
  // Grupo: no computador, Enter envia e Shift+Enter quebra a linha
  document.addEventListener('keydown', (e) => {
    if (e.target.id !== 'chatInput' || e.isComposing) return;
    const box = $('#mentionBox'), ch = ui.chat;
    if (box && !box.hidden && ch.mentionList.length) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        ch.mentionIdx = (ch.mentionIdx + (e.key === 'ArrowDown' ? 1 : -1) + ch.mentionList.length) % ch.mentionList.length;
        box.querySelectorAll('.mention-opt').forEach((b, i) => { b.classList.toggle('on', i === ch.mentionIdx); b.setAttribute('aria-selected', String(i === ch.mentionIdx)); });
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); insertMention(ch.mentionList[ch.mentionIdx].username); return; }
      if (e.key === 'Escape') { e.preventDefault(); hideMentions(); return; }
    }
    if (e.key === 'Escape' && ch.replyTo) { e.preventDefault(); setReply(null); return; }
    if (e.key !== 'Enter' || e.shiftKey) return;
    if (!matchMedia('(hover: hover)').matches) return;
    e.preventDefault();
    const f = $('#chatForm'); if (f) f.requestSubmit();
  });

  document.addEventListener('keydown', (e) => {
    if (ui.tab !== 'teste' || document.body.classList.contains('locked') || document.querySelector('dialog[open]') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    const p = progressFor(currentSubject());
    if (!p || p.finished) return;
    const k = e.key.toUpperCase();
    const idx = LETTERS.indexOf(k) >= 0 ? LETTERS.indexOf(k) : ['1', '2', '3', '4', '5'].indexOf(k);
    if (idx >= 0 && idx < p.questions[p.index].alternativas.length && p.answers[p.index] === undefined) { answer(idx); e.preventDefault(); }
    else if (e.key === 'Enter' && p.answers[p.index] !== undefined) { nextQuestion(); e.preventDefault(); }
  });

  window.addEventListener('scroll', updateReadBar, { passive: true });
  window.addEventListener('resize', updateReadBar);

  // Virada de dia com o app aberto: atualiza contadores
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

  /* ---------------- Início ---------------- */
  switchTab(['teoria', 'teste', 'calendario', 'chat', 'amigos'].includes(ui.tab) ? ui.tab : 'teoria');
  initCloud();
})();
