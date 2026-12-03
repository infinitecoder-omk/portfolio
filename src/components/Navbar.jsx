import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DiCssdeck } from 'react-icons/di';
import { FaBars, FaTimes, FaGithub } from 'react-icons/fa';
import { FcIdea, FcNoIdea } from 'react-icons/fc';
import { Bio } from '../data/constants';
import { useTheme } from '../hooks/useTheme';
import { useActiveSection } from '../hooks/useActiveSection';

const SECTIONS = [
  ['about', 'About'],
  ['skills', 'Skills'],
  ['experience', 'Experience'],
  ['projects', 'Projects'],
  ['education', 'Education'],
];
const SECTION_IDS = [...SECTIONS.map(([id]) => id), 'blog', 'contact'];

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const barRef = useRef(null);
  const onHome = pathname === '/';
  const active = useActiveSection(SECTION_IDS, onHome);

  // close the mobile menu after navigating
  useEffect(() => setOpen(false), [pathname]);

  // scroll progress bar + "scrolled" shadow, without re-rendering React on every scroll
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = barRef.current;
      if (!el) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      el.style.setProperty('--progress', p.toFixed(4));
      el.dataset.scrolled = window.scrollY > 8 ? 'true' : 'false';
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [pathname]);

  const sectionLink = (id, label) => (
    <Link
      key={id}
      to={{ pathname: '/', hash: `#${id}` }}
      className={`nav__link${active === id ? ' is-active' : ''}`}
      aria-current={active === id ? 'location' : undefined}
    >
      {label}
    </Link>
  );

  const links = (
    <>
      {SECTIONS.map(([id, label]) => sectionLink(id, label))}
      <Link
        to="/blog"
        className={`nav__link${pathname.startsWith('/blog') ? ' is-active' : ''}`}
        aria-current={pathname.startsWith('/blog') ? 'page' : undefined}
      >
        Blog
      </Link>
      {sectionLink('contact', 'Contact')}
    </>
  );

  return (
    <header className="nav" ref={barRef} data-scrolled="false">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="site-container nav__bar">
        <Link to="/" className="nav__logo" aria-label="Omkar's Portfolio — home">
          <DiCssdeck size={44} aria-hidden="true" />
          <span>OMK's Portfolio</span>
        </Link>

        <nav className="nav__links" aria-label="Primary">
          {links}
        </nav>

        <div className="nav__actions">
          <a className="nav__github" href={Bio.github} target="_blank" rel="noopener noreferrer">
            <FaGithub aria-hidden="true" /> Github
          </a>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <FcIdea size={26} /> : <FcNoIdea size={26} />}
          </button>
          <button
            type="button"
            className="icon-btn nav__burger"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? <FaTimes /> : <FaBars />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-menu" className="nav__mobile" aria-label="Mobile">
          {links}
          <a className="btn-x btn-x--primary" href={Bio.github} target="_blank" rel="noopener noreferrer">
            Github Profile
          </a>
        </nav>
      )}

      <div className="nav__progress" aria-hidden="true" />
    </header>
  );
}
