import { useRef, useState } from 'react';
import { FaWhatsapp, FaEnvelope, FaLinkedinIn, FaPaperPlane } from 'react-icons/fa';
import { Bio } from '../data/constants';
import { CONTACT, EMAILJS, whatsappLink } from '../data/contact';
import { Reveal, SectionHeading } from './ui';

const EMPTY = { from_email: '', from_name: '', subject: '', message: '' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(v) {
  const e = {};
  if (!v.from_name.trim()) e.from_name = 'Please enter your name.';
  if (!v.from_email.trim()) e.from_email = 'Please enter your email.';
  else if (!EMAIL_RE.test(v.from_email.trim())) e.from_email = 'That email address does not look right.';
  if (!v.subject.trim()) e.subject = 'Please add a subject.';
  if (v.message.trim().length < 10) e.message = 'Please write at least 10 characters.';
  return e;
}

function Field({ id, label, error, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <p id={`${id}-err`} className="field__error">
          {error}
        </p>
      )}
    </div>
  );
}

export default function Contact() {
  const formRef = useRef(null);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | sending | success | error

  const onChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
    if (status === 'success' || status === 'error') setStatus('idle');
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (status === 'sending') return;

    // honeypot: real visitors never fill this hidden field
    if (formRef.current?.elements?.website?.value) return;

    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) {
      formRef.current?.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    setStatus('sending');
    try {
      // loaded on demand, so EmailJS is not part of the initial bundle
      const { default: emailjs } = await import('@emailjs/browser');
      await emailjs.sendForm(EMAILJS.serviceId, EMAILJS.templateId, formRef.current, {
        publicKey: EMAILJS.publicKey,
      });
      setStatus('success');
      setValues(EMPTY);
    } catch (err) {
      console.error('EmailJS error:', err?.status, err?.text || err);
      setStatus('error');
    }
  };

  const inputProps = (name) => ({
    id: name,
    name,
    value: values[name],
    onChange,
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': errors[name] ? `${name}-err` : undefined,
  });

  return (
    <section id="contact" className="section" aria-labelledby="contact-title">
      <div className="site-container">
        <SectionHeading
          eyebrow="Get in touch"
          title="Contact"
          desc="Feel free to reach out to me for any questions or opportunities!"
        />

        <div className="contact-grid">
          <Reveal className="card-x contact-side">
            <h3 className="contact-card-title">Prefer a quicker reply?</h3>
            <p className="muted">Message me directly — I usually respond fastest on WhatsApp.</p>

            <a className="btn-x btn-x--wa btn-x--block" href={whatsappLink()} target="_blank" rel="noopener noreferrer">
              <FaWhatsapp size={20} aria-hidden="true" /> Chat on WhatsApp
            </a>
            <p className="contact-number">{CONTACT.whatsappDisplay}</p>

            <ul className="contact-links">
              <li>
                <a href={Bio.email}>
                  <FaEnvelope aria-hidden="true" /> {Bio.email.replace('mailto:', '')}
                </a>
              </li>
              <li>
                <a href={Bio.linkedin} target="_blank" rel="noopener noreferrer">
                  <FaLinkedinIn aria-hidden="true" /> LinkedIn
                </a>
              </li>
            </ul>
          </Reveal>

          <Reveal className="card-x" delay={80}>
            <form className="contact-form" ref={formRef} onSubmit={onSubmit} noValidate>
            <h3 className="contact-card-title">Email Me 🚀</h3>

            <Field id="from_email" label="Your Email" error={errors.from_email}>
              <input type="email" placeholder="Your Email" autoComplete="email" {...inputProps('from_email')} />
            </Field>
            <Field id="from_name" label="Your Name" error={errors.from_name}>
              <input type="text" placeholder="Your Name" autoComplete="name" {...inputProps('from_name')} />
            </Field>
            <Field id="subject" label="Subject" error={errors.subject}>
              <input type="text" placeholder="Subject" {...inputProps('subject')} />
            </Field>
            <Field id="message" label="Message" error={errors.message}>
              <textarea placeholder="Message" rows="4" {...inputProps('message')} />
            </Field>

            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />

            <button type="submit" className="btn-x btn-x--primary btn-x--block" disabled={status === 'sending'}>
              {status === 'sending' ? (
                'Sending…'
              ) : (
                <>
                  <FaPaperPlane aria-hidden="true" /> Send
                </>
              )}
            </button>

            <div role="status" aria-live="polite">
              {status === 'success' && <p className="alert-x alert-x--ok">Email sent successfully! I'll get back to you soon.</p>}
              {status === 'error' && (
                <p className="alert-x alert-x--err">
                  Sorry, the email could not be sent right now. Please try WhatsApp or write to{' '}
                  <a href={Bio.email}>{Bio.email.replace('mailto:', '')}</a>.
                </p>
              )}
            </div>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
