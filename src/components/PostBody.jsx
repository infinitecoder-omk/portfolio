import { FaInfoCircle, FaLightbulb, FaExclamationTriangle } from 'react-icons/fa';
import { renderInline } from '../lib/inline';
import CodeBlock from './CodeBlock';

const CALLOUT_ICON = { tip: FaLightbulb, warn: FaExclamationTriangle, note: FaInfoCircle };

const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export default function PostBody({ blocks }) {
  return (
    <div className="prose">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'p':
            return <p key={i}>{renderInline(b.text)}</p>;
          case 'h2':
            return (
              <h2 key={i} id={slug(b.text)}>
                {b.text}
              </h2>
            );
          case 'h3':
            return <h3 key={i}>{b.text}</h3>;
          case 'ul':
            return (
              <ul key={i}>
                {b.items.map((it, j) => (
                  <li key={j}>{renderInline(it)}</li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={i}>
                {b.items.map((it, j) => (
                  <li key={j}>{renderInline(it)}</li>
                ))}
              </ol>
            );
          case 'code':
            return <CodeBlock key={i} code={b.code} lang={b.lang} filename={b.filename} />;
          case 'callout': {
            const Icon = CALLOUT_ICON[b.tone] || FaInfoCircle;
            return (
              <aside key={i} className={`callout callout--${b.tone || 'note'}`}>
                <Icon aria-hidden="true" />
                <div>
                  {b.title && <strong>{b.title}</strong>}
                  <p>{renderInline(b.text)}</p>
                </div>
              </aside>
            );
          }
          default:
            return null;
        }
      })}
    </div>
  );
}
