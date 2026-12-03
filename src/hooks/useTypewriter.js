import { useEffect, useState } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Types and deletes each string in turn, forever (replaces the 'typewriter-effect' package). */
export function useTypewriter(strings, { typeMs = 70, deleteMs = 35, holdMs = 1400 } = {}) {
  const [text, setText] = useState(prefersReducedMotion() ? strings[0] ?? '' : '');

  useEffect(() => {
    if (!strings?.length || prefersReducedMotion()) return undefined;
    let index = 0;
    let pos = 0;
    let deleting = false;
    let timer;

    const tick = () => {
      const word = strings[index];
      pos += deleting ? -1 : 1;
      setText(word.slice(0, pos));

      let delay = deleting ? deleteMs : typeMs;
      if (!deleting && pos === word.length) {
        deleting = true;
        delay = holdMs;
      } else if (deleting && pos === 0) {
        deleting = false;
        index = (index + 1) % strings.length;
        delay = 350;
      }
      timer = setTimeout(tick, delay);
    };

    timer = setTimeout(tick, 500);
    return () => clearTimeout(timer);
  }, [strings, typeMs, deleteMs, holdMs]);

  return text;
}
