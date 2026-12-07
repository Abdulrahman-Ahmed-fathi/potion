function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatInline(escapedLine: string): string {
  // Links: [text](url) — allow only https://, http://, or site-relative /
  let out = escapedLine.replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    (_m, label: string, url: string) => {
      const cleanUrl = url.trim();
      const safe =
        cleanUrl.startsWith("https://") ||
        cleanUrl.startsWith("http://") ||
        (cleanUrl.startsWith("/") && !cleanUrl.startsWith("//"));
      if (!safe) return label;
      return `<a href="${cleanUrl}" rel="noopener noreferrer" class="text-primary underline hover:opacity-80">${label}</a>`;
    }
  );
  // Bold **text**
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  // Italic *text*
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return out;
}

/**
 * Renders Markdown to safe HTML with zero raw HTML pass-through.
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
