import { useState } from 'react';
import { experiences, education } from '../data/constants';
import { Reveal, SectionHeading } from './ui';

function Logo({ src, name }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return (
      <span className="tl-logo tl-logo--fallback" aria-hidden="true">
        {name?.trim()?.[0] ?? '•'}
      </span>
    );
  }
  return (
    <img
      className="tl-logo"
      src={src}
      alt=""
      width="52"
      height="52"
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
    />
  );
}

function ClampText({ text }) {
  const [open, setOpen] = useState(false);
  const long = (text?.length ?? 0) > 190;
  return (
    <>
      <p className={`tl-desc${open || !long ? '' : ' is-clamped'}`}>{text}</p>
      {long && (
        <button type="button" className="link-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? 'Show less' : 'Read more'}
        </button>
      )}
    </>
  );
}

function Timeline({ children }) {
  return <ol className="timeline">{children}</ol>;
}

function TimelineItem({ children, delay }) {
  return (
    <Reveal as="li" className="timeline__item" delay={delay}>
      <span className="timeline__dot" aria-hidden="true" />
      <article className="card-x tl-card">{children}</article>
    </Reveal>
  );
}

export function Experience() {
  return (
    <section id="experience" className="section" aria-labelledby="experience-title">
      <div className="site-container">
        <SectionHeading
          eyebrow="Where I've worked"
          title="Experience"
          desc="My work experience as a software Developer and working on different companies and projects."
        />
        <Timeline>
          {experiences.map((exp, i) => (
            <TimelineItem key={exp.id} delay={i * 80}>
              <div className="tl-top">
                <Logo src={exp.img} name={exp.company} />
                <div>
                  <h3 className="tl-title">{exp.role}</h3>
                  <div className="tl-sub">{exp.company}</div>
                  <div className="tl-date">{exp.date}</div>
                </div>
              </div>
              {exp.desc && <ClampText text={exp.desc} />}
              {exp.skills?.length > 0 && (
                <ul className="tags" aria-label="Skills used">
                  {exp.skills.map((s) => (
                    <li key={s} className="tag">
                      {s}
                    </li>
                  ))}
                </ul>
              )}
            </TimelineItem>
          ))}
        </Timeline>
      </div>
    </section>
  );
}

export function Education() {
  return (
    <section id="education" className="section" aria-labelledby="education-title">
      <div className="site-container">
        <SectionHeading
          eyebrow="Where I studied"
          title="Education"
          desc="My education has been a journey of self-discovery and growth. My educational details are as follows."
        />
        <Timeline>
          {education.map((edu, i) => (
            <TimelineItem key={edu.id} delay={i * 80}>
              <div className="tl-top">
                <Logo src={edu.img} name={edu.school} />
                <div>
                  <h3 className="tl-title">{edu.school}</h3>
                  <div className="tl-sub">{edu.degree}</div>
                  <div className="tl-date">{edu.date}</div>
                </div>
              </div>
              <div className="tl-grade">
                <strong>Grade:</strong> {edu.grade}
              </div>
              <ClampText text={edu.desc} />
            </TimelineItem>
          ))}
        </Timeline>
      </div>
    </section>
  );
}
