import { skills } from '../data/constants';
import { Reveal, SectionHeading } from './ui';

export default function Skills() {
  return (
    <section id="skills" className="section" aria-labelledby="skills-title">
      <div className="site-container">
        <SectionHeading
          eyebrow="What I work with"
          title="Skills"
          desc="Here are some of my skills on which I have been working on for the past 2.5 years."
        />
        <div className="skills-grid">
          {skills.map((group, i) => (
            <Reveal key={group.title} className="card-x skill-card" delay={i * 60}>
              <h3 className="skill-card__title">{group.title}</h3>
              <ul className="chips">
                {group.skills.map((item) => (
                  <li key={item.name} className="chip">
                    <span className="chip__icon">
                      <img
                        src={item.image}
                        alt=""
                        width="20"
                        height="20"
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.visibility = 'hidden';
                        }}
                      />
                    </span>
                    {item.name}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
