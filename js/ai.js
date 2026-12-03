/* =========================================================
   Camada de IA: extração de material + chamadas Gemini/OpenAI
   ========================================================= */
window.AI = (function () {
  'use strict';

  // Se um padrão sair do ar, o app descobre outro sozinho (ver "Escolha automática de modelo")
  const QUIZ_BANK = 20;  // um pedido gera 20 questões: dá dois testes de 10 sem gastar outro pedido
  const DEFAULT_MODELS = { gemini: 'gemini-flash-latest', openai: 'gpt-4.1-mini' };
  const QUIZ_MODELS = { gemini: 'gemini-flash-lite-latest', openai: 'gpt-4.1-mini' };
  const LIBS = {
    pdfjs: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
    pdfWorker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
    jszip: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'
  };
  const GEMINI = 'https://generativelanguage.googleapis.com';
  const OPENAI = 'https://api.openai.com/v1';
  const MAX_CHARS = 120000;               // limite de texto enviado à IA
  const INLINE_LIMIT = 15 * 1024 * 1024;  // acima disso, Gemini recebe via Files API
  const WHISPER_LIMIT = 25 * 1024 * 1024;

  /* ---------------- Prompts ---------------- */

  const SUMMARY_SYSTEM = `Você é um professor de medicina carismático, do tipo que todo aluno quer ter: explica com clareza, usa analogias do dia a dia e torna o conteúdo leve sem perder o rigor técnico.

Sua tarefa: transformar o material de aula enviado (slides, transcrição de áudio e/ou anotações) em um RESUMO DE ESTUDO em português do Brasil, formatado em Markdown.

ESTILO
- Humanizado, didático e descontraído; fale com o estudante ("pensa assim…", "repara que…").
- Use analogias concretas do cotidiano para cada conceito difícil.
- **Negrito** nos conceitos-chave, termos técnicos e números importantes.
- Bullet points curtos; parágrafos de no máximo 3 frases.
- Nada de linguagem engessada de livro-texto.

ESTRUTURA OBRIGATÓRIA (nesta ordem)
1. "# <Título da matéria>" na primeira linha.
2. Uma citação (linha começando com ">") com "🎯 **Em uma frase:** …" resumindo a ideia central.
3. Seções "## 1. …", "## 2. …" cobrindo os tópicos do material, cada uma com analogia + bullets. Use "###" para subtópicos.
4. "## 🧠 Dicas de memorização" com mnemônicos criativos.
5. "## ⚠️ Pegadinhas de prova" com as confusões mais cobradas.
6. "## ✅ Checklist do que você precisa saber" em itens "- [ ] …".

REGRAS
- Seja fiel ao material. Se algo essencial estiver faltando ou confuso, complete com conhecimento médico consolidado e marque com "(complemento)".
- Nunca invente dados, doses ou valores de referência duvidosos.
- Ignore ruídos de transcrição (piadas, avisos de sala, chamadas).
- Tamanho: entre 1500 e 2500 palavras. Cubra TODOS os tópicos do material com profundidade: mecanismos (o porquê de cada coisa), valores de referência, classificações e correlação clínica ("na prática, isso aparece quando…"). Sem introdução nem conclusão genéricas: o espaço é para conteúdo.
- Responda SOMENTE com o Markdown do resumo.`;

  const QUIZ_SYSTEM = `Você é um elaborador de provas de medicina e residência médica.

Com base EXCLUSIVAMENTE no resumo fornecido, crie um banco de exatamente ${QUIZ_BANK} questões de múltipla escolha.

REGRAS
- Cada questão tem exatamente 4 alternativas e apenas uma correta.
- Estilo de prova de medicina/residência (use mini-casos clínicos quando fizer sentido), mas no nível de dificuldade do resumo.
- Cubra tópicos variados do resumo; não repita o mesmo conceito.
- Distratores plausíveis — erros que um estudante realmente cometeria.
- Distribua as respostas corretas entre as posições 0, 1, 2 e 3.
- As alternativas NÃO devem começar com letras ("A)", "B." etc.).
- "explicacao": 1 a 3 frases, em tom amigável, dizendo POR QUE a correta está certa. Não cite letras.

FORMATO: responda apenas com JSON válido, sem texto extra:
{"questoes":[{"enunciado":"…","alternativas":["…","…","…","…"],"correta":0,"explicacao":"…"}]}
"correta" é o índice (0 a 3) da alternativa correta.`;

  /* ---------------- Utilitários ---------------- */

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const loaded = {};
  function loadScript(src) {
    if (!loaded[src]) {
      loaded[src] = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src; s.async = true;
        s.onload = resolve;
        s.onerror = () => { delete loaded[src]; reject(new Error('Não consegui carregar uma biblioteca necessária. Verifique sua conexão com a internet.')); };
        document.head.appendChild(s);
      });
    }
    return loaded[src];
  }

  function kindOf(file) {
    const n = file.name.toLowerCase();
    if (n.endsWith('.pdf') || file.type === 'application/pdf') return 'pdf';
    if (n.endsWith('.pptx')) return 'pptx';
    if (n.endsWith('.ppt')) return 'ppt';
    if (/\.(mp3|wav|m4a|aac|ogg|oga|flac|webm)$/.test(n) || (file.type || '').startsWith('audio/')) return 'audio';
    return 'other';
  }

  function audioMime(file) {
    const n = file.name.toLowerCase();
    if (n.endsWith('.mp3')) return 'audio/mp3';
    if (n.endsWith('.wav')) return 'audio/wav';
    if (n.endsWith('.m4a') || n.endsWith('.aac')) return 'audio/aac';
    if (n.endsWith('.ogg') || n.endsWith('.oga')) return 'audio/ogg';
    if (n.endsWith('.flac')) return 'audio/flac';
    return file.type || 'audio/mpeg';
  }

  function toBase64(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1]);
      r.onerror = () => reject(new Error(`Não consegui ler o arquivo "${file.name}".`));
      r.readAsDataURL(file);
    });
  }

  function friendlyError(status, msg) {
    const m = String(msg || '');
    if (/api key not valid|invalid api key|incorrect api key|API_KEY_INVALID/i.test(m) || status === 401) return 'Chave de API inválida. Confira nas Configurações (⚙️).';
    if (status === 403) return 'O provedor recusou a chave (sem permissão para esse modelo ou recurso).';
    if (status === 404) return 'O modelo de IA não está disponível para a sua chave. Tente de novo em instantes.';
    if (status === 429 && /generativelanguage|gemini|RESOURCE_EXHAUSTED|free_tier/i.test(m)) {
      return 'A cota grátis do Gemini acabou por agora. Espere alguns minutos (ou até amanhã, se for a cota diária) e tente de novo.';
    }
    if (/insufficient_quota|exceeded your current quota|billing details/i.test(m)) {
      return 'Sua conta da OpenAI está sem créditos. A API da OpenAI não tem plano grátis: adicione saldo em platform.openai.com → Settings → Billing (mínimo de US$ 5). Para usar de graça, escolha o Google Gemini em ⚙️.';
    }
    if (status === 429) return 'Muitos pedidos em pouco tempo. Espere 1 minuto e tente de novo.';
    if (status === 413) return 'Arquivo grande demais para o provedor.';
    if (status >= 500) return 'O provedor de IA está instável agora. Tente de novo em instantes.';
    return `Erro da IA (${status}): ${m.slice(0, 220)}`;
  }

  async function readJson(res) {
    const txt = await res.text();
    let json = null;
    try { json = JSON.parse(txt); } catch (_) { /* texto puro */ }
    if (!res.ok) {
      const raw = String((json && json.error && (json.error.message || json.error)) || txt);
      const err = new Error(friendlyError(res.status, raw));
      err.status = res.status;
      err.raw = raw;
      // Modelo inexistente/desativado: o app tenta descobrir outro sozinho
      err.modelMissing = res.status === 404 || (res.status === 400 && /model.*(not found|not supported|no longer|does not exist|deprecated)|unknown model|invalid model/i.test(raw));
      throw err;
    }
    return json;
  }

  async function safeFetch(url, opts) {
    try { return await fetch(url, opts); }
    catch (_) { throw new Error('Falha de conexão com o provedor de IA. Verifique sua internet (ou bloqueadores de anúncio).'); }
  }

  /* ---------------- Extração de conteúdo ---------------- */

  const PAGE_MIN_TEXT = 60;      // menos que isso (sem espaços) = página sem texto útil
  const MAX_IMAGE_PAGES = 25;    // páginas-imagem enviadas soltas; acima disso vai o PDF inteiro (só Gemini)
  const OPENAI_MAX_IMAGES = 20;
  let lastReport = [];           // o que foi enviado de cada PDF (para conferência/testes)

  async function openPdf(file) {
    await loadScript(LIBS.pdfjs);
    const lib = window.pdfjsLib;
    lib.GlobalWorkerOptions.workerSrc = LIBS.pdfWorker;
    return lib.getDocument({ data: await file.arrayBuffer() }).promise;
  }

  /** Junta o texto de uma página respeitando as quebras de linha do PDF. */
  function pageText(tc) {
    let text = '';
    for (const it of tc.items) text += it.str + (it.hasEOL ? '\n' : ' ');
    return text
      .replace(/[ \t ]+/g, ' ')
      .replace(/(\p{L})-\s*\n\s*(\p{Ll})/gu, '$1$2')   // palavra hifenizada no fim da linha
      .split('\n').map((l) => l.trim()).filter(Boolean);
  }

  /** Remove cabeçalhos/rodapés que se repetem e números de página soltos. */
  function cleanPages(pages) {
    const norm = (l) => l.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();
    const withText = pages.filter((p) => p.lines.length);
    const count = new Map();
    if (withText.length >= 4) {
      for (const p of withText) {
        const edges = new Set([...p.lines.slice(0, 2), ...p.lines.slice(-2)].map(norm));
        for (const k of edges) count.set(k, (count.get(k) || 0) + 1);
      }
    }
    const repeated = (l) => (count.get(norm(l)) || 0) >= Math.max(3, withText.length * 0.5);
    const pageNum = /^(p[áa]g(ina)?\.?\s*)?\d{1,4}(\s*(\/|de|of)\s*\d{1,4})?$/i;
    for (const p of pages) {
      p.lines = p.lines.filter((l, i) => {
        const edge = i < 2 || i >= p.lines.length - 2;
        return !(pageNum.test(l) || (edge && repeated(l)));
      });
      p.text = p.lines.join('\n');
    }
    return pages;
  }

  /**
   * Lê o PDF página por página.
   * Devolve o texto limpo e a lista de páginas que não têm texto mas têm imagem
   * (escaneadas, fotos de quadro, slides que são só figura).
   */
  async function extractPdf(file, onStep = () => {}) {
    const pdf = await openPdf(file);
    const OPS = window.pdfjsLib.OPS;
    const imageOps = new Set([OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintJpegXObject, OPS.paintImageXObjectRepeat].filter((x) => x != null));
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      if (pdf.numPages > 10 && i % 5 === 1) onStep(`Lendo "${file.name}" (página ${i} de ${pdf.numPages})…`);
      const page = await pdf.getPage(i);
      const lines = pageText(await page.getTextContent());
      const chars = lines.join('').replace(/\s/g, '').length;
      let hasImage = false;
      if (chars < PAGE_MIN_TEXT) {
        const ops = await page.getOperatorList();
        hasImage = ops.fnArray.some((fn) => imageOps.has(fn));
      }
      pages.push({ n: i, lines, hasImage });
      page.cleanup();
    }
    cleanPages(pages);
    const text = pages.filter((p) => p.text).map((p) => `[Página ${p.n}]\n${p.text}`).join('\n\n');
    const imagePages = pages.filter((p) => p.hasImage && p.text.replace(/\s/g, '').length < PAGE_MIN_TEXT).map((p) => p.n);
    return { pdf, text, imagePages, numPages: pdf.numPages };
  }

  /** Transforma só as páginas pedidas em JPEG leve (em vez de mandar o PDF inteiro). */
  async function renderPages(pdf, nums, onStep = () => {}) {
    const out = [];
    for (const [k, n] of nums.entries()) {
      onStep(`Preparando a imagem da página ${n} (${k + 1} de ${nums.length})…`);
      const page = await pdf.getPage(n);
      const base = page.getViewport({ scale: 1 });
      const scale = Math.min(2, 1400 / Math.max(base.width, base.height));
      const vp = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(vp.width); canvas.height = Math.round(vp.height);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      const data = canvas.toDataURL('image/jpeg', 0.72).split(',')[1];
      out.push({ mime: 'image/jpeg', data, page: n });
      canvas.width = canvas.height = 0;
      page.cleanup();
    }
    return out;
  }

  async function extractPptx(file) {
    await loadScript(LIBS.jszip);
    const zip = await window.JSZip.loadAsync(file);
    const num = (n) => parseInt(n.match(/(\d+)\.xml$/)[1], 10);
    const slideNames = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => num(a) - num(b));
    const parser = new DOMParser();
    const textOf = (xml) => {
      const doc = parser.parseFromString(xml, 'application/xml');
      return Array.from(doc.getElementsByTagName('a:p'))
        .map((p) => Array.from(p.getElementsByTagName('a:t')).map((t) => t.textContent).join(''))
        .filter((t) => t.trim()).join('\n');
    };
    const out = [];
    for (const name of slideNames) {
      const n = num(name);
      let block = `[Slide ${n}]\n${textOf(await zip.file(name).async('string'))}`;
      const notes = zip.file(`ppt/notesSlides/notesSlide${n}.xml`);
      if (notes) {
        const nt = textOf(await notes.async('string')).replace(/^\d+$/m, '').trim();
        if (nt) block += `\nNotas do apresentador: ${nt}`;
      }
      out.push(block);
    }
    return out.join('\n\n');
  }

  async function geminiUpload(file, mime, key, onStep) {
    onStep(`Enviando "${file.name}" para o Gemini…`);
    const boundary = 'pulso' + Math.random().toString(16).slice(2);
    const meta = JSON.stringify({ file: { display_name: file.name } });
    const body = new Blob([
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n`,
      `--${boundary}\r\nContent-Type: ${mime}\r\n\r\n`, file, `\r\n--${boundary}--\r\n`
    ]);
    const res = await safeFetch(`${GEMINI}/upload/v1beta/files?uploadType=multipart`, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'X-Goog-Upload-Protocol': 'multipart', 'Content-Type': `multipart/related; boundary=${boundary}` },
      body
    });
    let f = (await readJson(res)).file;
    for (let i = 0; i < 100 && f.state === 'PROCESSING'; i++) {
      onStep('O Gemini está ouvindo a aula…');
      await sleep(3000);
      f = await readJson(await safeFetch(`${GEMINI}/v1beta/${f.name}`, { headers: { 'x-goog-api-key': key } }));
    }
    if (f.state === 'FAILED') throw new Error(`O Gemini não conseguiu processar "${file.name}".`);
    return { mime: f.mimeType || mime, uri: f.uri };
  }

  async function asMedia(file, mime, settings, onStep) {
    if (file.size <= INLINE_LIMIT) return { mime, data: await toBase64(file) };
    return geminiUpload(file, mime, settings.apiKey, onStep);
  }

  async function transcribeOpenAI(file, settings) {
    if (file.size > WHISPER_LIMIT) throw new Error(`"${file.name}" passa de 25 MB, o limite da transcrição da OpenAI. Comprima o áudio (ex.: MP3 64 kbps) ou use o Gemini.`);
    const fd = new FormData();
    fd.append('file', file, file.name);
    fd.append('model', 'whisper-1');
    fd.append('language', 'pt');
    const res = await safeFetch(`${OPENAI}/audio/transcriptions`, { method: 'POST', headers: { Authorization: `Bearer ${settings.apiKey}` }, body: fd });
    return (await readJson(res)).text || '';
  }

  /** Converte arquivos + anotações em { text, media[] } prontos para a IA */
  async function prepareMaterial(files, notes, settings, onStep = () => {}) {
    const parts = [];
    const media = [];
    const isGemini = settings.provider === 'gemini';
    lastReport = [];

    for (const file of files) {
      const kind = kindOf(file);
      if (kind === 'ppt') throw new Error(`"${file.name}" está no formato .ppt antigo. Salve como .pptx ou PDF e envie de novo.`);
      if (kind === 'other') throw new Error(`Formato não suportado: "${file.name}".`);

      if (kind === 'pdf') {
        onStep(`Lendo "${file.name}"…`);
        const { pdf, text, imagePages, numPages } = await extractPdf(file, onStep);
        const report = { file: file.name, pages: numPages, textChars: text.length, imagePages: imagePages.slice(), sent: 'texto' };
        if (text) parts.push(`### Slides/PDF: ${file.name}\n${text}`);
        if (imagePages.length) {
          // Páginas sem texto (escaneadas/figuras): manda só elas, como imagem leve
          const tooMany = imagePages.length > MAX_IMAGE_PAGES;
          if (isGemini && tooMany) {
            // PDF quase todo escaneado: aí sim o arquivo inteiro é o jeito mais leve
            media.push(await asMedia(file, 'application/pdf', settings, onStep));
            report.sent = 'pdf inteiro';
          } else {
            const limit = isGemini ? MAX_IMAGE_PAGES : OPENAI_MAX_IMAGES;
            if (!isGemini && imagePages.length > limit && !text) {
              throw new Error(`"${file.name}" é quase todo escaneado (${imagePages.length} páginas de imagem). Use o Gemini, que lê PDFs escaneados inteiros, ou envie menos páginas.`);
            }
            const imgs = await renderPages(pdf, imagePages.slice(0, limit), onStep);
            for (const img of imgs) { media.push(img); parts.push(`[Página ${img.page} de "${file.name}" enviada como imagem: leia o conteúdo dela.]`); }
            report.sent = text ? 'texto + imagens' : 'imagens';
            report.imageBytes = imgs.reduce((s, i) => s + i.data.length * 0.75, 0);
          }
        }
        if (!text && !imagePages.length) throw new Error(`Não encontrei texto nem imagens em "${file.name}".`);
        pdf.destroy();
        lastReport.push(report);
        console.info('[Pulso] PDF', report);
      } else if (kind === 'pptx') {
        onStep(`Lendo os slides de "${file.name}"…`);
        parts.push(`### Slides: ${file.name}\n${await extractPptx(file)}`);
      } else if (kind === 'audio') {
        if (isGemini) {
          onStep(`Preparando o áudio "${file.name}"…`);
          media.push(await asMedia(file, audioMime(file), settings, onStep));
        } else {
          onStep(`Transcrevendo o áudio da aula…`);
          parts.push(`### Transcrição da aula (${file.name})\n${await transcribeOpenAI(file, settings)}`);
        }
      }
    }
    if (notes && notes.trim()) parts.push(`### Anotações do estudante\n${notes.trim()}`);

    let text = parts.join('\n\n');
    if (text.length > MAX_CHARS) text = text.slice(0, MAX_CHARS) + '\n\n[…conteúdo truncado por tamanho…]';
    if (!text.trim() && !media.length) throw new Error('Não encontrei texto no material enviado.');
    return { text, media };
  }

  /* ---------------- Chamadas aos provedores ---------------- */

  /** Lê uma resposta em streaming (Server-Sent Events) e chama onData para cada evento JSON. */
  async function readSSE(res, onData) {
    if (!res.ok) await readJson(res); // lança o erro amigável
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (!data || data === '[DONE]') continue;
        try { onData(JSON.parse(data)); } catch (_) { /* pedaço incompleto */ }
      }
    }
  }

  /* Os Gemini novos "pensam" antes de responder, o que deixa tudo bem mais lento.
     Para resumo e questões, pensar pouco basta. */
  // Cada modelo começa no nível mais rápido; se ele recusar, desce para o próximo
  const THINK_STEPS = ['minimal', 'low', null];
  const thinkStep = new Map();
  function thinkingFor(model) {
    const v = versionOf(model);
    if (/2\.5/.test(model)) {
      if (thinkStep.get(model) === null) return null;
      return /flash/i.test(model) ? { thinkingBudget: 0 } : { thinkingBudget: 128 };
    }
    if (v && v < 2.5) return null;                       // 1.5 / 2.0 não pensam
    const start = /pro/i.test(model) ? 'low' : 'minimal'; // o Pro não aceita "minimal"
    const level = thinkStep.has(model) ? thinkStep.get(model) : start;
    return level ? { thinkingLevel: level } : null;      // Gemini 3+ e apelidos "latest"
  }
  function thinkingRefused(model, cfg) {
    if (cfg.thinkingBudget != null) { thinkStep.set(model, null); return; }
    const i = THINK_STEPS.indexOf(cfg.thinkingLevel);
    thinkStep.set(model, THINK_STEPS[Math.min(i + 1, THINK_STEPS.length - 1)]);
  }

  async function callGemini({ system, text, media = [], json, settings, onText }, model) {
    const parts = [{ text }];
    for (const m of media) parts.push(m.uri ? { file_data: { mime_type: m.mime, file_uri: m.uri } } : { inline_data: { mime_type: m.mime, data: m.data } });
    const thinking = thinkingFor(model);
    const body = {
      system_instruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts }],
      generationConfig: Object.assign(
        { temperature: json ? 0.5 : 0.8 },
        json ? { responseMimeType: 'application/json' } : {},
        thinking ? { thinkingConfig: thinking } : {}
      )
    };
    const textOf = (j) => (j.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
    let out = '', reason = '';
    const t0 = performance.now();
    let tFirst = 0;
    try {
      const res = await safeFetch(`${GEMINI}/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': settings.apiKey },
        body: JSON.stringify(body)
      });
      await readSSE(res, (j) => {
        const piece = textOf(j);
        if (piece) { if (!tFirst) tFirst = performance.now(); out += piece; if (onText) onText(out); }
        reason = j.promptFeedback?.blockReason || j.candidates?.[0]?.finishReason || reason;
      });
      const s = (t) => ((t - t0) / 1000).toFixed(1) + ' s';
      console.info(`[Pulso] ${model} (${thinking ? JSON.stringify(thinking) : 'sem config de raciocínio'}): 1ª palavra em ${tFirst ? s(tFirst) : '—'}, total ${s(performance.now())}, ${out.length} caracteres`);
    } catch (e) {
      // Modelo que não aceita a configuração de "pensar": tenta de novo sem ela
      if (thinking && e.status === 400 && /think/i.test(e.raw || '')) {
        thinkingRefused(model, thinking);
        return callGemini({ system, text, media, json, settings, onText }, model);
      }
      throw e;
    }
    if (!out.trim()) throw new Error(`A IA não devolveu conteúdo${reason && reason !== 'STOP' ? ` (${reason})` : ''}. Tente de novo.`);
    return out;
  }

  async function callOpenAI({ system, text, media = [], json, settings, onText }, model) {
    const images = media.filter((m) => m.data && /^image\//.test(m.mime));
    const content = images.length
      ? [{ type: 'text', text }, ...images.map((m) => ({ type: 'image_url', image_url: { url: `data:${m.mime};base64,${m.data}`, detail: 'high' } }))]
      : text;
    const res = await safeFetch(`${OPENAI}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${settings.apiKey}` },
      body: JSON.stringify(Object.assign({
        model,
        stream: true,
        messages: [{ role: 'system', content: system }, { role: 'user', content }]
      }, json ? { response_format: { type: 'json_object' } } : {}))
    });
    let out = '';
    await readSSE(res, (j) => {
      const piece = j.choices?.[0]?.delta?.content || '';
      if (piece) { out += piece; if (onText) onText(out); }
    });
    if (!out.trim()) throw new Error('A IA não devolveu conteúdo. Tente de novo.');
    return out;
  }

  /* ---------------- Escolha automática de modelo ----------------
     Os provedores desativam modelos com frequência. Se o modelo pedido
     não existir mais, perguntamos à API quais a chave pode usar, escolhemos
     o melhor e guardamos a troca neste navegador. */
  const MODEL_CACHE = 'pulso.modelFallback';

  function readModelCache() { try { return JSON.parse(localStorage.getItem(MODEL_CACHE)) || {}; } catch (_) { return {}; } }

  /* Resumo e prova usam modelos diferentes: no plano grátis do Gemini cada modelo
     tem a sua própria cota diária, então a prova não gasta a cota do resumo. */
  const wantedFor = (settings, purpose) => (purpose === 'quiz' ? QUIZ_MODELS : DEFAULT_MODELS)[settings.provider];
  const cacheKey = (settings, purpose) => `${settings.provider}:${purpose}`;

  function resolveModel(settings, purpose) {
    const wanted = wantedFor(settings, purpose);
    const cached = readModelCache()[cacheKey(settings, purpose)];
    return cached && cached.for === wanted ? cached.use : wanted;
  }

  function rememberModel(settings, purpose, use) {
    const c = readModelCache();
    c[cacheKey(settings, purpose)] = { for: wantedFor(settings, purpose), use, at: new Date().toISOString() };
    try { localStorage.setItem(MODEL_CACHE, JSON.stringify(c)); } catch (_) { /* ignora */ }
  }

  /* Modelos cuja cota grátis acabou: o app pula direto para outro em vez de gastar pedidos */
  const QUOTA_KEY = 'pulso.quota';
  function readQuota() { try { return JSON.parse(localStorage.getItem(QUOTA_KEY)) || {}; } catch (_) { return {}; } }
  function isExhausted(model) { return (readQuota()[model] || 0) > Date.now(); }
  function markExhausted(model, raw) {
    const q = readQuota();
    const retry = parseFloat((String(raw).match(/retry in ([\d.]+)\s*s/i) || [])[1]);
    const daily = /per.?day|daily/i.test(raw);
    q[model] = Date.now() + (daily || !retry ? 60 * 60 * 1000 : Math.max(retry, 20) * 1000);
    for (const k of Object.keys(q)) if (q[k] < Date.now()) delete q[k];
    try { localStorage.setItem(QUOTA_KEY, JSON.stringify(q)); } catch (_) { /* ignora */ }
  }

  const versionOf = (name) => parseFloat((String(name).match(/(\d+(?:\.\d+)?)/) || [])[1] || 0);

  /** Modelos Gemini "flash" de texto, do melhor para o pior para a tarefa. */
  function rankGemini(names, purpose) {
    const notText = /(image|tts|audio|native|live|embed|vision|robotics|computer|learnlm|gemma|aqa|veo|imagen|nano)/i;
    const flash = names.filter((n) => /^gemini-/i.test(n) && /flash/i.test(n) && !notText.test(n));
    const score = (n) => {
      let s = versionOf(n) * 100;
      if (/latest/i.test(n)) s -= 30;                 // apelidos mudam sozinhos: preferir nome fixo
      if (/preview|exp/i.test(n)) s -= 60;           // prefere versões estáveis
      if (/lite/i.test(n)) s += purpose === 'quiz' ? 40 : -8; // prova: lite (rápido, outra cota); resumo: flash normal
      if (/-\d{2}-\d{4}$|-\d{3}$/.test(n)) s -= 2;   // prefere o nome curto ao datado
      return s;
    };
    flash.sort((a, b) => score(b) - score(a));
    if (!flash.length) { const any = names.find((n) => /^gemini-/i.test(n) && !notText.test(n)); return any ? [any] : []; }
    return flash;
  }

  /** Modelos de chat OpenAI baratos, do melhor para o pior. */
  function rankOpenAI(ids) {
    const chat = ids.filter((n) => /^gpt-\d/i.test(n) && !/(audio|realtime|search|transcribe|tts|image|instruct|codex|nano)/i.test(n));
    const score = (n) => {
      let s = versionOf(n) * 100;
      if (/mini/i.test(n)) s += 50;                  // bom e barato para resumo + questões
      if (/preview|\d{4}-\d{2}-\d{2}/.test(n)) s -= 20;
      return s;
    };
    chat.sort((a, b) => score(b) - score(a));
    return chat;
  }

  /** Lista os modelos que a chave pode usar (nomes limpos). */
  async function listModels(settings) {
    if (settings.provider === 'gemini') {
      const j = await readJson(await safeFetch(`${GEMINI}/v1beta/models?pageSize=1000`, { headers: { 'x-goog-api-key': settings.apiKey } }));
      return (j.models || [])
        .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map((m) => m.name.replace(/^models\//, ''));
    }
    const j = await readJson(await safeFetch(`${OPENAI}/models`, { headers: { Authorization: `Bearer ${settings.apiKey}` } }));
    return (j.data || []).map((m) => m.id);
  }

  /** Próximo modelo a tentar, pulando os já tentados e os sem cota. */
  async function nextModel(settings, purpose, avoid, cache) {
    if (!cache.list) cache.list = await listModels(settings).catch(() => []);
    const ranked = settings.provider === 'gemini' ? rankGemini(cache.list, purpose) : rankOpenAI(cache.list);
    return ranked.find((n) => !avoid.includes(n) && !isExhausted(n)) || null;
  }

  const isBusy = (e) => e && (e.status >= 500 || e.status === 429 && /overload|unavailable|try again|high demand/i.test(e.raw || ''));

  function busyNote(text) {
    const el = typeof document !== 'undefined' && document.getElementById('busyMsg');
    if (el) el.textContent = text;
  }

  /** Chama o modelo; se o provedor estiver sobrecarregado, espera e tenta de novo. */
  async function withRetry(fn, opts, model) {
    const waits = [2000, 5000];
    for (let i = 0; ; i++) {
      try { return await fn(opts, model); } catch (e) {
        if (!isBusy(e) || i >= waits.length) throw e;
        busyNote(`A IA está ocupada, tentando de novo (${i + 2}/${waits.length + 1})…`);
        await sleep(waits[i]);
      }
    }
  }

  // Erro de cota de um modelo do Gemini (não é falta de crédito da conta, que vale para todos)
  const isModelQuota = (settings, e) => settings.provider === 'gemini' && e && e.status === 429 && !isBusy(e);

  async function call(opts) {
    const { settings } = opts;
    const purpose = opts.purpose || 'summary';
    const fn = settings.provider === 'gemini' ? callGemini : settings.provider === 'openai' ? callOpenAI : null;
    if (!fn) throw new Error('Nenhum provedor de IA configurado.');
    const cache = {};
    const tried = [];
    let model = resolveModel(settings, purpose);
    if (settings.provider === 'gemini' && isExhausted(model)) {
      model = (await nextModel(settings, purpose, [], cache)) || model; // cota acabou há pouco: nem tenta
    }
    let lastErr = null;
    for (let attempt = 0; attempt < 4 && model; attempt++) {
      try {
        const out = await withRetry(fn, opts, model);
        if (model !== wantedFor(settings, purpose) && lastErr && lastErr.modelMissing) rememberModel(settings, purpose, model);
        return out;
      } catch (e) {
        tried.push(model);
        lastErr = e;
        let why;
        if (e.modelMissing) why = 'indisponível';
        else if (isModelQuota(settings, e)) { markExhausted(model, e.raw); why = 'sem cota grátis'; }
        else if (isBusy(e)) { if (attempt > 0) break; why = 'sobrecarregado'; }
        else throw e;
        const alt = await nextModel(settings, purpose, tried, cache);
        if (!alt) break;
        console.info(`[Pulso] "${model}" ${why}; tentando "${alt}".`);
        busyNote(why === 'sem cota grátis' ? 'A cota desse modelo acabou, usando outro…' : 'A IA está ocupada, tentando outro modelo…');
        model = alt;
      }
    }
    if (lastErr && lastErr.modelMissing) throw new Error('Não encontrei um modelo de IA disponível para a sua chave. Confira a chave em ⚙️.');
    if (isBusy(lastErr)) throw new Error('Os servidores da IA estão sobrecarregados agora (acontece em horários de pico, principalmente no plano grátis). Espere 1 ou 2 minutos e tente de novo.');
    if (isModelQuota(settings, lastErr)) throw new Error('A cota grátis do Gemini acabou em todos os modelos disponíveis para a sua chave. Ela volta sozinha (a diária renova de madrugada, no horário do Brasil).');
    throw lastErr || new Error('Não consegui falar com a IA.');
  }

  /* ---------------- Tarefas de alto nível ---------------- */

  async function generateSummary(material, settings, titleHint, onText) {
    const text = `Nome da matéria informado pelo estudante: ${titleHint && titleHint.trim() ? titleHint.trim() : '(não informado — deduza pelo conteúdo)'}

MATERIAL DA AULA:
${material.text || '(o conteúdo está no(s) arquivo(s) anexado(s))'}`;
    let md = await call({ system: SUMMARY_SYSTEM, text, media: material.media, json: false, settings, onText });
    md = md.replace(/^```(?:markdown|md)?\s*/i, '').replace(/```\s*$/, '').trim();
    return md;
  }

  function parseJsonLoose(s) {
    const clean = String(s).replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
    try { return JSON.parse(clean); } catch (_) { /* tenta recortar */ }
    const a = clean.indexOf('{'), b = clean.lastIndexOf('}');
    if (a >= 0 && b > a) return JSON.parse(clean.slice(a, b + 1));
    throw new Error('Resposta da IA veio em formato inesperado.');
  }

  function toIndex(v) {
    if (typeof v === 'number') return v;
    const s = String(v ?? '').trim().toUpperCase();
    if (/^[A-D]/.test(s)) return 'ABCD'.indexOf(s[0]);
    const n = parseInt(s, 10);
    return Number.isNaN(n) ? -1 : n;
  }

  function normalizeQuiz(obj) {
    const arr = Array.isArray(obj) ? obj : (obj.questoes || obj.questions || obj.quiz || []);
    return arr.map((q) => ({
      enunciado: String(q.enunciado || q.pergunta || q.question || '').trim(),
      alternativas: (q.alternativas || q.opcoes || q.options || []).map((a) => String(typeof a === 'object' ? (a.texto || a.text || '') : a).replace(/^\s*[A-Da-d]\s*[).:\-]\s+/, '').trim()),
      correta: toIndex(q.correta ?? q.resposta ?? q.answer ?? q.correct),
      explicacao: String(q.explicacao || q.explanation || q.justificativa || '').trim()
    })).filter((q) => q.enunciado && q.alternativas.length === 4 && q.correta >= 0 && q.correta <= 3);
  }

  /**
   * Gera um banco de questões (até QUIZ_BANK) a partir do resumo.
   * `seen` = enunciados já usados, para o banco novo não repetir.
   */
  async function generateQuiz(subject, settings, seen = []) {
    let text = `Matéria: ${subject.title}\n\nRESUMO ESTUDADO:\n${subject.summary}`;
    if (seen.length) text += `\n\nQUESTÕES QUE O ESTUDANTE JÁ FEZ (não repita, cubra outros pontos ou outros ângulos):\n${seen.slice(-40).map((s) => '- ' + s.slice(0, 120)).join('\n')}`;
    let lastErr;
    for (let attempt = 0; attempt < 2; attempt++) {
      // Erro da IA (cota, chave, conexão) sobe direto: repetir só gastaria outro pedido
      const raw = await call({ system: QUIZ_SYSTEM, text, json: true, settings, purpose: 'quiz' });
      try {
        const qs = normalizeQuiz(parseJsonLoose(raw));
        if (qs.length >= 10) return qs.slice(0, QUIZ_BANK);
        lastErr = new Error(`A IA gerou só ${qs.length} questões válidas.`);
      } catch (e) { lastErr = e; }
    }
    throw lastErr;
  }

  return {
    DEFAULT_MODELS, QUIZ_MODELS, kindOf, prepareMaterial, generateSummary, generateQuiz,
    get lastReport() { return lastReport; }
  };
})();
