/* =========================================================
   Pulso — lógica da aplicação (estado, abas, core loop)
   ========================================================= */
(function () {
  'use strict';

  /* ---------------- Utilitários ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const KEY = 'pulso.v1';
  const LETTERS = ['A', 'B', 'C', 'D'];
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
    settings: { provider: 'demo', apiKey: '', model: '' },
    subjects: [],          // { id, title, summary, demo, demoNotice, sources, createdAt, readAt, quiz, attempts[] }
    currentSubjectId: null,
    quizProgress: null,    // { subjectId, questions[], index, answers[], finished, finishedAt, score, message, concluded }
    hearts: {},            // { 'AAAA-MM-DD': { sessions: [{ subjectId, title, score, total, at }] } }
    ownerId: null          // conta dona dos corações deste aparelho (null = nunca entrou)
  });

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      const s = Object.assign(defaults(), JSON.parse(raw));
      s.settings = Object.assign(defaults().settings, s.settings);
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
    files: [], notes: '', title: '',
    quizLoading: false, quizError: null,
    cal: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    cloud: {
      status: 'off',        // off | loading | ready | error
      error: '', user: null, profile: null,
      friends: null, followers: 0, friendsLoading: false, friendsError: '',
      sort: 'month', results: null, searching: false,
      authMode: 'login', recovery: false, notice: '', pendingFollow: null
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
      read: !!(s && s.readAt && dayKey(new Date(s.readAt)) === today),
      tested: !!(p && p.finished && dayKey(new Date(p.finishedAt)) === today),
      heart: !!state.hearts[today]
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
    $('#demoBadge').hidden = state.settings.provider !== 'demo';
    const acc = $('#accountBtn');
    const prof = ui.cloud.profile;
    acc.innerHTML = prof
      ? avatarHTML(prof)
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
    acc.setAttribute('aria-label', prof ? `Minha conta (@${prof.username})` : 'Entrar ou criar conta');
    if (bump) { const p = $('#heartPill'); p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
    renderNavExtra();
  }

  // Painel extra da barra lateral (só aparece em telas largas)
  function renderNavExtra() {
    const st = todayStatus();
    const subj = currentSubject();
    const step = (ok, label) => `<li class="${ok ? 'done' : ''}"><span class="dot">${ok ? '✓' : ''}</span>${label}</li>`;
    $('#navExtra').innerHTML = `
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
    renderHeader();
    if (ui.tab === 'teoria') renderTeoria();
    else if (ui.tab === 'teste') renderTeste();
    else if (ui.tab === 'amigos') renderAmigos();
    else renderCalendar();
    updateReadBar();
  }

  /* =========================================================
     ABA 1 — TEORIA
     ========================================================= */
  const FILE_ICONS = { pdf: '📄', pptx: '📊', audio: '🎧', ppt: '📊', other: '📎' };

  function renderTeoria() {
    const el = $('#tab-teoria');
    const subj = currentSubject();
    if (ui.teoriaMode === null) {
      const p = progressFor(subj);
      ui.teoriaMode = subj && !(p && p.concluded) ? 'reading' : 'upload';
    }
    if (ui.teoriaMode === 'writing' && ui.live) { el.innerHTML = writingHTML(ui.live.text); return; }
    if (ui.teoriaMode === 'reading' && subj) { el.innerHTML = readingHTML(subj); return; }
    ui.teoriaMode = 'upload';
    el.innerHTML = uploadHTML();
    renderFileList();
  }

  function uploadHTML() {
    const st = todayStatus();
    const today = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    const demo = state.settings.provider === 'demo';
    const history = state.subjects.map((s) => {
      const best = s.attempts && s.attempts.length ? Math.max(...s.attempts.map((a) => a.score)) : null;
      return `<li class="history-item">
        <button class="open" data-action="openSubject" data-id="${s.id}">
          <span class="h-title">${esc(s.title)}</span>
          <span class="h-sub">${fmtDate(s.createdAt)} · ${best === null ? 'sem teste ainda' : `melhor nota ${best}/${QUIZ_SIZE}`}${s.demo ? ' · demo' : ''}</span>
        </button>
        <button class="icon-btn del" data-action="deleteSubject" data-id="${s.id}" aria-label="Excluir resumo ${esc(s.title)}">🗑️</button>
      </li>`;
    }).join('');

    return `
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
          <span>Nome da matéria <small>(opcional — a IA deduz)</small></span>
          <input type="text" id="titleInput" value="${esc(ui.title)}" placeholder="Ex.: Sistema Nervoso Autônomo" />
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
    const p = progressFor(subj);
    const already = !!subj.readAt;
    const notice = subj.demoNotice
      ? `<div class="notice">🧪 <strong>Modo Demonstração:</strong> seu material não foi analisado — este é o resumo de exemplo. Conecte uma IA em ⚙️ para resumos dos seus próprios arquivos.</div>` : '';
    const cta = p && p.concluded
      ? `<div class="row"><button class="btn ghost" data-action="tab" data-tab="teste">Ver resultado do teste</button><button class="btn primary" data-action="newMaterial">Estudar outro material</button></div>`
      : `<button class="btn primary block" data-action="finishReading">${already ? 'Ir para o Teste →' : 'Concluir Leitura e Ir para o Teste →'}</button>`;
    const toc = (subj.summary.match(/^##\s+.+$/gm) || []).map((h, i) =>
      `<li><a href="#sec-${i + 1}" data-action="toc" data-target="sec-${i + 1}">${esc(h.replace(/^##\s+/, '').replace(/[*_`]/g, ''))}</a></li>`).join('');
    return `
    <div class="reading-grid">
      <div class="reading-main">
        <div class="reading-top">
          <button class="link" data-action="newMaterial">← Novo material</button>
          <span class="tag">${subj.demo ? 'Demonstração' : 'Resumo da IA'} · ${fmtDate(subj.createdAt)}</span>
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

  function createSubject({ title, summary, demo = false, demoNotice = false, sources = [] }) {
    const subj = { id: uid(), title, summary, demo, demoNotice, sources, createdAt: new Date().toISOString(), readAt: null, quiz: null, attempts: [] };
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
      createSubject({ title, summary: md, sources: ui.files.map((f) => f.name) });
      ui.files = []; ui.notes = ''; ui.title = '';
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
  function startQuiz(subj) {
    const questions = shuffle(subj.quiz).slice(0, QUIZ_SIZE).map((q) => {
      const order = shuffle([0, 1, 2, 3]);
      return { enunciado: q.enunciado, alternativas: order.map((i) => q.alternativas[i]), correta: order.indexOf(q.correta), explicacao: q.explicacao };
    });
    state.quizProgress = { subjectId: subj.id, questions, index: 0, answers: [], finished: false, finishedAt: null, score: 0, message: '', concluded: false };
    save();
  }

  async function ensureQuiz(forceNew) {
    const subj = currentSubject();
    if (!subj || ui.quizLoading) return;
    if (forceNew && !subj.demo) subj.quiz = null;

    if (!subj.quiz) {
      if (subj.demo) {
        subj.quiz = window.DEMO_SUBJECT.quiz;
      } else {
        ui.quizLoading = true; ui.quizError = null;
        if (ui.tab === 'teste') renderTeste();
        try {
          subj.quiz = await AI.generateQuiz(subj, state.settings);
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
    if (!subj.readAt) {
      el.innerHTML = emptyHTML('📖', 'Primeiro, a leitura', `Termine de ler <strong>${esc(subj.title)}</strong> e toque em “Concluir Leitura” para liberar o teste.`, `<button class="btn primary" data-action="tab" data-tab="teoria">Voltar para o resumo</button>`);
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
        <p class="qs-keys"><kbd>A</kbd>–<kbd>D</kbd> respondem · <kbd>Enter</kbd> avança</p>
        <button class="btn ghost sm block" data-action="reviewSummary">📖 Consultar o resumo</button>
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

    const concludeBtn = p.concluded
      ? `<button class="btn ghost block" disabled>❤️ Sessão de hoje concluída</button>
         <button class="btn primary block" data-action="tab" data-tab="calendario">Ver meu calendário</button>`
      : `<button class="btn heart block" data-action="concludeSession">❤️ Concluir Sessão de Estudos do Dia</button>`;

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
        <p class="result-msg">${esc(p.message)}</p>
        <div class="stack-btns">
          ${concludeBtn}
          <div class="row">
            <button class="btn ghost sm" data-action="retake">↻ Refazer teste</button>
            ${subj.demo ? '' : '<button class="btn ghost sm" data-action="newQuiz">✨ Novas questões</button>'}
            <button class="btn ghost sm" data-action="reviewSummary">📖 Rever resumo</button>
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

  /* ---------------- Core loop: concluir sessão ---------------- */
  function concludeSession() {
    const subj = currentSubject();
    const p = progressFor(subj);
    if (!p || !p.finished || p.concluded) return;
    const k = dayKey();
    const isNew = !state.hearts[k];
    if (isNew) state.hearts[k] = { sessions: [] };
    state.hearts[k].sessions.push({ subjectId: subj.id, title: subj.title, score: p.score, total: p.questions.length, at: new Date().toISOString() });
    p.concluded = true;
    ui.teoriaMode = 'upload';
    save();
    if (ui.cloud.user) {
      Cloud.pushDays([k]).catch(() => toast('Coração salvo aqui; ele vai para a nuvem quando a conexão voltar.'));
      if (ui.cloud.friends) ui.cloud.friends = null; // recarrega o ranking na próxima visita
    }
    renderHeader(isNew);
    renderTeste();
    celebrate(isNew);
  }

  function celebrate(isNew) {
    const streak = streakNow();
    $('#plusOne').textContent = isNew ? '+1 coração' : 'Coração de hoje já garantido';
    $('#plusOne').classList.toggle('already', !isNew);
    $('#celebrateTitle').textContent = isNew ? 'Sessão do dia concluída!' : 'Sessão extra concluída!';
    $('#celebrateMsg').textContent = isNew
      ? pick(CELEBRATION_MSGS)
      : 'Você já tinha conquistado o coração de hoje — essa sessão extra é puro bônus para o seu cérebro. ' + pick(CELEBRATION_MSGS);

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
    const y = ui.cal.getFullYear(), m = ui.cal.getMonth();
    const now = new Date();
    const isCurrent = y === now.getFullYear() && m === now.getMonth();
    const today = dayKey();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const firstDow = new Date(y, m, 1).getDay();
    const mCount = monthCount(ui.cal);
    const elapsed = isCurrent ? now.getDate() : (ui.cal < now ? daysInMonth : 0);
    const fill = elapsed ? Math.round((mCount / elapsed) * 100) : 0;

    let cells = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => `<div class="cal-dow" aria-hidden="true">${d}</div>`).join('');
    for (let i = 0; i < firstDow; i++) cells += '<div class="cal-cell empty"></div>';
    for (let d = 1; d <= daysInMonth; d++) {
      const k = `${y}-${pad(m + 1)}-${pad(d)}`;
      const has = !!state.hearts[k];
      const cls = [has && 'has', k === today && 'today', k > today && 'future'].filter(Boolean).join(' ');
      cells += `<button class="cal-cell ${cls}" data-action="dayInfo" data-key="${k}" aria-label="${d} de ${ui.cal.toLocaleDateString('pt-BR', { month: 'long' })}${has ? ', estudou' : ''}">
        <span class="n">${d}</span>${has ? '<span class="h" aria-hidden="true">❤️</span>' : ''}</button>`;
    }

    const prefix = `${y}-${pad(m + 1)}`;
    const sessions = Object.keys(state.hearts).filter((k) => k.startsWith(prefix)).sort().reverse()
      .flatMap((k) => state.hearts[k].sessions.slice().reverse().map((s) => ({ k, ...s })));
    const sessionsHTML = sessions.length
      ? `<ul class="sessions">${sessions.map((s) => `<li class="session-item">
          <span class="s-date">${keyToDate(s.k).getDate()}<small>${keyToDate(s.k).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</small></span>
          <span><span class="s-title">${esc(s.title)}</span><br><span class="s-sub">Teste: ${s.score}/${s.total} · ${Math.round((s.score / s.total) * 100)}%</span></span>
        </li>`).join('')}</ul>`
      : `<p class="muted">Nenhuma sessão neste mês ainda. O primeiro coração está a uma leitura de distância. ❤️</p>`;

    el.innerHTML = `
      <section class="hero">
        <p class="eyebrow">Ofensiva de corações</p>
        <h1>Sua constância, dia a dia</h1>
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
            <button class="icon-btn" data-action="calPrev" aria-label="Mês anterior">‹</button>
            <button class="icon-btn" data-action="calNext" aria-label="Próximo mês" ${isCurrent ? 'disabled' : ''}>›</button>
          </div>
        </div>
        <div class="cal-grid">${cells}</div>
        ${elapsed ? `<div class="month-bar">
          <div class="mb-top"><span>${mCount} de ${elapsed} dias ${isCurrent ? 'até hoje' : 'do mês'}</span><span>${fill}%</span></div>
          <div class="progress"><span style="width:${fill}%"></span></div>
        </div>` : ''}
      </div>

      <div class="area-sessions">
        <div class="section-title"><h2>Sessões do mês</h2></div>
        ${sessionsHTML}
      </div>
    </div>`;
  }

  function dayInfo(k) {
    const entry = state.hearts[k];
    const today = dayKey();
    if (!entry) {
      if (k === today) toast('Hoje ainda está esperando o seu coração ❤️ — leitura + teste e ele é seu.');
      else if (k < today) toast('Sem sessão nesse dia. Tudo bem: o que importa é voltar.');
      return;
    }
    $('#dayTitle').textContent = keyToDate(k).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    $('#dayBody').innerHTML = `<ul class="sessions">${entry.sessions.map((s) => `<li class="session-item">
      <span class="s-date">❤️</span>
      <span><span class="s-title">${esc(s.title)}</span><br><span class="s-sub">Teste: ${s.score}/${s.total} · concluído às ${new Date(s.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span></span>
    </li>`).join('')}</ul>`;
    $('#dayDialog').showModal();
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
    syncKeyFields();
    $('#settingsDialog').showModal();
  }

  function saveSettings() {
    const form = $('#settingsForm');
    const prov = form.querySelector('input[name="provider"]:checked')?.value || 'demo';
    const key = $('#apiKey').value.trim();
    if (prov !== 'demo' && !key) { toast('Cole a chave de API para usar esse provedor.', 'error'); return; }
    // O modelo é sempre automático (model vazio = padrão + troca automática)
    state.settings = { provider: prov, apiKey: prov === 'demo' ? state.settings.apiKey : key, model: '' };
    save();
    $('#settingsDialog').close();
    toast(prov === 'demo' ? 'Modo Demonstração ativado.' : `Pronto! Usando ${prov === 'gemini' ? 'Google Gemini' : 'OpenAI'}.`);
    render();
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
    return `<span class="avatar ${size || ''}" style="--h:${h}" aria-hidden="true">${esc(name.charAt(0).toUpperCase())}</span>`;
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
  }

  async function onAuth(event, user) {
    const c = ui.cloud;
    if (event === 'PASSWORD_RECOVERY') { c.recovery = true; openAccount(); }
    if (!user) {
      Object.assign(c, { user: null, profile: null, friends: null, followers: 0, results: null, status: 'ready' });
      handledUser = null;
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
          ${c.profile ? avatarHTML(c.profile, 'lg') : '<span class="avatar lg" style="--h:350">❤</span>'}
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
    newMaterial: () => { ui.teoriaMode = 'upload'; renderTeoria(); updateReadBar(); window.scrollTo(0, 0); },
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
    retake: () => { const s = currentSubject(); if (s && s.quiz) { startQuiz(s); renderTeste(); window.scrollTo(0, 0); } },
    newQuiz: () => { ui.quizError = null; ensureQuiz(true); },
    reviewSummary: () => { ui.teoriaMode = 'reading'; switchTab('teoria'); },
    concludeSession,
    closeCelebrate: () => $('#celebrateDialog').close(),
    celebrateToCalendar: () => { $('#celebrateDialog').close(); ui.cal = new Date(new Date().getFullYear(), new Date().getMonth(), 1); switchTab('calendario'); },
    calPrev: () => { ui.cal = new Date(ui.cal.getFullYear(), ui.cal.getMonth() - 1, 1); renderCalendar(); },
    calNext: () => { ui.cal = new Date(ui.cal.getFullYear(), ui.cal.getMonth() + 1, 1); renderCalendar(); },
    dayInfo: (el) => dayInfo(el.dataset.key),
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
    reloadFriends: () => loadFriends(true),
    follow: (el) => followUser(el.dataset.id),
    unfollow: (el) => unfollowUser(el.dataset.id)
  };

  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (f.id === 'authForm') { e.preventDefault(); submitAuth(f); }
    else if (f.id === 'pwForm') { e.preventDefault(); submitNewPassword(f); }
    else if (f.id === 'searchForm') { e.preventDefault(); doSearch(f); }
  });

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const fn = actions[el.dataset.action];
    if (fn) { e.preventDefault(); fn(el, e); }
  });

  document.addEventListener('input', (e) => {
    if (e.target.id === 'notes') { ui.notes = e.target.value; updateGenBtn(); }
    else if (e.target.id === 'titleInput') ui.title = e.target.value;
  });

  document.addEventListener('change', (e) => {
    if (e.target.id === 'fileInput') { addFiles(e.target.files); e.target.value = ''; }
    else if (e.target.name === 'provider') syncKeyFields();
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
  document.addEventListener('keydown', (e) => {
    if (ui.tab !== 'teste' || document.body.classList.contains('locked') || document.querySelector('dialog[open]') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    const p = progressFor(currentSubject());
    if (!p || p.finished) return;
    const k = e.key.toUpperCase();
    const idx = LETTERS.indexOf(k) >= 0 ? LETTERS.indexOf(k) : ['1', '2', '3', '4'].indexOf(k);
    if (idx >= 0 && p.answers[p.index] === undefined) { answer(idx); e.preventDefault(); }
    else if (e.key === 'Enter' && p.answers[p.index] !== undefined) { nextQuestion(); e.preventDefault(); }
  });

  window.addEventListener('scroll', updateReadBar, { passive: true });
  window.addEventListener('resize', updateReadBar);

  // Virada de dia com o app aberto: atualiza contadores
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

  /* ---------------- Início ---------------- */
  switchTab(['teoria', 'teste', 'calendario', 'amigos'].includes(ui.tab) ? ui.tab : 'teoria');
  initCloud();
})();
