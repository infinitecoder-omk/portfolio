import { Link } from 'react-router-dom';
import { FaGithub, FaLinkedinIn, FaInstagram, FaEnvelope, FaWhatsapp } from 'react-icons/fa';
import { Bio } from '../data/constants';
import { whatsappLink } from '../data/contact';

const LINKS = ['about', 'skills', 'experience', 'projects', 'education', 'contact'];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="site-container footer__inner">
        <p className="footer__logo">{Bio.name}</p>
        <nav className="footer__nav" aria-label="Footer">
          {LINKS.slice(0, 5).map((id) => (
            <Link key={id} to={{ pathname: '/', hash: `#${id}` }}>
              {id[0].toUpperCase() + id.slice(1)}
            </Link>
          ))}
          <Link to="/blog">Blog</Link>
          <Link to={{ pathname: '/', hash: '#contact' }}>Contact</Link>
        </nav>
        <ul className="socials" aria-label="Social links">
          <li>
            <a href={Bio.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
              <FaGithub />
            </a>
          </li>
          <li>
            <a href={Bio.email} aria-label="Email">
              <FaEnvelope />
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
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
              <FaWhatsapp />
            </a>
          </li>
        </ul>
        <p className="footer__copy">&copy; {new Date().getFullYear()} Omkar Varambale. All rights reserved.</p>
      </div>
    </footer>
  );
}
