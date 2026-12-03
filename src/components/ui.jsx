import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

/** Fades/slides children in once they scroll into view. Content stays visible without JS. */
export function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!('IntersectionObserver' in window)) {
      el.classList.add('in');
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('in');
          io.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`reveal ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function SectionHeading({ id, eyebrow, title, desc }) {
  const headingId = id || `${title.toLowerCase().replace(/\s+/g, '-')}-title`;
  return (
    <header className="section-head">
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2 id={headingId} className="section-title">
        {title}
      </h2>
      {desc && <p className="section-desc">{desc}</p>}
    </header>
  );
}

/**
 * Bootstrap breadcrumb. items = [{ label, to? }]; the last item is the current page.
 */
export function Breadcrumbs({ items }) {
  return (
    <nav aria-label="breadcrumb" className="crumbs">
      <ol className="breadcrumb">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li
              key={item.label}
              className={`breadcrumb-item${last ? ' active' : ''}`}
              {...(last ? { 'aria-current': 'page' } : {})}
            >
              {last ? (
                <span>{item.label}</span>
              ) : item.onClick ? (
                <button type="button" className="link-btn" onClick={item.onClick}>
                  {item.label}
                </button>
              ) : (
                <Link to={item.to}>{item.label}</Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
