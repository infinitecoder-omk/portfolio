import { lazy, Suspense, useEffect, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa';
import { whatsappLink } from '../data/contact';

// The chat widget (and its engine) is a separate chunk: it is fetched when the
// browser is idle or the first time someone asks to open it.
const ChatWidget = lazy(() => import('./ChatWidget'));

export default function FloatingActions() {
  const [mountChat, setMountChat] = useState(false);

  useEffect(() => {
    const load = () => setMountChat(true);
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(load, { timeout: 4000 })
      : window.setTimeout(load, 2500);
    window.addEventListener('open-chat', load);
    return () => {
      window.removeEventListener('open-chat', load);
      if (window.cancelIdleCallback && window.requestIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, []);

  return (
    <div className="fabs">
      <a
        className="fab fab--wa"
        href={whatsappLink()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Omkar on WhatsApp"
      >
        <FaWhatsapp size={28} aria-hidden="true" />
        <span className="fab__tip" aria-hidden="true">
          Chat on WhatsApp
        </span>
      </a>
      {mountChat && (
        <Suspense fallback={null}>
          <ChatWidget />
        </Suspense>
      )}
    </div>
  );
}
