import { FaWhatsapp, FaRobot, FaGithub, FaLinkedinIn, FaInstagram, FaEnvelope } from 'react-icons/fa';
import HeroBgAnimation from './HeroBgAnimation';
import heroImg from '../assets/uphero.webp';
import { Bio } from '../data/constants';
import { whatsappLink } from '../data/contact';
import { useTypewriter } from '../hooks/useTypewriter';
import { openChat } from '../lib/chatBus';

export default function Hero() {
  const role = useTypewriter(Bio.roles);

  return (
    <section id="about" className="hero" aria-labelledby="hero-title">
      <div className="hero__bg" aria-hidden="true">
        <HeroBgAnimation />
      </div>
      <div className="site-container hero__inner">
        <div className="hero__text">
          <span className="pill">
            <span className="pill__dot" aria-hidden="true" /> Open to new opportunities
          </span>
          <h1 id="hero-title" className="hero__title">
            Hi, I am <br />
            <span className="grad-text">{Bio.name}</span>
          </h1>
          <p className="hero__loop">
            <span className="visually-hidden">I am a {Bio.roles.join(', ')}</span>
            <span aria-hidden="true">I am a</span>
            <span className="hero__role" aria-hidden="true">
              {role}
              <span className="caret" />
            </span>
          </p>
          <p className="hero__desc">{Bio.description}</p>

          <div className="hero__cta">
            <a className="btn-x btn-x--primary" href={Bio.resume} target="_blank" rel="noopener noreferrer">
              Check Resume
            </a>
            <a className="btn-x btn-x--wa" href={whatsappLink()} target="_blank" rel="noopener noreferrer">
              <FaWhatsapp aria-hidden="true" /> WhatsApp me
            </a>
            <button type="button" className="btn-x btn-x--outline" onClick={() => openChat()}>
              <FaRobot aria-hidden="true" /> Ask my AI
            </button>
          </div>

          <ul className="socials" aria-label="Social links">
            <li>
              <a href={Bio.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                <FaGithub />
              </a>
            </li>
            <li>
              <a href={Bio.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                <FaLinkedinIn />
              </a>
            </li>
            <li>
              <a href={Bio.insta} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                <FaInstagram />
              </a>
            </li>
            <li>
              <a href={Bio.email} aria-label="Email">
                <FaEnvelope />
              </a>
            </li>
          </ul>
        </div>

        <div className="hero__visual">
          <img
            className="hero__img"
            src={heroImg}
            width="400"
            height="400"
            alt="Portrait of Omkar Varambale"
            fetchPriority="high"
            decoding="async"
          />
        </div>
      </div>
    </section>
  );
}
