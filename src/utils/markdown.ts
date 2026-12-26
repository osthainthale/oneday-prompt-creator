function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInline(escaped: string): string {
  return escaped
    .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 font-mono text-[0.85em]">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-slate-900 dark:text-white">$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

/**
 * Lightweight, XSS-safe Markdown renderer for prompt previews.
 */
export function renderMarkdownSafe(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const html: string[] = [];
  let inCodeBlock = false;
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      html.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      html.push('</ol>');
      inOl = false;
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('```')) {
      closeLists();
      if (!inCodeBlock) {
        inCodeBlock = true;
        html.push('<pre class="my-3 p-3.5 rounded-lg bg-slate-900 text-slate-100 overflow-x-auto text-xs font-mono leading-relaxed"><code>');
      } else {
        inCodeBlock = false;
        html.push('</code></pre>');
      }
      continue;
    }

    if (inCodeBlock) {
      html.push(`${escapeHtml(rawLine)}\n`);
      continue;
    }

    if (!trimmed) {
      closeLists();
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.*)$/.exec(trimmed);
    if (headingMatch) {
      closeLists();
      const level = headingMatch[1].length;
      const content = formatInline(escapeHtml(headingMatch[2]));
      const classes =
        level === 1
          ? 'text-xl font-bold mt-4 mb-2 text-indigo-700 dark:text-indigo-300 border-b border-slate-200 dark:border-slate-700 pb-1.5'
          : level === 2
            ? 'text-base font-bold mt-5 mb-2 text-slate-900 dark:text-slate-100'
            : 'text-sm font-semibold mt-3.5 mb-1.5 text-slate-800 dark:text-slate-200';
      html.push(`<h${level} class="${classes}">${content}</h${level}>`);
      continue;
    }

    const ulMatch = /^[-*]\s+(.*)$/.exec(trimmed);
    if (ulMatch) {
      if (inOl) {
        html.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        html.push('<ul class="list-disc pl-5 my-2 space-y-1 text-sm text-slate-700 dark:text-slate-300">');
        inUl = true;
      }
      html.push(`<li>${formatInline(escapeHtml(ulMatch[1]))}</li>`);
      continue;
    }

    const olMatch = /^\d+\.\s+(.*)$/.exec(trimmed);
    if (olMatch) {
      if (inUl) {
        html.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        html.push('<ol class="list-decimal pl-5 my-2 space-y-1 text-sm text-slate-700 dark:text-slate-300">');
        inOl = true;
      }
      html.push(`<li>${formatInline(escapeHtml(olMatch[1]))}</li>`);
      continue;
    }

    closeLists();
    html.push(`<p class="my-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">${formatInline(escapeHtml(rawLine))}</p>`);
  }

  closeLists();
  if (inCodeBlock) {
    html.push('</code></pre>');
  }

  return html.join('\n');
}

export function computePromptStats(text: string): { chars: number; words: number; estTokens: number } {
  const trimmed = text.trim();
  if (!trimmed) return { chars: 0, words: 0, estTokens: 0 };
  const chars = trimmed.length;
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  // Thai characters take roughly ~1.5-2 chars/token, English ~4 chars/token
  const thaiCount = (trimmed.match(/[\u0E00-\u0E7F]/g) ?? []).length;
  const nonThaiCount = chars - thaiCount;
  const estTokens = Math.max(1, Math.round(thaiCount / 1.8 + nonThaiCount / 4));
  return { chars, words, estTokens };
}
