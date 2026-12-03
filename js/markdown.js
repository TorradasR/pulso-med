/* Renderizador de Markdown enxuto e seguro (escapa HTML antes de formatar) */
window.renderMarkdown = (function () {
  'use strict';

  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function inline(s) {
    return esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>')
      .replace(/__([^_]+?)__/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?!\w)/g, '$1<em>$2</em>');
  }

  return function render(md) {
    const lines = String(md || '').replace(/\r/g, '').split('\n');
    const out = [];
    let list = null;   // 'ul' | 'ol'
    let para = [];
    let quote = [];
    let h2n = 0;

    const flushPara = () => { if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; } };
    const flushList = () => { if (list) { out.push('</' + list + '>'); list = null; } };
    const flushQuote = () => {
      if (quote.length) { out.push('<blockquote><p>' + quote.map(inline).join('<br>') + '</p></blockquote>'); quote = []; }
    };
    let table = [];
    const cellsOf = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
    const flushTable = () => {
      if (!table.length) return;
      const rows = table.filter((l) => !/^\s*\|?\s*:?-{2,}/.test(l));
      const [head, ...body] = rows.map(cellsOf);
      table = [];
      if (!head) return;
      out.push('<div class="table-wrap"><table><thead><tr>' + head.map((c) => `<th>${inline(c)}</th>`).join('') + '</tr></thead><tbody>'
        + body.map((r) => '<tr>' + r.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>');
      table = [];
    };
    const flushAll = () => { flushPara(); flushList(); flushQuote(); flushTable(); };

    for (const raw of lines) {
      const line = raw.replace(/\s+$/, '');
      let m;

      if (!line.trim()) { flushAll(); continue; }

      // Tabela: linhas começando com "|"
      if (/^\s*\|.*\|\s*$/.test(line)) { flushPara(); flushList(); flushQuote(); table.push(line); continue; }
      flushTable();

      if ((m = line.match(/^(#{1,4})\s+(.*)$/))) {
        flushAll();
        const lvl = m[1].length;
        const text = m[2].replace(/\s*#+\s*$/, '');
        let cls = '';
        if (lvl === 2 && /(memoriza|mnem|🧠)/i.test(text)) cls = ' class="tip-h"';
        if (lvl === 2 && /(pegadinha|⚠️|armadilha)/i.test(text)) cls = ' class="trap-h"';
        const id = lvl === 2 ? ` id="sec-${++h2n}"` : '';
        out.push(`<h${lvl}${id}${cls}>${inline(text)}</h${lvl}>`);
        continue;
      }

      if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) { flushAll(); out.push('<hr>'); continue; }

      if ((m = line.match(/^\s*>\s?(.*)$/))) { flushPara(); flushList(); quote.push(m[1]); continue; }

      if ((m = line.match(/^(\s*)[-*•+]\s+(.*)$/))) {
        flushPara(); flushQuote();
        if (list !== 'ul') { flushList(); out.push('<ul>'); list = 'ul'; }
        const sub = m[1].length >= 2;
        let text = m[2];
        const check = text.match(/^\[( |x|X)\]\s+(.*)$/);
        if (check) {
          out.push(`<li class="check${sub ? ' sub' : ''}"><span class="box" aria-hidden="true"></span><span>${inline(check[2])}</span></li>`);
        } else {
          out.push(`<li${sub ? ' class="sub"' : ''}>${inline(text)}</li>`);
        }
        continue;
      }

      if ((m = line.match(/^(\s*)\d+[.)]\s+(.*)$/))) {
        flushPara(); flushQuote();
        if (list !== 'ol') { flushList(); out.push('<ol>'); list = 'ol'; }
        out.push(`<li${m[1].length >= 2 ? ' class="sub"' : ''}>${inline(m[2])}</li>`);
        continue;
      }

      // Continuação de item de lista (linha indentada)
      if (list && /^\s{2,}\S/.test(raw) && out.length && out[out.length - 1].endsWith('</li>')) {
        out[out.length - 1] = out[out.length - 1].replace(/<\/li>$/, ' ' + inline(line.trim()) + '</li>');
        continue;
      }

      flushList(); flushQuote();
      para.push(line.trim());
    }
    flushAll();
    return out.join('\n');
  };
})();
