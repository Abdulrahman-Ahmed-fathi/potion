function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#(\d+);?/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#x([0-9a-f]+);?/gi, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&amp;/gi, "&")
    .replace(/&colon;/gi, ":");
}

export function isSafeMarkdownUrl(rawEscapedUrl: string): boolean {
  const trimmed = rawEscapedUrl.trim();
  if (!trimmed) return false;

  // Strip control/whitespace characters and decode entities/percent-encoding for protocol inspection
  const decodedEntities = decodeHtmlEntities(trimmed);
  let decodedPercent = decodedEntities;
  try {
    decodedPercent = decodeURIComponent(decodedEntities);
  } catch {
    // Malformed percent-encoding: reject if it hides a scheme, otherwise inspect raw
  }

  const normalized = decodedPercent.replace(/[\u0000-\u0020\u007f]+/g, "");
  const rawNoWs = decodedEntities.replace(/[\u0000-\u0020\u007f]+/g, "");

  for (const candidate of [normalized, rawNoWs]) {
    const lower = candidate.toLowerCase();
    if (
      lower.startsWith("javascript:") ||
      lower.startsWith("data:") ||
      lower.startsWith("vbscript:") ||
      lower.startsWith("http:") ||
      lower.startsWith("//")
    ) {
      return false;
    }
  }

  // Allow only https://, mailto:, tel:, or relative paths (/, ./, ../, #) without schemes
  if (/^https:\/\/[^\s]+$/i.test(rawNoWs)) return true;
  if (/^mailto:[^\s]+$/i.test(rawNoWs)) return true;
  if (/^tel:[+\d().\-\s]+$/i.test(trimmed)) return true;
  if (/^(\/(?!\/)|\.\/|\.\.\/|#)/.test(rawNoWs)) {
    const beforeQueryOrHash = rawNoWs.split(/[?#]/)[0];
    if (beforeQueryOrHash.includes(":")) return false;
    return true;
  }

  return false;
}

function formatInline(escapedLine: string): string {
  // Reject Markdown images ![alt](url) — no <img> output allowed
  let out = escapedLine.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt: string) => alt);

  // Links: [text](url) — allow only https://, mailto:, tel:, or relative paths
  out = out.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    (_m, label: string, url: string) => {
      const cleanUrl = url.trim();
      if (!isSafeMarkdownUrl(cleanUrl)) return label;
      return `<a href="${cleanUrl}" rel="noopener noreferrer nofollow" class="text-primary underline hover:opacity-80">${label}</a>`;
    }
  );
  // Bold **text**
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  // Italic *text*
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return out;
}

/**
 * Renders Markdown to safe HTML with zero raw HTML pass-through and no images.
 * Every character is HTML-escaped before Markdown syntax is converted,
 * so tags like <script> or <img onerror=...> are always rendered as plain text.
 */
export function renderSafeMarkdown(markdown: string): string {
  const escaped = escapeHtml(markdown || "");
  const lines = escaped.split(/\r?\n/);
  const blocks: string[] = [];
  let listItems: string[] = [];

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push(`<ul class="list-disc ps-6 space-y-1.5 my-3">${listItems.join("")}</ul>`);
      listItems = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    if (line.startsWith("### ")) {
      flushList();
      blocks.push(`<h3 class="text-base font-bold text-ink mt-5 mb-2">${formatInline(line.slice(4))}</h3>`);
      continue;
    }
    if (line.startsWith("## ")) {
      flushList();
      blocks.push(`<h2 class="text-lg font-bold text-ink mt-6 mb-2.5">${formatInline(line.slice(3))}</h2>`);
      continue;
    }
    if (line.startsWith("# ")) {
      flushList();
      blocks.push(`<h1 class="text-2xl font-bold text-ink mt-6 mb-3">${formatInline(line.slice(2))}</h1>`);
      continue;
    }
    if (line.startsWith("&gt; ")) {
      flushList();
      blocks.push(
        `<blockquote class="border-s-4 border-primary/40 bg-blush/20 px-4 py-2.5 my-3 text-sm text-ink/85 rounded-e-lg">${formatInline(line.slice(5))}</blockquote>`
      );
      continue;
    }
    if (line.startsWith("- ") || line.startsWith("* ")) {
      listItems.push(`<li class="text-sm text-ink/85 leading-relaxed">${formatInline(line.slice(2))}</li>`);
      continue;
    }

    flushList();
    blocks.push(`<p class="text-sm text-ink/85 leading-relaxed my-2.5">${formatInline(line)}</p>`);
  }

  flushList();
  return blocks.join("\n");
}
