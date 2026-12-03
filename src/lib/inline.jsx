import { Fragment } from 'react';

const SAFE_URL = /^(https?:\/\/|mailto:|tel:|\/)/i;
const TOKEN = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g;

/**
 * Tiny inline formatter: `code`, **bold**, [label](url).
 * Returns React nodes (never raw HTML), so it is safe for user/LLM text too.
 */
export function renderInline(text = '') {
  return String(text)
    .split(TOKEN)
    .map((part, i) => {
      if (!part) return null;
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return <code key={i}>{part.slice(1, -1)}</code>;
      }
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      }
      const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      if (link) {
        const [, label, href] = link;
        if (!SAFE_URL.test(href)) return <Fragment key={i}>{label}</Fragment>;
        const external = /^https?:/i.test(href);
        return (
          <a
            key={i}
            href={href}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          >
            {label}
          </a>
        );
      }
      return <Fragment key={i}>{part}</Fragment>;
    });
}
