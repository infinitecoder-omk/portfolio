import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FaGithub, FaExternalLinkAlt, FaTimes } from 'react-icons/fa';
import { projects } from '../data/constants';
import { toUrl } from '../data/contact';
import { Breadcrumbs, Reveal, SectionHeading } from './ui';

function ProjectCard({ project, onOpen, delay }) {
  return (
    <Reveal as="article" className="card-x project-card" delay={delay}>
      <div className="project-card__media">
        <img
          src={project.image}
          alt=""
          width="330"
          height="190"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
        />
      </div>
      <ul className="tags" aria-label="Technologies">
        {project.tags?.map((tag) => (
          <li key={tag} className="tag">
            {tag.trim()}
          </li>
        ))}
      </ul>
      <h3 className="project-card__title">
        <button type="button" className="stretched-link project-card__open" onClick={() => onOpen(project)}>
          {project.title.trim()}
        </button>
      </h3>
      <div className="project-card__date">{project.date}</div>
      <p className="project-card__desc">{project.description}</p>
    </Reveal>
  );
}

function ProjectModal({ project, onClose }) {
  const closeRef = useRef(null);
  const live = toUrl(project.webapp);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  // portal: escapes the section's stacking context so the dialog sits above the navbar
  return createPortal(
    <div className="modal-x" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-x__panel" role="dialog" aria-modal="true" aria-labelledby="project-modal-title">
        <button ref={closeRef} type="button" className="modal-x__close icon-btn" onClick={onClose} aria-label="Close">
          <FaTimes />
        </button>

        <Breadcrumbs items={[{ label: 'Projects', onClick: onClose }, { label: project.title.trim() }]} />

        <img className="modal-x__img" src={project.image} alt={`${project.title.trim()} screenshot`} referrerPolicy="no-referrer" />
        <h3 id="project-modal-title" className="modal-x__title">
          {project.title.trim()}
        </h3>
        <div className="project-card__date">{project.date}</div>
        <ul className="tags">
          {project.tags?.map((tag) => (
            <li key={tag} className="tag">
              {tag.trim()}
            </li>
          ))}
        </ul>
        <p className="modal-x__desc">{project.description}</p>

        {project.member?.length > 0 && (
          <>
            <h4 className="modal-x__label">Members</h4>
            <ul className="members">
              {project.member.map((m) => (
                <li key={m.name}>
                  <img src={m.img} alt="" width="40" height="40" referrerPolicy="no-referrer" />
                  <span>{m.name}</span>
                  <a href={m.github} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on GitHub`}>
                    <FaGithub />
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="modal-x__actions">
          {project.github && (
            <a className="btn-x btn-x--outline" href={project.github} target="_blank" rel="noopener noreferrer">
              <FaGithub aria-hidden="true" /> GitHub
            </a>
          )}
          {live && (
            <a className="btn-x btn-x--primary" href={live} target="_blank" rel="noopener noreferrer">
              View Live Project <FaExternalLinkAlt aria-hidden="true" size={13} />
            </a>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default function Projects() {
  const categories = useMemo(() => ['all', ...new Set(projects.map((p) => p.category))], []);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const closeModal = useCallback(() => setSelected(null), []);

  const visible = filter === 'all' ? projects : projects.filter((p) => p.category === filter);

  return (
    <section id="projects" className="section" aria-labelledby="projects-title">
      <div className="site-container">
        <SectionHeading
          eyebrow="Things I've built"
          title="Projects"
          desc="I have worked on a wide range of projects. From web apps to android apps. Here are some of my projects."
        />

        <div className="seg" role="group" aria-label="Filter projects">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className={`seg__btn${filter === c ? ' is-active' : ''}`}
              aria-pressed={filter === c}
              onClick={() => setFilter(c)}
            >
              {c === 'all' ? 'All' : c}
            </button>
          ))}
        </div>

        <div className="projects-grid">
          {visible.map((p, i) => (
            <ProjectCard key={p.id} project={p} onOpen={setSelected} delay={(i % 3) * 70} />
          ))}
        </div>
      </div>

      {selected && <ProjectModal project={selected} onClose={closeModal} />}
    </section>
  );
}
