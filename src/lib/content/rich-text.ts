import "server-only";
import sanitizeHtml from "sanitize-html";
import hljs from "highlight.js/lib/common";

/**
 * Whitelist-based sanitizer for editor output. It runs on save (so the
 * database never stores unsafe markup) and again before rendering (defense
 * in depth).
 */
const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "h1",
    "h2",
    "h3",
    "h4",
    "p",
    "br",
    "hr",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "code",
    "pre",
    "blockquote",
    "ul",
    "ol",
    "li",
    "a",
    "img",
  ],
  allowedAttributes: {
    a: ["href", "title", "target", "rel"],
    img: ["src", "alt", "title", "width", "height", "loading"],
    code: ["class"],
  },
  allowedClasses: {
    code: ["language-*"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { img: ["http", "https"] },
  allowProtocolRelative: false,
  disallowedTagsMode: "discard",
  transformTags: {
    a: sanitizeHtml.simpleTransform("a", {
      rel: "noopener noreferrer nofollow",
    }),
    img: sanitizeHtml.simpleTransform("img", { loading: "lazy" }),
  },
};

export function sanitizeRichText(html: string): string {
  return sanitizeHtml(html, SANITIZE_OPTIONS);
}

const CODE_BLOCK_PATTERN =
  /<pre><code(?: class="language-([\w-]+)")?>([\s\S]*?)<\/code><\/pre>/g;

function decodeEntities(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Adds highlight.js markup to every fenced code block in sanitized HTML. */
export function highlightCodeBlocks(html: string): string {
  return html.replace(CODE_BLOCK_PATTERN, (_match, language: string | undefined, body: string) => {
    const code = decodeEntities(body);
    const lang = language && hljs.getLanguage(language) ? language : null;
    const highlighted = lang
      ? hljs.highlight(code, { language: lang, ignoreIllegals: true }).value
      : escapeHtml(code);
    const className = lang ? `hljs language-${lang}` : "hljs";
    return `<pre><code class="${className}">${highlighted}</code></pre>`;
  });
}

/** Sanitizes editor HTML and highlights its code blocks for public display. */
export function renderRichText(html: string): string {
  return highlightCodeBlocks(sanitizeRichText(html));
}
