import { useEffect, useMemo, useRef, useState } from 'react';
import { FaCheck, FaRegCopy } from 'react-icons/fa';
import { copyText } from '../lib/clipboard';
import { highlight, normalizeLang } from '../lib/highlight';

const LABEL = { js: 'TypeScript / JS', csharp: 'C#', bash: 'Bash', nginx: 'Nginx', ini: 'INI', json: 'JSON', text: 'Text' };

/** A "console" window with a copy button. */
export default function CodeBlock({ code, lang, filename }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  const tokens = useMemo(() => highlight(code, lang), [code, lang]);
  const norm = normalizeLang(lang);

  useEffect(() => () => clearTimeout(timer.current), []);

  const onCopy = async () => {
    const ok = await copyText(code);
    if (ok) {
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <figure className="console">
      <figcaption className="console__bar">
        <span className="console__dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="console__name">{filename || LABEL[norm]}</span>
        <span className="console__lang">{LABEL[norm]}</span>
        <button type="button" className={`console__copy${copied ? ' is-copied' : ''}`} onClick={onCopy}>
          {copied ? <FaCheck aria-hidden="true" /> : <FaRegCopy aria-hidden="true" />}
          <span>{copied ? 'Copied!' : 'Copy'}</span>
          <span className="visually-hidden" role="status">
            {copied ? 'Code copied to clipboard' : ''}
          </span>
        </button>
      </figcaption>
      <pre className="console__body" tabIndex={0}>
        <code>
          {tokens.map((tok, i) =>
            tok.t === 'plain' ? tok.v : (
              <span key={i} className={`tok-${tok.t}`}>
                {tok.v}
              </span>
            )
          )}
        </code>
      </pre>
    </figure>
  );
}
